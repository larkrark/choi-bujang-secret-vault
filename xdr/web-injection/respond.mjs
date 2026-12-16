import {appendFileSync} from 'node:fs';
import {isIP} from 'node:net';
import {decide as policy} from '../../src/decider.mjs';
import {decide} from './decide.mjs';

export function createGuard(log=new URL('../alerts.log',import.meta.url)) {
  const rules=new Map();
  return {
    ingest(event,now=Date.now()){
      const {action,reason}=decide(event);
      if(action==='record') return;
      const ip=event.data?.srcip;
      const id=event.id;
      if(!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) return;
      const at=Date.parse(event.timestamp);
      const expiresAt=at+300000;
      if(action==='block' && isIP(ip) && at<=now && now<expiresAt &&
         expiresAt>(rules.get(ip)?.expiresAt ?? 0)) rules.set(ip,{expiresAt,alertId:id});
      appendFileSync(log,JSON.stringify({moduleKey:"web-injection",alertId:id,action,reason,at})+'\n');
    },
    async check(request,trustedSource,now=Date.now()){
      const result=await policy(request);
      const rule=rules.get(trustedSource);
      if(!rule) return result;
      if(rule.expiresAt<=now){rules.delete(trustedSource);return result;}
      return {...result,decision:'deny',reasonCode:'xdr_web_injection'};
    }
  };
}

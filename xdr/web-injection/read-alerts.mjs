import {readFile} from 'node:fs/promises';
export async function readAlerts(){
  const {alerts}=JSON.parse(await readFile(new URL('../fixtures/web-injection.json',import.meta.url),'utf8'));
  return alerts.map(({timestamp,data,rule})=>({
    timestamp,source:data.srcip,account:/^user\d+$/.test(data.srcuser)?data.srcuser:'—',
    level:rule.level,description:/[=:]|[A-Za-z0-9_-]{16,}|토큰|비밀키/.test(rule.description)?'가림':rule.description
  }));
}

import { RULE_IDS } from '../src/decider.mjs';
import { detect } from '../src/detect.mjs';

export default function operations(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({error:'GET_REQUIRED'});
  const events = Array.from({length:121}, (_, i) => ({
    at:new Date(Date.UTC(2026,9,1)+2000*i).toISOString(), method:'GET', identity:{sub:'fixture'}
  }));
  const summary = {
    requestId:crypto.randomUUID(), checkedAt:new Date().toISOString(),
    rules:RULE_IDS, simulatedReads:events.length, action:detect(events).action,
    revocation:null, historicalVersion:'ae05c3ae2f85'
  };
  console.info(JSON.stringify(summary));
  return res.status(200).json(summary);
}

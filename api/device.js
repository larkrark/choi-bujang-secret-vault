import { loginIdentity } from '../src/vault-auth.mjs';
import { deviceStatus } from '../src/device.mjs';

export default async function handler(req,res) {
  const auth = await loginIdentity(req,res);
  if (!auth) return;
  if (!['GET','POST'].includes(req.method)) return res.status(405).json({error:'METHOD_NOT_ALLOWED'});
  try {
    const status = await deviceStatus(req,auth,'/api/device',req.method==='POST');
    return res.status(['approved','pending','revoked','expired'].includes(status) ? 200 : 403).json({status});
  } catch {
    return res.status(503).json({error:'DEVICE_UNAVAILABLE'});
  }
}

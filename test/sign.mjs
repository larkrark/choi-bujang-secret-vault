import {createDevice} from '../public/device.js';
export async function signed(req,owner,path) {
  const signer=await createDevice(owner);
  const headers=await signer.sign(req.method,path,req.body);
  for (const [key,value] of Object.entries(headers)) req.headers[key.toLowerCase()]=value;
  return req;
}

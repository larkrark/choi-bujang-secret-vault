export async function createDevice(owner) {
  const pair = await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
  const raw = await crypto.subtle.exportKey('raw',pair.publicKey);
  const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
  const fingerprint = Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
  return { fingerprint, async sign(method,path,body) {
    const time = String(Date.now()), nonce = crypto.randomUUID();
    const input = JSON.stringify([owner,method,path,body ?? null,time,nonce]);
    const signature = await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode(input));
    return {'X-Device-Key':encode(raw),'X-Device-Time':time,'X-Device-Nonce':nonce,
      'X-Device-Signature':encode(signature)};
  }};
}

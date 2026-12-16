self.addEventListener('fetch',event=>{
  if (event.request.mode !== 'navigate' || new URL(event.request.url).pathname !== '/') return;
  event.respondWith(fetch(event.request).catch(()=>new Response(
    '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>내 자료실</title><main><h1>오프라인 상태입니다</h1><p>보호 자료는 기기에 저장하지 않습니다. 연결 후 다시 열어 주세요.</p><a href="/">다시 연결</a></main></html>',
    {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});

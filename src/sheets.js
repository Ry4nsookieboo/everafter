// No secrets here. The deployed Apps Script /exec URL is intentionally public.
export function createSheetsClient(endpoint, fetcher=globalThis.fetch) {
  const configured = /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(endpoint||'');
  async function request(action, payload) {
    if (!configured) throw new Error('Guestbook is not connected yet.');
    const url=new URL(endpoint);
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),25000);
    try {
      let options={method:'GET',credentials:'omit',signal:controller.signal,redirect:'follow'};
      if(payload) options={...options,method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({action,...payload})};
      else {url.searchParams.set('action',action);url.searchParams.set('_',Date.now().toString());}
      const response=await fetcher(url.toString(),options);
      if(!response.ok) throw new Error('HTTP '+response.status);
      const result=await response.json();
      if(result?.ok!==true) throw new Error(typeof result?.error==='string'?result.error:'Request failed.');
      return result;
    } finally {clearTimeout(timer);}
  }
  return {configured,list:()=>request('wishes'),submit:(action,data)=>request(action,data)};
}
export function createSubmission(client,action) {
  let pending=null;
  return async data=>{
    const fingerprint=JSON.stringify(data);
    if(!pending || pending.fingerprint!==fingerprint) {
      const bytes=crypto.getRandomValues(new Uint8Array(16));
      pending={fingerprint,id:[...bytes].map(n=>n.toString(16).padStart(2,'0')).join('')};
    }
    const result=await client.submit(action,{...data,id:pending.id});
    pending=null;
    return result;
  };
}

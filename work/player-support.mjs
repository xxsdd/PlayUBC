import ui from './en-CA.cjs';
// Enable only after the creator confirms the published payment profile.
const coffeeLive=true;
const creator='https://buymeacoffee.com/playubc';
export const supportActions=[['feedback','',ui.feedback]];
if(coffeeLive)supportActions.push(['coffee','',ui.coffee,'Buy Me a Coffee']);
export function openCoffee(){
  if(coffeeLive)window.open(creator,'_blank','noopener,noreferrer');
}

export async function sendFeedback(message){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),20000);
  try{
    const response=await fetch('/api/feedback',{
      method:'POST',credentials:'omit',redirect:'error',signal:controller.signal,
      headers:{'Content-Type':'application/json'},body:JSON.stringify({message})
    });
    const data=await response.json();
    if(typeof data?.message==='string'&&typeof data.ok==='boolean'&&data.ok===(response.status===202))
      return data;
  }catch{
    // A lost response might still mean delivery. Do not retry silently.
  }finally{clearTimeout(timeout)}
  return {ok:false,message:ui.unconfirmed};
}

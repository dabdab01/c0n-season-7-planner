'use strict';
// A client-side gate for casual visitors. The source and presets are public.
async function unlock(bundle, username, password) {
  const bytes = encoded => Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
  const input = new TextEncoder().encode(JSON.stringify([username.trim().toLowerCase(),password]));
  const secret = await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    {name:'PBKDF2',hash:'SHA-256',iterations:bundle.iterations,salt:bytes(bundle.salt)},
    secret, {name:'AES-GCM',length:256},false,['decrypt']);
  const html = await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(bundle.iv)},key,bytes(bundle.ciphertext));
  return new TextDecoder().decode(html);
}

function configureLogin(){
  const el=id=>document.getElementById(id);
  const form=el('signin'), screen=document.querySelector('main'), enter=el('enter');
  const user=el('username'), password=el('password'), status=el('status'), reveal=el('reveal');
  const bundle=JSON.parse(el('sealed').textContent);
  let frame=null, attempt=0, errorKey='';
  const tr=Locale.text;
  function error(key){
    errorKey=key;
    status.textContent=key?tr(key):'';
  }
  function refresh(){
    document.title=frame?tr('appTitle'):tr('signIn')+' · '+tr('loginTitle');
    showPassword(password.type==='text');
    error(errorKey);
    if(frame){
      frame.title=tr('appTitle');
      const out=frame.contentDocument.querySelector('#signout');
      if(out){out.title=tr('signOut');out.setAttribute('aria-label',out.title)}
    }
  }
  const translate=Locale.mount(refresh);
  refresh();
  function showPassword(show){
    password.type=show?'text':'password';
    reveal.setAttribute('aria-pressed',String(show));
    reveal.setAttribute('aria-label',tr(show?'hidePassword':'showPassword'));
  }
  reveal.onclick=()=>showPassword(password.type==='password');
  form.oninput=()=>{error('')};
  function reset(){
    attempt++;
    frame?.remove();
    frame=null;
    screen.hidden=false;
    refresh();
    user.value=password.value='';
    showPassword(false);
    error('');
    enter.disabled=false;
  }
  function openPlanner(html){
    const planner=document.createElement('iframe');
    planner.title=tr('appTitle');
    planner.dataset.plannerLanguage=Locale.current;
    planner.addEventListener('planner-language',()=>{
      Locale.set(planner.dataset.plannerLanguage);
      translate();refresh();
    });
    planner.srcdoc=html;
    planner.addEventListener('load',()=>{
      if(frame!==planner)return;
      const page=planner.contentDocument;
      const tools=page.querySelector('.actions');
      if(!tools){reset();error('openError');return}
      const out=page.createElement('button');
      out.id='signout';out.type='button';out.title=tr('signOut');out.className='icon';
      out.setAttribute('aria-label',out.title);
      out.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H4v16h6M10 12h11m-5-5 5 5-5 5"/></svg>';
      out.onclick=()=>{reset();user.focus()};
      tools.append(out);
      // Preserve room for all four actions on a small screen.
      const style=page.createElement('style');
      style.textContent='@media(max-width:410px){header{padding-inline:10px;gap:8px}.actions{gap:1px}.actions button.icon{width:30px}.identity .logo{display:none}}@media(max-width:345px){h1 span{font-size:13px}header{padding-inline:6px}}';
      page.head.append(style);
    });
    frame=planner;
    screen.hidden=true;
    document.title=tr('appTitle');
    document.body.append(planner);
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    if(enter.disabled || frame)return;
    const current=++attempt;
    enter.disabled=true;
    error('');
    try{
      const html=await unlock(bundle,user.value,password.value);
      if(current!==attempt)return;
      showPassword(false);
      user.value=password.value='';
      openPlanner(html);
    }catch{
      if(current!==attempt)return;
      password.value='';
      error('loginError');
      password.focus();
    }finally{
      if(current===attempt)enter.disabled=false;
    }
  };
  window.addEventListener('pagehide',reset);
  if(!window.crypto?.subtle){
    enter.disabled=true;
    error('httpsError');
  }
}
if(typeof module!=='undefined')module.exports={unlock};
else configureLogin();

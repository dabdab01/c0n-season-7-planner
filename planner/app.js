'use strict';
const $=id=>document.getElementById(id);
const paths={
 trophy:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5m-4 2v6m-5 1h10',
 compare:'M3 21h18M5 17v-5h3v5zm6 0V7h3v10zm6 0V3h3v14z',
 undo:'M3 11h11a6 6 0 0 1 0 12H8M8 6l-5 5 5 5',redo:'M21 11H10a6 6 0 0 0 0 12h6M16 6l5 5-5 5',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 focus:'M3 12h5m8 0h5M12 3v5m0 8v5M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',close:'M5 5l14 14M5 19 19 5',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 4.8 2.4Q12 12.5 12 14M12 17v.1',
 trash:'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7',next:'m9 5 7 7-7 7',
 check:'m5 12 4 4L19 6',upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16'
};
const icon=id=>`<svg class="ico" viewBox="0 0 24 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)));
const key='c0n-823-season7-v1', historyBack=[], future=[];
const P=Planner, teams=P.teams;
const comma=n=>n.toLocaleString(Locale.current);
const teamRank=r=>tr(r.partial?'sample':'simulated');
const short=n=>Locale.current!=='en'&&Math.abs(n)>=10000?
  +(n/10000).toFixed(2)+(Locale.current==='zh-Hant'?'萬':'万'):
  Locale.current!=='en'?comma(n):Math.abs(n)>=1e6?(n/1e6).toFixed(2)+'M':Math.abs(n)>=1000?+(n/1000).toFixed(1)+'k':String(n);
const rank=r=>r.best===r.worst?'#'+r.best:'#'+r.best+'–'+r.worst;
const bandText=(start,end)=>start===end?String(start):start+'–'+end;
const signed=n=>(n>0?'+':'')+comma(n);
const tierText=r=>r.bands.length?r.bands.map(t=>bandText(t.start,t.end)).join(' / ')+(r.uncertain?' ?':''):'—';
const tierLabel=r=>tr(r.meritOnly?'viaMerit':'rewardTier');
const clock=h=>(Locale.current==='en'?'D'+(Math.floor(h/24)+1):tr('day',Math.floor(h/24)+1))+' · '+String(h%24).padStart(2,'0')+':00';
const releaseText=n=>tr(n.k==='C'?'cityReleased':'releasedWhen',n.ref,clock(n.releasedAt));
const clean=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let state=P.defaults(), data, notice, canSave=true, marking=null;
try{const stored=localStorage.getItem(key);if(stored)state=P.loadPlan(JSON.parse(stored))}
catch{canSave=false}
const team=()=>state.team, routes=()=>state[state.active], own=()=>routes()[team()];
function save(){
  try{if(!canSave)throw Error();localStorage.setItem(key,JSON.stringify(state));$('saved').innerHTML=icon('check')+tr('saved')}
  catch{$('saved').textContent=tr('session');$('saved').title=tr('saveTip')}
}
function msg(str){
  clearTimeout(notice);$('message').hidden=false;$('message').textContent=str;
  notice=setTimeout(()=>$('message').hidden=true,3800);
}
function edit(fn,view=false){
  const next=structuredClone(state);
  fn(next);
  P.validate(next);
  historyBack.push(state);
  if(historyBack.length>80)historyBack.shift();
  future.length=0;
  state=next;render(view);
}
function rewind(back){
  const from=back?historyBack:future,to=back?future:historyBack;
  if(!from.length)return;
  to.push(state);
  const old=state.active;
  state=from.pop();render(old!==state.active);
}
function choose(change,view=false){state={...state,...change};render(view)}
function show(title,markup){
  $('tip').hidden=true;$('message').hidden=true;
  $('mtitle').textContent=title;$('mbody').innerHTML=markup;
  $('modal').setAttribute('aria-labelledby','mtitle');
  if(!$('modal').open)$('modal').showModal();
  $('modal').scrollTop=0;
}
const dismiss=()=>$('modal').close();
$('close').onclick=dismiss;
$('modal').onclick=e=>{if(e.target===$('modal')){
  const b=e.target.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss();
}};
function confirmAction(title,note,action,fn) {
  show(title,`<p>${note}</p><footer><button class="minor" id="cancel">${tr('cancel')}</button><button id="confirm" class="primary">${action}</button></footer>`);
  $('cancel').onclick=dismiss;$('confirm').onclick=()=>{dismiss();fn()};
}
function plot(result){
  const {daily}=result, end=daily.at(-1), top=Math.max(1,...daily);
  const y=v=>89-84*v/top;
  const points=daily.map((v,d)=>(d*7)+','+y(v)).join(' ');
  const labels=[1,2,3,4,5,6,7].map(w=>
    `<path d="M${w*49} 2v88" stroke="#dde3dd" stroke-dasharray="3 3"/><text x="${w*49}" y="106" text-anchor="end" font-size="11" fill="#74837e">${tr('week',w)}</text>`).join('');
  $('plot').innerHTML=`<div class="sub"><span>${tr('growth')}</span><b>${tr('day',28)} &nbsp; ${short(daily[28])}</b></div>
    <svg viewBox="0 0 345 110" role="img" aria-label="${tr('chart',comma(daily[28]),comma(end))}" preserveAspectRatio="none">
    <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="var(--route)" stop-opacity=".44"/><stop offset="100%" stop-color="var(--route)" stop-opacity=".02"/></linearGradient></defs>
    <path d="M0 89H343M0 47H343M0 5H343" stroke="#e2e6de" stroke-width=".8"/>
    ${labels}<g class="curve"><polygon points="0,89 ${points} 343,89" fill="url(#shade)"/><polyline points="${points}" stroke="var(--accent)" stroke-width="2.7" stroke-linejoin="round" fill="none"/>
    <circle cx="196" cy="${y(daily[28])}" r="4" fill="var(--accent)" stroke="white" stroke-width="1.5"/>
    <circle cx="343" cy="${y(end)}" r="4" fill="var(--accent)" stroke="white" stroke-width="1.5"/></g></svg>
    <span id="hoverday" hidden></span>`;
  $('plot').onpointermove=e=>{
    const b=$('plot').getBoundingClientRect(),at=Math.max(1,Math.min(49,Math.round(49*(e.clientX-b.left)/b.width)));
    const el=$('hoverday');el.hidden=false;el.textContent=tr('day',at)+' · '+comma(daily[at]);
    el.style.left=Math.max(0,Math.min(b.width-el.offsetWidth,e.clientX-b.left-55))+'px';
  };
  $('plot').onpointerleave=()=>$('hoverday').hidden=true;
}
// Marking is a temporary editing mode. Only ownership is saved or shared.
function markMode(tag){
  marking=tag;
  $('markError').textContent='';$('markRefs').value='';
  render();
  if(!tag)$('territory').focus({preventScroll:true});
  else $('markTeams').querySelector('[aria-pressed=true]')?.scrollIntoView?.({block:'nearest',inline:'nearest'});
}
function paintTerritoryTools(){
  const groups=state.territories;
  if(marking&&!groups.some(a=>a.tag===marking))marking=groups[0].tag;
  $('workspace').classList.toggle('marking',!!marking);
  $('territory').setAttribute('aria-expanded',String(!!marking));
  const total=groups.reduce((count,a)=>count+a.sites.length,0);
  $('markCount').textContent=total;
  $('markCount').hidden=!total;
  const blocked=routes().flatMap((r,t)=>r.filter(n=>P.owner(state,n.id)).map(n=>({
    tag:P.owner(state,n.id),ref:P.nodes.get(n.id).ref,team:teams[t]
  })));
  const alert=$('routeConflicts');
  alert.hidden=!!marking||!blocked.length;
  alert.textContent=tr('conflicts',blocked.length)+' · '+blocked.slice(0,3).map(b=>b.ref+' / '+b.tag).join(', ');
  alert.onclick=()=>markMode(blocked[0].tag);
  if(!marking)return;
  const index=groups.findIndex(a=>a.tag===marking),group=groups[index];
  const palette=Atlas.territoryPalette(marking,index);
  document.documentElement.style.setProperty('--mark',palette.tone);
  document.documentElement.style.setProperty('--markFill',palette.fill);
  document.documentElement.style.setProperty('--markInk',palette.ink);
  $('markTeams').innerHTML=groups.map((a,i)=>{
    const {fill,ink,tone}=Atlas.territoryPalette(a.tag,i);
    return `<button data-group="${i}" style="--inkTag:${tone};--markFill:${fill};--markInk:${ink}" aria-pressed="${a===group}"><i></i>${a.tag} <small>${a.sites.length}</small></button>`;
  }).join('');
  $('markHint').textContent=tr('tapMark',marking);
  $('markLabel').textContent=tr('addSites',marking);
  $('markSummary').textContent=tr('territoryCount',marking,group.sites.length);
  $('clearMarks').disabled=!group.sites.length;
  $('removeTag').hidden=P.isDefaultTerritory(group.tag);
  $('markList').innerHTML=group.sites.length?group.sites.map(id=>{
    const n=P.nodes.get(id),conflict=blocked.find(b=>b.ref===n.ref);
    return `<div class="markSite"><span><b>${n.ref}</b> · ${n.name} ${n.level?'L'+n.level:''}
      <span class="sub">${Atlas.coordinates(n)}</span>
      ${conflict?'<strong>'+tr('overlap',conflict.team)+'</strong>':''}</span>
      <button data-unmark="${n.id}" class="icon" aria-label="${n.ref} · ${tr('unmarkTile',marking)}">${icon('close')}</button></div>`;
  }).join(''):`<p class="empty">${tr('noMarks',marking)}</p>`;
}
function setMarks(ids,tag){
  const changes=ids.filter(id=>P.owner(state,id)!==tag);
  if(!changes.length){
    $('markError').textContent='';
    $('markRefs').value='';
    msg(tr('heldBy',tag));
    return;
  }
  const moved=changes.filter(id=>tag&&P.owner(state,id));
  const apply=()=>{
    edit(s=>P.markSites(s,tag,changes));
    $('markRefs').value='';$('markError').textContent='';
    const overlap=changes.some(id=>routes().some(r=>r.some(n=>n.id===id)));
    const label=changes.length===1?P.nodes.get(changes[0]).ref:changes.length;
    msg(tr(tag?'marked':'unmarked',marking,label)+(tag&&overlap?' · '+tr('checkOverlap'):''));
  };
  if(moved.length){
    const list=moved.map(id=>P.nodes.get(id).ref+' / '+P.owner(state,id)).join(', ');
    confirmAction(tr('moveMarks',tag),list,tr('reassign'),apply);
  }else apply();
}
$('territory').onclick=()=>markMode(state.territories[0].tag);
$('markDone').onclick=()=>markMode(null);
$('markTeams').onclick=e=>{
  const button=e.target.closest('[data-group]');
  if(button)markMode(state.territories[+button.dataset.group].tag);
};
$('markList').onclick=e=>{
  const button=e.target.closest('[data-unmark]');
  if(button)setMarks([button.dataset.unmark],null);
};
$('markForm').onsubmit=e=>{
  e.preventDefault();
  try{setMarks(P.parseSites($('markRefs').value),marking)}
  catch(err){$('markError').textContent=err.message}
};
$('newTag').onclick=()=>{
  show(tr('addTag'),`<form id="tagForm"><label>${tr('allianceTag')}<input id="tagInput" required autocomplete="off" autocapitalize="off"></label>
    <p id="tagError" role="alert">${tr('badTag')}</p><footer><button class="primary">${tr('addTag')}</button></footer></form>`);
  $('tagInput').focus();
  $('tagForm').onsubmit=e=>{
    e.preventDefault();
    const tag=$('tagInput').value.trim();
    try{edit(s=>s.territories.push({tag,sites:[]}))}
    catch(err){$('tagError').textContent=err.message;return}
    dismiss();markMode(tag);
  };
};
function resetMarks(remove){
  const action=tr(remove?'removeTag':'clearMarks');
  confirmAction(action+' · '+marking,tr('clearMarksInfo',marking),action,()=>{
    edit(s=>{
      if(remove)s.territories=s.territories.filter(a=>a.tag!==marking);
      else s.territories.find(a=>a.tag===marking).sites=[];
    });
    markMode(marking);
  });
}
$('clearMarks').onclick=()=>resetMarks(false);
$('removeTag').onclick=()=>resetMarks(true);
function render(move=false){
  $('message').hidden=true;$('tip').hidden=true;
  data=P.forecast(state);
  const t=team(), me=data[t], r=me.rank, stops=me.stops;
  paintTerritoryTools();
  document.documentElement.style.setProperty('--accent',Atlas.tones[t]);
  document.documentElement.style.setProperty('--route',Atlas.fills[t]);
  document.documentElement.style.setProperty('--routeInk',Atlas.inks[t]);
  $('west').setAttribute('aria-pressed',state.active==='west');
  const goldPlan=['central','sides'].includes(state.active);
  $('goldPlans').setAttribute('aria-pressed',goldPlan);
  $('goldPlans').textContent=tr(goldPlan?state.active+'Short':'gold');
  const archived=['westBackup','north','south'].includes(state.active);
  $('archive').setAttribute('aria-pressed',archived);
  $('archive').textContent=tr(archived?state.active+'Short':'otherPlans');
  for(let i=0;i<2;i++)$('team'+i).setAttribute('aria-pressed',i===t);
  $('undo').disabled=!historyBack.length;$('redo').disabled=!future.length;$('clear').disabled=!stops.length;
  $('hint').textContent=tr(stops.length?'selectHint':'startHint');
  $('title').textContent=tr('forecast',teams[t]);
  const score=stops.length?rank(r):'—';
  $('metrics').innerHTML=`<div class="rankline">
    <div><div class="kicker">${teamRank(r)}</div>
      <div class="number">${score}</div><div class="sub">${tr(r.partial?'among':'field',r.size)}</div></div>
    <div><div class="kicker">${tr('finalGold')}</div><div class="number" title="${comma(me.gold)}">${short(me.gold)}</div><div class="sub">${tr('hourly',comma(me.cities+me.level*120))}</div></div>
    </div>${t===1 && data[0].stops.length?`<button id="partner">C0N · ${teamRank(r)} ${rank(data[0].rank)} · ${short(data[0].gold)} ${tr('gold')} ${icon('next')}</button>`:''}`;
  if($('partner'))$('partner').onclick=()=>$('team0').click();
  plot(me);
  $('margins').innerHTML=[10,20].map(n=>{
    const target=r['top'+n], gap=me.gold-target;
    return `<div class="margin" title="${target===null?'':comma(target)+' '+tr('gold')}">${tr(r.partial?'sampleTop':'top',n)}<strong>${target===null?tr('moreRivals'):gap===0?tr('tied'):tr(gap>0?'ahead':'short',short(Math.abs(gap)))}</strong></div>`;
  }).join('');
  $('rewardLine').innerHTML=`<strong>${tierLabel(me.reward)} · ${tierText(me.reward)}</strong>
    <span class="sub">${tr('merit')} ${me.merit?rank(me.merit):'—'}${me.reward.upgraded?' · '+tr('meritBoost'):''}</span>`;
  $('counts').innerHTML=Object.entries(P.limits).map(([k,limit])=>{
    const used=P.count(own(),k),full=used===limit.held;
    return `<span class="${full?'full':''}"><b>${used}/${limit.held}</b> ${limit.plural}${full?' '+tr('full'):''}</span>`;
  }).join('');
  $('stops').innerHTML=stops.length?stops.map((n,i)=>
    `${n.swap?`<button class="stop releaseRow" data-step="${i}"><span class="badge">×</span><span>${tr('citySwap',n.swap.ref,n.ref,clock(n.start))}</span>${icon('next')}</button>`:''}
    <button class="stop${n.releasedAt?' released':''}" data-step="${i}"><span class="badge ${n.k==='C'?'square':''}">${i+1}</span>
      <span>${n.ref} · L${n.level} ${n.name.toLowerCase()}<span class="sub pinXY">${Atlas.coordinates(n)}</span>${n.parent>=0?'<span class="sub">'+tr('from',stops[n.parent].ref)+'</span>':''}
      ${P.owner(state,n.id)?'<strong class="overlap">'+tr('heldBy',P.owner(state,n.id))+'</strong>':''}</span>
      <span class="when">${n.hour>=P.days*24?tr('late'):clock(n.hour)}<span class="sub">${n.releasedAt?tr('released',n.ref):(n.wait?tr('wait',n.wait)+' · ':'')+(n.rate?tr('rate',n.rate):tr('mithril'))}</span>${n.dailyWait?'<span class="sub wait">' + tr('limitWait',n.dailyWait) + '</span>':''}</span>${icon('next')}</button>
      ${n.releases.map(r=>`<button class="stop releaseRow" data-step="${r.index}"><span class="badge">×</span><span>${tr('releasedWhen',r.ref,clock(r.hour))}</span>${icon('next')}</button>`).join('')}`).join('')
    :'<p class="empty">'+tr('empty')+'</p>';
  Atlas.paint(state,data,marking);
  if(move)frame(false);
  save();
}
function gameRules(){
  const t=team();
  const rows=Object.entries(P.limits).map(([k,limit])=>{
    const total=P.count(own(),k);
    return `<div><strong class="${total===limit.held?'full':''}">${total}/${limit.held} ${limit.plural}</strong>${tr('daily'+k,limit.daily)}</div>`;
  }).join('');
  show(tr('rulesTitle'),`<p>${teams[t]} · ${tr(state.active)} · ${tr('server')}</p>
    <div class="rulesummary">${rows}</div>
    <h3>${tr('holdTitle')}</h3>
    <p>${tr('holdHelp',P.limits.C.held,P.limits.S.held)}</p>
    <h3>${tr('abandonTitle')}</h3>
    <p>${tr('abandonRules')} ${tr('protection')} ${tr('noRecapture')}</p>
    <p>${tr('releaseKey')} <a href="https://www.lastwartutorial.com/season-7-the-ultimate-strategy-guide-for-season-7-growth-captures-and-war/" target="_blank" rel="noopener">${tr('seasonGuide')}</a></p>
    <h3>${tr('dailyTitle')}</h3>
    <p>${tr('dailyHelp')}</p>
    <h3>${tr('connectTitle')}</h3>
    <p>${tr('connectHelp')}</p>
    <p>${tr('inGame')} <a href="https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/" target="_blank" rel="noopener">${tr('seasonGuide')}</a></p>`);
}
$('rules').onclick=gameRules;
function applyRoute(route,notice){
  edit(s=>{s[s.active][s.team]=route});
  dismiss();
  $('stops').scrollTop=$('stops').scrollHeight;
  msg(notice+' · '+tr('undoSwap'));
}
function advancePanel(choice){
  if(!choice)return '';
  const {release,next,route}=choice;
  const from=P.nodes.get(route[next.parent].id);
  return `<div class="release">
    <b>${tr('continuePlan')}</b>
    <p>${tr('nextAfter',release.ref,clock(release.releasedAt),next.ref,clock(next.hour),from.ref)}</p>
    <p>${tr('abandonRules')}${next.dailyWait?' '+tr('limitWait',next.dailyWait):''}</p>
    <button class="primary" id="advance">${tr('abandonAndTake',release.ref,next.ref)}</button>
  </div>`;
}
function blocked(problem,node){
  const t=team(),me=data[t],full=problem.code==='full';
  const choices=full&&node?P.replacements(state,node.id):[];
  const advance=full&&node?P.advance(state,node.id):null;
  const label=node?teams[t]+' · '+Atlas.label(node)+' · '+tr('notAdded'):teams[t]+' · '+tr('season');
  let recovery='';
  if(choices.length){
    recovery=`<h3>${tr('swapTitle',node.ref)}</h3>
      <p>${tr('swapHelp')}</p>
      <div id="swaps">${choices.map(({index,old,after},i)=>{
        const change=after.gold-me.gold;
        return `<button class="option" data-swap="${i}">
          <span>${old.ref} → ${node.ref}<span class="sub">${tr('stop',index+1)} · L${old.level} → L${node.level}</span></span>
          <span>${rank(after.rank)}<span class="sub">${change===0?tr('noChange'):(change>0?'+':'')+comma(change)+' '+tr('dust')}</span></span>
          <span class="add">${tr('swap')}</span></button>`;
      }).join('')}</div>`;
  }else if(full&&!advance){
    recovery=node?`<p>${tr('noSwap',node.ref)}</p>`:
      '<p>'+tr('chooseSwap')+'</p>';
  }
  show(problem.title,`<div class="rulebox" role="alert"><b>${label}</b>${problem.message}<p>${problem.hint||''}</p></div>
    ${advancePanel(advance)}${recovery}
    <footer><button id="rulelink">${tr('rules')}</button><button class="primary" id="backtomap">${tr('back')}</button></footer>`);
  $('rulelink').onclick=gameRules;
  $('backtomap').onclick=dismiss;
  if(advance)$('advance').onclick=()=>applyRoute(advance.route,tr('abandonAndTake',advance.release.ref,advance.next.ref));
  if(choices.length)$('swaps').onclick=e=>{
    const b=e.target.closest('[data-swap]');
    if(!b)return;
    const {index,old}=choices[+b.dataset.swap];
    edit(s=>{s[s.active][t][index].id=node.id});
    dismiss();
    msg(old.ref+' → '+node.ref+' · '+rank(data[t].rank)+' · '+tr('undoSwap'));
  };
}
function preview(id){
  const t=team(), next=structuredClone(state);next[next.active][t].push({id,wait:0});
  const result=P.forecast(next)[t];
  return {result,increase:result.gold-data[t].gold};
}
function updateTip(id,e){
  if(!id||e.pointerType==='touch'||drag.size){$('tip').hidden=true;return}
  const box=$('tip');
  if(box.dataset.id!==id || box.hidden) {
    const n=P.nodes.get(id),index=own().findIndex(x=>x.id===id);
    const problem=P.mapIssue(state,id);
    let detail=problem?.message;
    if(problem?.code==='full')detail+=' '+tr('selectSwap');
    if(marking){
      const owner=P.owner(state,id);
      detail=(owner?tr('heldBy',owner)+' · ':'')+tr(owner===marking?'unmarkTile':'markTile',marking);
    }else if(index>=0&&problem?.code!=='marked'){
      const stop=data[team()].stops[index];
      detail=(stop.releasedAt?releaseText(stop):tr('stop',index+1)+' · '+clock(stop.hour))+' · '+tr('editHint');
    }
    else if(!detail){
      const {result,increase}=preview(id);
      const last=result.stops.at(-1);
      detail=last.hour>=P.days*24?tr('noProd',P.days):clock(last.hour)+' · +'+short(increase)+ ' '+tr('dust')+' · '+rank(result.rank);
      if(last.dailyWait)detail+=' · '+tr('limitWait',last.dailyWait);
    }
    box.dataset.id=id;
    box.innerHTML=`<b>${Atlas.label(n)}</b><span>${n.k==='C'?tr('goldRate',n.level*100):tr(n.k==='S'?'oreRate':'refPoint')}</span><em>${detail}</em>`;
  }
  box.hidden=false;
  const b=$('viewport').getBoundingClientRect();
  box.style.left=Math.max(5,Math.min(b.width-box.offsetWidth-6,e.clientX-b.left+16))+'px';
  box.style.top=Math.max(4,e.clientY-b.top+box.offsetHeight+20>b.height?e.clientY-b.top-box.offsetHeight-18:e.clientY-b.top+18)+'px';
}
function selectTile(id){
  if(marking){setMarks([id],P.owner(state,id)===marking?null:marking);return}
  const t=team(),i=own().findIndex(stop=>stop.id===id);
  if(i>=0){editStop(i);return}
  const problem=P.mapIssue(state,id);
  if(problem){blocked(problem,P.nodes.get(id));return}
  const before=data[t].gold;
  edit(s=>s[s.active][t].push({id,wait:0}));
  $('stops').scrollTop=$('stops').scrollHeight;
  const last=data[t].stops.at(-1),limit=P.limits[last.k];
  const full=P.count(own(),last.k)===limit.held;
  msg(tr('added',Atlas.label(last))+' · +'+comma(data[t].gold-before)+ ' '+tr('gold')+(full?' · '+limit.held+'/'+limit.held+' '+limit.plural+' '+tr('full'):'')+
    (last.dailyWait?' · '+tr('limitWait',last.dailyWait):''));
}
function editStop(i) {
  const t=team(),stop=data[t].stops[i],remaining=own().length-i;
  const pending=stop.k==='S'&&!stop.releasedAt?P.abandon(state,stop.id):null;
  const cancel=stop.releasedAt?P.cancelAbandon(state,stop.id):null;
  const panel=stop.releasedAt?`<div class="release">
      <b>${releaseText(stop)}</b>
      <p>${tr('protection')} ${tr('noRecapture')}</p>
      ${cancel?`<button id="cancelRelease" class="minor">${tr('cancelRelease')}</button><p id="actionNote" hidden>${tr('stopDelayNote')}</p>`:`<p>${tr('releaseLocked')}</p>`}
    </div>`:pending?`<div class="release">
      <b>${tr('abandonTitle')} · ${P.count(own(),'S')}/${P.limits.S.held} → ${P.count(pending.route,'S')}/${P.limits.S.held}</b>
      <p>${tr('releaseTime',own().length,clock(pending.release.releasedAt))} ${tr(P.held(pending.route).length?'keepStops':'lastLand')}</p>
      <button id="abandon" class="minor">${tr('abandon',stop.ref)}</button><p id="actionNote" hidden>${tr('stopDelayNote')}</p>
    </div>`:'';
  show(teams[t]+' · '+stop.ref+' · L'+stop.level+' '+stop.name,`<div class="pinActions">
      <b class="pinXY" id="pinText">#823 ${Atlas.coordinates(stop)}</b>
      <button type="button" class="minor" id="copyXY">${tr('copyXY')}</button>
    </div><p id="pinNotice" role="status">${tr('verifyXY')}</p>
    <p>${tr('progress',i+1,own().length)} · ${clock(stop.hour)} ${tr('server')} · ${stop.rate?tr('heldRate',stop.rate):tr('fortHelp')}</p>
    ${stop.dailyWait?`<div class="rulebox"><b>${tr('limitWait',stop.dailyWait)}</b>${tr('daily'+stop.k,P.limits[stop.k].daily)} · ${tr('resetAt',clock(stop.start-stop.wait))}</div>`:''}
    ${stop.opens?'<p>'+tr('opens',stop.level,clock(stop.opens))+'</p>':''}
    ${P.owner(state,stop.id)?'<div class="rulebox">'+tr('markedSite',stop.ref,P.owner(state,stop.id))+' '+tr('markHint')+'</div>':''}
    ${stop.swap?'<div class="rulebox"><b>'+tr('citySwap',stop.swap.ref,stop.ref,clock(stop.start))+'</b>'+tr('swapTiming')+'</div>':''}
    ${panel}
    <form id="stopform"><label>${tr('extra')}<input type="number" id="delay" min="0" max="1176" value="${stop.wait}" required></label>
    <p id="diff"></p>
    <footer><button class="minor danger" type="button" id="trim">${remaining===1?tr('remove'):tr('trim',remaining)}</button><button class="primary">${tr('delay')}</button></footer></form>`);
  const pin=$('pinText'),notice=$('pinNotice');
  $('copyXY').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(pin.textContent);
      notice.textContent=tr('copiedXY')+' · '+tr('verifyXY');
    }catch{
      if(pin.isConnected)window.getSelection()?.selectAllChildren(pin);
      notice.textContent=tr('selectXY');
    }
  };
  if(pending)$('abandon').onclick=()=>applyRoute(pending.route,tr('releasedWhen',stop.ref,clock(pending.release.releasedAt)));
  if(cancel)$('cancelRelease').onclick=()=>applyRoute(cancel,tr('cancelRelease')+' · '+stop.ref);
  const apply=s=>s[s.active][t][i].wait=$('delay').valueAsNumber;
  $('delay').oninput=()=>{
    const action=$('abandon')||$('cancelRelease');
    if(action){
      action.disabled=$('delay').valueAsNumber!==stop.wait;
      action.title=action.disabled?tr('stopDelayNote'):'';
      $('actionNote').hidden=!action.disabled;
    }
    if(!$('delay').validity.valid)return;
    const copy=structuredClone(state);apply(copy);const pred=P.forecast(copy)[t];
    const late=pred.stops.filter(n=>n.hour>=P.days*24).length;
    $('diff').textContent=tr('arrival',clock(pred.stops[i].hour))+' · '+comma(pred.gold)+' '+tr('finalGold')+' · '+rank(pred.rank)+
      (late?' · '+tr('lateStops',late,P.days):'');
  };
  $('delay').oninput();
  $('stopform').onsubmit=e=>{e.preventDefault();edit(apply);dismiss()};
  $('trim').onclick=()=>{edit(s=>s[s.active][t].splice(i));dismiss();msg(tr('shortened'))};
}
function compareCities(){
  const t=team(),current=data[t], choices=P.options(state);
  const title=teams[t]+' · '+tr('compare');
  if(!choices.length){
    if(P.count(own(),'C')===P.limits.C.held){blocked(P.limitIssue(t,'C'));return}
    show(title,'<p>'+tr('noCity')+'</p>');
    return;
  }
  const group=(heading,indices)=>{
    const lines=indices.map(i=>{
      const {picks,after}=choices[i],count=picks.length;
      const refs=picks.map(n=>n.ref+' (L'+n.level+')').join(' → ');
      const times=after.stops.slice(-count).map(n=>clock(n.hour)).join(' / ');
      return `<button class="option" data-option="${i}">
        <span>${refs}<span class="sub">${times}</span></span>
        <span>${rank(after.rank)}<span class="sub">${signed(after.gold-current.gold)} ${tr('dust')}</span>
          <span class="sub">${tierLabel(after.reward)} · ${tierText(after.reward)}</span></span>
        <span class="add">${tr('add')}</span></button>`;
    }).join('');
    return lines?`<h3>${heading}</h3>${lines}`:'';
  };
  const best=[1,2].map(size=>choices.findIndex(c=>c.picks.length===size)).filter(i=>i>=0);
  const rest=choices.map((c,i)=>i).filter(i=>!best.includes(i));
  show(title,`<p>${tr('day',49)} · ${teamRank(current.rank)} <b>${rank(current.rank)}</b> · ${tr('gold')} <b>${comma(current.gold)}</b></p>
    <p>${tr('comparison')}</p>
    <div id="options">${group(tr('best'),best)}${group(tr('more'),rest)}</div>`);
  $('options').onclick=e=>{
    const button=e.target.closest('[data-option]');
    if(!button)return;
    const {picks}=choices[+button.dataset.option];
    dismiss();
    edit(s=>s[s.active][t].push(...picks.map(n=>({id:n.id,wait:0}))));
    $('stops').scrollTop=$('stops').scrollHeight;
    msg(tr('added',picks.map(n=>n.ref).join(' → '))+' · '+rank(data[t].rank)+' · '+tr('undoCompare'));
  };
}
$('compare').onclick=compareCities;
// The campaign editor works on a draft. Only Update forecast commits it.
function warEditor(){
  const t=team(),saved=state.campaigns[t], me=data[t], merit=saved.merit;
  const totals=merit!==null&&typeof merit==='object';
  const noWars=P.project(me.stops,{centerDay:state.centerDay[t],offset:state.offset[t],
    actual:state.actual[t],day:state.day}).gold;
  const amount=(id,label,value,max,min=0)=>`<label>${label}<input type="number" inputmode="numeric"
    id="${id}" min="${min}" max="${max}" step="1" value="${Number.isInteger(value)?value:''}"></label>`;
  function roundRow(event,i){
    const r=saved.rounds[i],d=event.day;
    const date=new Date(Date.UTC(2026,11,20+d)).toLocaleDateString(Locale.current,{month:'short',day:'numeric',timeZone:'UTC'});
    const title=`<span class="roundDay">${tr('day',d)}<span class="sub">${date}</span></span>`;
    if(event.included)return `<div class="battleLine closed">${title}<span>${tr('included')}</span></div>`;
    const roles=['base','attack','defense','skip'].map(role=>
      `<option value="${role}" ${event.role===role?'selected':''}>${tr(role)}</option>`).join('');
    const supports=[0,1,2,3,4].map(n=>`<option ${r?.supports===n?'selected':''}>${n}</option>`).join('');
    return `<div class="battle">
      <div class="battleLine">${title}<select id="role${i}" aria-label="${tr('day',d)} · ${tr('battleRole')}">${roles}</select>
        <strong id="delta${i}"></strong></div>
      <fieldset id="battle${i}" hidden>
        <div id="targetBox${i}" class="inputs">
          ${amount('target'+i,tr('targetBalance'),r?.role==='attack'?r.target:null,1e9)}
          ${amount('share'+i,tr('lootShare'),r?.role==='attack'?r.share:100,100)}
        </div>
        <div class="inputs">
          <label>${tr('supportLoss')}<select id="supports${i}">${supports}</select></label>
          <label class="centerCheck"><input id="center${i}" type="checkbox" ${r?.center?'checked':''}>${tr('centerLost')}</label>
        </div>
        <div class="sub" id="impact${i}"></div>
      </fieldset>
    </div>`;
  }
  const table=P.tiers.map(b=>`<tr><th scope="row">${bandText(b.start,b.end)}</th>
    <td>${b.floor?'#'+bandText(b.from,b.to):'—'}</td><td>${b.floor?comma(b.floor):'—'}</td></tr>`).join('');
  show(teams[t]+' · '+tr('campaign'),`<form id="warForm" novalidate>
    <div id="warPreview" aria-live="polite"></div>
    <p class="sub">${tr('campaignScope',teams[t])}</p>
    ${me.rank.partial?'<p class="rulebox">'+tr('partialReward')+'</p>':''}
    <h3>${tr('meritTitle')}</h3>
    <div class="inputs meritInputs">
      <label>${tr('meritMethod')}<select id="meritMode"><option value="rank">${tr('enterRank')}</option>
        <option value="totals" ${totals?'selected':''}>${tr('useTotals')}</option></select></label>
      <div id="rankBox">${amount('meritPosition',tr('meritPosition'),totals?null:merit,999,1)}</div>
      <div id="totalBox">${amount('ownMerit',tr('ownMerit',teams[t]),totals?merit.total:null,1e12)}</div>
    </div>
    <div id="rivalMeritBox">
      <label>${tr('rivalMerit')}<textarea id="meritList" rows="2" placeholder="900000&#10;850000">${totals?merit.peers.join('\n'):''}</textarea></label>
      <p>${tr('meritPeers',teams[1-t])}</p>
    </div>
    <p id="meritHelp"></p>
    <details><summary>${tr('qualify')}</summary><p>${tr('tierHelp')}</p>
      <table class="tierTable"><thead><tr><th>${tr('rewardTier')}</th><th>${tr('merit')}</th><th>${tr('dustFloor')}</th></tr></thead>
      <tbody>${table}</tbody></table>
      <p><a target="_blank" rel="noopener" href="https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/">${tr('tierSource')}</a></p>
    </details>
    <h3>${tr('conquest')}</h3>
    <p>${tr('roundHelp',signed(state.net[t]))}</p>
    <details><summary>${tr('battleMath')}</summary><p>${tr('battleHelp')}</p>
      <p><a target="_blank" rel="noopener" href="https://www.lastwartutorial.com/season-7-the-ultimate-strategy-guide-for-season-7-growth-captures-and-war/">${tr('battleSource')}</a></p>
    </details>
    <div id="rounds">${me.events.map(roundRow).join('')}</div>
    <footer><button type="button" class="minor" id="cancel">${tr('cancel')}</button>
      <button class="primary" id="applyWars">${tr('update')}</button></footer>
  </form>`);
  const value=id=>$(id).valueAsNumber;
  function collect(){
    const byTotal=$('meritMode').value==='totals';
    $('rankBox').hidden=byTotal;
    $('totalBox').hidden=$('rivalMeritBox').hidden=!byTotal;
    const input=$('meritPosition');
    const merit=byTotal?{total:value('ownMerit'),peers:$('meritList').value.trim().split(/\s+/)
      .map(token=>/^\d+$/.test(token)?Number(token):NaN)}:
      input.value===''&&!input.validity.badInput?null:input.valueAsNumber;
    const rounds=me.events.map((event,i)=>{
      if(event.included)return saved.rounds[i];
      const role=$('role'+i).value, attack=role==='attack';
      $('battle'+i).hidden=!attack&&role!=='defense';
      $('targetBox'+i).hidden=!attack;
      if(role==='base')return null;
      if(role==='skip')return {role};
      const r={role,supports:+$('supports'+i).value,center:$('center'+i).checked};
      if(attack)Object.assign(r,{target:value('target'+i),share:value('share'+i)});
      return r;
    });
    return {merit,rounds};
  }
  function preview(){
    const draft=collect();
    const out=$('warPreview');
    try{
      P.checkCampaign(draft);
      const next=structuredClone(state);
      next.campaigns[t]=draft;
      const f=P.forecast(next)[t];
      const metric=(label,summary)=>`<div><span>${label}</span><strong>${summary}</strong></div>`;
      out.innerHTML=`<div class="warStats">${metric(tr('finalGold'),comma(f.gold))}${metric(tr(f.rank.partial?'sample':'dustRank'),rank(f.rank))}${metric(tierLabel(f.reward),tierText(f.reward))}</div>
        <div class="warDelta">${tr(f.events.some(e=>e.included)?'vsFuture':'vsPeace',signed(f.gold-noWars))}${f.reward.upgraded?' · '+tr('viaMerit'):''}</div>`;
      let note=tr('meritUnknown');
      if(f.merit){
        const m=f.merit,band=P.tiers.find(b=>b.from<=m.best&&m.best<=b.to);
        note=tr('merit')+' '+rank(m)+' · ';
        if(m.best!==m.worst)note+=tr('tieHelp');
        else if(!band)note+=tr('noMeritTier');
        else note+=tr(f.gold>=band.floor?'meritMet':'meritGap',bandText(band.start,band.end),comma(Math.abs(f.gold-band.floor)));
      }
      $('meritHelp').textContent=note;
      f.events.forEach((e,i)=>{
        if(e.included)return;
        const delta=$('delta'+i);
        delta.textContent=signed(e.delta);
        delta.className=e.delta<0?'loss':e.delta>0?'gain':'';
        const r=draft.rounds[i];
        if(e.role==='attack'||e.role==='defense'){
          const attack=e.role==='attack';
          $('impact'+i).textContent=tr(attack?'lootFormula':'lossFormula',comma(attack?r.target:e.before),e.pct,
            ...(attack?[r.share]:[]));
        }
      });
      $('applyWars').disabled=false;
      return draft;
    }catch(error){
      out.textContent=error.message;
      $('meritHelp').textContent='';
      me.events.forEach((e,i)=>{
        if(!e.included){$('delta'+i).textContent='—';$('impact'+i).textContent=''}
      });
      $('applyWars').disabled=true;
    }
  }
  $('cancel').onclick=dismiss;
  $('warForm').oninput=preview;
  $('warForm').onchange=preview;
  $('warForm').onsubmit=e=>{
    e.preventDefault();
    const draft=preview();
    if(!draft)return;
    edit(s=>s.campaigns[t]=draft);
    dismiss();
  };
  preview();
}
$('campaign').onclick=warEditor;
function assumptions(){
  const t=team(),result=data[t];
  const num=(id,label,value,min,max,optional=false)=>`<label>${label}<input id="${id}" type="number" value="${value??''}" min="${min}" max="${max}" placeholder="${tr('useModel')}" ${optional?'':'required'}></label>`;
  show(tr('forecastSettings'),`<form id="configure">
    <h3>${teams[t]} · ${tr('both')}</h3>
    <p>${tr('predictHelp')}</p>
    <div class="inputs">
    ${num('pace',tr('pace'),state.pace[t],1,72)}
    ${num('build',tr('centerDay'),state.centerDay[t],2,49)}
    ${num('war',tr('net'),state.net[t],-5000000,5000000)}
    ${num('adjust',tr('offset'),state.offset[t],-10000000,10000000)}
    </div>
    <p>${tr('lossHelp')}</p>
    <p>${tr('netHelp')}</p>
    <h3>${tr('compareField')}</h3>
    <label>${tr('estimate')}<select id="field"><option value="simulation">${tr('simulation')}</option><option value="custom">${tr('custom')}</option></select></label>
    <fieldset id="sim">
    <p>${tr('simHelp')}</p>
    <div class="inputs">
    ${num('paceAdj',tr('rivalPace'),state.rivalPace,-24,120)}
    ${num('bonus',tr('bonus'),state.rivalBonus??0,-100,500)}
    </div>
    <p>${tr('rivalHelp')}</p>
    <p>${result.range&&own().length?tr('range','#'+result.range.join('–#'))+' ':''}${tr('tieHelp')}</p>
    </fieldset>
    <fieldset id="manual">
    <label>${tr('otherTeams')}<textarea id="others" rows="4" placeholder="830000 56000&#10;800000 52000">${clean(state.custom)}</textarea></label>
    <p>${tr('customHelp')}</p>
    </fieldset>
    <h3>${tr('snapshot')}</h3>
    <p>${tr('snapshotHelp')}</p>
    ${num('day',tr('dayReading'),state.day,0,48)}
    <div class="inputs">${num('a0','C0N '+tr('gold'),state.actual[0],0,1e9,true)}${num('a1','9q6 '+tr('gold'),state.actual[1],0,1e9,true)}</div>
    <details><summary>${tr('sources')}</summary>
    <p>${tr('calc',P.battles.join(Locale.current==='en'?', ':'、'))}</p>
    <p>${tr('profiles',P.profiles.join(', '))}</p>
    <p>${tr('customCalc')}</p>
    <p><a target="_blank" rel="noopener" href="https://www.lastwartutorial.com/season-7-week-1/">${tr('unlockLink')}</a> · <a target="_blank" rel="noopener" href="https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/">${tr('cityLink')}</a> · <a target="_blank" rel="noopener" href="https://cpt-hedge.com/guides/season-7-alliance-center">${tr('centerLink')}</a></p>
    </details>
    <p id="problem" role="alert"></p>
    <footer><button class="minor" type="button" id="cancel">${tr('cancel')}</button><button class="primary">${tr('update')}</button></footer></form>`);
  $('field').value=state.field;
  $('field').onchange=()=>{const custom=$('field').value==='custom';$('manual').hidden=$('manual').disabled=!custom;$('sim').hidden=$('sim').disabled=custom};
  $('field').onchange();$('cancel').onclick=dismiss;
  $('configure').onsubmit=e=>{
    e.preventDefault();
    try{
      edit(s=>{
        s.pace[t]=$('pace').valueAsNumber;s.centerDay[t]=$('build').valueAsNumber;
        s.net[t]=$('war').valueAsNumber;s.offset[t]=$('adjust').valueAsNumber;
        s.day=$('day').valueAsNumber;s.actual=['a0','a1'].map(id=>$(id).value===''?null:$(id).valueAsNumber);
        s.field=$('field').value;s.custom=$('others').value;
        if(s.field==='simulation'){s.rivalPace=$('paceAdj').valueAsNumber;s.rivalBonus=$('bonus').valueAsNumber}
      });
      dismiss();
    }catch(err){$('problem').textContent=err.message}
  };
}
function download(file,content) {
  const url=URL.createObjectURL(content);
  const a=document.createElement('a');a.href=url;a.download=file;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
// Keep coordinates legible on phone screenshots without obscuring the route.
// The two columns in each lane follow the map's original stop numbers.
function pinKey(forecasts){
  const rows=Math.ceil(Math.max(...forecasts.map(f=>f.stops.length))/2);
  let markup='';
  forecasts.forEach((f,t)=>{
    const perColumn=Math.ceil(f.stops.length/2);
    f.stops.forEach((n,i)=>{
      const x=18+t*515+Math.floor(i/perColumn)*244,y=1104+24*(i%perColumn);
      const color=n.releasedAt?'#656058':Atlas.tones[t];
      const badge=n.k==='C'?'<rect x="-9" y="-9" width="18" height="18" rx="3"/>':'<circle r="10"/>';
      markup+=`<g transform="translate(${x} ${y})" fill="${color}"><g fill="${n.releasedAt?color:Atlas.fills[t]}" stroke="${color}">${badge}</g><text y="4" font-size="${i>=99?9:12}" fill="${n.releasedAt?'#fff':Atlas.inks[t]}">${i+1}</text>
        <text x="17" y="5" text-anchor="start" font-size="15">${n.ref}</text>
        <text x="62" y="5" text-anchor="start" font-size="15">${Atlas.coordinates(n)}${n.releasedAt?' ×':''}</text></g>`;
    });
  });
  return {markup,height:1190+(rows?rows*24+12:0)};
}
async function saveChart(){
  // Render only the planner's own data layers, with a dated scenario label.
  const svg=$('atlas').cloneNode(true);
  svg.querySelector('#hits').remove();
  const {markup,height}=pinKey(data);
  svg.setAttribute('viewBox','-30 -100 1060 '+height);
  svg.setAttribute('width','2120');svg.setAttribute('height',String(height*2));
  svg.insertAdjacentHTML('afterbegin',`<rect x="-30" y="-100" width="1060" height="${height}" fill="#f4e6cb"/>`);
  svg.insertAdjacentHTML('beforeend',`<text x="500" y="-59" font-size="26" fill="#16342e">${tr('mapTitle',tr(state.active))}</text>
    ${data.map((f,t)=>`<text x="${t?750:250}" y="1048" font-size="19" fill="${Atlas.tones[t]}">${tr('mapTeam',teams[t],f.stops.length,comma(f.gold))}</text>`).join('')}
    <text x="500" y="1075" font-size="14" fill="#4a554d">${tr(data.some(d=>d.stops.some(n=>n.releasedAt))?'releaseKey':'mapKey')}</text>${markup}`);
  const src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
  try{
    const image=new Image();image.src=src;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=2120;canvas.height=height*2;
    canvas.getContext('2d').drawImage(image,0,0);
    const png=await new Promise(resolve=>canvas.toBlob(resolve));
    if(!png)throw Error();
    download('823-'+state.active+'-routes.png',png);
  }catch{msg(tr('exportError'))}
  finally{URL.revokeObjectURL(src)}
}
function files(){
  show(tr('files'),`<p>${tr('storage')}</p>
    <button class="menu" id="png">${icon('map')}<span>${tr('download')}<span class="sub">${tr('imageFile',tr(state.active))}</span></span></button>
    <button class="menu" id="backup">${icon('download')}<span>${tr('backup')}<span class="sub">${tr('backupInfo')}</span></span></button>
    <button class="menu" id="load">${icon('upload')}<span>${tr('load')}<span class="sub">${tr('loadInfo')}</span></span></button>`);
  $('png').onclick=()=>{dismiss();saveChart()};
  $('backup').onclick=()=>{download('C0N-823-planner.json',new Blob([JSON.stringify({format:key,state},null,2)],{type:'application/json'}));dismiss()};
  $('load').onclick=()=>$('import').click();
}
$('import').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;e.target.value='';
  try{
    if(f.size>500000)throw Error(tr('tooLarge'));
    const obj=JSON.parse(await f.text());
    if(obj?.format!==key)throw Error(tr('wrongFile'));
    const loaded=P.loadPlan(obj.state,state);
    edit(s=>{for(const k of Object.keys(P.defaults()))s[k]=loaded[k]},true);dismiss();msg(tr('loaded'));
  }catch(err){
    const detail=err instanceof SyntaxError?tr('invalidJSON'):err.message;
    show(tr('loadError'),`<div class="rulebox"><b>${tr('unchanged')}</b>${clean(detail)}</div>
      <footer><button id="rulelink">${tr('rules')}</button><button class="primary" id="retry">${tr('retry')}</button></footer>`);
    $('rulelink').onclick=gameRules;$('retry').onclick=()=>$('import').click();
  }
};
$('guide').onclick=()=>show(tr('usingMap'),`<h3>${tr('helpTeam')}</h3>
  <p>${tr('helpIntro')}</p>
  <p>${tr('helpLegend')}</p>
  <h3>${tr('territoryTitle')}</h3>
  <p>${tr('territoryInfo')} ${tr('markFormat')}</p>
  <h3>${tr('helpRoute')}</h3>
  <p>${tr('helpEdit')}</p>
  <p>${tr('helpRules')}</p>
  <h3>${tr('helpResults')}</h3>
  <p>${tr('helpTest')}</p>
  <p>${tr('helpRank')}</p>
  <p><a href="https://wiki.lastwar.com/en/tools/s7-world-map" target="_blank" rel="noopener">${tr('official')}</a></p>`);
$('transfer').onclick=files;$('settings').onclick=assumptions;
$('stops').onclick=e=>{const b=e.target.closest('.stop');if(b)editStop(+b.dataset.step)};
$('undo').onclick=()=>rewind(true);$('redo').onclick=()=>rewind(false);
$('clear').onclick=()=>confirmAction(tr('clearTitle',teams[team()]),tr('clearNote',teams[team()],tr(state.active)),tr('clear'),()=>edit(s=>s[s.active][s.team]=[],true));
$('restore').onclick=()=>confirmAction(tr('restoreTitle',tr(state.active)),tr('restoreNote'),tr('restoreBoth'),()=>edit(s=>s[s.active]=P.preset(s.active),true));
function switchPlan(active){
  choose({active},true);
  $('stops').scrollTop=0;
}
$('west').onclick=()=>switchPlan('west');
$('goldPlans').onclick=()=>{
  const plans=['central','sides'];
  show(tr('goldPlans'),`<p>${tr('goldStart')}</p>`+plans.map(active=>{
    const pair=P.forecast({...state,active});
    return `<button class="menu goldChoice" id="${active}">${icon('map')}<span>${tr(active)}
      <span class="sub">${tr(active+'Hint')}</span>
      ${pair.map((p,t)=>`<span class="sub"><b>${teams[t]}</b> · ${tr('rate',comma(p.cities))} · ${tr('day',P.days)} ${comma(p.gold)} · ${teamRank(p.rank)} ${rank(p.rank)}</span>`).join('')}
    </span></button>`;
  }).join('')+`<p>${tr('swapTiming')}</p>`);
  for(const dir of plans)$(dir).onclick=()=>{dismiss();switchPlan(dir)};
};
$('archive').onclick=()=>{
  const earlier=['westBackup','north','south'];
  show(tr('otherPlans'),`<p>${tr('earlierPlans')}</p>`+earlier.map(dir=>
    `<button class="menu" id="${dir}">${icon('map')}${tr(dir)}</button>`).join(''));
  for(const dir of earlier)$(dir).onclick=()=>{dismiss();switchPlan(dir)};
};
for(const t of [0,1]){
  const button=$('team'+t);
  button.style.setProperty('--team',Atlas.fills[t]);
  button.style.setProperty('--teamInk',Atlas.inks[t]);
  button.onclick=()=>{choose({team:t});$('stops').scrollTop=0};
}
document.addEventListener('keydown',e=>{
  if($('modal').open)return;
  if(marking&&e.key==='Escape'){markMode(null);return}
  if(e.target.matches?.('input,select,textarea'))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();rewind(!e.shiftKey)}
  if(e.target.dataset?.id&&['Enter',' '].includes(e.key)){e.preventDefault();selectTile(e.target.dataset.id)}
});
const view=$('viewport'), scene=$('scene'), drag=new Map();
let scale=1,x=0,y=0,tapping=null,moveTimer;
function locate(smooth=false){
  const w=view.clientWidth,h=view.clientHeight;
  const clamp=(pos,size)=>Math.max(Math.min(0,size-scale*1060)-12,Math.min(Math.max(0,size-scale*1060)+12,pos));
  x=clamp(x,w);y=clamp(y,h);
  scene.classList.toggle('moving',smooth);clearTimeout(moveTimer);
  if(smooth)moveTimer=setTimeout(()=>scene.classList.remove('moving'),350);
  scene.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  $('tip').hidden=true;
}
function frame(focus){
  const w=view.clientWidth,h=view.clientHeight;
  let left=0,right=1060,top=0,bottom=1060;
  if(focus){
    const stops=data.flatMap(d=>d.stops);
    if(stops.length){
      const xx=stops.map(n=>30+Atlas.pt(n)[0]),yy=stops.map(n=>30+Atlas.pt(n)[1]);
      left=Math.min(...xx)-90;right=Math.max(...xx)+90;top=Math.min(...yy)-64;bottom=Math.max(...yy)+64;
    }
  }
  scale=Math.min(2.4,w/(right-left),h/(bottom-top));x=(w-scale*(right+left))/2;y=(h-scale*(bottom+top))/2;locate(true);
}
function magnify(factor,cx=view.clientWidth/2,cy=view.clientHeight/2){
  const next=Math.max(Math.min(view.clientWidth,view.clientHeight)/1060,Math.min(3.5,scale*factor));
  x=cx-(cx-x)*next/scale;y=cy-(cy-y)*next/scale;scale=next;locate();
}
$('fit').onclick=()=>frame(false);$('focus').onclick=()=>frame(true);
$('in').onclick=()=>magnify(1.3);$('out').onclick=()=>magnify(1/1.3);
view.addEventListener('wheel',e=>{
  if(e.target.closest('button'))return;
  e.preventDefault();
  const b=view.getBoundingClientRect();
  magnify(Math.exp(-Math.max(-160,Math.min(160,e.deltaY))*0.0022),e.clientX-b.left,e.clientY-b.top);
},{passive:false});
const distance=()=>{const [a,b]=[...drag.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
view.onpointerdown=e=>{
  if(e.target.closest('button')||e.button!==0)return;
  view.setPointerCapture(e.pointerId);
  drag.set(e.pointerId,{x:e.clientX,y:e.clientY});
  tapping=drag.size===1?{id:e.target.dataset.id,x:e.clientX,y:e.clientY}:null;
  $('tip').hidden=true;
};
view.onpointermove=e=>{
  const last=drag.get(e.pointerId);
  if(!last){updateTip(e.target.dataset.id,e);return}
  const pre=drag.size===2?distance():0;
  drag.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(tapping&&Math.hypot(e.clientX-tapping.x,e.clientY-tapping.y)<5)return;
  tapping=null;
  if(drag.size===2&&pre>0){
    const [a,b]=[...drag.values()],rect=view.getBoundingClientRect();
    magnify(distance()/pre,(a.x+b.x)/2-rect.left,(a.y+b.y)/2-rect.top);
  }else{x+=e.clientX-last.x;y+=e.clientY-last.y;locate()}
};
view.onpointerup=e=>{
  if(!drag.delete(e.pointerId))return;
  const sel=tapping;tapping=null;
  if(sel?.id&&Math.hypot(e.clientX-sel.x,e.clientY-sel.y)<6)selectTile(sel.id);
};
view.onpointercancel=e=>{drag.delete(e.pointerId);tapping=null};
view.onpointerleave=()=>$('tip').hidden=true;
Locale.mount(()=>{
  const host=window.frameElement;
  if(host?.dataset.plannerLanguage){
    host.dataset.plannerLanguage=Locale.current;
    host.dispatchEvent(new Event('planner-language'));
  }
  render();
});
Atlas.initialize();
render(true);
new ResizeObserver(()=>frame(false)).observe(view);

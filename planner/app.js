'use strict';
const $=id=>document.getElementById(id);
const paths={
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
const comma=n=>n.toLocaleString('en-US');
const short=n=>Math.abs(n)>=1e6?(n/1e6).toFixed(2)+'M':Math.abs(n)>=1000?+(n/1000).toFixed(1)+'k':String(n);
const rank=r=>r.best===r.worst?'#'+r.best:'#'+r.best+'–'+r.worst;
const clock=h=>'D'+(Math.floor(h/24)+1)+' · '+String(h%24).padStart(2,'0')+':00';
const clean=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let state=P.defaults(), data, notice, canSave=true;
try{const stored=localStorage.getItem(key);if(stored)state=P.validate(JSON.parse(stored))}
catch{canSave=false}
const team=()=>state.team, routes=()=>state[state.active], own=()=>routes()[team()];
function save(){
  try{if(!canSave)throw Error();localStorage.setItem(key,JSON.stringify(state));$('saved').innerHTML=icon('check')+'Saved locally'}
  catch{$('saved').textContent='Session only';$('saved').title='Use Plan files to keep your work.'}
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
  show(title,`<p>${note}</p><footer><button class="minor" id="cancel">Cancel</button><button id="confirm" class="primary">${action}</button></footer>`);
  $('cancel').onclick=dismiss;$('confirm').onclick=()=>{dismiss();fn()};
}
function plot(result){
  const {daily}=result, end=daily.at(-1), top=Math.max(1,...daily);
  const y=v=>89-84*v/top;
  const points=daily.map((v,d)=>(d*7)+','+y(v)).join(' ');
  const labels=[1,2,3,4,5,6,7].map(w=>
    `<path d="M${w*49} 2v88" stroke="#dde3dd" stroke-dasharray="3 3"/><text x="${w*49}" y="106" text-anchor="end" font-size="11" fill="#74837e">W${w}</text>`).join('');
  $('plot').innerHTML=`<div class="sub"><span>Gold Dust growth</span><b>Day 28 &nbsp; ${short(daily[28])}</b></div>
    <svg viewBox="0 0 345 110" role="img" aria-label="Gold Dust over seven weeks. Week four ${comma(daily[28])}, finish ${comma(end)}" preserveAspectRatio="none">
    <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".24"/><stop offset="100%" stop-color="var(--accent)" stop-opacity=".02"/></linearGradient></defs>
    <path d="M0 89H343M0 47H343M0 5H343" stroke="#e2e6de" stroke-width=".8"/>
    ${labels}<g class="curve"><polygon points="0,89 ${points} 343,89" fill="url(#shade)"/><polyline points="${points}" stroke="var(--accent)" stroke-width="2.7" stroke-linejoin="round" fill="none"/>
    <circle cx="196" cy="${y(daily[28])}" r="4" fill="var(--accent)" stroke="white" stroke-width="1.5"/>
    <circle cx="343" cy="${y(end)}" r="4" fill="var(--accent)" stroke="white" stroke-width="1.5"/></g></svg>
    <span id="hoverday" hidden></span>`;
  $('plot').onpointermove=e=>{
    const b=$('plot').getBoundingClientRect(),at=Math.max(1,Math.min(49,Math.round(49*(e.clientX-b.left)/b.width)));
    const el=$('hoverday');el.hidden=false;el.textContent='Day '+at+' · '+comma(daily[at]);
    el.style.left=Math.max(0,Math.min(b.width-el.offsetWidth,e.clientX-b.left-55))+'px';
  };
  $('plot').onpointerleave=()=>$('hoverday').hidden=true;
}
function render(move=false){
  $('message').hidden=true;$('tip').hidden=true;
  data=P.forecast(state);
  const t=team(), me=data[t], r=me.rank, stops=me.stops;
  document.documentElement.style.setProperty('--accent',Atlas.tones[t]);
  for (const dir of ['north','south'])$(dir).setAttribute('aria-pressed',state.active===dir);
  for(let i=0;i<2;i++)$('team'+i).setAttribute('aria-pressed',i===t);
  $('undo').disabled=!historyBack.length;$('redo').disabled=!future.length;$('clear').disabled=!stops.length;
  $('hint').textContent=stops.length?'Select a tile to add or edit a stop.':'Start on a level 1 stronghold.';
  $('title').textContent=teams[t]+' forecast';
  const score=stops.length?rank(r):'—';
  $('metrics').innerHTML=`<div class="rankline">
    <div><div class="kicker">${r.partial?'Sample rank':'Simulated rank'}</div>
      <div class="number">${score}</div><div class="sub">${r.partial?'Among '+r.size+' entries':'Field of '+r.size+' · Day 49'}</div></div>
    <div><div class="kicker">Final Gold Dust</div><div class="number" title="${comma(me.gold)}">${short(me.gold)}</div><div class="sub">${comma(me.cities+me.level*120)} per hour at finish</div></div>
    </div>${t===1 && data[0].stops.length?`<button id="partner">C0N · ${r.partial?'Sample':'Simulated'} ${rank(data[0].rank)} · ${short(data[0].gold)} Gold Dust ${icon('next')}</button>`:''}`;
  if($('partner'))$('partner').onclick=()=>$('team0').click();
  plot(me);
  $('margins').innerHTML=[10,20].map(n=>{
    const target=r['top'+n], gap=me.gold-target;
    return `<div class="margin" title="${target===null?'':comma(target)+' Gold Dust'}">Top ${n} ${r.partial?'in sample':''}<strong>${target===null?'More rivals needed':gap===0?'Tied at cutoff':short(Math.abs(gap))+(gap>0?' ahead':' short')}</strong></div>`;
  }).join('');
  $('counts').innerHTML=Object.entries(P.limits).map(([k,limit])=>{
    const used=P.count(own(),k),full=used===limit.held;
    return `<span class="${full?'full':''}"><b>${used}/${limit.held}</b> ${limit.plural}${full?' full':''}</span>`;
  }).join('');
  $('stops').innerHTML=stops.length?stops.map((n,i)=>
    `<button class="stop" data-step="${i}"><span class="badge ${n.k==='C'?'square':''}">${i+1}</span>
      <span>L${n.level} ${n.name.toLowerCase()}<span class="sub">${n.ref} ${n.parent>=0?' · From '+stops[n.parent].ref:''}</span></span>
      <span class="when">${n.hour>=P.days*24?'Past deadline':clock(n.hour)}<span class="sub">${n.wait?'+'+n.wait+'h wait · ':''}${n.rate?'+'+n.rate+' dust/h':'Mithril'}</span>${n.dailyWait?'<span class="sub wait">Daily limit · +'+n.dailyWait+'h</span>':''}</span>${icon('next')}</button>`).join('')
    :'<p class="empty">Select a stronghold on the outer edge to begin.</p>';
  Atlas.paint(state,data);
  if(move)frame(false);
  save();
}
function gameRules(){
  const t=team();
  const rows=Object.entries(P.limits).map(([k,limit])=>{
    const total=P.count(own(),k);
    return `<div><strong class="${total===limit.held?'full':''}">${total}/${limit.held} ${limit.plural}</strong>${limit.daily} ${limit.action} per server day</div>`;
  }).join('');
  show('Season 7 game rules',`<p>${teams[t]} · ${state.active==='north'?'North opening':'South backup'} · Server time</p>
    <div class="rulesummary">${rows}</div>
    <h3>Holding territory</h3>
    <p>Each alliance can hold up to ${P.limits.C.held} cities and ${P.limits.S.held} Digging Strongholds at once. The limits are separate. When one fills up, select another tile of that kind to see possible swaps.</p>
    <h3>Daily limits</h3>
    <p>Only daily limits reset at 00:00 server time. The planner moves an extra attempt to the next reset and marks the wait in Capture order. It assumes each declaration succeeds.</p>
    <h3>Starting and connecting</h3>
    <p>Start at a level 1 Digging Stronghold on the edge and expand from your own territory. Each tile can belong to only one alliance. Temples and other landmarks are shown for reference.</p>
    <p>Check <b>Alliance → Alliance City</b> in game for actual holdings and remaining attempts. <a href="https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/" target="_blank" rel="noopener">Season 7 guide</a></p>`);
}
$('rules').onclick=gameRules;
function blocked(problem,node){
  const t=team(),me=data[t],full=problem.code==='full';
  const choices=full&&node?P.replacements(state,node.id):[];
  const label=node?teams[t]+' · '+Atlas.label(node)+' · Not added':teams[t]+' · Season 7';
  let recovery='';
  if(choices.length){
    recovery=`<h3>Swap a planned stop for ${node.ref}</h3>
      <p>These swaps keep your route connected and preserve extra waits. Select one to apply it. You can undo the change.</p>
      <div id="swaps">${choices.map(({index,old,after},i)=>{
        const change=after.gold-me.gold;
        return `<button class="option" data-swap="${i}">
          <span>${old.ref} → ${node.ref}<span class="sub">Stop ${index+1} · L${old.level} → L${node.level}</span></span>
          <span>${rank(after.rank)}<span class="sub">${change===0?'No dust change':(change>0?'+':'')+comma(change)+' dust'}</span></span>
          <span class="add">Swap</span></button>`;
      }).join('')}</div>`;
  }else if(full){
    recovery=node?`<p>No single swap keeps every stop connected and on time. Select a numbered stop to shorten the route, then try ${node.ref} again.</p>`:
      '<p>Select an unplanned city on the map to see possible swaps, or shorten the route by editing a numbered stop.</p>';
  }
  show(problem.title,`<div class="rulebox" role="alert"><b>${label}</b>${problem.message}<p>${problem.hint||''}</p></div>
    ${recovery}
    <footer><button id="rulelink">Game rules</button><button class="primary" id="backtomap">Back to map</button></footer>`);
  $('rulelink').onclick=gameRules;
  $('backtomap').onclick=dismiss;
  if(choices.length)$('swaps').onclick=e=>{
    const b=e.target.closest('[data-swap]');
    if(!b)return;
    const {index,old}=choices[+b.dataset.swap];
    edit(s=>{s[s.active][t][index].id=node.id});
    dismiss();
    msg(old.ref+' → '+node.ref+' · '+rank(data[t].rank)+' · Undo to restore');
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
    const problem=P.issue(routes(),team(),id);
    let detail=problem?.message;
    if(problem?.code==='full')detail+=' Select to check swaps.';
    if(index>=0)detail='Stop '+(index+1)+' · '+clock(data[team()].stops[index].hour)+' · Select to edit';
    else if(!detail){
      const {result,increase}=preview(id);
      const last=result.stops.at(-1);
      detail=last.hour>=P.days*24?'After day '+P.days+' · No production':clock(last.hour)+' · +'+short(increase)+' dust · '+rank(result.rank);
      if(last.dailyWait)detail+=' · Daily limit adds '+last.dailyWait+'h';
    }
    box.dataset.id=id;
    box.innerHTML=`<b>${Atlas.label(n)}</b><span>${n.k==='C'?n.level*100+' Gold Dust / h':n.k==='S'?'Mithril production':'Reference landmark'}</span><em>${detail}</em>`;
  }
  box.hidden=false;
  const b=$('viewport').getBoundingClientRect();
  box.style.left=Math.max(5,Math.min(b.width-box.offsetWidth-6,e.clientX-b.left+16))+'px';
  box.style.top=Math.max(4,e.clientY-b.top+box.offsetHeight+20>b.height?e.clientY-b.top-box.offsetHeight-18:e.clientY-b.top+18)+'px';
}
function selectTile(id){
  const t=team(),i=own().findIndex(stop=>stop.id===id);
  if(i>=0){editStop(i);return}
  const problem=P.issue(routes(),t,id);
  if(problem){blocked(problem,P.nodes.get(id));return}
  const before=data[t].gold;
  edit(s=>s[s.active][t].push({id,wait:0}));
  $('stops').scrollTop=$('stops').scrollHeight;
  const last=data[t].stops.at(-1),limit=P.limits[last.k];
  const full=P.count(own(),last.k)===limit.held;
  msg(Atlas.label(last)+' added · +'+comma(data[t].gold-before)+' Gold Dust'+(full?' · '+limit.held+'/'+limit.held+' '+limit.plural+' full':'')+
    (last.dailyWait?' · Daily limit adds '+last.dailyWait+'h':''));
}
function editStop(i) {
  const t=team(),stop=data[t].stops[i],remaining=own().length-i;
  show(teams[t]+' · '+Atlas.label(stop),`<p>Stop ${i+1} of ${own().length} · ${clock(stop.hour)} server time. ${stop.rate?stop.rate+' Gold Dust per hour while held.':'This stronghold provides Mithril and a territory link.'}</p>
    ${stop.dailyWait?`<div class="rulebox"><b>Daily limit · ${stop.dailyWait}h wait</b>Each alliance gets ${P.limits[stop.k].daily} ${P.limits[stop.k].action} per server day. This attempt waits for reset at ${clock(stop.start-stop.wait)}.</div>`:''}
    ${stop.opens?'<p>Level '+stop.level+' cities open on '+clock(stop.opens)+' server time.</p>':''}
    <form id="stopform"><label>Extra wait before capture, hours<input type="number" id="delay" min="0" max="1176" value="${stop.wait}" required></label>
    <p id="diff"></p>
    <footer><button class="minor danger" type="button" id="trim">${remaining===1?'Remove stop':'Remove last '+remaining+' stops'}</button><button class="primary">Apply delay</button></footer></form>`);
  const apply=s=>s[s.active][t][i].wait=$('delay').valueAsNumber;
  $('delay').oninput=()=>{
    if(!$('delay').validity.valid)return;
    const copy=structuredClone(state);apply(copy);const pred=P.forecast(copy)[t];
    const late=pred.stops.filter(n=>n.hour>=P.days*24).length;
    $('diff').textContent='New arrival '+clock(pred.stops[i].hour)+' · '+comma(pred.gold)+' final Gold Dust · '+rank(pred.rank)+
      (late?' · '+late+' stop'+(late===1?' falls':'s fall')+' after day '+P.days+' and will earn no dust.':'');
  };
  $('delay').oninput();
  $('stopform').onsubmit=e=>{e.preventDefault();edit(apply);dismiss()};
  $('trim').onclick=()=>{edit(s=>s[s.active][t].splice(i));dismiss();msg('Route shortened. Choose the next connected tile.')};
}
function compareCities(){
  const t=team(),current=data[t], choices=P.options(state);
  const title=teams[t]+' · Compare cities';
  if(!choices.length){
    if(P.count(own(),'C')===P.limits.C.held){blocked(P.limitIssue(t,'C'));return}
    show(title,'<p>No connected city can be added before day 49 ends. Try another stronghold or shorten the current route.</p>');
    return;
  }
  const group=(heading,indices)=>{
    const lines=indices.map(i=>{
      const {picks,after}=choices[i],count=picks.length;
      const refs=picks.map(n=>n.ref+' (L'+n.level+')').join(' → ');
      const times=after.stops.slice(-count).map(n=>clock(n.hour)).join(' / ');
      return `<button class="option" data-option="${i}">
        <span>${refs}<span class="sub">${times}</span></span>
        <span>${rank(after.rank)}<span class="sub">+${comma(after.gold-current.gold)} dust</span></span>
        <span class="add">Add</span></button>`;
    }).join('');
    return lines?`<h3>${heading}</h3>${lines}`:'';
  };
  const best=[1,2].map(size=>choices.findIndex(c=>c.picks.length===size)).filter(i=>i>=0);
  const rest=choices.map((c,i)=>i).filter(i=>!best.includes(i));
  show(title,`<p>Current ${current.rank.partial?'sample':'simulated'} rank <b>${rank(current.rank)}</b> with <b>${comma(current.gold)}</b> Gold Dust on day 49.</p>
    <p>These cities touch your planned territory. Each option adds stops at the end of your route and assumes you hold them through day 49. Confirm availability with 823.</p>
    <div id="options">${group('Highest gain for one or two cities',best)}${group('More options',rest)}</div>`);
  $('options').onclick=e=>{
    const button=e.target.closest('[data-option]');
    if(!button)return;
    const {picks}=choices[+button.dataset.option];
    dismiss();
    edit(s=>s[s.active][t].push(...picks.map(n=>({id:n.id,wait:0}))));
    $('stops').scrollTop=$('stops').scrollHeight;
    msg(picks.map(n=>n.ref).join(' → ')+' added · '+rank(data[t].rank)+' · Undo to compare again');
  };
}
$('compare').onclick=compareCities;
function assumptions(){
  const t=team(),result=data[t];
  const num=(id,label,value,min,max,optional=false)=>`<label>${label}<input id="${id}" type="number" value="${value??''}" min="${min}" max="${max}" placeholder="Use model" ${optional?'':'required'}></label>`;
  show('Forecast assumptions',`<form id="configure">
    <h3>${teams[t]} · Both plans</h3>
    <p>Assume each planned city is held through day 49. Extra delays can be set on individual stops.</p>
    <div class="inputs">
    ${num('pace','Hours per capture',state.pace[t],1,72)}
    ${num('build','Center ready on day',state.centerDay[t],2,49)}
    ${num('war','Net dust per war round',state.net[t],-5000000,5000000)}
    ${num('adjust','Final dust adjustment',state.offset[t],-10000000,10000000)}
    </div>
    <p>Use negative amounts for losses. A final adjustment applies once, after production.</p>
    <h3>Comparison field</h3>
    <label>Rank estimate<select id="field"><option value="simulation">Simulated alliances</option><option value="custom">My rival readings</option></select></label>
    <fieldset id="sim">
    <p>Eight hypothetical warzones with 14 alliances each, including C0N and 9q6. There is no live leaderboard feed.</p>
    <div class="inputs">
    ${num('paceAdj','Rival capture delay, hours',state.rivalPace,-24,120)}
    ${num('bonus','Rival final dust change, %',state.rivalBonus??0,-100,500)}
    </div>
    <p>Try −12 hours for faster rivals or +5% for stronger finishes. Both settings affect only simulated opponents.</p>
    <p>${result.range&&own().length?'Current sensitivity range #'+result.range.join('–#')+' if rivals capture 24 hours earlier or later. ':''}A tie shows the full range of possible places.</p>
    </fieldset>
    <fieldset id="manual">
    <label>Other alliances, one per line<textarea id="others" rows="4" placeholder="830000 56000&#10;800000 52000">${clean(state.custom)}</textarea></label>
    <p>Enter Gold Dust and expected daily gain separated by a space. Use whole numbers without thousands separators. Exclude C0N and 9q6. Rank covers this sample only.</p>
    </fieldset>
    <h3>Optional leaderboard snapshot</h3>
    <p>Enter the same completed server day for all readings. Zero means preseason. Blank balances use the model. Earlier route changes will affect future production, while recorded dust stays fixed.</p>
    ${num('day','Day of readings (0–48)',state.day,0,48)}
    <div class="inputs">${num('a0','C0N Gold Dust',state.actual[0],0,1e9,true)}${num('a1','9q6 Gold Dust',state.actual[1],0,1e9,true)}</div>
    <details><summary>Calculation and sources</summary>
    <p>The planner simulates hourly production from Dec 21, 2026 to the end of Feb 7, 2027. Cities open at server noon on days 3, 6, 10, 13, 17 and 20 and add 100 dust per level each hour. The Center produces 120 per level each hour from its ready date. Its level follows the modeled balance. Eight net changes apply on days ${P.battles.join(', ')} at 13:00.</p>
    <p>Simulation uses 14 city portfolios per zone, each digit a city level. ${P.profiles.join(', ')}. C0N and 9q6 replace two portfolios in 823. The remaining simulated alliances in 823 can only use cities left over at each level. These illustrative portfolios have staggered acquisition times and omit combat strength, loss of territory and diplomacy.</p>
    <p>In a custom field each rival finishes with its current dust plus the daily change times the remaining days, floored at zero. The other planned alliance is included. Your home rank does not determine this estimate.</p>
    <p><a target="_blank" rel="noopener" href="https://www.lastwartutorial.com/season-7-week-1/">Unlock schedule</a> · <a target="_blank" rel="noopener" href="https://www.lastwartutorial.com/season-7-return-to-the-golden-realm/">City rates</a> · <a target="_blank" rel="noopener" href="https://cpt-hedge.com/guides/season-7-alliance-center">Center rates</a></p>
    </details>
    <p id="problem" role="alert"></p>
    <footer><button class="minor" type="button" id="cancel">Cancel</button><button class="primary">Update forecast</button></footer></form>`);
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
async function saveChart(){
  // Render only the planner's own data layers, with a dated scenario label.
  const svg=$('atlas').cloneNode(true);
  svg.querySelector('#hits').remove();
  svg.setAttribute('viewBox','-30 -100 1060 1190');
  svg.setAttribute('width','2120');svg.setAttribute('height','2380');
  svg.insertAdjacentHTML('afterbegin','<rect x="-30" y="-100" width="1060" height="1190" fill="#f4e6cb"/>');
  svg.insertAdjacentHTML('beforeend',`<text x="500" y="-59" font-size="26" fill="#16342e">Warzone 823 · ${state.active==='north'?'North opening':'South backup'} · Season 7 proposal</text>
    ${data.map((f,t)=>`<text x="${t?750:250}" y="1048" font-size="19" fill="${Atlas.tones[t]}">${teams[t]} · ${f.stops.length} stops · ${comma(f.gold)} projected dust</text>`).join('')}
    <text x="500" y="1075" font-size="14" fill="#4a554d">Follow the numbered stops. Circles are strongholds. Squares are cities. Confirm territory in game.</text>`);
  const src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
  try{
    const image=new Image();image.src=src;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=2120;canvas.height=2380;
    canvas.getContext('2d').drawImage(image,0,0);
    const png=await new Promise(resolve=>canvas.toBlob(resolve));
    if(!png)throw Error();
    download('823-'+state.active+'-routes.png',png);
  }catch{msg('Map export failed. Save the plan file instead.')}
  finally{URL.revokeObjectURL(src)}
}
function files(){
  show('Plan files',`<p>Changes stay in this browser when local storage is available.</p>
    <button class="menu" id="png">${icon('map')}<span>Download route map<span class="sub">Full PNG of both alliances on the ${state.active} plan</span></span></button>
    <button class="menu" id="backup">${icon('download')}<span>Save editable plan<span class="sub">Both routes, timing and forecast settings in JSON</span></span></button>
    <button class="menu" id="load">${icon('upload')}<span>Open saved plan<span class="sub">Restore a JSON file saved by this app</span></span></button>`);
  $('png').onclick=()=>{dismiss();saveChart()};
  $('backup').onclick=()=>{download('C0N-823-planner.json',new Blob([JSON.stringify({format:key,state},null,2)],{type:'application/json'}));dismiss()};
  $('load').onclick=()=>$('import').click();
}
$('import').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;e.target.value='';
  try{
    if(f.size>500000)throw Error('The plan exceeds the 500 KB file limit.');
    const obj=JSON.parse(await f.text());
    if(obj?.format!==key)throw Error('Choose a JSON file exported with Plan files → Save editable plan.');
    P.validate(obj.state);
    edit(s=>{for(const k of Object.keys(P.defaults()))s[k]=obj.state[k]},true);dismiss();msg('Plan restored. Use Undo to go back.');
  }catch(err){
    const detail=err instanceof SyntaxError?'This file contains invalid JSON. Export a fresh copy from Plan files.':err.message;
    show('Could not open plan',`<div class="rulebox"><b>Your current plan is unchanged.</b>${clean(detail)}</div>
      <footer><button id="rulelink">Game rules</button><button class="primary" id="retry">Choose another file</button></footer>`);
    $('rulelink').onclick=gameRules;$('retry').onclick=()=>$('import').click();
  }
};
$('guide').onclick=()=>show('Using the map',`<h3>Plan one alliance at a time</h3>
  <p>C0N is teal and 9q6 is pink. Select either name to change its route. Day 1 is Dec 21, 2026. Select a highlighted tile to add it. Hover for a forecast before adding.</p>
  <p>Numbers on planned tiles show capture order. Circles are strongholds and squares are cities. On unplanned tiles the small numbers show building levels. Letters and numbers along the edges are local grid references.</p>
  <h3>Try a different route</h3>
  <p>Select a stop to delay it or remove it and everything after it. You can branch from earlier territory. Use Clear route for a fresh start. Undo and redo also work with keyboard shortcuts.</p>
  <p>Open <b>Game rules</b> under Capture order for each alliance’s holding and daily limits. Times use the server clock. If a category is full, select another tile of the same kind to preview swaps.</p>
  <h3>Compare the outcomes</h3>
  <p>The default paths are symmetric. Try adding J12 and J8 to the original C0N north plan to test two additional cities. Check the live map before committing.</p>
  <p>Rank is a scenario, and equal production can give equal ranks. Open Assumptions for the simulated field or enter rival scores. Use Plan files to export the map.</p>
  <p><a href="https://wiki.lastwar.com/en/tools/s7-world-map" target="_blank" rel="noopener">Official map data</a></p>`);
$('transfer').onclick=files;$('settings').onclick=assumptions;
$('stops').onclick=e=>{const b=e.target.closest('.stop');if(b)editStop(+b.dataset.step)};
$('undo').onclick=()=>rewind(true);$('redo').onclick=()=>rewind(false);
$('clear').onclick=()=>confirmAction('Clear '+teams[team()]+' route?','This removes its capture order on the '+state.active+' plan. The other alliance keeps its route.','Clear route',()=>edit(s=>s[s.active][s.team]=[],true));
$('restore').onclick=()=>confirmAction('Restore '+state.active+' routes?','Restore the original capture order for both alliances on this plan. Forecast assumptions stay the same.','Restore both',()=>edit(s=>s[s.active]=P.preset(s.active),true));
for(const dir of ['north','south'])$(dir).onclick=()=>{choose({active:dir},true);$('stops').scrollTop=0};
for(const t of [0,1])$('team'+t).onclick=()=>{choose({team:t});$('stops').scrollTop=0};
document.addEventListener('keydown',e=>{
  if($('modal').open)return;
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
Atlas.initialize();
render(true);
new ResizeObserver(()=>frame(false)).observe(view);

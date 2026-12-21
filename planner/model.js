/* All times are elapsed server hours since the start of 21 Dec 2026. */
const Planner = (function (geo,tr) {
  const teams = ['C0N', '9q6'];
  const goldPlans = ['central','sides'];
  const plans = [...Object.keys(geo.sets),...goldPlans];
  const days = 49;
  // Season 7 > Alliance City. Each alliance has two independent quotas.
  const limits = {
    C:{held:8, daily:2, get plural(){return tr('cities')}},
    S:{held:8, daily:2, get plural(){return tr('strongholds')}}
  };
  const unlock = [0, 3, 6, 10, 13, 17, 20];
  const center = [0,15,45,90,150,225,315,425,555,705,905,1115,1335,1565,1805,2055,2315,2585,2865,3165].map(n => n * 1000);
  const battles = [24,27,31,34,38,41,45,48];
  const battleHours=new Map(battles.map((d,i)=>[(d-1)*24+13,i]));
  // Season VII > Settlement > Alliance. Each row is a Gold Dust position
  // band, optionally unlocked by a separate Total War Merit band and floor.
  const tiers=[
    {start:1,end:1},
    {start:2,end:3,from:1,to:1,floor:2400000},
    {start:4,end:10,from:2,to:3,floor:1200000},
    {start:11,end:20,from:4,to:10,floor:600000},
    {start:21,end:50,from:11,to:20,floor:500000},
    {start:51,end:80,from:21,to:50,floor:400000},
    {start:81,end:120,from:51,to:80,floor:300000},
    {start:121,end:999}
  ];
  const bounded=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
  const nodes = new Map();

  // The source numbers columns right to left in units of half a site.
  geo.rows.forEach((row,y) => row.split(' ').forEach((code,i) => {
    const x = i*2 + y%2, id = (y*2)+'-'+(48-x*2);
    const k = code[0], level = +code[1];
    // Keep the diagram grid (x,y) separate from the in-game tile coordinates.
    const ref=String.fromCharCode(65+x)+(y+1);
    const [gameX,gameY]=geo.tileOverrides[ref]??[geo.tileAxis[x],geo.tileAxis[24-y]];
    nodes.set(id,{id,x,y,k,level,ref,gameX,gameY,
      get name(){return tr(k==='T'?'T'+level:k)}});
  }));

  const ids=new Map([...nodes.values()].map(n=>[n.ref,n.id]));
  // One ownership overlay for the warzone, independent of all proposed routes.
  // An officer can record a conflict without destroying a saved route.
  const territoryTags=['r3d','neti','sfeo','oth','ig3m'];
  const isDefaultTerritory=tag=>territoryTags.includes(tag.toLowerCase());
  const territoryDefaults=()=>territoryTags.map(tag=>({tag,sites:[]}));
  function validateTerritories(list){
    if(!Array.isArray(list)||!list.length)throw Error(tr('badTerritory'));
    const names=new Set(teams.map(tag=>tag.toLowerCase())),sites=new Set();
    for(const a of list){
      if(typeof a?.tag!=='string'||!/^([\p{L}\p{N}_-]{1,8})$/u.test(a.tag))throw Error(tr('badTag'));
      if(names.has(a.tag.toLowerCase()))throw Error(tr('tagTaken'));
      names.add(a.tag.toLowerCase());
      if(!Array.isArray(a.sites))throw Error(tr('badTerritory'));
      for(const id of a.sites){
        if(!nodes.has(id)||sites.has(id))throw Error(tr('badTerritory'));
        sites.add(id);
      }
    }
  }
  const owner=(s,id)=>s.territories.find(a=>a.sites.includes(id))?.tag;
  function markSites(s,tag,sites){
    const selected=new Set(sites);
    if((tag!==null&&!s.territories.some(a=>a.tag===tag))||sites.some(id=>!nodes.has(id)))throw Error(tr('badTerritory'));
    for(const a of s.territories){
      a.sites=a.sites.filter(id=>!selected.has(id));
      if(a.tag===tag)a.sites.push(...selected);
    }
  }
  function parseSites(value){
    // Accept planner grid labels or one copied Warzone 823 coordinate pair.
    const pair=value.trim().match(/^(?:#823\s*)?X\s*:?\s*(\d{1,3})[\s,]+Y\s*:?\s*(\d{1,3})$/i);
    if(pair){
      const n=[...nodes.values()].find(n=>n.gameX===+pair[1]&&n.gameY===+pair[2]);
      if(n)return [n.id];
      throw Error(tr('badSite'));
    }
    const sites=[...new Set(value.toUpperCase().split(/[\s,，、]+/).filter(Boolean).map(ref=>ids.get(ref)))];
    if(!sites.length||sites.includes(undefined))throw Error(tr('badSite'));
    return sites;
  }
  function mapIssue(s,id){
    const tag=owner(s,id);
    if(tag)return {code:'marked',title:tr('heldBy',tag),message:tr('markedSite',nodes.get(id).ref,tag),hint:tr('markHint')};
    return issue(s[s.active],s.team,id);
  }
  function preset(name) {
    if(goldPlans.includes(name)){
      const schedule=geo.goldOpening.concat(geo[name]);
      return teams.map((_,t)=>schedule.filter(row=>row[t+2]).map(row=>{
        const stop={id:ids.get(row[t+2]),wait:0,target:(row[0]-1)*24+row[1]};
        if(row[t+4])stop.drop=ids.get(row[t+4]);
        return stop;
      }));
    }
    return geo.sets[name].map(list => list.map(id=>({id,wait:0})));
  }
  function campaign(){
    return {merit:null,rounds:battles.map(()=>null)};
  }
  function defaults() {
    return {
      ...Object.fromEntries(plans.map(dir=>[dir,preset(dir)])), active:'west', team:0,
      pace:[6,6], net:[0,0], centerDay:[2,2], offset:[0,0],
      campaigns:teams.map(campaign),territories:territoryDefaults(),
      field:'simulation', rivalPace:0, rivalBonus:0, custom:'', day:0, actual:[null,null]
    };
  }
  // Upgrade previous two-plan browser saves once. Opening an older file
  // explicitly should show its selected route and keep any edited west plans.
  function loadPlan(saved,current) {
    if(saved && !Object.hasOwn(saved,'west') && !Object.hasOwn(saved,'westBackup') &&
        ['north','south'].includes(saved.active)){
      saved={...saved,west:current?.west??preset('west'),westBackup:current?.westBackup??preset('westBackup'),
        active:current?saved.active:'west'};
    }
    if(saved && !Object.hasOwn(saved,'campaigns')){
      saved={...saved,campaigns:current?.campaigns??teams.map(campaign)};
    }
    if(saved && goldPlans.every(dir=>!Object.hasOwn(saved,dir))){
      saved={...saved,central:current?.central??preset('central'),sides:current?.sides??preset('sides')};
      // Migrate the exact old default only in browser storage, never an
      // explicitly imported route or a lane with custom edits.
      const lane=saved.west?.[1], standard=preset('west')[1];
      if(!current && Array.isArray(saved.west) && Array.isArray(lane) && lane.length===standard.length &&
          lane.every((n,i)=>n?.id===(i?standard[i].id:ids.get('A11')) && n.wait===0 &&
            !n.abandon && n.target===undefined && n.drop===undefined)){
        saved.west=[saved.west[0],standard];
      }
    }
    if(saved&&!Object.hasOwn(saved,'territories')){
      saved={...saved,territories:current?.territories??territoryDefaults()};
    }
    validate(saved);
    // Append new tags so older marks retain their spelling, order and colors.
    const existing=new Set(saved.territories.map(a=>a.tag.toLowerCase()));
    const missing=territoryDefaults().filter(a=>!existing.has(a.tag));
    return missing.length?{...saved,territories:saved.territories.concat(missing)}:saved;
  }
  // The plus-shaped strongholds touch their four city corners, and other
  // strongholds horizontally/vertically. A link may branch from an earlier stop.
  function touches(a,b) {
    const dx=Math.abs(a.x-b.x), dy=Math.abs(a.y-b.y);
    return a.k!==b.k ? dx===1 && dy===1 : a.k==='S' && dx+dy===2;
  }
  // Each abandon list runs AFTER its capture. Replaying a prefix therefore
  // preserves the territory that was available when earlier stops were taken.
  function held(route) {
    const released=new Set(route.flatMap(stop=>stop.abandon||[]));
    for(const stop of route)if(stop.drop)released.add(stop.drop);
    return route.filter(stop=>!released.has(stop.id));
  }
  function count(route,k) {
    return held(route).filter(stop=>nodes.get(stop.id).k===k).length;
  }
  function limitIssue(t,k) {
    const {held,plural}=limits[k], other=limits[k==='C'?'S':'C'];
    return {code:'full',title:tr('title'+k),
      message:tr('capacity',teams[t],held,plural),hint:tr('separate',other.held,other.plural)};
  }
  function issue(routes,t,id,drop) {
    const n=nodes.get(id), own=routes[t];
    if (!n) return {code:'unknown',title:tr('unknown'),message:tr('missing')};
    if (!limits[n.k]) return {code:'landmark',title:tr('landmark'),message:tr('pickBuilding'),
      hint:tr(n.k==='T'?'templeHint':'landmarkHint')};
    if (routes.some(r=>r.some(s=>s.drop===id || s.abandon?.includes(id))))return {code:'abandoned',title:tr('released',n.ref),
      message:tr('noRecapture'),hint:tr('protection')};
    if (routes[1-t].some(s=>s.id===id)) return {code:'partner',title:tr('reserved'),
      message:tr('claimed',teams[1-t],n.ref),hint:tr('partnerHint')};
    if (own.some(s=>s.id===id)) return {code:'duplicate',title:tr('repeated'),message:tr('duplicate',n.ref)};
    let territory=held(own);
    if(drop!==undefined){
      if(n.k!=='C'||nodes.get(drop)?.k!=='C'||!territory.some(s=>s.id===drop)){
        return {code:'drop',message:tr('badDrop')};
      }
      territory=territory.filter(s=>s.id!==drop);
    }
    if (!territory.length && (n.k!=='S'||n.level!==1)) return {code:'start',title:tr('startTitle'),
      message:tr('startRule'),hint:tr('startFix')};
    if (territory.filter(s=>nodes.get(s.id).k===n.k).length>=limits[n.k].held) return limitIssue(t,n.k);
    if (territory.length && !territory.some(s=>touches(n,nodes.get(s.id)))) return {code:'gap',title:tr('gap'),
      message:tr('touching',teams[t]),hint:tr('gapHint',n.ref)};
    return null;
  }
  function check(routes,t,id,drop) {
    return issue(routes,t,id,drop)?.message || '';
  }
  function timing(route,pace) {
    const slots={C:[],S:[]};
    const stops=[];
    let clock=0;
    route.forEach((stop,i) => {
      const n=nodes.get(stop.id), taken=slots[n.k];
      const opens=n.k==='C'?(unlock[n.level]-1)*24+12:0;
      // Cities count at war declaration. Strongholds count at capture.
      const daily=limits[n.k].daily;
      const reset=taken.length>=daily ? (Math.floor(taken.at(-daily)/24)+1)*24 : 0;
      const ready=Math.max(clock,opens,stop.target??0);
      const dailyWait=Math.max(0,reset-ready);
      const start=ready+dailyWait+stop.wait;
      clock=start+pace;
      taken.push(n.k==='C'?start:clock);
      // A city replacement requires the old slot to be free at declaration.
      // Its previous production and the original capture quota still count.
      let swap;
      if(stop.drop){
        const index=stops.findIndex(s=>s.id===stop.drop);
        stops[index].releasedAt=start;
        swap={index,ref:stops[index].ref,hour:start};
      }
      let parent=i-1;
      while(parent>=0 && (stops[parent].releasedAt || !touches(stops[parent],n))) parent--;
      const releases=[];
      stops.push({...n,wait:stop.wait,hour:clock,parent,rate:n.k==='C'?n.level*100:0,opens,start,dailyWait,releases,swap});
      for(const id of stop.abandon||[]){
        const index=stops.findIndex(s=>s.id===id);
        // One hour to give up a stronghold. The capture still counts today.
        clock+=1;
        stops[index].releasedAt=clock;
        releases.push({index,ref:stops[index].ref,hour:clock});
      }
    });
    return stops;
  }
  function level(dust) {
    let i=center.length;
    while(i>1 && dust<center[i-1]) i--;
    return i;
  }
  function checkCampaign(c) {
    const m=c?.merit;
    if(m!==null && !bounded(m,1,999) && !(m && bounded(m.total,0,1e12) &&
        Array.isArray(m.peers)&&bounded(m.peers.length,1,998)&&m.peers.every(x=>bounded(x,0,1e12))))
      throw Error(tr('meritError'));
    if(!Array.isArray(c.rounds)||c.rounds.length!==battles.length)throw Error(tr('invalidSettings'));
    c.rounds.forEach((r,i)=>{
      if(r===null || r?.role==='skip')return;
      if(!['attack','defense'].includes(r?.role)||!bounded(r.supports,0,4)||typeof r.center!=='boolean'||
         (r.role==='attack'&&(!bounded(r.target,0,1e9)||!bounded(r.share,0,100))))
        throw Error(tr('roundError',battles[i]));
    });
  }
  function resolveBattle(before,r,net=0){
    const role=r?.role??'base';
    const pct=(r?.supports??0)*3+(r?.center?6:0);
    // A joint attack takes the selected alliance's share. The defending
    // alliance loses the full amount regardless of the number of attackers.
    const delta=role==='attack'?Math.round(r.target*pct*r.share/10000)
      :role==='defense'?-Math.round(before*pct/100)
      :role==='skip'?0:Math.max(-before,net);
    return {role,before,pct,delta:delta||0};
  }
  // A reading replaces the balance at the end of the specified day. Never
  // replay income or a battle that is already included in that reading.
  function project(stops,{centerDay=2,net=0,day=0,actual=null,offset=0,rounds=[]}={}) {
    let gold=0, cities=0, pointer=0, lvl=0;
    const exits=stops.filter(n=>n.rate && n.releasedAt!==undefined).map(n=>({hour:n.releasedAt,rate:-n.rate}));
    const income=exits.length?stops.concat(exits).sort((a,b)=>a.hour-b.hour):stops;
    const daily=[0];
    const events=[];
    for (let h=0;h<days*24;h++) {
      while (pointer<income.length && income[pointer].hour<=h) cities+=income[pointer++].rate;
      if(battleHours.has(h)){
        const i=battleHours.get(h);
        const included=actual!==null&&battles[i]<=day;
        const event=resolveBattle(gold,rounds[i],net);
        events.push({...event,day:battles[i],included});
        gold+=event.delta;
      }
      lvl=h>=(centerDay-1)*24?level(gold):0;
      gold+=cities+lvl*120;
      if ((h+1)%24===0) {
        if (day===(h+1)/24 && actual!==null) gold=actual;
        if (h+1===days*24) gold=Math.max(0,gold+offset);
        daily.push(gold);
      }
    }
    return {gold,cities,level:level(gold),daily,stops,events};
  }

  // Synthetic portfolios, ordered by city level. No power ranking is used
  // as a proxy for Gold Dust. Each string describes one modeled alliance.
  const profiles=['12344556','11234456','11223456','1223456','1123345','11223445',
                  '11223345','1122334','1123344','1112234','1112234','111224','111223','111122'];
  const memo=new Map();
  function rivals(pace,plans) {
    // Only 823 has assigned player routes. Reserve the planned cities before
    // budgeting the other twelve portfolios from its remaining inventory.
    const supply=[0,32,24,16,16,8,4];
    for(const a of plans)for(const n of a.stops)if(n.k==='C'&&n.hour<days*24)supply[n.level]--;
    const cacheKey=[pace,...supply].join('/');
    if(memo.has(cacheKey))return memo.get(cacheKey);
    const field=[];
    for(let zone=0;zone<8;zone++) profiles.forEach((profile,i)=>{
      // Leave two places for C0N and 9q6 in the home warzone.
      if (zone===0 && (i===2||i===5)) return;
      const stops=[];
      for(const l of [...profile].map(Number)){
        if(zone===0 && supply[l]--<=0)continue;
        const delay=Math.max(1,3+zone*4+i*3+pace);
        const reset=stops.length>=limits.C.daily ? (Math.floor(stops.at(-limits.C.daily).hour/24)+1)*24 : 0;
        const hour=Math.max((unlock[l]-1)*24+12+delay,(stops.at(-1)?.hour??0)+8,reset);
        stops.push({hour,rate:l*100});
      }
      field.push(project(stops).gold);
    });
    if(memo.size>=48)memo.delete(memo.keys().next().value);
    memo.set(cacheKey,field);
    return field;
  }
  function parseRivals(text) {
    const result=[];
    text.split(/\r?\n/).forEach((line,i)=>{
      if (!line.trim()) return;
      const parts=line.trim().split(/[\s,]+/);
      if (parts.length!==2||!/^\d+$/.test(parts[0])||!/^[-+]?\d+$/.test(parts[1])||parts.some(x=>Math.abs(+x)>1e9))
        throw new Error(tr('invalidRow',i+1));
      result.push(parts.map(Number));
    });
    if(!result.length || result.length>1000)throw new Error(tr('rowCount'));
    return result;
  }
  function compare(value, peers, partial=false) {
    const sorted=peers.slice().sort((a,b)=>b-a);
    const best=1+sorted.filter(g=>g>value).length;
    const worst=1+sorted.filter(g=>g>=value).length;
    return {best,worst,partial,size:peers.length+1,top10:sorted[9]??null,top20:sorted[19]??null};
  }
  function meritRank(input){
    if(input===null)return null;
    if(typeof input==='number')return {best:input,worst:input};
    const {best,worst}=compare(input.total,input.peers);
    return {best,worst};
  }
  // A rank within a hand-picked Gold Dust sample cannot earn a season tier.
  // Evaluate every merit band touched by a tie, including an unmet floor.
  function reward(rank,gold,merit){
    const dust=rank.partial?[]:tiers.filter(t=>t.start<=rank.worst&&t.end>=rank.best);
    const byMerit=new Set();
    if(merit)for(let i=merit.best;i<=merit.worst;i++){
      const band=tiers.find(t=>t.from<=i&&i<=t.to&&gold>=t.floor);
      byMerit.add(band??null);
    }
    const possible=new Set();
    for(const g of dust.length?dust:[null]){
      for(const m of byMerit.size?byMerit:[null]){
        possible.add(!m||g&&g.start<=m.start?g:m);
      }
    }
    const bands=tiers.filter(t=>possible.has(t));
    return {bands,uncertain:possible.has(null),meritOnly:rank.partial,
      upgraded:!!dust.length&&bands.some(t=>t.start<dust.at(-1).start)};
  }
  function forecast(s) {
    const results=s[s.active].map((route,t)=>project(timing(route,s.pace[t]),{
      centerDay:s.centerDay[t],net:s.net[t],day:s.day,actual:s.actual[t],offset:s.offset[t],
      rounds:s.campaigns[t].rounds}));
    const custom=s.field==='custom';
    const simulated=p=>rivals(p,results).map(gold=>Math.round(gold*(100+(s.rivalBonus??0))/100));
    const peers=custom ? parseRivals(s.custom).map(([balance,change])=>Math.max(0,balance+(days-s.day)*change))
                       : simulated(s.rivalPace);
    for(let t=0;t<2;t++){
      const others=[...peers,results[1-t].gold];
      results[t].rank=compare(results[t].gold,others,custom);
      results[t].merit=meritRank(s.campaigns[t].merit);
      results[t].reward=reward(results[t].rank,results[t].gold,results[t].merit);
      if(!custom) {
        const estimates=[s.rivalPace-24,s.rivalPace+24].map(p=>
          compare(results[t].gold,[...simulated(p),results[1-t].gold]));
        results[t].range=[Math.min(...estimates.map(x=>x.best)),Math.max(...estimates.map(x=>x.worst))];
      }
    }
    return results;
  }
  // City tiles can only touch strongholds. Appending a city cannot unlock
  // another city, so enumerate all available singles and pairs in both orders.
  function options(s) {
    const routes=s[s.active], t=s.team;
    const open=[...nodes.values()].filter(n=>n.k==='C'&&!mapIssue(s,n.id));
    const free=limits.C.held-count(routes[t],'C');
    const result=[];
    function candidate(picks){
      const next={...s,[s.active]:routes.map((r,i)=>i===t?r.concat(picks.map(n=>({id:n.id,wait:0}))):r)};
      const after=forecast(next)[t];
      return {picks,after};
    }
    open.forEach((a,i)=>{
      result.push(candidate([a]));
      if(free>=2)for(const b of open.slice(i+1)){
        const first=candidate([a,b]),second=candidate([b,a]);
        result.push(first.after.gold>=second.after.gold?first:second);
      }
    });
    return result.filter(item=>item.after.stops.at(-1).hour<days*24).sort((a,b)=>b.after.gold-a.after.gold);
  }
  // Preview a release at the end of the current route. Never mutate the
  // original state before the user explicitly applies the plan.
  function abandon(s,id,nextId) {
    const t=s.team, routes=s[s.active], own=routes[t];
    if(nodes.get(id)?.k!=='S'||!held(own).some(stop=>stop.id===id))return null;
    const route=own.slice(), tail=route.at(-1);
    route[route.length-1]={...tail,abandon:[...(tail.abandon||[]),id]};
    const pair=routes.slice();
    pair[t]=route;
    if(nextId!==undefined){
      if(owner(s,nextId)||check(pair,t,nextId))return null;
      route.push({id:nextId,wait:0});
    }
    const stops=timing(route,s.pace[t]);
    const release=stops.find(n=>n.id===id);
    if(release.releasedAt>=days*24||stops.at(-1).hour>=days*24)return null;
    return {route,release,next:nextId===undefined?null:stops.at(-1)};
  }
  function advance(s,id) {
    const t=s.team, routes=s[s.active];
    if(nodes.get(id)?.k!=='S'||mapIssue(s,id)?.code!=='full')return null;
    for(const stop of held(routes[t])){
      const choice=abandon(s,stop.id,id);
      if(choice)return choice;
    }
    return null;
  }
  function cancelAbandon(s,id){
    const t=s.team, routes=s[s.active];
    if(!routes[t].some(stop=>stop.abandon?.includes(id)))return null;
    const route=routes[t].map(stop=>{
      if(!stop.abandon?.includes(id))return stop;
      const copy={...stop,abandon:stop.abandon.filter(x=>x!==id)};
      if(!copy.abandon.length)delete copy.abandon;
      return copy;
    });
    const pair=routes.slice();
    pair[t]=route;
    try{validate({...s,[s.active]:pair})}catch{return null}
    return route;
  }
  // A replacement keeps all other stops, their order and the slot's wait.
  // Replay the reservations in order so later branches cannot be stranded.
  function replacements(s,id) {
    const t=s.team, routes=s[s.active], node=nodes.get(id);
    if(mapIssue(s,id)?.code!=='full')return [];
    const choices=[], active=new Set(held(routes[t]).map(n=>n.id));
    routes[t].forEach((stop,index)=>{
      const old=nodes.get(stop.id);
      if(old.k!==node.k||!active.has(stop.id))return;
      const next=routes.map((r,a)=>a===t?[]:r);
      for(const [i,existing] of routes[t].entries()){
        const candidate=i===index?{...existing,id}:existing;
        if(check(next,t,candidate.id,candidate.drop))return;
        next[t].push(candidate);
      }
      const after=forecast({...s,[s.active]:next})[t];
      if(after.stops.at(-1).hour<days*24)choices.push({index,old,after});
    });
    return choices.sort((a,b)=>b.after.gold-a.after.gold);
  }
  function validate(s) {
    if (!s || !plans.includes(s.active)||!bounded(s.team,0,1)||
        !['simulation','custom'].includes(s.field)||typeof s.custom!=='string'||
        !bounded(s.rivalPace,-24,120)||!bounded(s.rivalBonus??0,-100,500)||!bounded(s.day,0,48))throw Error(tr('invalidSettings'));
    validateTerritories(s.territories);
    if(s.field==='custom')parseRivals(s.custom);
    if(!Array.isArray(s.campaigns)||s.campaigns.length!==teams.length)throw Error(tr('invalidSettings'));
    s.campaigns.forEach(checkCampaign);
    for (const [key,min,max] of [['centerDay',2,49],['pace',1,72],['net',-5000000,5000000],['offset',-10000000,10000000],['actual',0,1e9]]) {
      if(!Array.isArray(s[key])||s[key].length!==2||s[key].some(v=>!(key==='actual'&&v===null)&&!bounded(v,min,max)))throw Error(tr('invalidValue',tr(key)));
    }
    if(!s.day&&s.actual.some(v=>v!==null))throw Error(tr('actualDay'));
    for (const dir of plans) {
      const built=[[],[]];
      if(!Array.isArray(s[dir])||s[dir].length!==2)throw Error(tr('twoRoutes'));
      s[dir].forEach((route,t)=>{
        if(!Array.isArray(route)) throw Error(tr('invalidRoute'));
        for(const [i,stop] of route.entries()){
          const reason=check(built,t,stop?.id,stop?.drop);
          if(reason||!bounded(stop.wait,0,days*24)||(stop.target!==undefined&&!bounded(stop.target,0,days*24))){
            const ref=nodes.get(stop?.id)?.ref;
            const where=[tr(dir+'Short'),teams[t],tr('stop',i+1),ref].filter(Boolean).join(' · ');
            throw Error(where+' · '+(reason||tr('invalidDelay',days*24)));
          }
          if(stop.abandon!==undefined){
            const eligible=new Set([...held(built[t]),stop].filter(s=>nodes.get(s.id).k==='S').map(s=>s.id));
            if(!Array.isArray(stop.abandon)||stop.abandon.some(id=>!eligible.delete(id))){
              throw Error(teams[t]+' · '+tr('stop',i+1)+' · '+tr('badRelease'));
            }
          }
          built[t].push(stop);
        }
      });
    }
    return s;
  }
  return {teams,days,battles,tiers,checkCampaign,resolveBattle,meritRank,reward,center,profiles,nodes,limits,count,held,abandon,advance,cancelAbandon,limitIssue,issue,replacements,preset,defaults,loadPlan,touches,check,timing,level,project,parseRivals,compare,forecast,options,validate,
    isDefaultTerritory,validateTerritories,owner,markSites,parseSites,mapIssue};
})(typeof module==='undefined'?geography:require('./geography.js'),typeof module==='undefined'?tr:require('./messages.js'));
if(typeof module!=='undefined')module.exports=Planner;

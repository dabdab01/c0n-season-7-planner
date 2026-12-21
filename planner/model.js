/* All times are elapsed server hours since the start of 21 Dec 2026. */
const Planner = (function (geo) {
  const teams = ['C0N', '9q6'];
  const days = 49;
  const unlock = [0, 3, 6, 10, 13, 17, 20];
  const center = [0,15,45,90,150,225,315,425,555,705,905,1115,1335,1565,1805,2055,2315,2585,2865,3165].map(n => n * 1000);
  const battles = [24,27,31,34,38,41,45,48];
  const nodes = new Map();
  const names = {S:'Stronghold', C:'City', M:'Trade post', X:'Console', P:'Capitol'};
  // The source numbers columns right to left in units of half a site.
  geo.rows.forEach((row,y) => row.split(' ').forEach((code,i) => {
    const x = i*2 + y%2, id = (y*2)+'-'+(48-x*2);
    const k = code[0], level = +code[1];
    nodes.set(id,{id,x,y,k,level,ref:String.fromCharCode(65+x)+(y+1),
      name:k==='T'?geo.temples[level-1]:names[k]});
  }));

  function preset(name) {
    return geo.sets[name].map(list => list.map(id=>({id,wait:0})));
  }
  function defaults() {
    return {
      north:preset('north'), south:preset('south'), active:'north', team:0,
      pace:[6,6], net:[0,0], centerDay:[2,2], offset:[0,0],
      field:'simulation', rivalPace:0, rivalBonus:0, custom:'', day:0, actual:[null,null]
    };
  }
  // The plus-shaped strongholds touch their four city corners, and other
  // strongholds horizontally/vertically. A link may branch from an earlier stop.
  function touches(a,b) {
    const dx=Math.abs(a.x-b.x), dy=Math.abs(a.y-b.y);
    return a.k!==b.k ? dx===1 && dy===1 : a.k==='S' && dx+dy===2;
  }
  function check(routes,t,id) {
    const n=nodes.get(id), own=routes[t];
    if (!n || !['C','S'].includes(n.k)) return 'Choose a city or stronghold for this route.';
    if (routes[1-t].some(s=>s.id===id)) return teams[1-t]+' already uses this tile.';
    if (own.some(s=>s.id===id)) return 'This tile is already on your route.';
    if (!own.length && (n.k!=='S'||n.level!==1)) return 'Start with a level 1 stronghold on the edge.';
    if (own.filter(s=>nodes.get(s.id).k===n.k).length>=8) return n.k==='S'?'Eight strongholds already planned.':'Eight cities already planned.';
    if (own.length && !own.some(s=>touches(n,nodes.get(s.id)))) return 'Choose a tile touching your current territory.';
    return '';
  }
  function timing(route,pace) {
    const slots={C:[],S:[]};
    let clock=0;
    return route.map((stop,i) => {
      const n=nodes.get(stop.id), taken=slots[n.k];
      const opens=n.k==='C'?(unlock[n.level]-1)*24+12:0;
      // Once two captures of this kind fall in one server day, start the
      // next attempt no earlier than reset. No future score for late stops.
      const reset=taken.length>=2 ? (Math.floor(taken.at(-2)/24)+1)*24 : 0;
      clock=Math.max(clock,opens,reset)+pace+stop.wait;
      taken.push(clock);
      let parent=i-1;
      while(parent>=0 && !touches(nodes.get(route[parent].id),n)) parent--;
      return {...n,wait:stop.wait,hour:clock,parent,rate:n.k==='C'?n.level*100:0};
    });
  }
  function level(dust) {
    let i=center.length;
    while(i>1 && dust<center[i-1]) i--;
    return i;
  }
  // A reading replaces the balance at the end of the specified day. Never
  // replay income or a battle that is already included in that reading.
  function project(stops,{centerDay=2,net=0,day=0,actual=null,offset=0}={}) {
    let gold=0, cities=0, pointer=0, lvl=0;
    const daily=[0];
    const events = new Set(battles.map(d=>(d-1)*24+13));
    for (let h=0;h<days*24;h++) {
      while (pointer<stops.length && stops[pointer].hour<=h) cities+=stops[pointer++].rate;
      if(events.has(h)) gold=Math.max(0, gold + net);
      lvl=h>=(centerDay-1)*24?level(gold):0;
      gold+=cities+lvl*120;
      if ((h+1)%24===0) {
        if (day===(h+1)/24 && actual!==null) gold=actual;
        if (h+1===days*24) gold=Math.max(0,gold+offset);
        daily.push(gold);
      }
    }
    return {gold,cities,level:level(gold),daily,stops};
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
        const reset=stops.length>=2 ? (Math.floor(stops.at(-2).hour/24)+1)*24 : 0;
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
        throw new Error('Line '+(i+1)+' needs two whole numbers, e.g. 830000 56000.');
      result.push(parts.map(Number));
    });
    if(!result.length || result.length>1000)throw new Error('Enter between 1 and 1,000 rival rows.');
    return result;
  }
  function compare(value, peers, partial=false) {
    const sorted=peers.slice().sort((a,b)=>b-a);
    const best=1+sorted.filter(g=>g>value).length;
    const worst=1+sorted.filter(g=>g>=value).length;
    return {best,worst,partial,size:peers.length+1,top10:sorted[9]??null,top20:sorted[19]??null};
  }
  function forecast(s) {
    const results=s[s.active].map((route,t)=>project(timing(route,s.pace[t]),{
      centerDay:s.centerDay[t],net:s.net[t],day:s.day,actual:s.actual[t],offset:s.offset[t]}));
    const custom=s.field==='custom';
    const simulated=p=>rivals(p,results).map(gold=>Math.round(gold*(100+(s.rivalBonus??0))/100));
    const peers=custom ? parseRivals(s.custom).map(([balance,change])=>Math.max(0,balance+(days-s.day)*change))
                       : simulated(s.rivalPace);
    for(let t=0;t<2;t++){
      const others=[...peers,results[1-t].gold];
      results[t].rank=compare(results[t].gold,others,custom);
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
    const open=[...nodes.values()].filter(n=>n.k==='C'&&!check(routes,t,n.id));
    const free=8-routes[t].filter(n=>nodes.get(n.id).k==='C').length;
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
  function validate(s) {
    const bounded=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
    if (!s || !['north','south'].includes(s.active)||!bounded(s.team,0,1)||
        !['simulation','custom'].includes(s.field)||typeof s.custom!=='string'||
        !bounded(s.rivalPace,-24,120)||!bounded(s.rivalBonus??0,-100,500)||!bounded(s.day,0,48))throw Error('Invalid forecast settings.');
    if(s.field==='custom')parseRivals(s.custom);
    for (const [key,min,max] of [['centerDay',2,49],['pace',1,72],['net',-5000000,5000000],['offset',-10000000,10000000],['actual',0,1e9]]) {
      if(!Array.isArray(s[key])||s[key].length!==2||s[key].some(v=>!(key==='actual'&&v===null)&&!bounded(v,min,max)))throw Error('Invalid '+key+' settings.');
    }
    if(!s.day&&s.actual.some(v=>v!==null))throw Error('Choose a reading day for actual balances.');
    for (const dir of ['north','south']) {
      const built=[[],[]];
      if(!Array.isArray(s[dir])||s[dir].length!==2)throw Error('Two routes are required.');
      s[dir].forEach((route,t)=>{
        if(!Array.isArray(route)) throw Error('Invalid route.');
        for(const stop of route){
          const reason=check(built,t,stop.id);
          if(reason||!bounded(stop.wait,0,1176)) throw Error(reason||'Invalid delay.');
          built[t].push(stop);
        }
      });
    }
    return s;
  }
  return {teams,days,battles,center,profiles,nodes,preset,defaults,touches,check,timing,level,project,parseRivals,compare,forecast,options,validate};
})(typeof module==='undefined'?geography:require('./geography.js'));
if(typeof module!=='undefined')module.exports=Planner;

const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./model.js');
const site = ref => [...P.nodes.values()].find(n => n.ref === ref);
const stop = ref => ({id: site(ref).id, wait: 0});
const northPlan = () => ({...P.defaults(),active:'north'});
const me = state => P.forecast(state)[0];

test('Territory belongs to the map across all routes, never to a simulated team',()=>{
  const s=P.defaults();
  assert.deepEqual(s.territories,['r3d','neti','sfeo','oth','ig3m'].map(tag=>({tag,sites:[]})));
  const original=structuredClone(s);
  const refs=P.parseSites('a15, L16  C1、C1');
  assert.deepEqual(refs,['A15','L16','C1'].map(r=>site(r).id));
  assert.deepEqual(P.parseSites('#823 X:29  Y:412'),[site('A15').id]);
  assert.throws(()=>P.parseSites('L16, A2'));
  assert.throws(()=>P.parseSites('X:100 Y:101'));
  P.markSites(s,'r3d',refs);
  P.markSites(s,'neti',P.parseSites('X:32 Y:499'));
  for(const active of ['west','westBackup','central','sides','north','south']){
    const next=P.validate({...s,active});
    assert.deepEqual(next[active],original[active]);
    assert.deepEqual(P.forecast(next),P.forecast({...original,active}));
    assert.equal(P.mapIssue(next,site('A15').id).code,'marked');
    assert.equal(P.owner(next,site('A13').id),'neti');
  }
  assert.ok(P.options(original).some(o=>o.picks.some(n=>n.ref==='L16')));
  assert.ok(!P.options(s).some(o=>o.picks.some(n=>n.ref==='L16')));
  P.markSites(s,'neti',[site('L16').id]);
  assert.equal(P.owner(s,site('L16').id),'neti');
  assert.equal(s.territories[0].sites.length,2);
  P.markSites(s,null,[site('L16').id]);
  assert.equal(P.owner(s,site('L16').id),undefined);
  assert.equal(P.mapIssue(s,site('L16').id),null);
});

test('Older territory layers gain missing alliances once and preserve custom tags and pins',()=>{
  const old=P.defaults();
  old.territories=[
    {tag:'r3d',sites:P.parseSites('C1')},{tag:'neti',sites:P.parseSites('A3')},
    {tag:'XYZ',sites:P.parseSites('C3')},{tag:'SFeO',sites:P.parseSites('E3')}
  ];
  const migrated=P.loadPlan(structuredClone(old));
  assert.deepEqual(migrated.territories,[...old.territories,{tag:'oth',sites:[]},{tag:'ig3m',sites:[]}]);
  assert.deepEqual(P.loadPlan(structuredClone(migrated)),migrated);
  assert.equal(P.isDefaultTerritory('XYZ'),false);
  assert.equal(P.isDefaultTerritory('SFeO'),true);
  const fresh=P.defaults();
  for(const [tag,ref] of [['sfeo','B2'],['oth','A5'],['ig3m','C5']]){
    P.markSites(fresh,tag,P.parseSites(ref));
    assert.equal(P.owner(fresh,site(ref).id),tag);
    assert.equal(P.mapIssue(fresh,site(ref).id).code,'marked');
  }
  assert.deepEqual(P.forecast(fresh),P.forecast(P.defaults()));
  assert.deepEqual(P.loadPlan(JSON.parse(JSON.stringify(fresh))),fresh);
});

test('Territory survives JSON and older plans. Duplicate, invalid and unsafe tags or pins are rejected.',()=>{
  const s=P.defaults(),old=P.defaults();
  delete old.territories;
  assert.deepEqual(P.loadPlan(old),s);
  s.territories.push({tag:'北斗',sites:P.parseSites('A1 C1')});
  assert.deepEqual(P.loadPlan(JSON.parse(JSON.stringify(s))),s);
  assert.deepEqual(P.loadPlan(old,s).territories,s.territories);
  for(const tag of ['NETI','C0n','9q6','<b>','"abc','',null]){
    assert.throws(()=>P.validate({...s,territories:[...s.territories,{tag,sites:[]}]}));
  }
  for(const sites of [[site('A1').id],['unknown'],[null],'invalid']){
    assert.throws(()=>P.validate({...s,territories:[...s.territories,{tag:'AAA',sites}]}));
  }
  assert.throws(()=>P.markSites(s,'none',P.parseSites('C1')));
  assert.throws(()=>P.validate({...s,territories:[]}));
  assert.throws(()=>P.validate({...s,territories:null}));
});

test('Claimed sites are not offered as swaps or as captures after stronghold abandonment',()=>{
  const s={...P.defaults(),active:'sides'};
  P.markSites(s,'neti',P.parseSites('A17 F12'));
  assert.equal(P.mapIssue(s,site('A17').id).code,'marked');
  assert.equal(P.advance(s,site('A17').id),null);
  assert.equal(P.abandon(s,site('C15').id,site('A17').id),null);
  assert.deepEqual(P.replacements(s,site('A17').id),[]);
});

test('Game coordinates identify the target tile, independently of grid and capture order',()=>{
  const pins=[...P.nodes.values()].filter(n=>n.k==='C'||n.k==='S');
  assert.equal(pins.length,268);
  assert.equal(new Set(pins.map(n=>n.gameX+','+n.gameY)).size,pins.length);
  for(const n of pins){
    for(const v of [n.gameX,n.gameY])assert.ok(Number.isInteger(v)&&v>=0&&v<1000);
  }
  for(const [ref,x,y] of [['A15',29,412],['A13',32,499],['B14',74,449],['B16',74,374],
    ['B12',74,549],['C11',112,587],['A17',29,336],['K17',412,337],['J18',374,299],
    ['L8',449,699],['L14',449,449],['L12',449,549],['Y13',967,499]]){
    const n=site(ref);
    assert.deepEqual([n.gameX,n.gameY],[x,y],ref);
  }
  const s={...P.defaults(),active:'sides'};
  s.sides[0][0].wait=12;
  const [c0n,partner]=P.forecast(P.loadPlan(JSON.parse(JSON.stringify(s))));
  const first=c0n.stops.find(n=>n.swap);
  assert.deepEqual([first.swap.ref,first.ref,first.gameX,first.gameY],['B16','J18',374,299]);
  assert.deepEqual(partner.stops.slice(0,3).map(n=>[n.gameX,n.gameY]),[[32,499],[74,549],[112,587]]);
});

test('West puts 9q6 above C0N through level 6, even with a different backup per alliance',()=>{
  const s=P.defaults();
  assert.equal(s.active,'west');
  for(const [key,starts] of [['west',['A15','A13']],['westBackup',['A17','A9']]]){
    for(const [team,route] of s[key].entries()){
      const path=P.timing(route,6);
      assert.equal(path[0].ref,starts[team]);
      assert.equal(path.at(-1).ref,team?'L12':'L14');
      path.forEach((n,i)=>{
        assert.equal(n.parent,i-1);
        assert.equal(n.x,i);
        assert.ok(team?(n.y<12 || (!i && n.ref==='A13')):n.y>12);
        assert.equal(n.k,i%2?'C':'S');
        assert.equal(n.level,Math.floor(i/2)+1);
      });
    }
    assert.deepEqual(me({...s,active:key}).daily,me(northPlan()).daily);
    const mixed={...s,west:[s[key][0],s[key==='west'?'westBackup':'west'][1]]};
    P.validate(mixed);
  }
});

test('Both Gold Dust routes use B12 to reach C11, avoid A11 and stay within both limits',()=>{
  const s=P.validate(P.defaults());
  for(const [active,forts,rate,gold] of [['central',6,3200,[4438200,4432560]],['sides',8,3500,[4755720,4750440]]]){
    const pair=P.forecast({...s,active});
    assert.deepEqual(pair[1].stops.slice(0,4).map(n=>n.ref),['A13','B12','C11','B10']);
    assert.equal(pair[1].stops[2].parent,1);
    assert.equal(pair[0].stops[0].ref,'A15');
    const seen=new Set();
    for(const [t,p] of pair.entries()){
      const route=s[active][t],quota=new Map();
      for(const [i,n] of p.stops.entries()){
        assert.ok(!seen.has(n.ref) && n.ref!=='A11');
        seen.add(n.ref);
        assert.ok(t?n.y<=12:n.y>12);
        const key=n.k+Math.floor((n.k==='C'?n.start:n.hour)/24);
        quota.set(key,(quota.get(key)||0)+1);
        assert.ok(quota.get(key)<=2);
        for(const k of ['C','S'])assert.ok(P.count(route.slice(0,i+1),k)<=8);
        if(n.swap){
          assert.equal(p.stops[n.swap.index].releasedAt,n.start);
          assert.equal(p.stops[n.swap.index].k,'C');
          assert.ok(p.stops[n.swap.index].rate<n.rate);
        }
      }
      assert.equal(P.count(route,'C'),8);
      assert.equal(P.count(route,'S'),forts);
      assert.equal(p.cities,rate);
      assert.equal(p.gold,gold[t]);
      assert.equal(p.stops.filter(n=>n.swap).length,active==='central'?3:5);
    }
    const forecast=P.forecast({...s,active,rivalBonus:20})[0];
    assert.equal(forecast.rank.best,active==='central'?11:5);
  }
});

test('Released cities stop earning at declaration. Trimming the swap restores the city.',()=>{
  const s={...P.defaults(),active:'central'};
  const forecast=me(s),route=s.central[0],i=route.findIndex(n=>n.drop);
  const last=forecast.stops.at(-1);
  const prior=forecast.stops[last.swap.index];
  const through=P.project(forecast.stops,{centerDay:50});
  assert.equal(through.gold,forecast.stops.reduce((total,n)=>total+n.rate*((n.releasedAt??49*24)-n.hour),0));
  assert.equal(P.issue(s.central,0,prior.id).code,'abandoned');
  const t=structuredClone(s);
  t.central[0].pop();
  assert.ok(P.held(t.central[0]).some(n=>n.id===prior.id));
  assert.equal(me(P.validate(t)).cities,2800);
  for(const id of [site('A15').id,site('L14').id,site('B10').id,'bad',null]){
    const bad=structuredClone(s);
    bad.central[0][i].drop=id;
    assert.throws(()=>P.validate(bad),/Release a city/);
  }
  const bad=structuredClone(s);
  delete bad.central[0][i].drop;
  assert.throws(()=>P.validate(bad),/8\/8 cities/);
  route.at(-1).wait=24;
  assert.ok(me(P.validate(s)).gold<forecast.gold);
  assert.deepEqual(P.loadPlan(JSON.parse(JSON.stringify(s))),s);
});

test('Migrate only untouched browser defaults from A11. Imports retain user routes.',()=>{
  const original=P.defaults();
  delete original.central;
  delete original.sides;
  original.west[1][0]=stop('A11');
  assert.deepEqual(P.loadPlan(original),P.defaults());
  const current=P.defaults();
  current.central[0][0].wait=5;
  const imported=P.loadPlan(original,current);
  assert.deepEqual(imported.west,original.west);
  assert.deepEqual(imported.central,current.central);
  original.west[1][1].wait=7;
  assert.deepEqual(P.loadPlan(original).west,original.west);
});

test('Existing browser saves open West once and legacy file imports preserve the edited West routes',()=>{
  const original={...P.defaults(),active:'south',team:1,pace:[9,8],day:1,actual:[0,350]};
  delete original.west;
  delete original.westBackup;
  original.south[1].pop();
  original.north[0].at(-1).abandon=[site('K1').id];
  const upgraded=P.loadPlan(structuredClone(original));
  assert.deepEqual(upgraded,{...P.defaults(),...original,active:'west'});
  upgraded.west[1].pop();
  upgraded.westBackup[0][0].wait=9;
  const imported=P.loadPlan(original,upgraded);
  assert.deepEqual(imported,{...upgraded,active:'south'});
  assert.deepEqual(P.loadPlan(JSON.parse(JSON.stringify(imported))),imported);
  assert.throws(()=>P.loadPlan({...upgraded,westBackup:null}));
  assert.throws(()=>P.loadPlan({...original,active:'west'}));
});

test('Both western lanes can extend independently, with projected ranks recalculated',()=>{
  const s=P.defaults();
  assert.equal(P.abandon(s,site('A15').id).release.ref,'A15');
  for(const [t,refs] of [['L16','H16'],['L10','H10']].entries()){
    s.team=t;
    const best=P.options(s)[0];
    assert.deepEqual(best.picks.map(n=>n.ref),refs);
    s.west[t].push(...refs.map(stop));
    P.validate(s);
    assert.deepEqual(P.forecast(s)[t],best.after);
    assert.equal(P.count(s.west[t],'C'),8);
  }
  for(const f of P.forecast(s))assert.deepEqual([f.rank.best,f.rank.worst,f.gold],[9,10,3868560]);
});

test('Abandoning the first stronghold preserves all captures and existing city income',()=>{
  const s=northPlan(),before=me(s);
  const choice=P.abandon(s,site('K1').id);
  assert.deepEqual(s,northPlan());
  assert.equal(choice.release.releasedAt,before.stops.at(-1).hour+1);
  s.north[0]=choice.route;
  const after=me(P.validate(JSON.parse(JSON.stringify(s))));
  assert.deepEqual(after.stops.map(n=>[n.ref,n.parent,n.hour]),before.stops.map(n=>[n.ref,n.parent,n.hour]));
  assert.equal(after.gold,before.gold);
  assert.equal(P.count(s.north[0],'S'),5);
  assert.equal(P.count(s.north[0],'C'),6);
  assert.equal(P.count(s.north[1],'S'),6);
  assert.equal(P.count(s.south[0],'S'),6);
  assert.equal(P.issue(s.north,0,site('I1').id).code,'gap');
  assert.equal(P.issue(s.north,0,site('I3').id),null);
  assert.equal(P.abandon(s,site('K1').id),null);
  assert.equal(P.abandon(s,site('L2').id),null);
  assert.deepEqual(P.cancelAbandon(s,site('K1').id),northPlan().north[0]);
});

test('At 8/8 the next capture can follow a release but still observes the daily limit',()=>{
  const s=northPlan();
  s.north[0].push(stop('I1'),stop('I3'));
  const target=site('I5').id;
  assert.equal(P.issue(s.north,0,target).code,'full');
  const choice=P.advance(s,target);
  assert.equal(choice.release.ref,'K1');
  assert.equal(choice.next.ref,'I5');
  assert.equal(choice.route[choice.next.parent].id,site('I3').id);
  assert.equal(choice.release.releasedAt,487);
  assert.equal(choice.next.start,504);
  assert.equal(choice.next.hour,510);
  assert.equal(P.count(choice.route,'S'),8);
  assert.equal(P.count(s.north[0],'S'),8);
  s.north[0]=choice.route;
  P.validate(s);
  assert.equal(P.cancelAbandon(s,site('K1').id),null);
  assert.equal(P.issue(s.north,0,site('I7').id).code,'full');
  assert.ok(P.replacements(s,site('I7').id).every(x=>x.old.ref!=='K1'));
  assert.equal(P.advance(s,site('A25').id),null);
});

test('Release does not refund a capture and later targets must touch retained tiles',()=>{
  const s=northPlan();
  s.north[0]=['K1','K3'].map(stop);
  assert.equal(P.abandon(s,site('K1').id,site('I1').id),null);
  const next=P.abandon(s,site('K1').id,site('K5').id);
  assert.equal(next.next.start,24);
  assert.equal(next.next.dailyWait,11);
  s.north[0]=next.route;
  assert.equal(P.issue(s.north,0,site('K1').id).code,'abandoned');
  assert.equal(P.issue(s.north,1,site('K1').id).code,'abandoned');
  s.north[0].splice(1);
  assert.equal(P.count(s.north[0],'S'),1);
  assert.equal(P.issue(s.north,0,site('I1').id),null);
});

test('The planner keeps the only link to a target and can release twice in sequence',()=>{
  const s=northPlan();
  s.north[0].push(stop('I5'),stop('I7'));
  const choice=P.advance(s,site('I1').id);
  assert.notEqual(choice.release.ref,'K1');
  assert.equal(choice.next.parent,0);
  s.team=1;
  s.north[1]=P.abandon(s,site('O1').id).route;
  s.north[1]=P.abandon(s,site('O3').id).route;
  assert.equal(P.count(s.north[1],'S'),4);
  const stops=P.forecast(P.validate(s))[1].stops;
  assert.deepEqual(stops.at(-1).releases.map(x=>x.hour),[475,476]);
  assert.equal(P.count(s.north[0],'S'),8);
});

test('Bad imports cannot release a city, a future or partner tile, or a stronghold twice',()=>{
  for(const invalid of [[site('L2').id],[site('K5').id],[site('O1').id],['unknown'],[site('K1').id,site('K1').id],null,'K1']){
    const s=northPlan();
    s.north[0][1].abandon=invalid;
    assert.throws(()=>P.validate(s),/stronghold the alliance still holds/);
  }
  const s=northPlan();
  s.north[0].at(-1).wait=P.days*24;
  assert.equal(P.abandon(s,site('K1').id),null);
});

test('All routes match the saved two-alliance plans on the 313-site map', () => {
  assert.equal(P.nodes.size, 313);
  const s = P.validate(P.defaults());
  for (const dir of ['west','westBackup','north','south']) {
    const slug=dir==='westBackup'?'west-backup':dir;
    const saved = require('../maps/c0n-9q6-' + slug + '.s7-plan.json').snapshot.plan.alliances;
    s[dir].forEach((route, t) => {
      const alliance=saved.find(a=>a.name===P.teams[t]);
      assert.deepEqual(route.map(x=>x.id), alliance.sites.map(x=>x.id));
      if(dir.startsWith('west'))for(const {id,note} of alliance.sites){
        const n=P.nodes.get(id);
        assert.ok(note.endsWith(n.ref+' / X:'+n.gameX+' Y:'+n.gameY));
      }
      assert.deepEqual(alliance.routes[0].stops,route.map(x=>x.id));
      assert.equal(route.length, 12);
    });
    const ids = s[dir].flat().map(x=>x.id);
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.deepEqual(me(s).daily, me({...s,active:'south'}).daily);
  assert.deepEqual([site('J12').level,site('J8').level], [5,4]);
});

test('Map checks reject illegal starts, special sites, gaps, duplicates and collisions', () => {
  const r = P.preset('north');
  assert.match(P.check([[],[]],0,site('L2').id), /level 1 stronghold/);
  assert.match(P.check(r,0,site('M13').id), /city or stronghold/);
  assert.match(P.check(r,0,site('A25').id), /touching/);
  assert.match(P.check(r,0,r[0][0].id), /already on/);
  assert.equal(P.check(r,0,site('M1').id), '');
  r[1].push(stop('M1'));
  assert.match(P.check(r,0,site('M1').id), /9q6/);
});

test('Branches work from earlier stops, with separate eight-site limits', () => {
  const s = northPlan(), r=s.north;
  r[0].push(...['J12','J8','I1','I3'].map(stop));
  P.validate(s);
  assert.equal(me(s).stops.at(-2).parent, 0);
  assert.match(P.check(r,0,site('J2').id), /C0N has 8\/8 cities.*up to 8 cities at once/);
  assert.match(P.check(r,0,site('I5').id), /C0N has 8\/8 strongholds.*up to 8 strongholds at once/);
  assert.deepEqual(P.options(s), []);
});

test('The eighth city is legal for both alliances and only a ninth city is blocked', () => {
  const s=northPlan();
  for(const [t,refs] of [['J12','J8','J6','I1'],['P12','P8','P6','Q1']].entries()){
    for(const ref of refs.slice(0,2)){
      assert.equal(P.issue(s.north,t,site(ref).id),null);
      s.north[t].push(stop(ref));
    }
    const issue=P.issue(s.north,t,site(refs[2]).id);
    assert.equal(issue.code,'full');
    assert.ok(issue.message.includes(P.teams[t]+' has 8/8 cities'));
    assert.match(issue.hint,/strongholds.*separate/);
    assert.equal(P.issue(s.north,t,site(refs[3]).id),null);
    assert.equal(P.issue(s.north,t,site(refs[0]).id).code,'duplicate');
    assert.equal(P.issue(s.north,t,s.north[1-t][1].id).code,'partner');
  }
  P.validate(s);
  assert.equal(P.count(s.south[0],'C'),6);
});

test('Full strongholds leave cities available and explain what to change', () => {
  const s=northPlan();
  s.north[0].push(stop('I1'),stop('I3'));
  assert.equal(P.issue(s.north,0,site('J12').id),null);
  assert.equal(P.issue(s.north,1,site('Q1').id),null);
  const full=P.issue(s.north,0,site('I5').id);
  assert.equal(full.title,'Stronghold limit reached');
  assert.match(full.hint,/cities.*separate/);
  assert.equal(P.issue(s.north,0,site('M13').id).code,'landmark');
  assert.equal(P.replacements(s,site('A25').id).length,0);
  assert.equal(P.replacements(s,site('O1').id).length,0);
});

test('Swap previews are read-only, preserve waits and exclude broken connections', () => {
  for(const [a,b,target] of [['J12','J8','J6'],['I1','I3','I5']]){
    const s=northPlan();
    s.north[0].push(stop(a),stop(b));
    s.north[0].at(-1).wait=3;
    const before=structuredClone(s);
    const swaps=P.replacements(s,site(target).id);
    assert.ok(swaps.some(r=>r.old.ref===b));
    assert.ok(!swaps.some(r=>r.index<=1));
    for(const {index,after} of swaps){
      const trial=structuredClone(s);
      trial.north[0][index].id=site(target).id;
      P.validate(trial);
      assert.deepEqual(me(trial),after);
      assert.equal(after.stops.at(-1).wait,3);
      assert.equal(after.stops.length,14);
    }
    assert.deepEqual(s,before);
  }
});

test('Bad imports identify the offending alliance, plan, stop, tile and rule', () => {
  const s=northPlan();
  s.north[1].push(...['P12','P8','P6'].map(stop));
  assert.throws(()=>P.validate(s),/North · 9q6 · Stop 15 · P6.*8\/8 cities/);
  s.north=P.preset('north');
  s.south[0].push(null);
  assert.throws(()=>P.validate(s),/South · C0N · Stop 13.*missing/);
});

test('Capture schedules honor noon unlocks and separate daily limits', () => {
  const route = P.preset('north')[0];
  assert.deepEqual(P.timing(route,6).filter(n=>n.k==='C').map(n=>n.hour),
    [3,6,10,13,17,20].map(d=>(d-1)*24+18));
  assert.deepEqual(P.timing(['K1','K3','K5','K7'].map(stop),1).map(n=>n.hour),[1,2,25,26]);
  assert.deepEqual(P.timing(['J2','L2','N2'].map(stop),1).map(n=>n.hour),[61,62,73]);
  const third=P.timing(['K1','K3','K5'].map(stop),6)[2];
  assert.deepEqual([third.start,third.dailyWait,third.hour],[24,12,30]);
  const cities=P.timing(['J2','L2','N2'].map(stop),6);
  assert.deepEqual(cities.map(n=>n.start),[60,66,72]);
  assert.equal(cities[2].dailyWait,0);
  assert.equal(P.timing(['J2','L2','N2'].map(stop),1)[2].dailyWait,10);
});

test('Only held city hours earn dust, strongholds do not directly produce it', () => {
  const h = 49*24;
  const base = P.project([]);
  assert.equal(base.daily[1],0);
  assert.equal(base.daily[2],24*120);
  assert.equal(P.project(P.timing([stop('K1')],6)).gold,base.gold);
  assert.equal(P.project([{hour:h-1,rate:500},{hour:h,rate:600}]).gold,base.gold+500);
  assert.equal(P.level(14999),1);
  assert.equal(P.level(15000),2);
  assert.equal(P.level(3165000),20);
});

test('Slower capture and a delayed final city lower the finish', () => {
  const s=northPlan(), initial=me(s);
  assert.ok(me({...s,pace:[20,6]}).gold<initial.gold);
  s.north[0].at(-1).wait=48;
  assert.ok(me(s).gold < initial.gold);
  s.north[0].at(-1).wait=1176;
  assert.equal(me(s).cities,1500);
  assert.equal(P.options(s).length,0);
});

test('A reading overrides past production and wars, including a zero balance', () => {
  const flags={day:48,actual:0,net:40000};
  assert.equal(P.project([],flags).gold,24*120);
  assert.equal(P.project([],{...flags,actual:20000}).gold,20000+24*240);
  assert.equal(P.project([],{...flags,offset:-5000}).gold,0);
  assert.equal(P.project([],{day:48,actual:null}).gold,P.project([]).gold);
  assert.equal(P.project([],{centerDay:49,net:100}).gold,800+24*120);
});

test('Compare cities previews the actual rank change without editing either plan', () => {
  const s=northPlan(), initial=me(s), choices=P.options(s);
  assert.deepEqual(s,northPlan());
  assert.equal(initial.rank.size,112);
  assert.deepEqual([initial.rank.best,initial.rank.worst,initial.gold],[46,47,3145680]);
  assert.deepEqual(choices[0].picks.map(n=>n.ref),['J12','J8']);
  s.north[0].push(stop('J12'));
  assert.equal(me(s).rank.best,18);
  assert.ok(P.options(s).every(item=>item.picks.length===1));
  s.north[0].push(stop('J8'));
  const result=me(s);
  assert.deepEqual(result,choices[0].after);
  assert.deepEqual([result.rank.best,result.gold],[9,3868560]);
  assert.ok(result.gold > result.rank.top10);
  assert.equal(me({...s,rivalBonus:5}).rank.best,12);
  assert.equal(me({...s,rivalBonus:5}).gold,result.gold);
  assert.ok(me({...s,rivalPace:120}).rank.best<result.rank.best);
  assert.equal(me(northPlan()).rank.best,initial.rank.best);
});

test('Custom ranks include 9q6 and supplied rivals only, with ties and missing cutoffs', () => {
  const s={...northPlan(),field:'custom',day:48,custom:'3000000 100000\n2000000 -100000'};
  const result=me(s);
  assert.equal(result.rank.size,4);
  assert.equal(result.rank.partial,true);
  assert.deepEqual([result.rank.best,result.rank.worst],[1,2]);
  assert.equal(result.rank.top10,null);
  s.custom='3000000 200000';
  assert.equal(me(s).rank.best,2);
  s.offset[1]=100;
  assert.equal(me(s).rank.best,3);
  const cut=P.compare(11,Array.from({length:20},(_,i)=>i+1));
  assert.deepEqual([cut.best,cut.worst,cut.top10,cut.top20],[10,11,11,1]);
});

test('Reject malformed inputs and preserve an explicit zero rival reading', () => {
  assert.deepEqual(P.parseRivals('0, -120\n400 10'),[[0,-120],[400,10]]);
  for(const input of ['','12.5 1','nan 0','12 45 67'])assert.throws(()=>P.parseRivals(input));
  assert.throws(()=>P.validate({...northPlan(),actual:[0,null]}));
  assert.throws(()=>P.validate({...northPlan(),rivalBonus:-101}));
  const s=northPlan();
  s.north[0].push(stop('A25'));
  assert.throws(()=>P.validate(s));
});

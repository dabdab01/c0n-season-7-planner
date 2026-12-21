const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./model.js');
const site = ref => [...P.nodes.values()].find(n => n.ref === ref);
const stop = ref => ({id: site(ref).id, wait: 0});
const me = state => P.forecast(state)[0];

test('Abandoning the first stronghold preserves all captures and existing city income',()=>{
  const s=P.defaults(),before=me(s);
  const choice=P.abandon(s,site('K1').id);
  assert.deepEqual(s,P.defaults());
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
  assert.deepEqual(P.cancelAbandon(s,site('K1').id),P.defaults().north[0]);
});

test('At 8/8 the next capture can follow a release but still observes the daily limit',()=>{
  const s=P.defaults();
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
  const s=P.defaults();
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
  const s=P.defaults();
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
    const s=P.defaults();
    s.north[0][1].abandon=invalid;
    assert.throws(()=>P.validate(s),/stronghold the alliance still holds/);
  }
  const s=P.defaults();
  s.north[0].at(-1).wait=P.days*24;
  assert.equal(P.abandon(s,site('K1').id),null);
});

test('Both routes match the saved two-alliance plans on the 313-site map', () => {
  assert.equal(P.nodes.size, 313);
  const s = P.validate(P.defaults());
  for (const dir of ['north','south']) {
    const saved = require('../maps/c0n-9q6-' + dir + '.s7-plan.json').snapshot.plan.alliances;
    s[dir].forEach((route, t) => {
      assert.deepEqual(route.map(x=>x.id), saved.find(a=>a.name===P.teams[t]).sites.map(x=>x.id));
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
  const s = P.defaults(), r=s.north;
  r[0].push(...['J12','J8','I1','I3'].map(stop));
  P.validate(s);
  assert.equal(me(s).stops.at(-2).parent, 0);
  assert.match(P.check(r,0,site('J2').id), /C0N has 8\/8 cities.*up to 8 cities at once/);
  assert.match(P.check(r,0,site('I5').id), /C0N has 8\/8 strongholds.*up to 8 strongholds at once/);
  assert.deepEqual(P.options(s), []);
});

test('The eighth city is legal for both alliances and only a ninth city is blocked', () => {
  const s=P.defaults();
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
  const s=P.defaults();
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
    const s=P.defaults();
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
  const s=P.defaults();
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
  const s=P.defaults(), initial=me(s);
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
  const s=P.defaults(), initial=me(s), choices=P.options(s);
  assert.deepEqual(s,P.defaults());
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
  assert.equal(me(P.defaults()).rank.best,initial.rank.best);
});

test('Custom ranks include 9q6 and supplied rivals only, with ties and missing cutoffs', () => {
  const s={...P.defaults(),field:'custom',day:48,custom:'3000000 100000\n2000000 -100000'};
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
  assert.throws(()=>P.validate({...P.defaults(),actual:[0,null]}));
  assert.throws(()=>P.validate({...P.defaults(),rivalBonus:-101}));
  const s=P.defaults();
  s.north[0].push(stop('A25'));
  assert.throws(()=>P.validate(s));
});

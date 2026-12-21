const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('./model.js');
const site = ref => [...P.nodes.values()].find(n => n.ref === ref);
const stop = ref => ({id: site(ref).id, wait: 0});
const me = state => P.forecast(state)[0];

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
  assert.match(P.check(r,0,site('J2').id), /Eight cities/);
  assert.match(P.check(r,0,site('I5').id), /Eight strongholds/);
  assert.deepEqual(P.options(s), []);
});

test('Capture schedules honor noon unlocks and separate daily limits', () => {
  const route = P.preset('north')[0];
  assert.deepEqual(P.timing(route,6).filter(n=>n.k==='C').map(n=>n.hour),
    [3,6,10,13,17,20].map(d=>(d-1)*24+18));
  assert.deepEqual(P.timing(['K1','K3','K5','K7'].map(stop),1).map(n=>n.hour),[1,2,25,26]);
  assert.deepEqual(P.timing(['J2','L2','N2'].map(stop),1).map(n=>n.hour),[61,62,73]);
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

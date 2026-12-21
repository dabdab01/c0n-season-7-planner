const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('./model.js');
const position=(best,worst=best,partial=false)=>({best,worst,partial});
const tiers=reward=>reward.bands.map(b=>b.start);
const attack=(supports=1,center=false,share=50,target=1000000)=>({role:'attack',supports,center,share,target});
const defend=(supports=1,center=false)=>({role:'defense',supports,center});
const first=s=>P.forecast(P.validate(s))[0];

test('Merit can raise the settlement tier without changing Gold Dust or its leaderboard',()=>{
  const s=P.defaults(),before=P.forecast(s);
  assert.equal(before[0].merit,null);
  assert.deepEqual(tiers(before[0].reward),[21]);
  s.campaigns[0].merit=3;
  const [a,b]=P.forecast(s);
  assert.deepEqual(a.rank,before[0].rank);
  assert.equal(a.gold,before[0].gold);
  assert.deepEqual(a.daily,before[0].daily);
  assert.equal(a.reward.upgraded,true);
  assert.deepEqual(tiers(a.reward),[4]);
  assert.deepEqual(b,before[1]);
  assert.deepEqual(tiers(P.reward(position(15),1500000,position(3))),[4]);
  assert.deepEqual(tiers(P.reward(position(1),1500000,position(3))),[1]);
});

test('All six merit alternatives require their exact position band and Gold Dust minimum',()=>{
  for(const [a,b,min,tier] of [[1,1,2400000,2],[2,3,1200000,4],[4,10,600000,11],
    [11,20,500000,21],[21,50,400000,51],[51,80,300000,81]]){
    for(const place of [a,b]){
      assert.deepEqual(tiers(P.reward(position(130),min-1,position(place))),[121]);
      assert.deepEqual(tiers(P.reward(position(130),min,position(place))),[tier]);
    }
  }
  assert.deepEqual(tiers(P.reward(position(130),3000000,position(81))),[121]);
  assert.deepEqual(tiers(P.reward(position(3),4000000,position(2))),[2]);
});

test('Merit totals preserve ties and neither merit nor dust ties promise the higher tier',()=>{
  const m=P.meritRank({total:900,peers:[100,900,1100,1000]});
  assert.deepEqual(m,{best:3,worst:4});
  assert.deepEqual(tiers(P.reward(position(55),1300000,m)),[4,11]);
  assert.deepEqual(tiers(P.reward(position(10,11),900000,null)),[4,11]);
  assert.deepEqual(tiers(P.reward(position(10,11),1200000,position(2))),[4]);
  assert.deepEqual(P.meritRank({total:0,peers:[0,1]}),{best:2,worst:3});
});

test('A custom sample cannot establish a global reward tier',()=>{
  const s={...P.defaults(),field:'custom',custom:'0 0'};
  const a=first(s);
  assert.equal(a.rank.best,1);
  assert.deepEqual(tiers(a.reward),[]);
  s.campaigns[0].merit=3;
  assert.equal(first(s).reward.meritOnly,true);
  assert.deepEqual(tiers(first(s).reward),[4]);
  assert.equal(P.reward(position(1,1,true),800000,position(3,4)).uncertain,true);
});

test('Conquest models support losses, Center loss, our contribution and the 18% maximum',()=>{
  const resolve=r=>P.resolveBattle(1000000,r,5000).delta;
  assert.equal(resolve(attack()),15000);
  assert.equal(resolve(attack(4,true,100)),180000);
  assert.equal(resolve(attack(2,true,0)),0);
  assert.equal(resolve(defend(4,false)),-120000);
  assert.equal(resolve(defend(4,true)),-180000);
  assert.equal(resolve(defend(0,false)),0);
  assert.equal(resolve(null),5000);
  assert.equal(resolve({role:'skip'}),0);
  assert.equal(P.resolveBattle(0,defend(3,true)).delta,0);
  assert.equal(P.resolveBattle(10,null,-2500).delta,-10);
});

test('An outcome replaces the default once, updates later defenses and responds to the city route',()=>{
  const s=P.defaults(),base=first(s);
  s.net[0]=5000;
  const r=s.campaigns[0].rounds;
  r[0]=attack(4,true,100);
  r[1]=defend(2,true);
  r[2]={role:'skip'};
  const result=first(s);
  assert.equal(result.events[0].before,base.events[0].before);
  assert.equal(result.events[0].delta,180000);
  assert.equal(result.daily[23],base.daily[23]);
  assert.ok(result.events[1].before>=base.events[1].before+180000);
  assert.equal(result.events[1].delta,-Math.round(result.events[1].before*0.12));
  assert.deepEqual(result.events.slice(2).map(e=>e.delta),[0,5000,5000,5000,5000,5000]);
  assert.notDeepEqual(result.rank,base.rank);
  const pick=P.options(s)[0];
  s.west[0].push(...pick.picks.map(n=>({id:n.id,wait:0})));
  assert.deepEqual(first(s),pick.after);
  assert.ok(first(s).events[1].delta<result.events[1].delta);
});

test('A snapshot includes earlier wars and late losses can change the merit qualification',()=>{
  const s=P.defaults();
  s.day=47;s.actual[0]=1200000;s.campaigns[0].merit=3;
  const base=first(s);
  s.campaigns[0].rounds[6]=attack(4,true,100);
  const after=first(s);
  assert.equal(after.gold,base.gold);
  assert.deepEqual(after.events.map(e=>e.included),[true,true,true,true,true,true,true,false]);
  assert.deepEqual(tiers(after.reward),[4]);
  s.campaigns[0].rounds[7]=defend(4,true);
  const lost=first(s);
  assert.ok(lost.gold<1200000);
  assert.notDeepEqual(tiers(lost.reward),[4]);
  s.day=48;s.actual[0]=0;
  assert.equal(first(s).daily[48],0);
  assert.ok(first(s).events.every(e=>e.included));
});

test('Old plans retain flat round amounts and new campaign settings round-trip independently',()=>{
  const s=P.defaults();
  s.net=[-10000,15000];
  const legacy=structuredClone(s);
  delete legacy.campaigns;
  assert.deepEqual(P.forecast(P.loadPlan(legacy)),P.forecast(s));
  s.campaigns[0].merit={total:200,peers:[210,180]};
  s.campaigns[1].rounds[7]=attack(3,true,30);
  const saved=P.loadPlan(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(P.forecast(saved),P.forecast(s));
  assert.deepEqual(first(saved).merit,{best:2,worst:2});
  assert.equal(first(saved).events[7].delta,-10000);
  assert.equal(P.forecast(saved)[1].events[7].delta,45000);
});

test('Malformed merit totals, ranks, shares, outcomes and schedules fail validation',()=>{
  for(const merit of [0,1.2,1000,-1,'2',{}, {total:0,peers:[]},{total:10,peers:[-1]}]){
    const s=P.defaults();s.campaigns[0].merit=merit;
    assert.throws(()=>P.validate(s),/rank 1/);
  }
  for(const r of [attack(5),attack(0,false,101),attack(0,true,1,-1),defend(-2),defend(1,0),{role:'wrong'}]){
    const s=P.defaults();s.campaigns[0].rounds[1]=r;
    assert.throws(()=>P.validate(s),/Day 27/);
  }
  const s=P.defaults();s.campaigns[0].rounds.pop();
  assert.throws(()=>P.validate(s),/settings/);
});

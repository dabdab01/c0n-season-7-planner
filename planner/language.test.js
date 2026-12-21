const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const locale=require('./language.js');
const tr=require('./messages.js');
const P=require('./model.js');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');

test('C0N uses yellow across presets and r3d keeps orange in reordered territory lists',()=>{
  const atlas=vm.runInNewContext(read('atlas.js')+'\nAtlas',{Planner:P,tr});
  assert.equal(atlas.fills[0],'#FFDD18');
  assert.equal(atlas.fills[1],'#c03764');
  for(const name of ['west','west-backup','north','south']){
    const {alliances}=JSON.parse(read('../maps/c0n-9q6-'+name+'.s7-plan.json')).snapshot.plan;
    assert.equal(alliances.find(a=>a.name==='C0N').color,atlas.fills[0]);
  }
  const orange=atlas.territoryPalette('r3d',0);
  assert.equal(orange.fill,'#FF821B');
  assert.equal(atlas.territoryPalette('R3D',4).fill,orange.fill);
  assert.notEqual(atlas.territoryPalette('sfeo',2).fill,orange.fill);
});

test('Regional language detection respects script, preference order and fallback',()=>{
  for(const [tags,expected] of [
    [['ja-JP'],'ja'],[['id-ID','zh-SG'],'zh-Hans'],[['zh-CN'],'zh-Hans'],
    [['zh-Hant'],'zh-Hant'],[['zh-HK'],'zh-Hant'],[['zh-TW'],'zh-Hant'],
    [['zh-MO'],'zh-Hant'],[['zh-Hans-TW'],'zh-Hans'],[['en-GB','ja'],'en'],[['fr'],'en']
  ])assert.equal(locale.detect(tags),expected);
});

test('Stored preference survives reload, parent language works without browser storage',()=>{
  let stored='';
  function init(lang,blocked){
    const context={window:{frameElement:lang?{dataset:{plannerLanguage:lang}}:null},
      localStorage:{getItem(){if(blocked)throw Error();return stored},setItem(k,v){if(blocked)throw Error();stored=v}},
      navigator:{languages:['ja-JP']}};
    return vm.runInNewContext(read('language.js')+'\nLocale',context);
  }
  const first=init();
  assert.equal(first.current,'ja');
  first.set('zh-Hant',true);
  assert.equal(init().current,'zh-Hant');
  assert.equal(init('en',true).current,'en');
  const restricted=init(null,true);
  restricted.set('zh-Hans',true);
  assert.equal(restricted.current,'zh-Hans');
  assert.equal(init().current,'zh-Hant');
});

test('All translation keys and placeholders are present in all four languages',()=>{
  const args=text=>[...new Set(text.match(/\{\d+\}/g)||[])].sort();
  for(const [key,strings] of Object.entries(locale.messages)){
    assert.equal(strings.length,locale.languages.length,key);
    for(const value of strings){
      assert.ok(value.trim(),key);
      assert.deepEqual(args(value),args(strings[0]),key);
    }
  }
  for(const file of ['index.html','signin.html','app.js','atlas.js','model.js','signin.js','language.js']){
    for(const [,name] of read(file).matchAll(/data-(?:msg|aria|title)="(\w+)"/g)){
      if(name)assert.ok(locale.messages[name],name);
    }
    for(const [,key] of read(file).matchAll(/\btr\('(\w+)'(?=[,)])/g))assert.ok(locale.messages[key],key);
  }
});
test('Changing language keeps plans, forecasts and swaps identical while translating errors',()=>{
  const plan=P.defaults();
  const node=ref=>[...P.nodes.values()].find(n=>n.ref===ref);
  for(const ref of ['L16','H16'])plan.west[0].push({id:node(ref).id,wait:0});
  const baseline=JSON.stringify(plan);
  const errors=new Set();
  try{
    for(const language of locale.languages){
      locale.set(language);
      const me=P.forecast(plan)[0];
      assert.equal(me.rank.best,9);
      assert.equal(me.gold,3868560);
      assert.equal(me.stops[0].name,tr('S'));
      const issue=P.issue(plan.west,0,node('F16').id);
      assert.equal(issue.title,tr('titleC'));
      assert.match(issue.message,/8\/8/);
      errors.add(issue.message);
      assert.equal(P.replacements(plan,node('F16').id).find(s=>s.old.ref==='L16').after.rank.best,11);
      assert.equal(JSON.stringify(plan),baseline);
      for(const n of P.nodes.values())assert.ok(n.name);
      assert.throws(()=>P.parseRivals('bad'),e=>e.message===tr('invalidRow',1));
    }
  }finally{locale.set('en')}
  assert.equal(errors.size,4);
});

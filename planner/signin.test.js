const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {unlock}=require('./signin.js');

const userFile=process.env.C0N_LOGIN_FILE || join(__dirname,'../.private/alliances.json');
const deployed=process.env.C0N_VERIFY_HTML || join(__dirname,'../docs/index.html');
const offline=join(__dirname,'../outputs/C0N-Route-Planner.html');
const html=readFileSync(deployed,'utf8');
const bundle=JSON.parse(html.match(/<script id="sealed" type="application\/json">([^<]+)<\/script>/)[1]);

test('The published page shows the sign-in form before loading any map',()=>{
  assert.match(html,/id="signin"/);
  assert.match(html,/type="password"/);
  assert.match(html,/form-action 'none'/);
  assert.ok(!html.includes('id="workspace"'));
  assert.ok(!html.includes('const geography'));
  assert.ok(html.includes(readFileSync(join(__dirname,'signin.js'),'utf8')));
});
test('Incorrect details do not reveal the map',async()=>{
  await assert.rejects(unlock(bundle,'guest','invalid'),{name:'OperationError'});
});
test('The deployment opens the exact offline app with the local login only',
  {skip:!process.env.C0N_LOGIN_FILE && !require('node:fs').existsSync(userFile)},async()=>{
    const {username,password}=JSON.parse(readFileSync(userFile,'utf8'));
    assert.ok(!html.includes(password));
    const content=await unlock(bundle,username,password);
    assert.ok(content===readFileSync(offline,'utf8'));
    await assert.rejects(unlock(bundle,username+'x',password),{name:'OperationError'});
    await assert.rejects(unlock(bundle,username,password+'x'),{name:'OperationError'});
  });

// Build the standalone version from the same files used in the project.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {Script} from 'node:vm';
import {randomBytes,pbkdf2Sync,createCipheriv} from 'node:crypto';

const here = name => new URL(name, import.meta.url);
const read = name => readFileSync(here(name), 'utf8');
const scripts = [];
const shell = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n'+read('style.css')+'\n</style>')
  .replace(/<script src="([a-z]+\.js)" defer><\/script>\n/g, (_, name) => {
    const source = read(name).replace(/ · <a href="\.\.\/maps\/season-vii-map-full\.png"[^>]*>[^<]*<\/a>/, '');
    if (/<\/script/i.test(source)) throw Error('Unexpected closing script in '+name);
    scripts.push(source);
    return '';
  });
if (scripts.length!==6 || /\b(?:src|href)="(?!https:)/.test(shell)) throw Error('Check offline assets.');
new Script(scripts.join('\n'));
const result = shell.replace('</body>', () => scripts.map(js=>'<script>\n'+js+'\n</script>\n').join('')+'</body>');
const pages = process.argv.includes('--pages');
function buildLogin(html) {
  const credentials = process.env.C0N_LOGIN_FILE || here('../.private/alliances.json');
  let account;
  try { account=JSON.parse(readFileSync(credentials,'utf8')); }
  catch { throw Error('Pages requires a local login file. See the deployment notes.'); }
  const {username,password}=account;
  if(typeof username!=='string'||!username.trim()||username.length>80||typeof password!=='string'
    ||password.length<16||password.length>256||/[\r\n]/.test(username+password))throw Error('Invalid shared login format.');
  const salt=randomBytes(16),iv=randomBytes(12),iterations=600000;
  const input=JSON.stringify([username.trim().toLowerCase(),password]);
  const key=pbkdf2Sync(input,salt,iterations,32,'sha256');
  const cipher=createCipheriv('aes-256-gcm',key,iv);
  const ciphertext=Buffer.concat([cipher.update(html,'utf8'),cipher.final(),cipher.getAuthTag()]);
  const bundle={iterations,salt:salt.toString('base64'),iv:iv.toString('base64'),ciphertext:ciphertext.toString('base64')};
  const script=read('signin.js');
  new Script(script);
  const page=read('signin.html')
    .replace('__SEALED_PLANNER__',()=>JSON.stringify(bundle))
    .replace('__LANGUAGE_SCRIPT__',()=>read('language.js'))
    .replace('__SIGNIN_SCRIPT__',()=>script);
  if(page.includes(password)||!page.includes(bundle.ciphertext))throw Error('Refusing to publish an invalid login page.');
  return page;
}
const dir = pages ? '../docs/' : '../outputs/';
mkdirSync(here(dir), {recursive:true});
writeFileSync(here(dir+(pages ? 'index.html' : 'C0N-Route-Planner.html')), pages ? buildLogin(result) : result);
if (pages) writeFileSync(here(dir+'.nojekyll'), '');

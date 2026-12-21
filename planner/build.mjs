// Build the standalone version from the same files used in the project.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {Script} from 'node:vm';

const here = name => new URL(name, import.meta.url);
const read = name => readFileSync(here(name), 'utf8');
const scripts = [];
const shell = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n'+read('style.css')+'\n</style>')
  .replace(/<script src="([a-z]+\.js)" defer><\/script>\n/g, (_, name) => {
    const source = read(name);
    if (/<\/script/i.test(source)) throw Error('Unexpected closing script in '+name);
    scripts.push(source);
    return '';
  });
if (scripts.length!==4 || /\b(?:src|href)="(?!https:)/.test(shell)) throw Error('Check offline assets.');
new Script(scripts.join('\n'));
const result = shell.replace('</body>', () => scripts.map(js=>'<script>\n'+js+'\n</script>\n').join('')+'</body>');
const pages = process.argv.includes('--pages');
const dir = pages ? '../docs/' : '../outputs/';
mkdirSync(here(dir), {recursive:true});
writeFileSync(here(dir+(pages ? 'index.html' : 'C0N-Route-Planner.html')), result);
if (pages) writeFileSync(here(dir+'.nojekyll'), '');

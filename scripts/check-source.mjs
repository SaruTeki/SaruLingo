import {readdirSync,readFileSync,mkdirSync,statSync} from 'node:fs';
import {join,relative} from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('..',import.meta.url));
const omitted=new Set(['.git','node_modules','build','dist','release']);const files=[];
function walk(folder){for(const name of readdirSync(folder)){if(omitted.has(name))continue;const file=join(folder,name);if(statSync(file).isDirectory())walk(file);else files.push(file);}}
walk(root);const errors=[];const approvedKeyHash=readFileSync(join(root,'scripts/public-key-sha256.txt'),'utf8').trim();
const textFiles=files.filter(file=>/\.(?:[cm]?js|tsx?|json|md|txt|ps1|xaml|cs|yml|yaml|manifest)$/.test(file));
for(const file of textFiles){const text=readFileSync(file,'utf8');const name=relative(root,file).replaceAll('\\','/');
 if(/[A-Za-z]:[\\/]+Users[\\/]+(?!Public\b)[^\\/\s"']+/i.test(text))errors.push(name+': personal absolute path');
 if(/gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|-----BEGIN (?:RSA |OPENSSH )?PRIVATE KEY-----/.test(text))errors.push(name+': credential-like content');
 for(const value of text.match(/AIza[\w-]{30,}/g)||[])if(createHash('sha256').update(value).digest('hex')!==approvedKeyHash)errors.push(name+': unexpected API key');
}
for(const file of files){const name=relative(root,file).replaceAll('\\','/');if(/(?:^|\/)(?:settings\.json|native-settings\.json|\.env(?:\..*)?|commandes\.log)$/.test(name))errors.push(name+': private file');}
const license=readFileSync(join(root,'LICENSE'),'utf8');if(!license.includes('GNU GENERAL PUBLIC LICENSE'))errors.push('GPL license missing');
for(const locale of ['fr','en','de','es','pt-BR'])JSON.parse(readFileSync(join(root,'docs/guide/locales/'+locale+'.json'),'utf8'));
if(!readFileSync(join(root,'src/userplugins/saruTranslate/identity.ts'),'utf8').includes('282203638540009482n'))errors.push('Creator identity changed');
const packageVersion=JSON.parse(readFileSync(join(root,'package.json'),'utf8')).version;
if(!readFileSync(join(root,'src/userplugins/saruTranslate/version.ts'),'utf8').includes('VERSION = "'+packageVersion+'"'))errors.push('version.ts does not match package.json');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
mkdirSync(join(root,'build'),{recursive:true});console.log('OK: source/private-file checks, public upstream key allowlist, creator, GPL and five guide languages.');

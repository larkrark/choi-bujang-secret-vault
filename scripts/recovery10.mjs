import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, mkdirSync, appendFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';

const version = 'ae05c3ae2f859a2018aaa4db5c5aa036aa44f338';
const root = 'artifacts/recovery10/';
const read = file => JSON.parse(readFileSync(root + file,'utf8'));
const save = (file,value) => writeFileSync(root + file, JSON.stringify(value,null,2));
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const original = path => execFileSync('git',['show',version+':'+path],{encoding:'utf8'});
const source = {version, decider:original('src/decider.mjs'),
  routes:JSON.parse(original('aleph.config.json')).allowedRoutes,
  dbPolicyHash:'cdba974b9e1f0d26c82718f576dec37d8ffd458b7301b775d067363d92e50eb5'};
const mode = process.argv[2];
if (mode === 'backup') {
  mkdirSync(root,{recursive:true});
  writeFileSync(root+'backup.json',JSON.stringify(source,null,2),{flag:'wx'});
  writeFileSync(root+'sha256',hash(source),{flag:'wx'});
}
const backup = read('backup.json');
if (hash(backup)!==hash(source) || hash(backup)!==readFileSync(root+'sha256','utf8'))
  throw Error('Backup integrity failure');
console.log(version,hash(backup));
const changed = {...backup, routes:backup.routes.filter(route=>route!=='GET /api/notes/:id')};
if (mode === 'simulate') writeFileSync(root+'trial.json',JSON.stringify(changed,null,2),{flag:'wx'});
if (mode !== 'backup') {
  const trial = read('trial.json');
  if (isDeepStrictEqual(trial,backup)) console.log('No differences');
  else {
    if (!isDeepStrictEqual(trial,changed)) throw Error('Unexpected changes; no action');
    console.log('Trial only: restore GET /api/notes/:id');
    if (mode === 'restore') {
      save('trial.json',{...trial,routes:backup.routes});
      if (hash(read('trial.json'))!==hash(backup)) throw Error('Restore mismatch');
      appendFileSync(root+'audit.log',new Date().toISOString()+' '+hash(backup)+' restored trial routes\n');
      console.log('Verified restored copy');
    }
  }
}

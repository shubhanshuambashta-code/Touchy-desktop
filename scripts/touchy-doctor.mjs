import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const platform=process.platform;
console.log(`Touchy desktop prerequisites (${platform})`);
let missing=0;
function command(name,args=['--version'],required=true){
  const result=spawnSync(name,args,{encoding:'utf8',windowsHide:true});
  const ok=!result.error && result.status===0;
  console.log(`${ok?'OK':'MISSING'} ${name}${ok?': '+(result.stdout||result.stderr).split('\n')[0]:''}`);
  if(!ok && required)missing++;
  return ok;
}
command('bun'); command('cargo'); command('rustc');
if(platform==='win32'){
  if(!command('py',['-3','--version'],false))command('python');
  console.log('CHECK Microsoft C++ Build Tools and WebView2 must be installed for native builds.');
}else if(platform==='linux'){
  command('python3');command('pkg-config',['--exists','webkit2gtk-4.1']);
  command('pkg-config',['--exists','ayatana-appindicator3-0.1']);
  console.log(`SESSION ${process.env.XDG_SESSION_TYPE||'unknown'} / ${process.env.XDG_CURRENT_DESKTOP||'unknown'}`);
  if(process.env.XDG_SESSION_TYPE==='wayland')console.log('CHECK Wayland capture/input requires compositor-specific permissions and tools; see linux/quick_start.md.');
  else {command('xdotool', ['--version'], false);command('wmctrl',['-m'],false);}
}else{
  console.log('This edition targets Windows and Linux.');missing++;
}
console.log(`${existsSync(path.join(root,'.env'))?'OK':'CONFIGURE'} private .env (copy .env_example; never commit credentials)`);
console.log(`${existsSync(path.join(root,'.venv'))?'OK':'SETUP'} Python virtual environment`);
console.log('UI shortcut: Ctrl+Shift+Space. Closing the bar hides it; use the tray to open or exit.');
console.log(`${existsSync(path.join(root,'python','wake_models','vosk-model-small-en-us-0.15','am','final.mdl'))?'OK':'SETUP'} Touchy voice model (python python/setup_touchy_wake.py)`);
console.log('Voice wake: say Touchy or Hey Touchy. Voice input needs microphone access and a configured speech provider.');
console.log(missing?`${missing} required tool(s) missing; use the platform setup guide.`:'Command-line prerequisite checks passed. Native runtime testing is still required.');
process.exitCode=missing?1:0;

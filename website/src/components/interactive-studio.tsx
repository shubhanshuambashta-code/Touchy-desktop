import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, ArrowUpRight, Check, ChevronRight, FileText, Pause, Play, RotateCcw, X } from 'lucide-react';
import { routines, matchRecipe } from '@/lib/demo-recipes';
import { useDemoPlayback } from '@/lib/use-demo-playback';
import './interactive-studio.css';

type Playback = ReturnType<typeof useDemoPlayback>;

function ExecutionTimeline({ playback }: { playback: Playback }) {
  const { recipe, step, status, progress } = playback;
  return <div className="live-timeline" aria-live="polite">
    <div className="live-timeline-header"><span>EXECUTION LEDGER</span><span>{status === 'complete' ? 'PREVIEW VERIFIED' : status.toUpperCase()}</span></div>
    <div className="live-progress" role="progressbar" aria-label="Simulation progress" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></div>
    {recipe.steps.map((label, i) => <div key={label} className={`live-step ${i <= step ? 'live-step-done' : ''} ${status === 'running' && i === step + 1 ? 'live-step-current' : ''}`}><span>{i <= step ? <Check size={12} /> : `0${i + 1}`}</span><p>{label}</p><small>{['OBSERVE', 'PLAN', 'ACT'][i]}</small></div>)}
    {status === 'cancelled' && <p className="live-cancelled">Preview stopped. No desktop action was performed.</p>}
  </div>;
}

function ResultPreview({ choice, complete }: { choice: number; complete: boolean }) {
  return <div className={`live-result ${complete ? 'live-result-ready' : ''}`}>
    <div className="live-result-label">{complete ? 'SIMULATED RESULT' : 'RESULT PREVIEW'}</div>
    {!complete ? <p className="live-result-waiting">Run the routine to see what happens.</p> : choice === 0 ? <div className="result-files">{['Project notes.md', 'Meeting notes.md', 'Research notes.md'].map((f, i) => <div key={f}><FileText size={17}/><span>{f}<small>Workspace / {i === 1 ? 'Notes' : 'Projects'}</small></span><Check size={13}/></div>)}</div>
      : choice === 1 ? <div className="result-track"><div className="audio-bars" aria-hidden="true">{[30,62,44,85,55,72,38,65,42,80,55,35].map((h,i)=><i key={i} style={{height:`${h}%`,animationDelay:`${i*.08}s`}}/>)}</div><strong>Midnight City</strong><span>Example track ready to play</span><small>Preview only · no real audio</small></div>
      : choice === 2 ? <div className="result-links"><a href="#docs">Touchy keyboard shortcuts <ArrowUpRight size={13}/></a><a href="#docs">Windows & Linux setup <ArrowUpRight size={13}/></a><small>Example results from this website</small></div>
      : choice === 3 ? <div className="result-terminal"><span>$ workspace prepare --preview</span><span>✓ Project folder identified</span><span>✓ Terminal action prepared</span><span>Review the plan before desktop execution.</span></div>
      : choice === 4 ? <div className="result-light"><div/><strong>Workspace lighting</strong><span>White · 70% brightness</span></div>
      : choice === 5 ? <div className="result-simple"><strong>Audio muted</strong><span>Your example workspace is quiet.</span><div className="mute-line"/></div>
      : choice === 6 ? <div className="result-simple"><strong>Ready to lock</strong><span>The desktop app would secure your workstation.</span><small>Browser preview stays open.</small></div>
      : <div className="result-simple"><strong>Export control found</strong><span>H.264 · 1920 × 1080</span><span className="result-export">Export video <ArrowUpRight size={13}/></span></div>}
  </div>;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const [browsing, setBrowsing] = useState(false);
  const [message, setMessage] = useState('');
  const playback = useDemoPlayback();
  const filtered = routines.map((recipe, index) => ({ ...recipe, index })).filter(r => !query.trim() || `${r.name} ${r.prompt} ${r.group}`.toLowerCase().includes(query.toLowerCase()));
  const visible = filtered.length ? filtered : routines.map((r,index)=>({...r,index}));
  useEffect(() => {
    if (open) { dialog.current?.showModal(); requestAnimationFrame(() => input.current?.focus()); }
    else dialog.current?.close();
  }, [open]);
  function close() { playback.reset(); setMessage(''); setQuery(''); setSelected(0); setBrowsing(false); onClose(); }
  function run(index: number) { setQuery(routines[index].prompt); setMessage(''); playback.run(index); }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (playback.status === 'running') return;
    const match = browsing || !query.trim() ? visible[selected % visible.length].index : matchRecipe(query);
    if (match === null) { setMessage('This browser demo supports the sample routines below. Choose one to explore.'); return; }
    run(match);
  }
  return <dialog className="command-palette" ref={dialog} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}} aria-labelledby="palette-title">
    <div className="palette-heading"><div><img src="/touchy-mark.svg" alt="" width="27" height="27"/><span id="palette-title">Try Touchy</span><span className="palette-preview-badge">BROWSER PREVIEW</span></div><button onClick={close} aria-label="Close command palette"><X size={18}/></button></div>
    <form onSubmit={submit} className="palette-input-row"><label htmlFor="palette-query" className="sr-only">What should Touchy do?</label><input ref={input} id="palette-query" placeholder="What would you like to get done?" value={query} maxLength={200} onChange={e=>{setQuery(e.target.value);setSelected(0);setBrowsing(false);setMessage('');}} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setBrowsing(true);setSelected(i=>(i+1)%visible.length);}if(e.key==='ArrowUp'){e.preventDefault();setBrowsing(true);setSelected(i=>(i-1+visible.length)%visible.length);}}} autoComplete="off"/><button type="submit" aria-label="Run selected preview" disabled={playback.status==='running'}>{playback.status==='running'?<span className="spinner"/>:<ArrowUp size={18}/>}</button></form>
    {message && <p className="palette-message" role="status">{message}</p>}
    {playback.status === 'idle' ? <div className="palette-options"><span className="micro-label">{filtered.length ? 'SUGGESTED ROUTINES' : 'TRY ONE OF THESE INSTEAD'}</span>{visible.map((r,i)=><button key={r.name} className={selected===i?'palette-option-selected':''} onMouseEnter={()=>setSelected(i)} onClick={()=>run(r.index)}><r.icon size={18}/><span>{r.name}<small>{r.prompt}</small></span><ChevronRight size={14}/></button>)}</div> : <div className="palette-playback" onClickCapture={event=>{if(event.target instanceof Element && event.target.closest('a[href^="#"]'))close();}}><ExecutionTimeline playback={playback}/><ResultPreview choice={playback.choice} complete={playback.status==='complete'}/><div className="live-controls">{playback.status==='running'?<><button onClick={playback.pause}><Pause size={14}/>Pause</button><button onClick={playback.cancel}><X size={14}/>Stop</button></>:playback.status==='paused'?<><button onClick={playback.resume}><Play size={14}/>Continue</button><button onClick={playback.cancel}><X size={14}/>Stop</button></>:<button onClick={()=>{playback.reset();setQuery('');input.current?.focus();}}><RotateCcw size={14}/>Try another command</button>}</div></div>}
    <div className="palette-footer"><span>↑ ↓ to browse · Enter to run · Esc to close</span><span>Simulated actions · your desktop stays untouched</span></div>
  </dialog>;
}

export function ShortcutKeyboard({ onOpen }: { onOpen: () => void }) {
  const [pressed, setPressed] = useState<string[]>([]);
  const [last, setLast] = useState('Click the shortcut keys or use your keyboard.');
  const [modifiers, setModifiers] = useState<string[]>([]);
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{if(!e.repeat)setPressed(p=>p.includes(e.code)?p:[...p,e.code]);};
    const up=(e:KeyboardEvent)=>setPressed(p=>p.filter(k=>k!==e.code));
    const clear=()=>setPressed([]);
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);};
  },[]);
  function modifier(name:string){setModifiers(m=>m.includes(name)?m.filter(x=>x!==name):[...m,name]);setLast(`${name==='Control'?'Ctrl':'Shift'} selected. Add the other key, then Space.`);}
  function space(){if(modifiers.includes('Control')&&modifiers.includes('Shift')){setModifiers([]);setLast('Shortcut complete. Hello, Touchy.');onOpen();}else setLast('Select Ctrl and Shift first, then press Space.');}
  return <div className="shortcut-keyboard"><span className="micro-label">A SHORTCUT YOU CAN ACTUALLY TRY</span><div className="keyboard-rows" role="group" aria-label="Interactive shortcut keyboard">{['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row=><div className="keyboard-row" key={row}>{row.split('').map(key=><button key={key} aria-label={`Preview key ${key}`} className={pressed.includes(`Key${key}`)?'key-down':''} onClick={()=>setLast(`${key} pressed. Use Ctrl + Shift + Space to summon Touchy.`)}>{key}</button>)}</div>)}<div className="keyboard-row keyboard-bottom"><button className={modifiers.includes('Control')||pressed.some(k=>k.startsWith('Control'))?'key-down':''} onClick={()=>modifier('Control')} aria-pressed={modifiers.includes('Control')}>Ctrl</button><button className={modifiers.includes('Shift')||pressed.some(k=>k.startsWith('Shift'))?'key-down':''} onClick={()=>modifier('Shift')} aria-pressed={modifiers.includes('Shift')}>Shift</button><button className={`keyboard-space ${pressed.includes('Space')?'key-down':''}`} onClick={space}>Space</button></div></div><p className="keyboard-feedback" role="status">{last}</p><button className="text-button" onClick={onOpen}>Open command preview <ArrowUpRight size={15}/></button><span className="keyboard-note">Ctrl + Shift + Space · while this webpage is focused</span></div>;
}

export function ActionPlayground({ onOpen }: { onOpen: () => void }) {
  const [filter,setFilter]=useState('All actions');
  const playback=useDemoPlayback(1);
  return <div className="action-playground"><div className="playground-menu"><div className="filter-row" role="group" aria-label="Filter quick actions">{['All actions','Workspace','Media','System'].map(f=><button key={f} onClick={()=>setFilter(f)} className={filter===f?'filter-active':''} aria-pressed={filter===f}>{f}</button>)}</div><div className="routine-grid">{routines.map((r,i)=>filter==='All actions'||filter===r.group?<button key={r.name} onClick={()=>playback.select(i)} className={`routine ${playback.choice===i?'routine-selected':''}`} aria-pressed={playback.choice===i}><r.icon size={19}/><span>{r.name}<small>{r.group}</small></span><ArrowUpRight size={14}/></button>:null)}</div><button className="text-button playground-palette-link" onClick={onOpen}>Or say it your way <ArrowUpRight size={14}/></button></div><div className="playground-workspace"><div className="playground-title"><span className="micro-label">LIVE DESKTOP SIMULATION</span><span className="simulation-dot"/></div><h3>{playback.recipe.name}</h3><p>{playback.recipe.detail}</p><ExecutionTimeline playback={playback}/><ResultPreview choice={playback.choice} complete={playback.status==='complete'}/><div className="live-controls">{playback.status==='running'?<><button className="live-primary" onClick={playback.pause}><Pause size={14}/>Pause preview</button><button onClick={playback.cancel}><X size={14}/>Stop preview</button></>:playback.status==='paused'?<><button className="live-primary" onClick={playback.resume}><Play size={14}/>Continue preview</button><button onClick={playback.cancel}><X size={14}/>Stop preview</button></>:<button className="live-primary" onClick={()=>playback.run()}>{playback.status==='complete'?<RotateCcw size={14}/>:<Play size={14}/>} {playback.status==='complete'?'Replay routine':'Run routine preview'}</button>}<button onClick={playback.reset} disabled={playback.status==='idle'}><RotateCcw size={14}/>Reset</button></div><p className="playground-note">This is an interactive browser preview. No commands run on your computer.</p></div></div>;
}

export function CompanionPlayground() {
  const [mode,setMode]=useState<'media'|'browser'|'lights'>('media');
  const [playing,setPlaying]=useState(false);
  const [volume,setVolume]=useState(60);
  const [brightness,setBrightness]=useState(70);
  const [address,setAddress]=useState('https://example.com');
  const [opened,setOpened]=useState('');
  const [notice,setNotice]=useState('Choose a control on the phone to update the desktop preview.');
  function send(e:FormEvent){e.preventDefault();try{const url=new URL(address);if(!['http:','https:'].includes(url.protocol))throw new Error();setOpened(url.hostname);setNotice(`Link delivered to the simulated desktop: ${url.hostname}`);}catch{setNotice('Enter a complete http:// or https:// address.');}}
  return <div className="remote-playground"><div className="remote-phone"><div className="remote-phone-top"><img src="/touchy-mark.svg" width="25" height="25" alt=""/><strong>touchy.</strong><span>PREVIEW</span></div><div className="remote-modes" role="group" aria-label="Companion preview controls">{(['media','browser','lights']as const).map(m=><button key={m} onClick={()=>setMode(m)} aria-pressed={mode===m} className={mode===m?'remote-mode-selected':''}>{m}</button>)}</div><span className="micro-label">CONTROL YOUR EXAMPLE DESKTOP</span>{mode==='media'?<div className="remote-controller"><div className={`remote-album ${playing?'remote-album-playing':''}`}><div className="audio-bars" aria-hidden="true">{[35,68,45,85,60,75,43,65].map((h,i)=><i key={i} style={{height:`${h}%`}}/>)}</div></div><h4>Evening focus</h4><p>A playlist for getting things done</p><button className="remote-play" aria-label={playing?'Pause simulated music':'Play simulated music'} onClick={()=>{setPlaying(v=>!v);setNotice(playing?'Simulated desktop playback paused.':'Simulated desktop playback started.');}}>{playing?<Pause size={19}/>:<Play size={19}/>}</button><label htmlFor="remote-volume">Desktop volume <span>{volume}%</span></label><input id="remote-volume" type="range" min="0" max="100" value={volume} onChange={e=>{setVolume(Number(e.target.value));setNotice(`Simulated desktop volume: ${e.target.value}%`);}}/></div>:mode==='browser'?<form className="remote-controller remote-url" onSubmit={send}><label htmlFor="remote-address">Send a page to your PC</label><input id="remote-address" value={address} onChange={e=>setAddress(e.target.value)} placeholder="https://example.com" type="text" inputMode="url" maxLength={250}/><button type="submit">Send link <ArrowUpRight size={15}/></button><p>The preview displays the address without visiting it.</p></form>:<div className="remote-controller"><div className="remote-lamp" style={{opacity:.2+brightness/125}}/><h4>Workspace lighting</h4><p>Your light. Your brightness.</p><label htmlFor="remote-brightness">Brightness <span>{brightness}%</span></label><input id="remote-brightness" type="range" min="0" max="100" value={brightness} onChange={e=>{setBrightness(Number(e.target.value));setNotice(`Simulated workspace brightness: ${e.target.value}%`);}}/></div>}<span className="remote-phone-note">ANDROID COMPANION SIMULATION</span></div><div className="remote-desktop"><div className="remote-desktop-title"><span className="window-dots"><i/><i/><i/></span><span>Example desktop</span><span className="status-dot"/></div><div className="remote-desktop-screen" style={{background:`radial-gradient(ellipse at 50% 10%,rgb(${Math.round(25+brightness*.55)},${Math.round(25+brightness*.55)},${Math.round(25+brightness*.55)}),#171717 75%)`}}><span className="micro-label">THE RECEIVING END</span>{mode==='media'?<div className="remote-received"><span className="remote-received-tag">MEDIA CONTROL</span><strong>{playing?'Now playing':'Playback paused'}</strong><span>Evening focus</span><div className="remote-volume-track"><i style={{width:`${volume}%`}}/></div><small>Desktop volume: {volume}%</small></div>:mode==='browser'?<div className="remote-received"><span className="remote-received-tag">BROWSER CONTROL</span><strong>{opened||'Waiting for a link'}</strong><span>{opened?'Page received in the preview':'Send an address from the phone'}</span></div>:<div className="remote-received"><span className="remote-received-tag">WORKSPACE LIGHTING</span><strong>{brightness}% brightness</strong><span>White ambient light</span><div className="remote-light-received" style={{opacity:brightness/100}}/></div>}</div><div className="remote-receipt" role="status"><Check size={14}/>{notice}</div><p className="playground-note">Controls are linked within this page. Real remote control needs the paired desktop app.</p></div></div>;
}

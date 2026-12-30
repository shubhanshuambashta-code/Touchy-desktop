import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUpRight, ArrowUp, Check, ChevronDown, ChevronRight, Copy, FileText, Folder, Globe, Menu, Mic, Monitor, MousePointer2, AudioLines, Play, Search, ShieldCheck, ListChecks, Terminal, X } from 'lucide-react';
import { CinematicFooter } from '@/components/ui/motion-footer';
import FooterDemo from '@/components/ui/demo';
import { routines } from '@/lib/demo-recipes';
import { AiOptions } from '@/components/ai-options';
import { SourceDownload } from '@/components/source-download';
import { CommandPalette, ShortcutKeyboard, ActionPlayground, CompanionPlayground } from '@/components/interactive-studio';

const upstream = 'https://github.com/KingSahil/Blinky';

const files = [
  { name: 'Project notes.md', kind: 'Markdown document', size: '12 KB', path: 'Workspace / Projects / Touchy', date: 'Today, 10:24' },
  { name: 'Design exploration.fig', kind: 'Design file', size: '2.4 MB', path: 'Workspace / Design', date: 'Yesterday, 16:10' },
  { name: 'Meeting notes.md', kind: 'Markdown document', size: '8 KB', path: 'Workspace / Notes', date: 'Today, 09:00' },
  { name: 'Touchy logo.svg', kind: 'SVG image', size: '4 KB', path: 'Workspace / Brand', date: 'Yesterday, 12:45' },
  { name: 'Research notes.md', kind: 'Markdown document', size: '16 KB', path: 'Workspace / Research', date: 'Monday, 14:12' },
];
type Info = 'docs' | 'privacy' | 'changelog' | 'terms' | 'support' | null;

function Brand({ small = false }: { small?: boolean }) {
  return <a href="#" className={`brand ${small ? 'brand-small' : ''}`} aria-label="Touchy home"><img src="/touchy-mark.svg" alt="" width="38" height="38" /><span>touchy<span className="brand-period">.</span></span></a>;
}
function Tag({ children }: { children: ReactNode }) { return <div className="eyebrow">{children}</div>; }
function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const resetRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(resetRef.current), []);
  async function copy() {
    try { await navigator.clipboard.writeText(code); setCopied(true); setFailed(false); clearTimeout(resetRef.current); resetRef.current = setTimeout(() => setCopied(false), 2000); }
    catch { setFailed(true); }
  }
  return <div className="code-block"><pre><code>{code}</code></pre><button onClick={copy} aria-label="Copy setup commands">{copied ? <Check size={17} /> : <Copy size={17} />}</button><span className="sr-only" role="status">{copied ? 'Commands copied' : failed ? 'Copy unavailable. Select the commands to copy them manually.' : ''}</span></div>;
}

function WindowsSetupGuide({ compact = false }: { compact?: boolean }) {
  const [folder, setFolder] = useState('');
  const path = folder.trim().replace(/^"|"$/g, '');
  const absolute = /^(?:[a-z]:\\|\\\\[^\\]+\\[^\\]+)/i.test(path);
  const invalid = Boolean(path) && (!absolute || /[\r\n]/.test(path) || /^c:\\windows\\system32(?:\\|$)/i.test(path));
  const prefix = path && !invalid ? `Set-Location -LiteralPath '${path.replace(/'/g, "''")}'\n` : '';
  const setup = 'powershell -ExecutionPolicy Bypass -File ".\\setup.ps1" -SkipMobile';
  const run = 'powershell -ExecutionPolicy Bypass -File ".\\run.ps1" -NoDocker -NoMobile';
  const field = compact ? 'windows-folder-download' : 'windows-folder-docs';
  return <div className="windows-setup-guide">
    <h4>1. Open the Touchy folder.</h4><p>Extract the source ZIP, then open the folder containing <code>setup.ps1</code>, <code>run.ps1</code>, and <code>package.json</code>. In File Explorer’s address bar, type <code>powershell</code> and press Enter. This opens PowerShell in the right folder.</p>
    <p className="windows-folder-warning">If your prompt says <code>PS C:\Windows\System32&gt;</code>, change to the Touchy folder first.</p>
    <label htmlFor={field}>Already opened PowerShell elsewhere? Paste your Touchy folder path <span>(optional)</span></label>
    <input id={field} type="text" value={folder} onChange={event => setFolder(event.target.value)} placeholder="e.g. C:\Users\You\Downloads\Touchy" spellCheck={false} autoComplete="off" aria-invalid={invalid} aria-describedby={`${field}-hint`} />
    <p className="small-note" id={`${field}-hint`}>{invalid ? 'Enter the full Windows path to the extracted Touchy folder, not Windows System32. Keep it on one line.' : 'Use the actual folder on your computer. The path stays in this browser and is only used to format the commands below.'}</p>
    {!invalid && <><h4>2. Run setup and let it finish.</h4><CodeBlock code={prefix + setup} /><p>Answer <strong>Y</strong> when setup offers to install missing tools such as Bun or Rust. Wait for setup to finish before launching Touchy. <code>-SkipMobile</code> sets up the desktop without mobile dependencies.</p>
      <h4>3. Start the desktop app.</h4><CodeBlock code={prefix + run} /><p>The launcher finds Bun in its usual installation folder even if your terminal’s PATH has not refreshed. These flags start the desktop without Docker search or the mobile companion.</p></>}
    <details className="windows-setup-errors"><summary>Troubleshooting Windows setup</summary><dl>
      <dt>“setup.ps1 does not exist”</dt><dd>PowerShell is in the wrong folder, or the ZIP has not been extracted. Open the folder containing setup.ps1 and repeat step 1.</dd>
      <dt>“bun is not recognized”</dt><dd>Setup has not installed Bun yet, or the terminal has an old PATH. Complete step 2, then use run.ps1 in step 3. Do not run the direct bun command before setup finishes.</dd>
      <dt>Missing Microsoft C++ Build Tools</dt><dd>Install Visual Studio Build Tools with the “Desktop development with C++” workload and Windows SDK. The native desktop app also needs Rust, Python, and WebView2. Complete these prerequisites before compiling or launching it.</dd>
    </dl><a href="https://visualstudio.microsoft.com/visual-cpp-build-tools/" target="_blank" rel="noreferrer" className="text-button">Microsoft C++ Build Tools <ArrowUpRight size={15} /></a></details>
  </div>;
}

function DesktopDemo({ platform }: { platform: string }) {
  const [command, setCommand] = useState('Find my project notes');
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);
  const [active, setActive] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  function run(e?: FormEvent) {
    e?.preventDefault(); if (!command.trim() || running) return;
    const text = command.toLowerCase();
    const index = routines.findIndex(r => r.prompt.toLowerCase() === text || text.includes(r.name.toLowerCase()));
    const inferred = index >= 0 ? index : /spotify|music|play/.test(text) ? 1 : /search|web|research/.test(text) ? 2 : /script|terminal/.test(text) ? 3 : /light|mood/.test(text) ? 4 : /mute|audio/.test(text) ? 5 : /lock/.test(text) ? 6 : /video|export/.test(text) ? 7 : 0;
    setActive(inferred); setStep(-1); setRunning(true);
    timers.current.forEach(clearTimeout);
    timers.current = [0, 1, 2].map((s) => setTimeout(() => { setStep(s); if (s === 2) setRunning(false); }, 450 + s * 650));
  }
  return <div className="desktop-demo" id="demo">
    <div className="desktop-topbar"><span className="window-dots"><i /><i /><i /></span><span>{platform === 'linux' ? 'Touchy on Linux' : 'Touchy on Windows'}</span><span className="desktop-time">09:41</span></div>
    <div className="desktop-surface">
      <div className="desktop-art" aria-hidden="true"><div className="art-loop art-loop-one" /><div className="art-loop art-loop-two" /><div className="art-loop art-loop-three" /><span>less clicking.<br />more living.</span></div>
      <div className="desktop-folder" aria-hidden="true"><Folder size={30} strokeWidth={1.2} /><span>Your workspace</span></div>
      <div className="touchy-command">
        <div className="command-caption"><span><img src="/touchy-mark.svg" width="25" height="25" alt="" /> A little help from Touchy</span><span className="demo-badge">INTERACTIVE PREVIEW</span></div>
        <form onSubmit={run} className="command-form"><label htmlFor="demo-command" className="sr-only">Try a command in the Touchy preview</label><input id="demo-command" ref={input} value={command} onChange={e => setCommand(e.target.value)} maxLength={200} autoComplete="off" /><button type="submit" disabled={running || !command.trim()} aria-label="Run preview command">{running ? <span className="spinner" /> : <ArrowUp size={19} />}</button></form>
        <div className="command-suggestions">Try <button onClick={() => { setCommand(routines[1].prompt); input.current?.focus(); }}>Play a song <AudioLines size={12} /></button><button onClick={() => { setCommand(routines[7].prompt); input.current?.focus(); }}>Export a video <ArrowUpRight size={12} /></button></div>
        <div className="execution-ledger" aria-live="polite"><div className="ledger-heading"><span>{step < 0 && !running ? 'A SMALL ASK. A CLEAR PLAN.' : routines[active].name.toUpperCase()}</span><span className={running ? '' : 'mint-text'}>{running ? 'WORKING…' : step === 2 ? 'PREVIEW COMPLETE' : 'READY WHEN YOU ARE'}</span></div>{(step < 0 && !running ? ['Tell Touchy what you need', 'See the steps before the action', 'Keep your flow, and your control'] : routines[active].steps).map((s, i) => <div className={`ledger-row ${i <= step ? 'ledger-complete' : ''}`} key={s}><span className="ledger-dot">{i <= step ? <Check size={11} /> : `0${i + 1}`}</span>{s}{running && i === step + 1 && <span className="processing-dot" />}</div>)}</div>
        <div className="command-bottom"><span><span className="status-dot" /> Your desktop companion</span><span><kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>Space</kbd></span></div>
      </div>
      <div className="desktop-dock" aria-hidden="true"><Monitor /><Folder /><Globe /><Terminal /><img src="/touchy-mark.svg" alt="" /></div>
    </div>
    <div className="demo-footnote"><span><MousePointer2 size={13} /> Go on. Try a command.</span><span>Browser simulation · no desktop access</span></div>
  </div>;
}

function FileSearch() {
  const [query, setQuery] = useState('notes');
  const [selected, setSelected] = useState(files[0]);
  const filtered = files.filter(f => f.name.toLowerCase().includes(query.toLowerCase()));
  return <div className="file-browser">
    <div className="file-search"><Search size={18} /><label className="sr-only" htmlFor="file-search">Search example files</label><input id="file-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search your workspace…" /><kbd>DEMO</kbd></div>
    <div className="file-browser-body"><div className="file-list"><p className="micro-label">YOUR WORKSPACE</p>{filtered.length ? filtered.map(file => <button key={file.name} onClick={() => setSelected(file)} className={selected.name === file.name ? 'file-active' : ''}><FileText size={19} /><span>{file.name}<small>{file.kind}</small></span><ChevronRight size={14} /></button>) : <p className="empty-files">No example files found. Try “notes” or “logo”.</p>}</div><div className="file-preview"><div className="file-icon"><FileText size={29} strokeWidth={1.2} /></div><h4>{selected.name}</h4><span>{selected.kind}</span><dl><dt>Location</dt><dd>{selected.path}</dd><dt>Size</dt><dd>{selected.size}</dd><dt>Modified</dt><dd>{selected.date}</dd></dl></div></div>
    <div className="file-status"><span>{filtered.length} example files</span><span>Everything in its place <Check size={12} /></span></div>
  </div>;
}

function VisionDemo() {
  const [scanned, setScanned] = useState(false);
  return <div className="vision-demo"><div className="vision-top"><span><span className="status-dot" /> SCREEN UNDERSTANDING</span><button onClick={() => setScanned(!scanned)}>{scanned ? 'Reset scanner' : 'Try the scanner'}<MousePointer2 size={14} /></button></div><div className={`export-window ${scanned ? 'scanned' : ''}`}><div className="export-title"><span className="window-dots"><i /><i /><i /></span><span>Export your next big idea</span></div><div className="export-body"><div className="detected-box"><small>FILE NAME</small><div>the-good-stuff.mp4</div>{scanned && <span className="detection-tag">Text input</span>}</div><div className="export-split"><div className="detected-box"><small>FORMAT</small><div>H.264 <ChevronDown size={12} /></div>{scanned && <span className="detection-tag">Dropdown</span>}</div><div className="detected-box"><small>RESOLUTION</small><div>1920 × 1080</div></div></div><div className="export-actions"><span>Ready to go?</span><div className="detected-box"><span className="export-visual-button">Export video <ArrowUpRight size={13} /></span>{scanned && <span className="detection-tag">Action button</span>}</div></div></div>{scanned && <div className="scan-line" />}</div><div className="vision-bottom" role="status">{scanned ? <><Check size={13} /> Example controls identified. Your next step, highlighted.</> : <><ShieldCheck size={13} /> A simulated screen. Your actual screen stays private.</>}</div></div>;
}

function InfoDialog({ info, close }: { info: Info; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (info) ref.current?.showModal(); else ref.current?.close(); }, [info]);
  return <dialog ref={ref} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }} className="info-dialog"><div className="dialog-header"><Brand small /><button onClick={close} aria-label="Close dialog"><X size={21} /></button></div>{info === 'docs' ? <article><Tag>THE GETTING-STARTED BIT</Tag><h2>Make yourself<br />at home.</h2><p>Touchy is a desktop application based on Blinky. The website shows interactive previews; desktop control runs in the installed app.</p><h3>Windows desktop setup</h3><WindowsSetupGuide /><h3>Linux</h3><p>Install your distribution’s Tauri dependencies, Rust, Bun, Python, and desktop capture/input tools. The native backend is Hyprland-first; X11 and other Wayland environments have different requirements. Read linux/quick_start.md and docs/LINUX-PORT-ROADMAP.md in the source.</p><CodeBlock code={'bash setup.sh\nbun run dev:no-docker -- --no-mobile'} /><h3>Your AI, your choice</h3><p>On first launch, choose Use API keys or Download Ollama. API mode is recommended for convenience and typical speed. Choose your own provider, enter its key, select a model, and test the connection. Ollama setup opens the official download page and lets you check installed local models. Read docs/TOUCHY-AI-SETUP.md in the source. Credentials and large AI model downloads are not included.</p><h3>Keep it close</h3><p>Closing the command bar hides it. Open it again from the system tray or with Ctrl + Shift + Space. Desktop environments can reserve shortcuts; the tray remains an alternative. The updated source includes a local listener for “Touchy” and “Hey Touchy”. Say the wake phrase, pause for the microphone, then speak your request. Read docs/TOUCHY-VOICE.md for model setup, voice-provider credentials, and microphone permissions. Native launch and real-microphone testing are still required on your machine.</p><a href={upstream + '/blob/main/README.md'} target="_blank" rel="noreferrer" className="text-button">Upstream technical documentation <ArrowUpRight size={16} /></a></article> : info === 'privacy' ? <article><Tag>YOUR SPACE, RESPECTED</Tag><h2>A clear view<br />of privacy.</h2><p>This website’s previews run in your browser. They do not capture your desktop, use your microphone, execute commands on your computer, or connect to a desktop agent.</p><h3>In the desktop app</h3><p>Touchy inherits Blinky’s screen, voice, and automation features. Using these features may process screen images, audio, documents, and messages. Cloud AI or speech providers receive the data needed for the requests you enable. Local Ollama inference keeps model requests on your computer.</p><h3>Connected features</h3><p>Mobile pairing, WhatsApp, cloud speech, web research, and smart lighting require their own setup. Review their configuration before use. Keep tokens and API keys private.</p><h3>Background availability</h3><p>The desktop application can remain available in the tray. Its inherited wake-word listener may use your microphone while running. Tray availability and active capture are different behaviors; inspect your app settings and configuration before enabling voice features.</p><p className="small-note">This describes the supplied implementation. It is not a claim that every optional third-party service has the same data policy.</p></article> : info === 'terms' ? <article><Tag>THE SOURCE EDITION</Tag><h2>Terms of Service</h2><p>Touchy is supplied here as a rebranded source edition of Blinky. This website provides product information and browser previews. It does not operate a hosted desktop-control service or sell a subscription.</p><h3>Code, models, and dependencies</h3><p>Retained source code, models, fonts, and dependencies remain subject to their respective terms. Original contributor attribution is included in the source archive’s THIRD_PARTY_NOTICES.md and existing license files.</p><h3>Your configured services</h3><p>AI providers, speech services, and other integrations you choose have their own terms and data policies. Native desktop features require local setup and the necessary permissions.</p><h3>Before a public product launch</h3><p>No separate Touchy service agreement has been supplied for this source edition. Product-specific service terms will need to accompany any future commercial or hosted release.</p></article> : info === 'support' ? <article><Tag>A HELPING HAND</Tag><h2>Touchy support</h2><p>Get started with the Windows or Linux setup guide, check your prerequisites, and review the included verification notes.</p><a className="text-button" href="#docs">Open the setup guide <ArrowUpRight size={16}/></a><h3>Windows setup errors</h3><p>If PowerShell says “setup.ps1 does not exist” or “bun is not recognized”, open the extracted folder containing setup.ps1 first, complete setup, then launch with run.ps1. The setup guide includes copyable commands and a folder-path helper.</p><h3>Check your desktop setup</h3><CodeBlock code={'node scripts/touchy-doctor.mjs'}/><p>Run this from the extracted Touchy source folder. It checks required tools and reports what still needs to be installed.</p><h3>Technical documentation</h3><p>The source includes docs/TOUCHY-SETUP.md, docs/TOUCHY-VOICE.md, VERIFICATION.md, and linux/quick_start.md. For original implementation details, the upstream project also maintains documentation and an issue tracker.</p><a className="text-button" href={upstream + '/issues'} target="_blank" rel="noreferrer">View upstream issues <ArrowUpRight size={16}/></a></article> : <article><Tag>THE TOUCHY EDITION</Tag><h2>A fresh<br />little start.</h2><p>November 6, 2026</p><ul><li>Touchy name, original hand logo, and white, grey, and black palette.</li><li>Responsive React website with command, file-search, quick-action, vision, and companion previews.</li><li>Cinematic GSAP footer adapted from the supplied UI component.</li><li>Windows and Linux setup paths, platform-specific packaging configuration, and upstream attribution.</li></ul><p>Desktop installers need native builds and verification on each target operating system. The website makes source setup available without presenting unbuilt installers as downloads.</p></article>}</dialog>;
}

export default function App() {
  const [menu, setMenu] = useState(false);
  const [platform, setPlatform] = useState<'windows' | 'linux'>('windows');
  const [info, setInfo] = useState<Info>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.code === 'Space' && !document.querySelector('.info-dialog[open]')) {
        event.preventDefault();
        if (!event.repeat) setPaletteOpen(open => !open);
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash;
      if (['#download-windows', '#download-linux'].includes(hash)) {
        setPlatform(hash === '#download-linux' ? 'linux' : 'windows');
        if (location.pathname === '/footer-demo') setInfo('docs');
        else { setInfo(null); requestAnimationFrame(() => document.getElementById('download')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })); }
      } else if (['#docs', '#privacy', '#changelog', '#terms', '#support'].includes(hash)) setInfo(hash.slice(1) as Info);
      else setInfo(null);
      setMenu(false);
    };
    readHash(); window.addEventListener('hashchange', readHash); return () => window.removeEventListener('hashchange', readHash);
  }, []);
  function closeInfo() { setInfo(null); if (['#docs', '#privacy', '#changelog', '#terms', '#support'].includes(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
  if (location.pathname === '/footer-demo') return <><FooterDemo onTry={()=>setPaletteOpen(true)}/><InfoDialog info={info} close={closeInfo}/><CommandPalette open={paletteOpen} onClose={()=>setPaletteOpen(false)}/></>;
  return <>
    <a href="#main" className="skip-link">Skip to content</a>
    <CinematicFooter placement="intro" onTry={()=>setPaletteOpen(true)} />
    <header id="site-navigation" className="site-header"><div className="nav-inner"><Brand /><nav aria-label="Main navigation" className={menu ? 'nav-open' : ''}><a href="#demo">Meet Touchy</a><a href="#features">The little things</a><a href="#ai-setup">AI setup</a><a href="#docs">Docs <ArrowUpRight size={12} /></a></nav><a href="#download" className="nav-cta">Get Touchy <ArrowUpRight size={15} /></a><button className="menu-toggle" onClick={() => setMenu(!menu)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}>{menu ? <X size={22} /> : <Menu size={22} />}</button></div></header>
    <main id="main" className="page-content">
      <section className="hero section-shell">
        <div className="hero-heading"><div className="hero-copy"><div className="release-pill"><span className="status-dot" /> A FRESH TOUCH FOR YOUR DESKTOP <span>↗</span></div><h1>A little touch.<br />A <span className="serif-word">lot</span> done<span className="mint-text">.</span></h1><p>Your desktop, with a helping hand. Touchy sees what you see, understands what you need, and helps you get on with the good stuff.</p><div className="hero-actions"><a href="#download" className="button-primary">Meet your new companion <ArrowUpRight size={18} /></a><button onClick={()=>setPaletteOpen(true)} className="button-quiet"><Play size={15} /> Give it a little try</button></div><div className="platform-line"><span>Windows</span><span className="platform-divider" /><span>Linux</span><span className="platform-divider" /><span>Built to feel at home.</span></div></div><div className="hero-aside" aria-hidden="true"><div className="hand-orbit"><span className="orbit-label orbit-label-one">a helping hand</span><span className="orbit-label orbit-label-two">right where you are</span><img src="/touchy-mark.svg" alt="" /><svg viewBox="0 0 260 260"><circle cx="130" cy="130" r="118" /><circle cx="130" cy="130" r="92" /></svg></div></div></div>
        <div className="demo-header"><span><span className="status-dot" /> ONE COMMAND. A LITTLE MAGIC.</span><div role="group" aria-label="Preview operating system"><button className={platform === 'windows' ? 'platform-active' : ''} onClick={() => setPlatform('windows')} aria-pressed={platform === 'windows'}>Windows</button><button className={platform === 'linux' ? 'platform-active' : ''} onClick={() => setPlatform('linux')} aria-pressed={platform === 'linux'}>Linux</button></div></div>
        <DesktopDemo platform={platform} />
        <div className="hero-values"><span><Monitor size={17} /> Desktop first</span><span><Mic size={17} /> Talk or type</span><span><ShieldCheck size={17} /> Local AI option</span><span> Built on Blinky</span></div>
      </section>
      <section className="shortcut-section section-shell" id="shortcuts"><div><Tag>ALWAYS A LITTLE CLOSER</Tag><h2>Out of your way.<br /><span className="muted-heading">Until you need a hand.</span></h2><p>Keep your focus, keep your flow. Bring Touchy up with a shortcut, ask your question, and carry on right where you left off.</p><a href="#docs" className="text-button">Get to know the desktop app <ArrowUpRight size={16} /></a></div><ShortcutKeyboard onOpen={()=>setPaletteOpen(true)}/></section>
      <section className="feature-intro section-shell" id="features"><Tag>SMALL THINGS. BIG DIFFERENCE.</Tag><h2>A companion for<br />the <span className="serif-word">in-between</span> things.</h2><p>The finding, opening, clicking, and “how do I do that?” moments.<br className="desktop-break" /> Touchy helps turn them into done.</p></section>
      <section className="file-section section-shell"><div className="feature-description"><span className="feature-number">01 / FIND YOUR FLOW</span><h3>Less searching.<br />More finding.</h3><p>That file you were just working on. Those notes from last week. Get to the right thing without the detour.</p><div className="feature-inline"><Folder size={17} /><span>Files, folders, and a little less friction.</span></div></div><FileSearch /></section>
      <section className="native-strip section-shell"><div><Tag>AT HOME ON YOUR COMPUTER</Tag><h2>More than a chat.<br /><span className="muted-heading">A hand on your desktop.</span></h2></div><div><p>Touchy brings screen understanding and native input together, so help can happen inside the apps you already use.</p><div className="native-tags"><span><Monitor size={15} /> Windows</span><span><Terminal size={15} /> Linux</span><span><MousePointer2 size={15} /> Native input</span></div><p className="small-note">Linux features depend on your compositor, permissions, and installed tools.</p></div></section>
      <section className="vision-section section-shell"><VisionDemo /><div className="feature-description"><span className="feature-number">02 / A LITTLE PERSPECTIVE</span><h3>It sees the<br />bigger picture.</h3><p>Ask about what’s on your screen. Touchy combines visual understanding with accessibility tools to help find the next step, right where you need it.</p><ul className="check-list"><li><Check size={15} /> Screen-aware guidance</li><li><Check size={15} /> Helpful on-screen highlights</li><li><Check size={15} /> Your apps, your familiar workspace</li></ul></div></section>
      <section className="quick-section section-shell" id="quick-actions"><div className="section-heading-row"><div><Tag>03 / SKIP THE REPETITIVE BIT</Tag><h2>A little less effort.<br />A few more possibilities.</h2></div><p>Some things don’t need a long conversation.<br />Choose a routine and let the little things flow.</p></div><ActionPlayground onOpen={()=>setPaletteOpen(true)}/></section>
      <section className="companion-section section-shell" id="companion"><div className="center-heading"><Tag>A CONNECTION THAT GOES WITH YOU</Tag><h2>Away from your desk.<br /><span className="serif-word">Still in touch.</span></h2></div><CompanionPlayground /></section>
      <section className="how-section section-shell" id="how-it-works"><div className="section-heading-row"><div><Tag>NO MYSTERY. JUST A LITTLE TEAMWORK.</Tag><h2>A thought to a task.<br />Here’s the touch.</h2></div><p>A clear observe, plan, and act loop<br />keeps the work understandable.</p></div><div className="steps-grid">{[{n:'01',title:'A look.',desc:'Understand the moment.',body:'Touchy reads the current screen and relevant context to understand where you are and what you’re trying to do.',icon:Search},{n:'02',title:'A thought.',desc:'Find a sensible next step.',body:'Your request becomes a sequence of actions, using your chosen AI provider and available desktop tools.',icon:ListChecks},{n:'03',title:'A touch.',desc:'Make a little progress.',body:'Get guidance or let the desktop agent use supported clicks, keys, and app actions to move the task forward.',icon:MousePointer2}].map(s=><article key={s.n}><div className="step-top"><span>{s.n}</span><s.icon size={22} strokeWidth={1.3}/></div><h3>{s.title}</h3><h4>{s.desc}</h4><p>{s.body}</p></article>)}</div></section>
      <section className="download-section section-shell" id="download"><div className="download-copy"><Tag>A LITTLE TOUCH GOES A LONG WAY</Tag><h2>Make room<br />for <span className="serif-word">Touchy.</span></h2><p>A desktop companion for the way you work.<br />Choose your system and make yourself at home.</p><SourceDownload /><div className="download-meta"><span><Check size={14}/> Windows & Linux</span><span><Check size={14}/> Local AI option</span><span><Check size={14}/> Source edition</span></div></div><div className="setup-card"><div className="setup-tabs" role="group" aria-label="Installation operating system"><button onClick={()=>setPlatform('windows')} aria-pressed={platform==='windows'} className={platform==='windows'?'setup-active':''}>Windows</button><button onClick={()=>setPlatform('linux')} aria-pressed={platform==='linux'} className={platform==='linux'?'setup-active':''}>Linux</button></div><h3>A fresh start on {platform === 'windows' ? 'Windows' : 'Linux'}.</h3>{platform === 'windows' ? <WindowsSetupGuide compact /> : <><p>Extract your Touchy source archive and open a terminal in the project folder.</p><CodeBlock code={'bash setup.sh\nbun run dev:no-docker -- --no-mobile'}/></>}<a href="#docs" className="button-primary">Full setup guide <ArrowUpRight size={17}/></a><p className="small-note">{platform==='windows'?'Requires Windows 10/11, Bun, Rust, Python, C++ Build Tools, and WebView2.':'Requires Bun, Rust, Python, Tauri system libraries, and supported desktop capture/input tools.'} Native installers must be built on the target OS.</p></div></section>
      <AiOptions />
      <section className="faq-section section-shell" id="faq"><div><Tag>THE LITTLE QUESTIONS</Tag><h2>Good to know.</h2><a href="#docs" className="text-button">A bit more detail <ArrowUpRight size={16}/></a></div><div className="faq-list">{[
        ['An app or an extension?', 'Touchy is a desktop application. It can remain in the system tray and open with Ctrl + Shift + Space. You don’t need a browser extension to use it across supported desktop apps.'],
        ['Does it work on Windows and Linux?', 'The source includes Windows and Linux implementations. Windows uses native desktop APIs; Linux support depends on the compositor and tools you install, with a Hyprland-first native backend. Each target needs its own native build and testing.'],
        ['Can I wake Touchy with my voice?', 'The updated desktop source includes local recognition for “Touchy” and “Hey Touchy”. Keep the app running, say the phrase, wait for the microphone, then speak. Complete the voice setup in docs/TOUCHY-VOICE.md first. The website preview does not listen; native launch and real-microphone testing remain required.'],
        ['Is it always watching or listening?', 'The app can stay available in the background. Screen capture and voice behavior depend on the features and configuration you use. The local wake listener uses the microphone while enabled. Set TOUCHY_WAKE_ENABLED=0 in your private .env and restart the app to turn it off.'],
        ['Can I use my own AI model?', 'Yes. The upstream architecture supports local Ollama inference and configured cloud AI providers. You supply the model, credentials, and any required services. Cloud providers may receive screen or request data for the features you enable.'],
        ['Which AI setup is recommended?', 'API mode is recommended for a quick start and typical speed on everyday computers. The setup screen lets you choose Groq, OpenAI, DeepSeek, or another compatible provider and enter your own key. Groq is a suggested starting point for fast responses. Speed depends on the model, connection, load, and account limits. Choose Ollama for local reasoning if your hardware can run the model. Speech transcription is configured separately.'],
        ['Can I control my computer from my phone?', 'An Android companion is included in the source. Pair it with the desktop over an authenticated connection for selected remote controls. Availability depends on your network and desktop configuration.'],
      ].map(([q,a])=><details key={q}><summary>{q}<span>+</span></summary><p>{a}</p></details>)}</div></section>
      <div className="pre-footer section-shell"><Brand small/><p>A little more human.<br/>A little more done.</p><a href={upstream} target="_blank" rel="noreferrer">Explore the upstream source <ArrowUpRight size={15}/></a></div>
    </main>
    <InfoDialog info={info} close={closeInfo}/>
    <CommandPalette open={paletteOpen} onClose={()=>setPaletteOpen(false)}/>
  </>;
}

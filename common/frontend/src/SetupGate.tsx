import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { listen } from '@tauri-apps/api/event';
import { getSettings, openUrl, pauseWakeWord, probeAiConnection, resizeCommandWindow, resumeWakeWord, saveSettings, type BlinkySettings } from './lib/tauri';
import './setup.css';

const API_PROVIDERS = [
  {id:'groq', name:'Groq', url:'https://api.groq.com/openai/v1', keys:'https://console.groq.com/keys'},
  {id:'openai', name:'OpenAI', url:'https://api.openai.com/v1', keys:'https://platform.openai.com/api-keys'},
  {id:'deepseek', name:'DeepSeek', url:'https://api.deepseek.com/v1', keys:'https://platform.deepseek.com/api_keys'},
  {id:'other', name:'Other OpenAI-compatible provider', url:'', keys:''},
];
const OLLAMA_URL = 'http://localhost:11434/v1';

function configured(settings: BlinkySettings) {
  if (settings.provider === 'ollama') return true;
  if (settings.provider === 'custom') return Boolean(settings.custom_url && settings.custom_model);
  if (settings.provider === 'groq') return Boolean(settings.groq_api_key);
  if (settings.provider === 'deepseek') return Boolean(settings.deepseek_api_key);
  return false;
}

export function SetupGate({ children, autoShow = true }: { children: ReactNode; autoShow?: boolean }) {
  const [stage, setStage] = useState<'loading' | 'choose' | 'api' | 'local' | 'ready'>('loading');
  const [settings, setSettings] = useState<BlinkySettings | null>(null);
  const [url, setUrl] = useState(API_PROVIDERS[0].url);
  const [connection, setConnection] = useState('groq');
  const [model, setModel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [models, setModels] = useState<string[]>([]);
  const [speechProvider, setSpeechProvider] = useState('assemblyai');
  const [speechKey, setSpeechKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let disposed = false;
    async function load(force = false) {
      try {
        const initial = await getSettings();
        if (disposed) return;
        setSettings(initial);
        if (initial.provider === 'custom' && initial.custom_url) {
          setUrl(initial.custom_url); setModel(initial.custom_model); setApiKey(initial.custom_api_key);
          setConnection(API_PROVIDERS.find(item => item.url === initial.custom_url)?.id || 'other');
        }
        setSpeechProvider(initial.voice_provider || 'assemblyai');
        setStage(!force && configured(initial) ? 'ready' : 'choose');
      } catch {
        if (!disposed) { setError('Could not load desktop settings. Reopen Touchy to try again.'); setStage('choose'); }
      }
    }
    void load();
    const reopen = () => { setError(''); setMessage(''); void load(true); };
    window.addEventListener('touchy:open-setup', reopen);
    const updated = listen('touchy://configuration-updated', () => void load());
    return () => { disposed = true; window.removeEventListener('touchy:open-setup', reopen); void updated.then(dispose => dispose()); };
  }, []);

  useEffect(() => {
    if (stage === 'loading' || stage === 'ready') return;
    heading.current?.focus();
    void pauseWakeWord();
    if (autoShow) { void resizeCommandWindow(720); void getCurrentWindow().show(); void getCurrentWindow().setFocus(); }
  }, [stage, autoShow]);

  function choose(next: 'api' | 'local') {
    setMessage(''); setError(''); setModels([]); setSpeechKey('');
    if (next === 'local') { setUrl(OLLAMA_URL); setApiKey(''); setModel(''); }
    else {
      const existing = settings?.provider === 'custom' && settings.custom_url;
      setUrl(existing || API_PROVIDERS[0].url);
      setConnection(existing ? API_PROVIDERS.find(item => item.url === existing)?.id || 'other' : 'groq');
      setModel(existing ? settings!.custom_model : ''); setApiKey(existing ? settings!.custom_api_key : '');
    }
    setStage(next);
  }

  function changed() { setError(''); setMessage(''); }
  async function listModels() {
    setBusy(true); changed();
    try {
      const result = await probeAiConnection(url, apiKey, 'models');
      if (!result.ok) throw new Error(result.message);
      const available = stage === 'local' ? result.models.filter(id => !id.endsWith(':cloud')) : result.models;
      if (!available.length) throw new Error('Download a local model in Ollama first. Cloud-only models are not selected in local mode.');
      setModels(available); setMessage(`${available.length} model(s) available.`);
      if (!model && available[0]) setModel(available[0]);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not load models.'); }
    finally { setBusy(false); }
  }

  async function finish(event: FormEvent) {
    event.preventDefault();
    if (!settings) { setError('Settings are unavailable. Reopen Touchy before saving.'); return; }
    if (stage === 'api' && !apiKey.trim()) { setError('Enter your chosen provider’s API key.'); return; }
    if (stage === 'local' && model.endsWith(':cloud')) { setError('Choose a downloaded local model rather than a cloud model.'); return; }
    setBusy(true); changed();
    try {
      const result = await probeAiConnection(url, apiKey, 'test', model);
      if (!result.ok) throw new Error(result.message);
      await saveSettings('custom', settings.shortcut, speechProvider === 'sarvam' && speechKey ? speechKey : settings.sarvam_api_key,
        settings.groq_api_key, settings.deepseek_api_key, url.trim(), model.trim(), apiKey.trim(),
        speechProvider === 'assemblyai' && speechKey ? speechKey : settings.assemblyai_api_key || '', speechProvider);
      setApiKey(''); setSpeechKey(''); setStage('ready'); void resumeWakeWord();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not save this connection.'); }
    finally { setBusy(false); }
  }

  async function downloadOllama() {
    try { await openUrl('https://ollama.com/download'); setMessage('Complete the official Ollama installation, download a local model in Ollama, then return here to check your models.'); }
    catch { setError('Could not open the download page. Visit https://ollama.com/download in your browser.'); }
  }

  if (stage === 'ready') return children;
  return <main className="touchy-setup"><header className="touchy-setup-brand"><img src="/touchy-mark.svg" alt="" />Touchy<span>DESKTOP SETUP</span></header>
    <div className="touchy-setup-body"><p className="touchy-setup-eyebrow">{stage === 'choose' || stage === 'loading' ? 'A LITTLE SETUP. A LOT MORE POSSIBILITY.' : stage === 'api' ? 'CONNECT YOUR AI' : 'KEEP YOUR AI ON THIS COMPUTER'}</p>
      <h1 ref={heading} tabIndex={-1}>{stage === 'loading' ? 'Getting ready…' : stage === 'choose' ? 'How would you like to use Touchy?' : stage === 'api' ? 'Bring your API key.' : 'Meet your local AI.'}</h1>
      {stage === 'choose' && <><p className="touchy-setup-intro">Choose where Touchy thinks. You can change this later in AI setup.</p><div className="touchy-setup-choices">
        <button onClick={() => choose('api')} className="touchy-setup-choice"><span className="touchy-setup-badge">RECOMMENDED FOR SPEED</span><h2>Use API keys</h2><p>A quick start without a large AI model download. Usually faster on everyday computers; speed depends on your provider and connection.</p><strong>Choose your provider <span aria-hidden="true">↗</span></strong></button>
        <button onClick={() => choose('local')} className="touchy-setup-choice"><span className="touchy-setup-label">LOCAL OPTION</span><h2>Download Ollama</h2><p>Run AI on your own computer. Requires Ollama, a separate model download, and suitable memory and hardware.</p><strong>Set up local AI <span aria-hidden="true">↗</span></strong></button>
      </div><p className="touchy-setup-note">“Touchy” wake detection runs locally. Voice transcription has a separate speech-provider setup.</p></>}
      {(stage === 'api' || stage === 'local') && <form onSubmit={finish} className="touchy-setup-form"><fieldset disabled={busy}>
        <button type="button" className="touchy-setup-back" disabled={busy} onClick={() => { changed(); setStage('choose'); }}>← Back to choices</button>
        {stage === 'api' ? <><p className="touchy-setup-intro">Choose your own AI provider, enter its key, and select a model. <strong>Groq is a suggested starting point for fast responses.</strong> You can use another supported provider or your own compatible endpoint.</p>
          <label htmlFor="setup-provider">AI provider</label><select id="setup-provider" value={connection} onChange={e => { const selected = API_PROVIDERS.find(item => item.id === e.target.value)!; setConnection(selected.id); setUrl(selected.url); setApiKey(''); setModel(''); setModels([]); changed(); }}>{API_PROVIDERS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          {API_PROVIDERS.find(item => item.id === connection)?.keys && <button className="touchy-setup-back" type="button" onClick={() => { void openUrl(API_PROVIDERS.find(item => item.id === connection)!.keys).catch(() => setError('Could not open the provider dashboard. Open it in your browser.')); }}>Open this provider’s API key page ↗</button>}
          <label htmlFor="setup-url">API base URL</label><input id="setup-url" type="url" value={url} onChange={e => { setUrl(e.target.value); setModels([]); changed(); }} required spellCheck={false} autoComplete="off" />
          <p className="touchy-setup-hint">Use the selected provider’s address, or enter your own OpenAI-compatible gateway URL. Remote connections require HTTPS.</p>
          <label htmlFor="setup-key">API key</label><input id="setup-key" type="password" value={apiKey} onChange={e => { setApiKey(e.target.value); changed(); }} required autoComplete="off" placeholder="Paste your provider’s key here" />
        </> : <><p className="touchy-setup-intro">Install Ollama, open it, and download a local model that fits your computer. Local model speed depends on your hardware.</p><button type="button" onClick={() => void downloadOllama()} className="touchy-setup-secondary">Download Ollama <span aria-hidden="true">↗</span></button><p className="touchy-setup-hint">After installing, return here. Touchy connects to Ollama at localhost:11434. No API key is needed for local models.</p></>}
        <div className="touchy-setup-model-heading"><label htmlFor="setup-model">{stage === 'api' ? 'Model ID' : 'Installed local model'}</label><button type="button" className="touchy-setup-back" disabled={busy} onClick={() => void listModels()}>{busy ? 'Checking…' : stage === 'api' ? 'Load available models' : 'Check installed models'}</button></div>
        <input id="setup-model" list="setup-models" value={model} onChange={e => { setModel(e.target.value); changed(); }} placeholder={stage === 'api' ? 'Exact model ID from your provider' : 'Select a downloaded model'} required autoComplete="off" spellCheck={false} /><datalist id="setup-models">{models.map(id => <option value={id} key={id} />)}</datalist>
        <p className="touchy-setup-hint">For screen understanding, choose a model with image input. A successful connection check verifies text replies only.</p>
        <details className="touchy-setup-speech"><summary>Voice input settings (optional)</summary><p>The AI key above handles reasoning. Voice transcription currently uses a separate AssemblyAI or Sarvam key. You can add it now or in Settings later.</p><label htmlFor="setup-speech-provider">Speech provider</label><select id="setup-speech-provider" value={speechProvider} onChange={e => { setSpeechProvider(e.target.value); setSpeechKey(''); }}><option value="assemblyai">AssemblyAI</option><option value="sarvam">Sarvam</option></select><label htmlFor="setup-speech-key">Speech API key</label><input id="setup-speech-key" type="password" value={speechKey} onChange={e => setSpeechKey(e.target.value)} autoComplete="off" placeholder="Optional — keep existing settings if blank" /></details>
        <p className="touchy-setup-hint">AI credentials are saved in your desktop’s private .env file. They are never sent to the Touchy website. Testing sends a short “Reply with OK” request to your selected provider and may use its credits.</p>
        <button className="touchy-setup-primary" type="submit" disabled={busy || !settings}>{busy ? 'Checking your connection…' : 'Test connection & continue'}</button>
      </fieldset></form>}
      {message && <p className="touchy-setup-feedback" role="status">{message}</p>}{error && <p className="touchy-setup-error" role="alert">{error}</p>}
      {stage !== 'loading' && <button className="touchy-setup-skip" disabled={busy} onClick={() => { setApiKey(''); setSpeechKey(''); setStage('ready'); void resumeWakeWord(); }}>Set up later</button>}
    </div></main>;
}

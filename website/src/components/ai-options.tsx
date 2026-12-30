import { useState } from 'react';
import './ai-options.css';

export function AiOptions() {
  const [choice, setChoice] = useState<'api' | 'local'>('api');
  function showSteps(next: 'api' | 'local') {
    setChoice(next);
    requestAnimationFrame(() => document.getElementById('ai-options-steps')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }));
  }
  return <section className="ai-options section-shell" id="ai-setup" aria-labelledby="ai-options-title">
    <div className="ai-options-heading"><div><div className="eyebrow">YOUR AI. YOUR CHOICE.</div><h2 id="ai-options-title">A little setup.<br />Your kind of AI.</h2></div><p>On first launch, Touchy helps you choose API access or local AI. Start with the option that suits your computer.</p></div>
    <div className="ai-options-tabs" role="group" aria-label="Choose an AI setup option">
      <button aria-pressed={choice === 'api'} aria-controls="ai-options-steps" onClick={() => showSteps('api')}><span className="ai-recommended">RECOMMENDED FOR SPEED</span><strong>Use API keys</strong><span>Usually faster on everyday computers. No large local AI model download.</span><span className="ai-option-action">Show API setup steps</span></button>
      <button aria-pressed={choice === 'local'} aria-controls="ai-options-steps" onClick={() => showSteps('local')}><span className="ai-local-label">LOCAL OPTION</span><strong>Download Ollama</strong><span>Run an AI model on your computer. Requires a model download and suitable hardware.</span><span className="ai-option-action">Show local setup steps</span></button>
    </div>
    <div id="ai-options-steps" className="ai-options-details" aria-live="polite" aria-atomic="true">
      {choice === 'api' ? <><div><p className="eyebrow">PREFERRED START: API MODE</p><h3>Your keys. Your choice.</h3><p>Choose your own provider in Touchy’s API settings: Groq, OpenAI, DeepSeek, or another OpenAI-compatible connection. Enter your own API key, choose a model, then test and save the connection.</p><p>Groq is a suggested starting point for fast responses. OpenAI and DeepSeek are alternatives, and custom gateways are supported. No single API key is fastest for every task: the model, network, load, and account limits determine speed.</p></div><ol><li>Choose your own AI provider.</li><li>In Touchy, choose <strong>Use API keys</strong>.</li><li>Open API settings, enter your key, and select <strong>Test connection &amp; continue</strong>.</li></ol><a href="https://console.groq.com/docs/overview" target="_blank" rel="noreferrer" className="text-button">Read Groq’s API guide <span className="ai-external-note">Opens a new tab</span></a></> : <><div><p className="eyebrow">LOCAL REASONING</p><h3>Keep the model close.</h3><p>Choose <strong>Download Ollama</strong> in Touchy. Open the official download page, install Ollama, and download a local model. Return to Touchy to check installed models and verify a reply.</p><p>Local reasoning needs no provider API key. Performance depends on your memory, GPU, and chosen model. Connected services and the current voice-transcription integrations may still need internet access and their own keys.</p></div><ol><li>Install Ollama for Windows or Linux.</li><li>Download a local model that fits your computer.</li><li>Select it in Touchy and test the connection.</li></ol><a href="https://ollama.com/download" target="_blank" rel="noreferrer" className="text-button">Download Ollama <span className="ai-external-note">Opens a new tab</span></a></>}
    </div>
    <p className="ai-options-note">Enter keys only in the installed desktop app. This website explains setup and does not collect API keys. “Touchy” wake detection runs locally; speech transcription is configured separately. API mode is recommended for convenience and typical speed, with no guarantee over local hardware.</p>
  </section>;
}

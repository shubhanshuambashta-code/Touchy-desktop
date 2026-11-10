# Choose how Touchy thinks

On first launch of an unconfigured desktop installation, Touchy opens a setup screen before the command bar. This happens when the application launches, not simply when a ZIP is downloaded in the browser. Existing configured installations keep their current provider. Reopen the wizard with **Settings → AI setup**. **Set up later** skips it for the current session; no incomplete connection is saved.

## API keys — recommended for speed and convenience

Select **Use API keys**. API mode avoids a large local AI model download and is usually a convenient, faster starting point on everyday computers. Actual speed depends on the chosen model, endpoint, network, service load, account limits, and local hardware; a powerful local machine may be faster.

The API settings screen lets each user select **Groq**, **OpenAI**, **DeepSeek**, or **Other OpenAI-compatible provider**. Groq is suggested for a straightforward start with fast responses; this is a product recommendation, not a measured guarantee over every alternative.

1. Choose your provider. Its API base URL is filled in automatically; a custom connection accepts your own URL.
2. Open the provider’s API key page if needed, then enter your own key in Touchy’s masked field.
3. Choose **Load available models**, or enter the exact model ID exposed by your provider. No model ID is fabricated or assumed.
4. Choose **Test connection & continue**. Touchy sends a short “Reply with OK” request to the selected endpoint/model. A successful text response is required before settings are saved. This request may consume provider credits.

### Owner’s optional OmniRoute connection

OmniRoute is not the consumer-facing default. To use your own gateway, select **Other OpenAI-compatible provider** and enter its base URL, gateway API key, and exposed model ID. The documented local base URL is `http://localhost:20128/v1`. A remote gateway must use HTTPS. Touchy does not install or host an OmniRoute gateway for you.

The owner’s checkout has a private, incomplete OmniRoute preset so its API screen starts with that address. It contains no key or model and will not pass setup until those are entered and tested. This `.env` is excluded from shared downloads, so consumers keep the general provider chooser.

The key/model are used by the existing custom OpenAI-compatible desktop client. Its final synthesis path also uses the selected connection. For screen understanding, choose a model that supports image input. A text connection test does not verify vision, tool use, speech recognition, or every third-party integration.

OmniRoute is a gateway: the upstream model/provider determines reasoning quality, cost, and much of the response time. There is no universally fastest API key. Other existing provider settings remain available under Settings. Dedicated features such as external browser agents or other integrations may still need their own credentials and setup.

## Ollama — local reasoning

Select **Download Ollama**. The download button opens the official [Ollama download page](https://ollama.com/download). Complete its Windows or Linux installation, then download a local model in Ollama that fits your RAM/GPU. Touchy does not silently run a shell installer or download a large model.

Return to Touchy and choose **Check installed models**. Select a downloaded model and choose **Test connection & continue**. Touchy uses Ollama’s local OpenAI-compatible endpoint at `http://localhost:11434/v1`, with no provider API key. Models ending in `:cloud` are excluded from the local selection. The chosen model ID is saved with this connection, so subsequent requests use that model rather than a hardcoded default.

Local model speed and screen-understanding capability depend on the selected model and hardware. Local reasoning does not make all connected features offline.

## Voice setup is separate

The local Touchy / Hey Touchy wake listener does not use the AI key above. The current downstream command-transcription integrations need a speech-provider key. The wizard includes optional AssemblyAI or Sarvam fields and preserves existing speech keys when those fields are left blank. An OmniRoute reasoning key is not assumed to authorize those separate speech services.

See [TOUCHY-VOICE.md](TOUCHY-VOICE.md) for voice configuration and verification limits.

## Where credentials go

The installed desktop app saves credentials in its private `.env` file, matching the existing configuration mechanism. The file is not an encrypted credential vault; protect access to it. Keys are masked in the setup form and are not saved to browser localStorage or sent to the Touchy website. Connection checks send credentials only to the selected provider, over HTTPS for remote endpoints or HTTP for a loopback service. Redirects are not followed during checks. Never commit or share your private `.env`.

The public-facing website explains the choice and links to official setup guides. It does not collect provider keys or run a desktop agent.

## Verification

The desktop frontend typechecks/builds. Local HTTP integration tests verify model discovery, authorization, the selected model, provider errors, redirect handling, and the actual custom-provider client. Browser tests exercise the wizard through a stubbed Tauri bridge; they do not establish a successful native Rust/Tauri launch. Real OmniRoute credentials, Ollama installation, speech providers, native builds, and live microphone commands still require end-to-end verification on the target machine.

Reference: [OmniRoute quick start](https://omniroute.hagicode.com/en-US/getting-started/quick-start/) and [Ollama quick start](https://docs.ollama.com/quickstart).

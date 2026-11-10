"""Check OpenAI-compatible AI connections for the desktop setup screen.

Credentials arrive through stdin, never command-line arguments or logs.
No screen, microphone, or conversation content is used in these checks.
"""
from __future__ import annotations

import json
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request


def normalize_base_url(value: str) -> str:
    if '\r' in value or '\n' in value:
        raise ValueError('The base URL must fit on one line.')
    value = value.strip().rstrip('/')
    if value.endswith('/chat/completions'):
        value = value[:-len('/chat/completions')]
    parsed = urlsplit(value)
    if not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError('Enter a base URL without credentials, a query, or a fragment.')
    if parsed.scheme != 'https' and not (parsed.scheme == 'http' and parsed.hostname in {'localhost', '127.0.0.1', '::1'}):
        raise ValueError('Use HTTPS for remote providers. HTTP is allowed only for a local service.')
    return value


def request_json(base: str, path: str, key: str, payload=None):
    headers = {'Accept': 'application/json'}
    if key:
        if any(character in key for character in '\r\n'):
            raise ValueError('API keys must fit on one line.')
        headers['Authorization'] = f'Bearer {key}'
    body = None if payload is None else json.dumps(payload).encode()
    if body is not None:
        headers['Content-Type'] = 'application/json'
    request = Request(base + path, headers=headers, data=body)
    # Do not follow redirects: authorization must stay on the selected endpoint.
    from urllib.request import HTTPRedirectHandler, build_opener
    class NoRedirect(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, hdrs, newurl):
            return None
    try:
        with build_opener(NoRedirect()).open(request, timeout=20) as response:
            raw = response.read(2_000_001)
            if len(raw) > 2_000_000:
                raise ValueError('The provider returned an unexpectedly large response.')
            return json.loads(raw)
    except HTTPError as error:
        error.close()
        if error.code in (401, 403):
            raise ValueError('The provider rejected this API key. Check its access and permissions.') from None
        if error.code == 404:
            raise ValueError('Endpoint or model not found. Check the base URL and model ID.') from None
        if error.code == 429:
            raise ValueError('The provider is rate limited or has no available credits. Try again later.') from None
        raise ValueError(f'The provider returned HTTP {error.code}. Check its configuration.') from None
    except (URLError, TimeoutError):
        raise ValueError('Could not connect. Check the address, internet connection, and whether the local service is running.') from None
    except (json.JSONDecodeError, UnicodeDecodeError):
        raise ValueError('The address did not return a compatible JSON response.') from None


def probe(config: dict) -> dict:
    base = normalize_base_url(str(config.get('url', '')))
    key = str(config.get('api_key', '')).strip()
    action = config.get('action', 'models')
    if action == 'models':
        payload = request_json(base, '/models', key)
        models = sorted({item['id'] for item in payload.get('data', [])
                         if isinstance(item, dict) and isinstance(item.get('id'), str)})
        if not models:
            raise ValueError('No models are available. Add a provider in OmniRoute or download a model in Ollama.')
        return {'ok': True, 'models': models, 'message': f'{len(models)} model(s) available.'}
    if action != 'test':
        raise ValueError('Unsupported connection check.')
    model = str(config.get('model', '')).strip()
    if not model or any(character in model for character in '\r\n'):
        raise ValueError('Enter or select a model ID first.')
    payload = request_json(base, '/chat/completions', key, {
        'model': model, 'messages': [{'role': 'user', 'content': 'Reply with OK.'}],
        'max_tokens': 16, 'stream': False,
    })
    choices = payload.get('choices', [])
    message = choices[0].get('message', {}) if choices and isinstance(choices[0], dict) else {}
    content = message.get('content')
    if not content or not isinstance(content, (str, list)):
        raise ValueError('The model did not return a text reply. Choose a chat-capable model and try again.')
    return {'ok': True, 'models': [], 'message': 'Connection and model reply verified. Ready to save.'}


def main() -> int:
    try:
        raw = sys.stdin.readline(16_385)
        if len(raw) > 16_384:
            raise ValueError('Setup request is too large.')
        config = json.loads(raw)
        if not isinstance(config, dict):
            raise ValueError('Setup requires an object.')
        result = probe(config)
    except ValueError as error:
        result = {'ok': False, 'models': [], 'message': str(error)}
    except Exception:
        result = {'ok': False, 'models': [], 'message': 'Connection check failed. Review the endpoint and model configuration.'}
    print(json.dumps(result), flush=True)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())

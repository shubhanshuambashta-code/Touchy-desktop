"""Groq text chat for Touchy's desktop window. No screen or automation imports."""
from __future__ import annotations
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from ai_setup import normalize_base_url, request_json

DEFAULT_MODEL = 'llama-3.1-8b-instant'
SYSTEM = ('You are Touchy, a helpful desktop chat assistant powered by Groq. '
          'Answer naturally and accurately. You are not the official ChatGPT app. '
          'This chat has no screen or computer-control tools. Never claim to have '
          'performed desktop actions; direct users to Desktop tools when needed.')

def configuration():
    key = os.getenv('GROQ_API_KEY', '').strip()
    model = os.getenv('TOUCHY_CHAT_MODEL', DEFAULT_MODEL).strip() or DEFAULT_MODEL
    if not key and os.getenv('BLINKY_CUSTOM_URL', '').rstrip('/') == 'https://api.groq.com/openai/v1':
        key = os.getenv('CUSTOM_API_KEY', '').strip()
        model = os.getenv('BLINKY_CUSTOM_MODEL', model).strip() or model
    base = normalize_base_url(os.getenv('TOUCHY_GROQ_CHAT_URL', 'https://api.groq.com/openai/v1'))
    return key, model, base

def validate_model(model):
    if not isinstance(model, str) or not re.fullmatch(r'[A-Za-z0-9_./:-]{1,160}', model):
        raise ValueError('Enter a valid Groq model ID.')
    return model

def messages_for(question, history):
    if not isinstance(question, str) or not question.strip() or len(question) > 12_000:
        raise ValueError('Enter a message of up to 12,000 characters.')
    if not isinstance(history, list):
        raise ValueError('Chat history must be a list.')
    messages = [{'role':'system','content':SYSTEM}]
    for item in history[-16:]:
        if not isinstance(item, dict) or item.get('role') not in {'user','assistant'}:
            raise ValueError('Chat history contains an invalid message.')
        content = item.get('content')
        if not isinstance(content, str) or len(content) > 24_000:
            raise ValueError('A history message is too long.')
        messages.append({'role':item['role'],'content':content})
    while sum(len(item['content']) for item in messages) > 48_000 and len(messages) > 1:
        messages.pop(1)
    messages.append({'role':'user','content':question.strip()})
    return messages

def completion(key, model, base, messages):
    if not key:
        raise ValueError('Add your Groq API key in Chat settings first.')
    if len(key) > 4096 or '\n' in key or '\r' in key:
        raise ValueError('The Groq key must fit on one line.')
    body = request_json(base, '/chat/completions', key, {
        'model':validate_model(model), 'messages':messages,
        'max_tokens':2048, 'stream':False,
    })
    choices = body.get('choices', [])
    message = choices[0].get('message', {}) if choices and isinstance(choices[0], dict) else {}
    text = message.get('content')
    if not isinstance(text, str) or not text.strip():
        raise ValueError('The model returned no text. Select a chat-capable model and retry.')
    return text.strip()

def save_configuration(path, key, model):
    path = Path(path)
    values = {'BLINKY_AI_PROVIDER':'groq','GROQ_API_KEY':key,'TOUCHY_CHAT_MODEL':validate_model(model)}
    lines = path.read_text(encoding='utf-8').splitlines() if path.exists() else []
    found = set()
    for index, line in enumerate(lines):
        name = line.partition('=')[0].strip()
        if name in values:
            lines[index] = name+'='+values[name]; found.add(name)
    lines += [name+'='+value for name,value in values.items() if name not in found]
    path.parent.mkdir(parents=True,exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(prefix='.touchy-chat-',dir=path.parent)
    try:
        with os.fdopen(descriptor,'w',encoding='utf-8') as output:
            output.write('\n'.join(lines)+'\n')
        os.replace(temporary,path)
    finally:
        Path(temporary).unlink(missing_ok=True)

def handle(payload):
    key, model, base = configuration()
    action = payload.get('action','chat')
    if action == 'status':
        return {'ok':True,'configured':bool(key),'model':model,'provider':'Groq'}
    if action == 'configure':
        candidate = str(payload.get('api_key','')).strip() or key
        chosen = validate_model(payload.get('model',model))
        completion(candidate,chosen,base,[{'role':'user','content':'Reply with OK.'}])
        save_configuration(payload['config_path'],candidate,chosen)
        return {'ok':True,'configured':True,'model':chosen,'provider':'Groq'}
    if action == 'models':
        candidate = str(payload.get('api_key','')).strip() or key
        if not candidate:raise ValueError('Enter your Groq API key first.')
        body = request_json(base,'/models',candidate)
        models = sorted({item['id'] for item in body.get('data',[]) if isinstance(item,dict) and isinstance(item.get('id'),str)})
        return {'ok':True,'models':models}
    if action != 'chat':raise ValueError('Unknown chat request.')
    text = completion(key,model,base,messages_for(payload.get('message'),payload.get('history',[])))
    return {'ok':True,'text':text,'model':model,'provider':'Groq'}

def main():
    try:
        raw = sys.stdin.read(512_001)
        if len(raw)>512_000:raise ValueError('The chat request is too large.')
        payload=json.loads(raw)
        if not isinstance(payload,dict):raise ValueError('Chat request must be an object.')
        result=handle(payload)
    except ValueError as error:
        result={'ok':False,'error':str(error)}
    except Exception:
        result={'ok':False,'error':'Chat could not complete. Check your connection and Groq configuration.'}
    print(json.dumps(result,ensure_ascii=True),flush=True)

if __name__=='__main__':main()

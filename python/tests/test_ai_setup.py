from __future__ import annotations

from contextlib import redirect_stdout
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
from pathlib import Path
import sys
import threading
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from ai_setup import main, normalize_base_url, probe


class Handler(BaseHTTPRequestHandler):
    seen = []
    def log_message(self, *args): pass
    def reply(self, code, body):
        self.send_response(code); self.send_header('Content-Type', 'application/json'); self.end_headers()
        self.wfile.write(json.dumps(body).encode())
    def do_GET(self):
        Handler.seen.append((self.path, self.headers.get('Authorization'), None))
        if self.path.startswith('/redirect'):
            self.send_response(302); self.send_header('Location', '/v1/models'); self.end_headers(); return
        if self.path.startswith('/empty'):
            self.reply(200, {'data': []}); return
        if self.headers.get('Authorization') != 'Bearer test-only-key':
            self.reply(401, {'error': {'message': 'sensitive-provider-details'}}); return
        self.reply(200, {'data': [{'id':'gateway/model-a'}, {'id':'gateway/model-b'}]})
    def do_POST(self):
        payload=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        Handler.seen.append((self.path, self.headers.get('Authorization'), payload))
        if payload['model'] == 'missing': self.reply(404, {}); return
        if payload['model'] == 'limited': self.reply(429, {}); return
        content = json.dumps({'summary':'Connected'}) if payload.get('response_format') else 'OK'
        if payload['model'] == 'empty': content = None
        self.reply(200, {'choices': [{'message': {'role':'assistant', 'content': content}}]})


class SetupConnectionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(('127.0.0.1',0), Handler)
        cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True); cls.thread.start()
        cls.base=f'http://127.0.0.1:{cls.server.server_port}/v1'
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown();cls.server.server_close();cls.thread.join()
    def setUp(self): Handler.seen.clear()
    def config(self, **changes): return {'url':self.base,'api_key':'test-only-key',**changes}
    def test_models_uses_gateway_authorization(self):
        self.assertEqual(probe(self.config())['models'],['gateway/model-a','gateway/model-b'])
        self.assertEqual(Handler.seen[0][:2],('/v1/models','Bearer test-only-key'))
    def test_selected_model_is_tested(self):
        self.assertTrue(probe(self.config(action='test',model='gateway/model-b'))['ok'])
        path, auth, payload=Handler.seen[0]
        self.assertEqual(path,'/v1/chat/completions');self.assertEqual(auth,'Bearer test-only-key')
        self.assertEqual(payload['model'],'gateway/model-b')
        self.assertEqual(payload['messages'],[{'role':'user','content':'Reply with OK.'}])
    def test_invalid_key_has_safe_message(self):
        with self.assertRaisesRegex(ValueError,'rejected this API key') as failure: probe(self.config(api_key='invalid'))
        self.assertNotIn('sensitive-provider-details',str(failure.exception))
    def test_unknown_model_is_not_silently_changed(self):
        with self.assertRaisesRegex(ValueError,'model not found'): probe(self.config(action='test',model='missing'))
        self.assertEqual(len(Handler.seen),1)
    def test_rate_limit(self):
        with self.assertRaisesRegex(ValueError,'rate limited'): probe(self.config(action='test',model='limited'))
    def test_empty_reply_rejected(self):
        with self.assertRaisesRegex(ValueError,'did not return a text reply'): probe(self.config(action='test',model='empty'))
    def test_empty_models_rejected(self):
        with self.assertRaisesRegex(ValueError,'No models'): probe(self.config(url=self.base.replace('/v1','/empty')))
    def test_authorization_does_not_follow_redirect(self):
        with self.assertRaisesRegex(ValueError,'HTTP 302'): probe(self.config(url=self.base.replace('/v1','/redirect')))
        self.assertEqual(len(Handler.seen),1)
    def test_url_normalization(self):
        self.assertEqual(normalize_base_url(' https://example.org/v1/chat/completions/ '),'https://example.org/v1')
    def test_unsafe_or_malformed_urls(self):
        for url in ['http://example.org/v1','file:///secret','https://key@example.org/v1','https://example.org/v1?key=secret','https://example.org/v1#key','https://example.org/\nsecret']:
            with self.subTest(url=url),self.assertRaises(ValueError):normalize_base_url(url)
    def test_header_newline_rejected(self):
        with self.assertRaisesRegex(ValueError,'one line'):probe(self.config(api_key='invalid\nvalue'))
    def test_malformed_stdin_is_json_error_not_traceback(self):
        output=io.StringIO()
        with patch('sys.stdin',io.StringIO('not json\n')),redirect_stdout(output): self.assertEqual(main(),0)
        self.assertFalse(json.loads(output.getvalue())['ok'])
    def test_custom_runtime_uses_selected_gateway(self):
        # Integration with the actual desktop provider client, not a fake client.
        sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'common/python'))
        from ai.custom_client import ask_custom_chat, ask_custom_text
        with patch.dict('os.environ',{'BLINKY_CUSTOM_URL':self.base,'CUSTOM_API_KEY':'test-only-key','BLINKY_CUSTOM_MODEL':'gateway/model-b'}):
            self.assertEqual(ask_custom_text('Return a JSON summary.'),{'summary':'Connected'})
            self.assertEqual(ask_custom_chat('Say hello.'),'OK')
        self.assertTrue(all(row[1]=='Bearer test-only-key' and row[2]['model']=='gateway/model-b' for row in Handler.seen))


if __name__ == '__main__': unittest.main()

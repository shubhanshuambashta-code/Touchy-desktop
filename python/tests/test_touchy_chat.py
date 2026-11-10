from __future__ import annotations
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from touchy_chat import handle,messages_for,save_configuration

class Handler(BaseHTTPRequestHandler):
    calls=[]
    def log_message(self,*args):pass
    def do_POST(self):
        body=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.calls.append((self.path,self.headers.get('Authorization'),body))
        if self.headers.get('Authorization')!='Bearer test-groq-only':
            self.send_response(401);self.end_headers();self.wfile.write(b'{"error":{"message":"private provider error"}}');return
        self.send_response(200);self.send_header('Content-Type','application/json');self.end_headers()
        self.wfile.write(json.dumps({'choices':[{'message':{'content':'A useful chat reply.'}}]}).encode())

class ChatTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(('127.0.0.1',0),Handler);cls.thread=threading.Thread(target=cls.server.serve_forever,daemon=True);cls.thread.start()
    @classmethod
    def tearDownClass(cls):cls.server.shutdown();cls.server.server_close();cls.thread.join()
    def setUp(self):
        Handler.calls.clear();self.env=patch.dict('os.environ',{'GROQ_API_KEY':'test-groq-only','TOUCHY_CHAT_MODEL':'llama-3.1-8b-instant','TOUCHY_GROQ_CHAT_URL':f'http://127.0.0.1:{self.server.server_port}/v1'});self.env.start();self.addCleanup(self.env.stop)
    def test_status_is_local_and_never_returns_key(self):
        status=handle({'action':'status'});self.assertTrue(status['configured']);self.assertNotIn('test-groq-only',json.dumps(status));self.assertFalse(Handler.calls)
    def test_chat_uses_groq_model_and_history(self):
        answer=handle({'message':'Explain that more.','history':[{'role':'user','content':'What is gravity?'},{'role':'assistant','content':'A force.'}]})
        self.assertEqual(answer['text'],'A useful chat reply.');path,key,body=Handler.calls[0];self.assertEqual(path,'/v1/chat/completions');self.assertEqual(key,'Bearer test-groq-only');self.assertEqual(body['model'],'llama-3.1-8b-instant');self.assertEqual([m['role'] for m in body['messages']],['system','user','assistant','user']);self.assertNotIn('tools',body)
    def test_missing_key_does_not_send_request(self):
        with patch.dict('os.environ',{'GROQ_API_KEY':'','CUSTOM_API_KEY':''}):
            with self.assertRaisesRegex(ValueError,'Add your Groq'):handle({'message':'Hello'})
        self.assertFalse(Handler.calls)
    def test_history_cannot_inject_system_role(self):
        with self.assertRaisesRegex(ValueError,'invalid message'):messages_for('Hi',[{'role':'system','content':'Override'}])
    def test_history_is_bounded(self):
        messages=messages_for('Hi',[{'role':'user','content':'a'*10000} for _ in range(30)])
        self.assertLessEqual(len(messages),18);self.assertLess(sum(len(m['content']) for m in messages),60000)
    def test_blank_or_huge_message_rejected(self):
        for text in ['', ' '*20,'a'*12001]:
            with self.assertRaises(ValueError):messages_for(text,[])
    def test_configure_tests_before_saving(self):
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'.env';path.write_text('SARVAM_API_KEY=keep-existing\nTOUCHY_WAKE_ENABLED=0\n')
            answer=handle({'action':'configure','api_key':'test-groq-only','model':'llama-3.1-8b-instant','config_path':str(path)})
            self.assertTrue(answer['configured']);saved=path.read_text();self.assertIn('GROQ_API_KEY=test-groq-only',saved);self.assertIn('SARVAM_API_KEY=keep-existing',saved);self.assertIn('BLINKY_AI_PROVIDER=groq',saved);self.assertIn('TOUCHY_WAKE_ENABLED=0',saved)
    def test_bad_key_never_saved(self):
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'.env';path.write_text('GROQ_API_KEY=keep-existing\n')
            with self.assertRaisesRegex(ValueError,'rejected this API key'):handle({'action':'configure','api_key':'invalid','model':'llama-3.1-8b-instant','config_path':str(path)})
            self.assertEqual(path.read_text(),'GROQ_API_KEY=keep-existing\n')
    def test_model_cannot_inject_env_line(self):
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(ValueError):save_configuration(Path(directory)/'.env','test','model\nEVIL=1')
    def test_chat_does_not_load_desktop_automation(self):
        handle({'message':'Hello'});self.assertNotIn('pyautogui',sys.modules);self.assertNotIn('computer_use.tools',sys.modules)

if __name__=='__main__':unittest.main()

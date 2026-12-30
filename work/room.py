"""Optional local multiplayer server. Run python room.py; use --lan for a trusted LAN."""
import argparse
import json
import math
import re
import threading
import time
import unicodedata
import shutil
import socket
import webbrowser
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

root = Path(__file__).resolve().parent
started = time.monotonic()
lock = threading.Lock()
poses = {}
social = {}
last_flare = {}
flares = deque(maxlen=120)
files = {'/': ('index.html','text/html; charset=utf-8'), '/index.html': ('index.html','text/html; charset=utf-8')}

def clean_text(value, limit):
    if not isinstance(value, str):
        return ''
    value = ' '.join(unicodedata.normalize('NFC', value).split())
    value = ''.join(c for c in value if unicodedata.category(c) not in ('Cc', 'Cs', 'Cf')).strip()
    return value if len(value) <= limit and any(not unicodedata.category(c).startswith('M') for c in value) else ''


def chat_update(uid, info, packet, stamp):
    state = social.setdefault(uid, {'inbox': deque(maxlen=24)})
    base = clean_text(packet.get('nickname'), 16) or 'Guest-' + uid[:5]
    if state.get('base') != base:
        taken = {v['name'].lower() for k, v in social.items() if k != uid}
        name = base
        i = 2
        while name.lower() in taken:
            suffix = '#' + str(i)
            name = base[:16-len(suffix)] + suffix
            i += 1
        state.update(base=base, name=name)
    info['nickname'] = state['name']
    result = {'nickname': state['name']}
    if 'chat' in packet:
        chat = packet['chat'] if isinstance(packet['chat'], dict) else {}
        seq = chat.get('seq')
        text = clean_text(chat.get('text'), 120)
        if not text or type(seq) is not int or not 0 < seq <= 2**53-1:
            status = 'invalid'
        elif seq <= state.get('seq', 0):
            status = 'duplicate'
        else:
            state['seq'] = seq
            if stamp - state.get('last', -1) < 1:
                status = 'slow'
            else:
                status = 'sent'
                state['last'] = stamp
                event = dict(id=uid, nickname=state['name'], text=text, seq=seq, time=stamp)
                for member in social.values():
                    member['inbox'].append(event)
        result['chatStatus'] = status
    result['messages'] = [event for event in state['inbox'] if stamp-event['time'] <= 30]
    state['inbox'].clear()
    return result


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body, mime):
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def data(self, value, code=200):
        self.reply(code, json.dumps(value, allow_nan=False).encode(), 'application/json')

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == '/room/clock':
            self.data({'time': time.monotonic()-started})
        elif path in files:
            name, mime = files[path]
            with (root/name).open('rb') as game:
                self.send_response(200)
                self.send_header('Content-Type', mime)
                self.send_header('Content-Length', str((root/name).stat().st_size))
                self.send_header('Cache-Control', 'no-cache')
                self.end_headers()
                try:
                    shutil.copyfileobj(game, self.wfile, 256 * 1024)
                except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                    pass
        else:
            self.data({'error':'not found'},404)

    def do_POST(self):
        if self.path not in ('/room/pose','/room/leave'):
            return self.data({'error':'not found'},404)
        if self.headers.get('Content-Type','').split(';')[0] != 'application/json':
            return self.data({'error':'JSON required'},415)
        origin = self.headers.get('Origin')
        if origin and urlsplit(origin).netloc != self.headers.get('Host'):
            return self.data({'error':'origin mismatch'},403)
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=4096: raise ValueError()
            p=json.loads(self.rfile.read(size))
            uid=p['id']
            if not isinstance(uid,str) or not re.fullmatch(r'[a-fA-F0-9-]{16,40}',uid):raise ValueError()
            if self.path == '/room/leave':
                with lock:
                    poses.pop(uid,None)
                    social.pop(uid,None)
                    last_flare.pop(uid,None)
                return self.data({'ok':True})
            info={k:float(p[k]) for k in ('x','y','z','yaw')}
            if any(not math.isfinite(v) or abs(v)>100000 for v in info.values()):raise ValueError()
            info['mode']=p.get('mode','walk')
            if info['mode'] not in ('walk','bike','bus','moto','ferrari','horse'):raise ValueError()
            if info['mode']=='horse':
                rear=p.get('rear',0)
                if type(rear) is not int or not 0<=rear<=100:raise ValueError()
                if rear:info['rear']=rear
            event=p.get('flare')
            if event is not None:
                seq,pitch=event['seq'],event['pitch']
                if type(seq) is not int or not 0<seq<=2**53-1:raise ValueError()
                if type(pitch) not in (int,float) or not -1.05<=pitch<=1.05:raise ValueError()
        except (TypeError, ValueError, KeyError, OverflowError):
            return self.data({'error':'invalid pose'},400)
        with lock:
            now=time.monotonic()
            for k in [k for k,(seen,_) in poses.items() if now-seen>5]:
                del poses[k]
                social.pop(k,None)
                last_flare.pop(k,None)
            poses[uid]=(now,info)
            peers={k:v for k,(_,v) in poses.items() if k!=uid}
            stamp=now-started
            updates=chat_update(uid,info,p,stamp)
            while flares and stamp-flares[0]['time']>2.2:
                flares.popleft()
            if event is not None and info['mode']!='bus':
                old,when=last_flare.get(uid,(0,-1))
                if seq>old and stamp-when>=.55:
                    last_flare[uid]=(seq,stamp)
                    flares.append(dict(id=uid,seq=seq,time=stamp,pitch=pitch,
                                       **{k:info[k] for k in ('x','y','z','yaw')}))
            recent=[f for f in flares if f['id']!=uid]
        self.data({'time':stamp,'players':peers,'online':1+len(peers),'flares':recent,**updates})

    def log_message(self, *args):
        pass

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--lan',action='store_true')
    parser.add_argument('--open',action='store_true')
    parser.add_argument('--port',type=int,default=8765)
    args=parser.parse_args()
    server=ThreadingHTTPServer(('0.0.0.0' if args.lan else '127.0.0.1',args.port),Handler)
    print(f'UBC Simulator: http://127.0.0.1:{args.port}/',flush=True)
    if args.lan:
        for ip in sorted(set(socket.gethostbyname_ex(socket.gethostname())[2])):
            if ip.startswith(('10.','192.168.')) or re.match(r'^172\.(1[6-9]|2\d|3[01])\.',ip):
                print(f'LAN: http://{ip}:{args.port}/',flush=True)
    if args.open:
        webbrowser.open(f'http://127.0.0.1:{args.port}/')
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()


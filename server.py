"""Endless Halls room relay. Run: python server.py; no database required."""
import asyncio, gzip, hashlib, json, os, re, secrets, shutil
from game_update import apply_update
from pathlib import Path
from aiohttp import web, WSMsgType
ROOT = Path(__file__).resolve().parent
CAP = 12
ID = re.compile(r'^[A-Za-z0-9_-]{1,100}$')
HOST_ID = re.compile(r'^endless-halls-[A-Z0-9]{4,8}$')
peers = {}
async def emit(ws, **msg):
    if not ws.closed:
        try: await ws.send_json(msg)
        except (ConnectionResetError, RuntimeError): pass
async def error(ws, code, message):
    await emit(ws, event='error', code=code, message=message)
async def unlink(a,b):
    for x,y in ((a,b),(b,a)):
        if x in peers:
            peers[x]['links'].discard(y)
            await emit(peers[x]['ws'], event='close', peer=y)
async def cleanup(pid,ws):
    p=peers.get(pid)
    if not p or p['ws'] is not ws: return
    for other in tuple(p['links']): await unlink(pid,other)
    peers.pop(pid,None)
async def socket(request):
    # Reject cross-origin browser clients; this relay is for the served game.
    origin=request.headers.get('Origin')
    if origin and origin.split('://',1)[-1] != request.host:
        raise web.HTTPForbidden(text='Same-origin game clients only')
    ws=web.WebSocketResponse(heartbeat=20,max_msg_size=256*1024)
    await ws.prepare(request)
    pid=None
    try:
        async for msg in ws:
            if msg.type != WSMsgType.TEXT: continue
            try: m=json.loads(msg.data)
            except (ValueError,TypeError): continue
            if not isinstance(m,dict): continue
            op=m.get('op')
            if pid is None:
                if op!='register': break
                requested=m.get('id')
                if requested is not None and (not isinstance(requested,str) or not HOST_ID.fullmatch(requested)):
                    await error(ws,'invalid-id','Invalid room code'); break
                new_id=requested or 'eh-player-'+secrets.token_hex(12)
                if new_id in peers:
                    await error(ws,'unavailable-id','Room already exists'); break
                pid=new_id
                peers[pid]={'ws':ws,'links':set(),'host':bool(requested)}
                await emit(ws,event='open',id=pid)
                continue
            p=peers[pid]; dst=m.get('peer')
            if not isinstance(dst,str) or not ID.fullmatch(dst): continue
            q=peers.get(dst)
            if op=='connect':
                if p['host'] or not q or not q['host'] or not HOST_ID.fullmatch(dst):
                    await error(ws,'peer-unavailable','Room not found. Ask the host to create it first.'); continue
                if p['links'] and dst not in p['links']:
                    await error(ws,'already-connected','Leave the current room first.'); continue
                if dst in p['links']: continue
                if len(q['links'])>=CAP-1:
                    await error(ws,'room-full','Room full (12 players).'); continue
                p['links'].add(dst); q['links'].add(pid)
                await emit(q['ws'],event='connection',peer=pid)
                await emit(ws,event='connection-open',peer=dst)
            elif op=='disconnect' and dst in p['links']:
                await unlink(pid,dst)
            elif op=='data' and q and dst in p['links']:
                # Only linked host/guest pairs can exchange gameplay packets.
                data=m.get('data')
                if isinstance(data,dict):
                    await emit(q['ws'],event='data',peer=pid,data=data)
    except (ConnectionResetError,RuntimeError): pass
    finally:
        if pid: await cleanup(pid,ws)
    return ws
async def index(request):
    return web.FileResponse(ROOT/'index.html',headers={'Cache-Control':'no-cache'})
async def health(request):
    return web.json_response({'endlessHallsRelay':2,'capacity':CAP,'gameVersion':'ascent-rainwood-v2'})
app=web.Application(client_max_size=1024**2)
app.add_routes([web.get('/',index),web.get('/index.html',index),web.get('/api/health',health),web.get('/room-socket',socket)])
app.router.add_static('/assets', ROOT/'assets')
def prepare_game():
    # Preserve the original compressed release and apply the versioned gameplay patch.
    # Build both HTTP representations atomically before the server accepts requests.
    game=ROOT/'index.html'
    compressed=ROOT/'index.html.gz'
    version=ROOT/'index.html.version'
    if game.exists() and compressed.exists() and version.exists() and version.read_text()=='ascent-rainwood-v2':
        return
    parts=sorted(ROOT.glob('game.html.gz.part*'))
    if not parts: raise RuntimeError('Original game files missing.')
    base_gz=ROOT/'index.base.gz.tmp'
    base=ROOT/'index.base.tmp'
    patched=ROOT/'index.updated.tmp'
    patched_gz=ROOT/'index.updated.gz.tmp'
    try:
        with base_gz.open('wb') as out:
            for p in parts:
                with p.open('rb') as src: shutil.copyfileobj(src,out)
        with gzip.open(base_gz,'rb') as src,base.open('wb') as out: shutil.copyfileobj(src,out)
        base_gz.unlink()
        apply_update(base,patched)
        base.unlink()
        with patched.open('rb') as src, gzip.open(patched_gz,'wb',compresslevel=5) as out:
            shutil.copyfileobj(src,out)
        patched.replace(game)
        patched_gz.replace(compressed)
        version.write_text('ascent-rainwood-v2')
    finally:
        for path in (base_gz,base,patched,patched_gz): path.unlink(missing_ok=True)

if __name__=='__main__':
    prepare_game()
    web.run_app(app,host='0.0.0.0',port=int(os.getenv('PORT','8080')))

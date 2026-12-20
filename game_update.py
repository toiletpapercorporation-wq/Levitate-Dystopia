"""Reproducible, reversible update to the existing compressed Endless Halls release."""
import base64, hashlib, re, sys
from pathlib import Path
from mission_update import city_mission, parent_mission

BASE_SHA='5169ac8f7a67052870639d149f00e7dde75b8574b07490a4216f60f2733a79d4'

def swap(data, old, new, count=1):
    old, new = old.encode(), new.encode()
    actual=data.count(old)
    if actual != count:
        raise ValueError(f'Expected {count}, got {actual}: {old[:100]!r}')
    return data.replace(old,new)

def city_update(c):
    # Use all existing fuse cache locations and keep complete, climbable access assemblies.
    for a,b,n in [
        ('totalFusesCollected>=20','totalFusesCollected>=5',6),
        ('totalFusesCollected<20','totalFusesCollected<5',2),
        ('Math.min(20,fuseTaken.size)','Math.min(5,fuseTaken.size)',1),
        ('CITY FUSES: 0 / 20','CITY FUSES: 0 / 5',1),
        ("+' / 20'","+' / 5'",1),
        ('20 FUSES INSTALLED','5 FUSES INSTALLED',1),
        ("+'/20'","+'/5'",1),
        ("+'/20 · '","+'/5 · '",1),
        ("+'/20 FUSES'","+'/5 FUSES'",1),
        ('Bring the 20 fuses','Bring the 5 fuses',1),
        ('INSTALL 20 FUSES','INSTALL 5 FUSES',1),
        ('(20-totalFusesCollected)','(5-totalFusesCollected)',1),
    ]: c=swap(c,a,b,n)
    c=swap(c,'function detailBetweenBuildings(g,i,col,cx){', '''// A stable, independently seeded one-in-five sampling of complete access bays.
function sparseAlleyAccess(i,col,slot){
 let h=Math.imul(i,73856093)^Math.imul(col,19349663)^Math.imul(slot,83492791);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)%5===0;
}
function detailBetweenBuildings(g,i,col,cx){''')
    c=swap(c,"if(D<1||len<7.5||b.h<9){report.skipped.push('insufficient platform clearance');continue;}","if(D<1||len<7.5||b.h<9){report.skipped.push('insufficient platform clearance');continue;}\n if(!sparseAlleyAccess(i,col,Math.round((z-i*L)*100)*2+(side===1?1:0))){report.skipped.push('sparse access bay');continue;}")
    c=swap(c,'for(let [j,entry] of buildings.entries()){let {b,wall,dir,gap}=entry','for(let [j,entry] of buildings.entries()){if(!sparseAlleyAccess(i,col,j))continue;let {b,wall,dir,gap}=entry')
    # The line A evacuation train is staged with a real door aligned with the surface lift.
    c=swap(c,'const MDWELL=19,MRUN=25;', '''const MDWELL=19,MRUN=25;
// Lift center s=-54; the end-car boarding door is at -MCAR-5.5.
const ENTRY_STOP=-54+MCAR+5.5, ENTRY_WAIT_MS=28000, ENTRY_CYCLE_MS=24000;
let metroBoardDeparture=0,metroBoardRequestAt=0;
function mEntryTrainAt(now){
 let dep=metroShared.entryDeparture||0,t=(now-dep)/1000;
 if(!dep||now>=dep+ENTRY_CYCLE_MS)return {s:ENTRY_STOP,v:0,door:1,station:0,next:1,disabled:false,waiting:true,depart:0};
 if(t<0)return {s:ENTRY_STOP,v:0,door:msmooth(-t/1.5),station:0,next:1,disabled:false,depart:-t};
 // Depart into the existing rail tunnel; the next service approaches the same platform.
 const direction=t<12?1:-1,q=t<12?t/12:(24-t)/12,delta=220-ENTRY_STOP;
 return {s:ENTRY_STOP+delta*msmooth(q),v:direction*delta*6*q*(1-q)/12,door:0,station:-1,next:direction===1?1:0,disabled:false,depart:0};
}
function mEntryBoard(now){
 if(metroOnTrain!==0){metroBoardDeparture=0;return;}
 const t=roomTime(now),dep=metroShared.entryDeparture||0;
 if(dep&&t<dep){metroBoardDeparture=dep;return;}
 if(metroBoardDeparture||dep&&t<dep+ENTRY_CYCLE_MS||now<metroBoardRequestAt)return;
 metroBoardRequestAt=now+750;
 if(metroStandalone||parent===window){metroShared.entryDeparture=t+ENTRY_WAIT_MS;metroBoardDeparture=metroShared.entryDeparture;}
 else parent.postMessage({type:'metro-board'},'*');
}
function mEntryLiftReady(now=Date.now()){
 let t=mEntryTrainAt(roomTime(now));
 return t.station===0&&t.door>.95&&(t.waiting||t.depart>9);
}''')
    c=swap(c,'now=roomTime(now);if(which===2)return','now=roomTime(now);if(which===0)return mEntryTrainAt(now);if(which===2)return')
    c=swap(c,'branchEpoch:m.branchEpoch||0,flags:{...m.flags}', 'branchEpoch:m.branchEpoch||0,entryDeparture:Number(m.entryDeparture)||0,flags:{...m.flags}')
    c=swap(c,'metroOnTrain=-1;metroGrounded=true;metroAccumulator=0;', 'metroOnTrain=-1;metroBoardDeparture=0;metroBoardRequestAt=0;metroGrounded=true;metroAccumulator=0;')
    c=swap(c,"i>=0&&t.station===i?'DOORS '+", "i>=0&&t.station===i&&t.waiting?'TRAIN WAITING · BOARD WHEN READY':i>=0&&t.station===i?'DOORS '+")
    c=swap(c,"'CIVIC EXCHANGE · Step out of the lift. M opens the service map.'","'CIVIC EXCHANGE · The departure train is beside the lift. Walk through its open doors.'")
    c=swap(c,'let cab=a.down?a.source?.cab:mSurfaceCab(),v=msmooth(a.t/doorTime);','let cab=a.down?a.source?.cab:mSurfaceCab(),v=msmooth(a.t/doorTime);')
    c=swap(c,'a.local=local;\n if(a.t<doorTime){','''a.local=local;
 // A lift must never open onto an empty boarding platform. Wait sealed in the shaft
 // if the current train is departing; the following train returns within 24 seconds.
 if(a.down&&!a.arrived&&a.t>=end&&!mEntryLiftReady()){
  a.t=end-.001;locT=a.t-doorTime;
  mUI('mRoute').innerHTML='UNDERCITY ACCESS<br>Waiting for train at the arrival platform';
 }
 if(a.t<doorTime){''')
    c=swap(c,'const cab=mSurfaceCab();if(cab)setMetroAlleyDoor(cab,1);','const cab=mSurfaceCab();if(cab)setMetroAlleyDoor(cab,1);mAnimateTrains(Date.now());')
    c=swap(c,'let cab=mSurfaceCab(),v=msmooth((a.t-end)/doorTime);if(cab)', 'mAnimateTrains(Date.now());let cab=mSurfaceCab(),v=msmooth((a.t-end)/doorTime);if(cab)')
    c=swap(c,'let now=Date.now();if(metroOnTrain>=0&&metroOnTrain<2){let train=mTrainAt(metroOnTrain,now);if(train.station<0&&Math.abs(train.v)>.05){hayStart(metroOnTrain,train,now);return hayFrame(dt);}}','''let now=Date.now();mEntryBoard(now);
 if(metroOnTrain===0&&metroBoardDeparture&&roomTime(now)>=metroBoardDeparture){
  hayStart(0,{s:ENTRY_STOP},now);return hayFrame(dt);
 }
 if(metroOnTrain===1){let train=mTrainAt(1,now);if(train.station<0&&Math.abs(train.v)>.05){hayStart(1,train,now);return hayFrame(dt);}}''')
    # Keep a distinct, host-issued trip ID for each departure; line D is unchanged.
    c=swap(c,'function hayRideKey(which,now=Date.now()){now=roomTime(now);','''function hayRideKey(which,now=Date.now()){if(which===0){const dep=metroBoardDeparture;return dep?'0:'+dep+':0':null;}now=roomTime(now);''')
    c=swap(c,'function hayStartTime(which,now=Date.now()){now=roomTime(now);','''function hayStartTime(which,now=Date.now()){if(which===0)return metroBoardDeparture;now=roomTime(now);''')
    # A false start due to an old active departure cannot move the current player.
    c=swap(c,"metroShared={rev:0,epoch:0,branchEpoch:0,flags:{}}","metroShared={rev:0,epoch:0,branchEpoch:0,entryDeparture:0,flags:{}}")
    return c

def parent_update(p):
    p=swap(p,'state.cityFuses.length>=20','state.cityFuses.length>=5')
    p=swap(p,'state.cityFuses.length<20','state.cityFuses.length<5')
    p=swap(p,'{rev:0,epoch:0,branchEpoch:0,flags:{},cityFuses:[],cityUnlocked:false}','{rev:0,epoch:0,branchEpoch:0,entryDeparture:0,flags:{},cityFuses:[],cityUnlocked:false}',2)
    p=swap(p,'function metroNetApply(id){','''// Only the room host assigns the train's next departure time.
function metroBoardNetApply(now=Date.now()){
 const state=metroNetworkState;
 if(!state.cityUnlocked||state.entryDeparture&&now<state.entryDeparture+24000)return false;
 metroNetInit();state.entryDeparture=now+28000;state.rev++;metroSync(true);return true;
}
function metroNetApply(id){''')
    p=swap(p,"function metroReceive(c,m){if(m?.type==='city-fuse-action'","function metroReceive(c,m){if(m?.type==='metro-board'&&netRole==='host'){let q=players[c.peer],pos=q?.cityPose;if(q?.active&&q.zone==='city'&&pos?.world==='metro'&&Math.abs(pos.x-3.8)<2&&Math.abs(pos.z-30.1)<29)metroBoardNetApply();return true;}if(m?.type==='city-fuse-action'")
    p=swap(p,"let m=e.data;if(m?.type==='city-fuse-action')","let m=e.data;if(m?.type==='metro-board'){if(netRole==='guest'&&netConn?.open)netConn.send(m);else metroBoardNetApply();}if(m?.type==='city-fuse-action')")
    # Co-op: one spawn attempt per cooldown, not one per player. Prefer players without a nearby enemy.
    p=swap(p,"if(spawnTime<0){for(let q of living){if(monsters.filter(m=>Math.hypot(m.x-q.x,m.y-q.y)<30).length<2)spawn(q)}spawnTime=3+Math.random()*12}",'''if(spawnTime<0){
 if(netRole==='host'&&onlinePlaying()){
  let eligible=living.map(q=>({q,near:monsters.filter(m=>Math.hypot(m.x-q.x,m.y-q.y)<30).length})).filter(v=>v.near<1);
  if(monsters.length<3&&eligible.length)spawn(eligible[Math.floor(Math.random()*eligible.length)].q);
  spawnTime=14+Math.random()*16;
 }else{for(let q of living){if(monsters.filter(m=>Math.hypot(m.x-q.x,m.y-q.y)<30).length<2)spawn(q)}spawnTime=3+Math.random()*12}
}''')
    p=swap(p,'const previous=round;begin(which);if(!active||round===previous)return;', 'const previous=round;begin(which);if(!active||round===previous)return;if(ids.length>1)spawnTime=14+Math.random()*16;')
    return p

def apply_update(base_path, output_path):
    raw=Path(base_path).read_bytes()
    if hashlib.sha256(raw).hexdigest()!=BASE_SHA: raise ValueError('Unexpected base game; refusing to apply update')
    m=re.search(rb"const replacementCityHTML='([^']+)'",raw)
    if not m: raise ValueError('Embedded city not found')
    city=city_mission(city_update(base64.b64decode(memoryview(raw)[m.start(1):m.end(1)])))
    prefix=parent_mission(parent_update(raw[:m.start(1)]+b"__CITY_PAYLOAD__"+raw[m.end(1):]))
    head,tail=prefix.split(b"__CITY_PAYLOAD__")
    with Path(output_path).open('wb') as out:
        out.write(head);out.write(base64.b64encode(city));out.write(tail)

if __name__=='__main__':
    apply_update(sys.argv[1],sys.argv[2])

"""Restore the original rocket, attach the exact Sector 07 model and add Rainwood mission / live feeds."""
from pathlib import Path
from portal_update import swap
HERE=Path(__file__).parent

def js(name): return (HERE/name).read_bytes()

def city_mission(c):
    a=c.index(b'function hayStart(which')
    forest=js('portal_world.js'); forest=forest[forest.index(b'// RAINWOOD'):forest.index(b'function forestArrive')]+forest[forest.index(b'function forestFrame'):]
    forest=forest.replace(b'function forestTrail(z){return 4*',b'function forestTrail(z){return RK_X+4*')
    forest=forest.replace(b'const away=Math.abs(x-forestTrail(z))',b'if(Math.abs(x-RK_X)<9&&Math.abs(z-RK_Z)<24)return 0;const away=Math.abs(x-forestTrail(z))')
    forest=forest.replace(b'if(Math.abs(x-forestTrail(z))<3.0',b'if(Math.abs(x-RK_X)<12&&Math.abs(z-RK_Z)<27||Math.abs(x-forestTrail(z))<3.0')
    forest=forest.replace(b'0x52616a',b'0x171f2a').replace(b'0x96a9b5',b'0x8297a5').replace(b'1.15+flash*4',b'.48+flash*4').replace(b'1.10+flash*1.5',b'.62+flash*1.5')
    forest=forest.replace(b'forestStream(f,q.x,q.z,2);hayMove(q,dt,age);',b'forestStream(f,q.x,q.z,2);hayMove(q,dt,age);rkLandedStep(q,dt,age);f.rain.mesh.visible=q.rocket.deck===\'ground\';')
    forest=forest.replace(b'q.portal.overlay',b'q.rocket.mission.overlay')
    forest=b'const FOREST_CELL=24;\n'+forest
    c=c[:a]+js('mission_space.js')+b'\n'+forest+b'\n'+c[a:]
    for old,new,n in [
        ('const RK_X=58,RK_Z=-74,','const RK_X=0,RK_Z=-16093.44,',1),
        ("function rkWorld(q){return q?.rocket?.inSpace?'rocket:'+q.id:'hay:'+q.id;}","function rkWorld(q){return q?.forest?.entered?'rainwood':q?.rocket?.inSpace?'rocket:'+q.id:'hay:'+q.id;}",1),
        ('r.launchAt=Date.now();','r.launchAt=roomTime();',1),
        ('newHeight=flight?Math.min(2300,3.5*flight*flight+1.3*flight*flight*flight):0','newHeight=flight?Math.min(9200,3.8*flight*flight+1.45*flight*flight*flight):0',1),
        ('if(r.height>800&&rkOnboard(r)&&!r.inSpace)','if(elapsed>=23&&rkOnboard(r)&&!r.inSpace)',1),
        ('camera.far=2500','camera.far=1800',2),
        ('camera.far<2500','camera.far<1800',1),
        ('if(Math.abs(u)<21&&Math.abs(v)<22.5)return .27;', 'if(!r.landed&&Math.abs(u)<21&&Math.abs(v)<22.5)return .27;',1),
        ('return !r.launchAt&&r.door>.88','return (!r.launchAt||r.landed)&&r.door>.88',1),
        ('return r.door>.88&&!r.launchAt&&','return r.door>.88&&(!r.launchAt||r.landed)&&',1),
        ('if(Math.abs(u+13)<3.1&&Math.abs(v)<4.4)return false;', 'if(!r.landed&&Math.abs(u+13)<3.1&&Math.abs(v)<4.4)return false;',1),
        ("if((r.deck==='lower'||r.deck==='upper')&&Math.abs(u)<.85", "if(!r.launchAt&&(r.deck==='lower'||r.deck==='upper')&&Math.abs(u)<.85",1),
        ('hayInitBikes(hayJourney);rkInit(hayJourney);','hayInitBikes(hayJourney);rkInit(hayJourney);rkMissionInit(hayJourney);',1),
        ('if(hayPhase(q)>=HAY_OPEN){let result=rkWalk(q,x,z);if(result!==null)return result;}','if(hayPhase(q)>=HAY_OPEN){let result=rkWalk(q,x,z);if(result!==null)return result;}if(q.forest?.entered)return forestWalk(q.forest,x,z);',1),
        ('if(hayPhase(q)>=HAY_OPEN){let h=rkGround(q,x,z);if(h!==null)return h;}','if(hayPhase(q)>=HAY_OPEN){let h=rkGround(q,x,z);if(h!==null)return h;}if(q.forest?.entered)return forestHeight(x,z);',1),
        ('if(rkOnboard(q.rocket))return rkWalk(q,x,z)!==false;','if(rkOnboard(q.rocket))return rkWalk(q,x,z)!==false;if(q.forest?.entered)return forestWalk(q.forest,x,z);',1),
        ('const q=hayJourney,now=Date.now(),t=hayPhase(q,now),f=q.field;', 'const q=hayJourney,now=Date.now(),t=hayPhase(q,now),f=q.field; if(q.forest?.entered)return forestFrame(q,dt,now);',1),
        ('hayMove(q,dt,t);if(field){rkStep(q,dt,t);if(!q.rocket.inSpace)hayWakeTick(q,t);f.sky.position.y=rkOnboard(q.rocket)?q.rocket.height:0;f.sky.material.uniforms.orbitalBlend.value=rkOnboard(q.rocket)?msmooth((q.rocket.height-160)/620):0;}hayUpdateBikes(q);',
         'hayMove(q,dt,t);if(field){rkStep(q,dt,t);rkMissionHorizon(q,t);if(rkMissionFlight(q,dt,now))return forestFrame(q,dt,now);if(!q.rocket.inSpace)hayWakeTick(q,t);f.sky.position.y=rkOnboard(q.rocket)?q.rocket.height:0;f.sky.material.uniforms.orbitalBlend.value=rkOnboard(q.rocket)?msmooth((q.rocket.height-160)/3000):0;}hayUpdateBikes(q);',1),
        ('c=mix(c,vec3(.008,.016,.035),orbitalBlend);','float stars=pow(hash(floor(vec2(atan(d.x,d.z),asin(d.y))*175.)),33.)*orbitalBlend; c=mix(c,vec3(.008,.016,.035),orbitalBlend)+vec3(stars*.65);',1),
        ('if(!q||!q.bikes)return false;','if(!q||!q.bikes||q.forest?.entered||q.rocket?.launchAt)return false;',1),
        ('if(hayJourney)return rkRequest(hayJourney)||hayBikeInteract();','if(hayJourney)return hayJourney.forest?.entered?false:rkRequest(hayJourney)||hayBikeInteract();',1),
        ('hayJourney.rocketReady=e.data.rocketReady||0;','hayJourney.rocketReady=e.data.rocketReady||0;hayJourney.rocketParty=e.data.rocketParty||0;',1),
        ("r.awaiting?'WAITING FOR CREW · '+(q.rocketReady||0)+'/'+(hayRoomCount||1)+' in control room'", "r.awaiting?'WAITING FOR CREW · '+(q.rocketReady||0)+'/'+(q.rocketParty||1)+' in control room'",1),
        # Preload more smoothly and choose a continuous deceleration in the scenery.
        ('const HAY_WHITE=11.5,HAY_STOP=17,HAY_OPEN=18.5,HAY_CELL=24;', 'const HAY_WHITE=13.0,HAY_STOP=23,HAY_OPEN=25,HAY_CELL=24;',1),
        ('white=msmooth((t-8.0)/3.4)*(1-msmooth((t-HAY_WHITE-1.05)/3.6)),reveal=msmooth((t-HAY_WHITE-.4)/3.6)', 'white=msmooth((t-8.0)/4.8)*(1-msmooth((t-HAY_WHITE-.7)/5.8)),reveal=msmooth((t-HAY_WHITE-.4)/5.8)',1),
        ('q.trainZ=stopped?0:Math.pow(HAY_STOP-t,2)*9.3;', 'q.trainZ=stopped?0:Math.pow(HAY_STOP-t,2)*3.65;',1),
        ('q.z+9.3*Math.pow(HAY_STOP-(HAY_WHITE+.4),2)', 'q.z+3.65*Math.pow(HAY_STOP-(HAY_WHITE+.4),2)',1),
        ('msmooth((t-HAY_STOP)/1.5)','msmooth((t-HAY_STOP)/2)',1),
        ('f.cleared?\'Explore the field — there is no visible end.\'','f.cleared?\'Follow ASCENT-09 across the field.\'',1),
        ('if(now>r.nextAudio&&cityAudio', 'if(now>r.nextAudio&&cityAudio',0), # skipped
        # Actual canvas capture after the final player camera has been rendered.
        ('try{return originalRender(world,cam);}finally{cam.position.copy(old);cam.quaternion.copy(oldQuat);}', 'try{const result=originalRender(world,cam);cityFeedFrame();return result;}finally{cam.position.copy(old);cam.quaternion.copy(oldQuat);}',1),
        ('if(hayJourney)return hayFrame(dt);','if(hayJourney)return hayFrame(dt);',0)
    ]:
        if old!=new:c=swap(c,old,new,n)
    # Asset appearance in the arrival cabin. Retain old geometry as a fallback until loaded.
    insert=b"""
let sectorCab=null;
(async()=>{try{let model=(await new GLTFLoader().loadAsync('/assets/sector07.glb')).scene,L=model.getObjectByName('Door_L'),R=model.getObjectByName('Door_R');if(!L||!R)throw Error('Missing elevator doors');const group=new T.Group();group.scale.set(1.16,1.05,1.13);group.rotation.y=Math.PI;group.position.set(0,-.195,1.50);group.add(model);for(const ch of cabin.children)if(!ch.isLight)ch.visible=false;cabin.add(group);sectorCab={L,R};}catch(err){console.warn('Sector 07 arrival model:',err);}})();
function sectorCabDoor(){if(!sectorCab)return;let op=mclamp((Math.abs(doors[0].position.x)-.75)/1.5,0,1);sectorCab.L.position.x=-.95*op;sectorCab.R.position.x=.95*op;}
"""
    c=c.replace(b"let liftState='waiting',",insert+b"\nlet liftState='waiting',",1)
    c=swap(c,"if(liftState==='gone')return;lamp.intensity","if(liftState==='gone')return;sectorCabDoor();lamp.intensity")
    c=swap(c,"return Math.abs(x)<1.29&&z<3.0&&z>(liftState==='exit'?-2:.24)","return Math.abs(x)<(sectorCab&&z<.35? .91:1.16)&&z<3.0&&z>(liftState==='exit'?-2:.24)")
    # Put the capture function before the initial renderer callback.
    c=c.replace(b'const originalRender=r.render.bind(r);',js('mission_city_feed.js')+b'\nconst originalRender=r.render.bind(r);',1)
    return c

def parent_mission(p):
    p=swap(p,'g.putImageData(im,0,0);if(!isRear&&mode', 'g.putImageData(im,0,0);sectorHallDraw(canvas,ang,isRear,ceil,focal,depths);if(!isRear&&mode')
    # Real model has narrower cabin doorway; keep the physical raycast opening and side walls in sync.
    # Parent-to-city coordinates are continuous; existing sign convention for x retained.
    p=swap(p,"if(rocketRequests[id]&&!rocketLaunches[id]&&group.every(p=>p.rocketDeck==='upper'))","if(rocketRequests[id]&&!rocketLaunches[id]&&group.length===((active&&!finished?1:0)+(online?roomLive().length:0))&&group.every(p=>p.rocketDeck==='upper'))")
    p=swap(p,"rocketReady:group.filter(p=>p.rocketDeck==='upper').length","rocketReady:group.filter(p=>p.rocketDeck==='upper').length,rocketParty:(active&&!finished?1:0)+(online?roomLive().length:0)")
    # Capture state before the host's inactive-client message guard; no client can spoof another source.
    p=swap(p,"if(netRole==='host'&&(!roomRunning||!partySpawns[c.peer]||players[c.peer]?.finished))return;","if(feedReceive(c,m))return;if(netRole==='host'&&(!roomRunning||!partySpawns[c.peer]||players[c.peer]?.finished))return;")
    p=swap(p,"function networkTick(t){","function networkTick(t){feedSubscription();")
    p=swap(p,"renderMainCamera(t);if(rear", "renderMainCamera(t);feedHallFrame($('main'));if(rear")
    p=swap(p,"try{render(f.cv,0,performance.now()/1000,false);}catch(err)", "try{feedDraw(f);}catch(err)")
    # Disable the fake main-camera reconstruction on death (actual feed panel renders independently).
    p=swap(p,"if(!paused&&!replacementCityFrame){renderMainCamera", "if(!paused&&!replacementCityFrame&&!deathSpectating){renderMainCamera")
    # Insert functions near the room core so declarations are initialized before the first frame.
    p=p.replace(b'let netPeer=null',js('mission_elevator.js')+b'\n'+js('mission_spectator.js')+b'\nlet netPeer=null',1)
    # Host/guest clocks and round IDs gate stale feeds. Clear buffered frames on every new run.
    p=swap(p,"ascentBegin(...args);hallDepartAt", "ascentBegin(...args);liveFeeds.clear();feedSequence.clear();hallDepartAt")
    return p

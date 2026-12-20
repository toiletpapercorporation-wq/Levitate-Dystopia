"""Second reversible game update: replace the rocket with the Horizon Rift and Rainwood."""
from pathlib import Path

def swap(src,a,b,n=1):
    a,b=a.encode(),b.encode()
    if src.count(a)!=n: raise ValueError(f'{src.count(a)} != {n}: {a[:120]!r}')
    return src.replace(a,b)

def city_portal(c):
    # Remove the full rocket implementation, not merely hide an object.
    a=c.index(b'// ASCENT-09:'); b=c.index(b'function hayStart(which',a)
    c=c[:a]+Path(__file__).with_name('portal_world.js').read_bytes()+b'\n'+c[b:]
    for a,b,n in [
      ('rkWorld(hayJourney)','journeyWorld(hayJourney)',2),
      ("rocketDeck:hayJourney?.rocket?.deck||null,", '',1),
      ('!!hayJourney&&(!!hayJourney.depart||hayOutside(hayJourney))','!!hayJourney&&(!!hayJourney.forest?.entered||!!hayJourney.depart||hayOutside(hayJourney))',1),
      ('let bikeOwn=!!hayJourney?.bike,own=(thirdCity||bikeOwn)&&started&&!sewerRide;', 'let pulling=!!hayJourney?.portal?.capture,bikeOwn=!pulling&&!!hayJourney?.bike,own=!pulling&&(thirdCity||bikeOwn)&&started&&!sewerRide;',1),
      ('if(hayJourney)return rkRequest(hayJourney)||hayBikeInteract();','if(hayJourney)return hayJourney.portal?.capture?true:hayJourney.forest?.entered?false:hayBikeInteract();',1),
      ('if(Math.abs(px-RK_X)<21.3&&Math.abs(pz-RK_Z)<22.8)continue;','',1),
      ('rkBikeBlocked(q,x,z)||q.train.visible','q.train.visible',1),
      ('hayInitBikes(hayJourney);rkInit(hayJourney);','hayInitBikes(hayJourney);portalMake(hayJourney);',1),
      ('if(hayPhase(q)>=HAY_OPEN){let result=rkWalk(q,x,z);if(result!==null)return result;}','if(q.forest?.entered)return forestWalk(q.forest,x,z);',1),
      ('if(hayPhase(q)>=HAY_OPEN){let h=rkGround(q,x,z);if(h!==null)return h;}','if(q.forest?.entered)return forestHeight(x,z);',1),
      ('if(rkOnboard(q.rocket))return rkWalk(q,x,z)!==false;','if(q.forest?.entered)return forestWalk(q.forest,x,z);',1),
      ('const q=hayJourney,now=Date.now(),t=hayPhase(q,now),f=q.field;', '''const q=hayJourney,now=Date.now(),t=hayPhase(q,now),f=q.field;
 if(q.forest?.entered)return forestFrame(q,dt,now);
 if(q.portal.capture&&portalAdvance(q,now))return forestFrame(q,dt,now);''',1),
      ('if(!q.rocket?.inSpace)hayStreamField(q,q.x,q.z+q.trainZ);','if(!q.portal.capture||q.feet<24)hayStreamField(q,q.x,q.z+q.trainZ);else f.sky.position.set(q.x,q.feet,q.z);',1),
      ('hayMove(q,dt,t);if(field){rkStep(q,dt,t);if(!q.rocket.inSpace)hayWakeTick(q,t);f.sky.position.y=rkOnboard(q.rocket)?q.rocket.height:0;f.sky.material.uniforms.orbitalBlend.value=rkOnboard(q.rocket)?msmooth((q.rocket.height-160)/620):0;}hayUpdateBikes(q);',
       '''if(!q.portal.capture){hayMove(q,dt,t);portalStart(q,now);}
 if(field){if(!q.portal.capture)hayWakeTick(q,t);f.sky.position.set(q.x,q.portal.capture?q.feet:0,q.z);portalVisual(q,t,stopped&&t>=HAY_OPEN);}
 if(!q.portal.capture)hayUpdateBikes(q);else q.bikeHUD.style.display='none';''',1),
      ('q.feet+metroEye+(rkOnboard(q.rocket)&&!q.rocket.inSpace?q.rocket.height:0)','q.feet+metroEye',1),
      ("f.cleared?'Explore the field — there is no visible end.'","f.cleared?'Follow the vortex on the horizon. Ride toward it.'",1),
      ('r.render(q.rocket?.inSpace?q.rocket.spaceScene:q.scene,camera);','r.render(q.scene,camera);',1),
      ('hayJourney.rocketReady=e.data.rocketReady||0;','',1),
      ("uniforms:{orbitalBlend:{value:0}}","uniforms:{}",1),
      ('uniform float orbitalBlend; varying vec3 dir;','varying vec3 dir;',1),
      ('c=mix(c,vec3(.008,.016,.035),orbitalBlend);','',1),
      ('let wind={value:0},wake=hayMakeWake(),grassMat=', 'let wind={value:0},vortexStrength={value:0},wake=hayMakeWake(),grassMat=',1),
      ('shader.uniforms.hayTime=wind;','shader.uniforms.hayTime=wind;shader.uniforms.vortexStrength=vortexStrength;shader.uniforms.vortexTarget={value:new T.Vector2(PORTAL_X,PORTAL_Z)};',1),
      ("'uniform float hayTime; uniform sampler2D hayWake;", "'uniform float hayTime; uniform float vortexStrength; uniform vec2 vortexTarget; uniform sampler2D hayWake;",1),
      ('transformed.x+=wave*.052*position.y*position.y;', 'transformed.x+=wave*.052*position.y*position.y; vec2 toward=normalize(vortexTarget-basePos+vec2(.0001));vec2 localWind=vec2(dot(toward,normalize(instanceMatrix[0].xz)),dot(toward,normalize(instanceMatrix[2].xz)));transformed.xz+=localWind*vortexStrength*.26*position.y*position.y;',1),
      ('grassMat,wind,wake,sun,tracks','grassMat,wind,vortexStrength,wake,sun,tracks',1),
      ('if(!q||!q.bikes)return false;','if(!q||!q.bikes||q.portal?.capture||q.forest?.entered)return false;',1),
      ("const peers=roomAvatars.filter(p=>p.world==='hay:'+q.id),claimed=", "const peers=roomAvatars.filter(p=>p.world==='hay:'+q.id),bikePeers=roomAvatars.filter(p=>p.hayRide===q.id),claimed=",1),
      ('for(let p of peers)if(p.hayBikes','for(let p of bikePeers)if(p.hayBikes',1),
      ('b.stamp=a.stamp;q.bikeChanges[id]={x:b.x,z:b.z,yaw:b.yaw,stamp:b.stamp};','b.stamp=a.stamp;b.consumed=!!a.consumed;q.bikeChanges[id]={x:b.x,z:b.z,yaw:b.yaw,stamp:b.stamp,consumed:b.consumed};',1),
      ('b.model.visible=q.bike!==b.id&&!claimed.has(b.id);','b.model.visible=!b.consumed&&q.bike!==b.id&&!claimed.has(b.id);',1),
    ]: c=swap(c,a,b,n)
    return c

def parent_portal(p):
    # Retire the obsolete rocket events/state while retaining the shared train-departure mechanism.
    a=p.index(b'let rocketLaunches=Object.create(null),rocketRequests=Object.create(null);')
    b=p.index(b'function hayNetworkTick(t)',a)
    p=p[:a]+p[b:]
    for a,b,n in [
       ("rocketLaunches:netRole==='host'?rocketLaunches:undefined,",'',1),
       ('rocketLaunches:undefined,','',2),
       ("if(m.rocketLaunches&&typeof m.rocketLaunches==='object')for(const [id,at] of Object.entries(m.rocketLaunches))if(/^\\d+:\\d+:\\d+$/.test(id)&&Number.isFinite(at))rocketLaunches[id]=at;","",1),
       ('rocketLaunches=Object.create(null);rocketRequests=Object.create(null);','',1),
       ('rocketRequests=Object.create(null);rocketLaunches=Object.create(null);','',1),
       ('if(replacementCityFrame&&cityPose?.hayRide&&rocketLaunches[cityPose.hayRide])replacementCityFrame.contentWindow.postMessage({type:"rocket-state",ride:cityPose.hayRide,launchAt:rocketLaunches[cityPose.hayRide]},"*");','',1),
       ("if(rocketRequests[id]&&!rocketLaunches[id]&&group.every(p=>p.rocketDeck==='upper')){rocketLaunches[id]=now+650;delete rocketRequests[id];}",'',1),
       (",rocketReady:group.filter(p=>p.rocketDeck==='upper').length",'',1),
       ('rocketDeck:typeof m.rocketDeck==="string"?m.rocketDeck:null,','',1),
       ('if(m?.type==="rocket-launch"&&netRole==="host"){let p=players[c.peer]?.cityPose;if(p?.hayRide===m.ride&&p.rocketDeck==="upper")rocketNetApply(m.ride);return true;}','',1),
    ]: p=swap(p,a,b,n)
    return p

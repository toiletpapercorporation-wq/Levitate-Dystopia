// ASCENT-09 cinematic sequence. Keep the actual launch vehicle and crew deck in the world.
const MISSION_LAND=65;
function rkMissionInit(q){
 const a=q.rocket;a.mission={stage:'waiting',last:-1,nextAudio:0,overlay:document.createElement('div'),distance:document.createElement('div')};
 a.mission.overlay.style.cssText='position:fixed;inset:0;z-index:90;pointer-events:none;background:#000;opacity:0;display:none';document.body.append(a.mission.overlay);
 a.mission.distance.style.cssText='position:fixed;top:95px;left:50%;transform:translateX(-50%);z-index:17;pointer-events:none;color:#fff2cb;background:#201a13a0;padding:8px 13px;font:600 13px monospace;border:1px solid #e8b47755';document.body.append(a.mission.distance);
 const g=new T.Group();a.mission.beacon=g;
 let body=new T.Mesh(new T.CylinderGeometry(.1,.26,1.1,7),new T.MeshBasicMaterial({color:0xceb8a2,fog:false}));body.position.y=.55;g.add(body);
 let tip=new T.Mesh(new T.SphereGeometry(.085,10,8),new T.MeshBasicMaterial({color:0xffbd66,fog:false}));tip.position.y=1.15;g.add(tip);
 q.field.field.add(g);g.visible=false;
}
function rkMissionHorizon(q,t){
 const a=q.rocket,m=a.mission,dx=RK_X-q.x,dz=RK_Z-q.z,d=Math.hypot(dx,dz),on=hayPhase(q)>=HAY_OPEN&&!a.launchAt&&!a.landed;
 m.distance.style.display=on&&d>34?'block':'none';
 if(on&&d>34&&performance.now()>m.last){m.last=performance.now()+150;let angle=Math.atan2(-dx,-dz)-yaw;angle=Math.atan2(Math.sin(angle),Math.cos(angle));m.distance.textContent=(Math.abs(angle)<.3?'↑':Math.abs(angle)>2.6?'↓':angle>0?'←':'→')+'  ASCENT-09  ·  '+(d/1609.344).toFixed(2)+' mi';}
 a.site.visible=!a.landed&&d<400&&!a.inSpace;a.ship.visible=(d<450||rkOnboard(a))&&!a.landed&&!a.inSpace||a.inSpace;
 m.beacon.visible=on&&d>=240;if(m.beacon.visible){let range=185,scale=mclamp(72*range/d,.9,50);m.beacon.position.set(q.x+dx/d*range,-.02,q.z+dz/d*range);m.beacon.scale.setScalar(scale);m.beacon.children[1].material.color.setHex(Math.sin(t*4)>0?0xffd897:0x815936);}
}
function rkCelestial(a){
 const m=a.mission;if(m.cosmos)return m.cosmos;
 const uniforms={time:{value:0},hole:{value:0},planet:{value:0},shift:{value:0},brightness:{value:1}};
 // One sky mesh: star field, warped warm accretion disk and cool backlit dark planet.
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,uniforms,
 vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`
 varying vec3 vDir;uniform float time,hole,planet,shift,brightness;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){return .55*n(p)+.27*n(p*2.13)+.12*n(p*4.27)+.06*n(p*8.14);}
 void main(){
 vec3 d=normalize(vDir);vec2 uv=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));vec2 grid=uv*160.;
 float star=pow(hash(floor(grid)),26.)*exp(-dot(fract(grid)-.5,fract(grid)-.5)*55.);
 float cloud=fb(uv*3.1+vec2(4.,2.));float dust=smoothstep(.30,.72,cloud);
 vec3 col=vec3(.004,.008,.022)+vec3(.035,.085,.19)*dust*dust+star*vec3(.93,.96,1.);
 if(d.z<0.&&hole>.001){
 float size=mix(.055,1.55,hole);vec2 p=(uv-vec2(0.,.06))/size;float rr=length(p),an=atan(p.y,p.x);
 float swirl=fb(vec2(an*7.+time*.85,rr*15.-time*.48));float ring=exp(-pow((rr-.64)*8.5,2.));
 float lens=exp(-pow((rr-.83)*4.6,2.))*(.30+.7*abs(sin(an)))*smoothstep(.28,.75,swirl);
 float disk=exp(-pow((p.y+.08)*9.5,2.))*exp(-pow(abs(p.x)*.48,2.))*smoothstep(.28,.68,rr);
 float streak=fb(vec2(p.x*9.+time*.5,p.y*75.-time*.2));float arc=ring*(.6+.4*sin(an+.7))*(.66+.34*swirl);
 vec3 emission=vec3(1.,.21,.04)*(lens*.56+disk*(.6+streak)*1.4)+vec3(1.,.63,.25)*(arc*2.2+disk*streak*.8)+vec3(1.,.93,.73)*pow(arc,3.)*1.45;
 col+=emission;col=mix(col,vec3(.001,.001,.002),1.-smoothstep(.49,.59,rr));col+=vec3(1.,.3,.08)*exp(-pow((rr-.585)*72.,2.))*.46;
 }
 if(d.z<0.&&planet>.001){
 float sz=mix(.07,1.28,planet);vec2 p=(uv-vec2(0.,.04))/sz;float rr=length(p),nr=fb(p*7.2+vec2(1.,3.));float halo=exp(-pow((rr-1.)*4.6,2.))*smoothstep(.25,.74,fb(p*4.+vec2(3.,time*.014)));
 col+=vec3(.12,.37,.78)*halo*1.55+vec3(.45,.75,1.)*exp(-pow((rr-1.)*24.,2.))*.68;
 float disk=1.-smoothstep(.985,1.006,rr);float phase=clamp(-p.x*.46+p.y*.22+.12,0.,1.);vec3 surface=vec3(.008,.017,.038)+vec3(.035,.063,.12)*nr*phase;surface+=vec3(.025,.09,.16)*pow(clamp(rr,0.,1.),9.)*(.3+phase);
 col=mix(col,surface,disk);
 }
 gl_FragColor=vec4(col*brightness,1.);
 }`});
 const sky=new T.Mesh(new T.SphereGeometry(1200,48,26),mat);sky.position.set(RK_X,RK_HIGH,RK_Z);sky.frustumCulled=false;sky.renderOrder=-5;a.spaceScene.add(sky);m.cosmos={sky,uniforms};
 // The procedurally rendered space vista supersedes the older static Earth and star geometry.
 for(const child of a.spaceScene.children)if(child!==sky&&child!==a.ship&&(child.isMesh||child.isPoints))child.visible=false;
 return m.cosmos;
}
function rkMissionFlight(q,dt,now){
 const a=q.rocket,m=a.mission;if(!a.launchAt||a.landed||!rkOnboard(a))return false;
 const e=Math.max(0,(roomTime(now)-a.launchAt)/1000),flight=Math.max(0,e-5.5),fade=m.overlay;
 m.stage=e<5.5?'countdown':e<23?'ascent':e<32?'orbit':e<44?'black-hole':e<47?'singularity':e<59?'planet':'impact';
 if(e>=14&&!q.forest){q.forest=forestMake(q);}
 if(q.forest)forestStream(q.forest,RK_X,RK_Z,2);
 if(e>=23&&!a.inSpace){a.inSpace=true;rkSpaceScene(a).add(a.ship);a.ship.position.y=0;a.flames.visible=false;camera.far=1800;camera.updateProjectionMatrix();}
 if(a.inSpace){let c=rkCelestial(a),u=c.uniforms;u.time.value=e;u.hole.value=e>=28&&e<46?msmooth((e-28)/15):0;u.planet.value=e>=46?msmooth((e-46)/13):0;
  if(e>=28&&e<62){yaw+=Math.atan2(Math.sin(-yaw),Math.cos(-yaw))*Math.min(1,dt*.62);pitch+=(.035-pitch)*Math.min(1,dt*.6);}
 }
 let opacity=0,color='#000';if(e>42&&e<47){opacity=msmooth((e-42)/2.1);if(e>46){color='#fff';opacity=1;}}else if(e>=47&&e<50){color='#fff';opacity=1-msmooth((e-47)/3);}else if(e>=59){opacity=msmooth((e-59)/3.4);}
 fade.style.display=opacity>.001?'block':'none';fade.style.background=color;fade.style.opacity=opacity;
 if(e>=MISSION_LAND){rkMissionLand(q,now);return true;}
 const labels={countdown:'IGNITION SEQUENCE',ascent:'ASCENT / ATMOSPHERIC FLIGHT',orbit:'ORBITAL FLIGHT', 'black-hole':'GRAVITATIONAL ANOMALY',singularity:'SIGNAL LOST',planet:'UNKNOWN PLANET / DESCENT',impact:'IMPACT IMMINENT'};
 rkScreen(a,labels[m.stage],m.stage==='black-hole'?'GRAVITATIONAL CAPTURE':m.stage==='planet'?'NO BEACON / EMERGENCY LANDING':'ASCENT-09 / CREW ONBOARD');
 a.hud.textContent=m.stage==='countdown'?'LAUNCH · T-'+Math.max(0,Math.ceil(5.5-e)):labels[m.stage];a.hud.style.display='block';
 if(cityAudio?.ctx.state==='running'&&now>m.nextAudio){m.nextAudio=now+420;if(e<23)cityTone(62+flight*1.4,39,.58,.12,'triangle',cityAudio.fx,0,0,true);else if(e>=31&&e<44||e>=55)cityTone(80+Math.sin(e*2)*12,28,.85,.13,'triangle',cityAudio.fx,0,0,true);}
 return false;
}
function rkMissionLand(q,now){
 const a=q.rocket,f=q.forest||forestMake(q);q.forest=f;f.entered=true;f.arrival=roomTime(now);a.landed=true;a.inSpace=false;a.height=0;a.deck='upper';a.liftY=RK_HIGH;a.liftAt=0;a.liftCooldown=now+2500;a.ship.position.set(RK_X,0,RK_Z);a.flames.visible=false;
 f.scene.add(a.ship);a.ship.visible=true;a.site.visible=false;a.mission.beacon.visible=false;a.mission.distance.style.display='none';a.mission.overlay.style.display='block';a.mission.overlay.style.background='#000';a.mission.overlay.style.opacity=1;
 // Preserve every player's cabin position and inventory. Crew elevator descends into the still-accessible airlock.
 q.feet=RK_HIGH;q.grounded=true;q.vx=q.vz=q.vy=0;q.jump=false;camera.far=155;camera.updateProjectionMatrix();
 const ramp=a.site.children.find(o=>o.userData.crashRamp);if(ramp){a.site.remove(ramp);ramp.position.x+=RK_X;ramp.position.z+=RK_Z;f.scene.add(ramp);}
 // A physically supported emergency egress ramp, with matching rkGround and walk collision.
 const steel=rkMat(0x454b4d,.75,.68),length=Math.hypot(14.7,RK_LOW-.27);
 const g=new T.Mesh(metroGeos.box,steel);g.position.set(RK_X,(RK_LOW+.27)/2-.10,RK_Z+(6.5+21.2)/2);g.rotation.x=Math.atan2(RK_LOW-.27,14.7);g.scale.set(3.4,.20,length);f.scene.add(g);
 for(let side of [-1,1])for(let z=8;z<=20;z+=3){let h=.27+(21.2-z)/14.7*(RK_LOW-.27);hayBox(f.scene,steel,RK_X+side*1.25,h*.5,RK_Z+z,.22,h,.30);}
 for(let mesh of q.field.chunks.values()){mesh.removeFromParent();mesh.dispose();}q.field.chunks.clear();q.field.wake.texture.dispose();q.field.grassGeo.dispose();q.field.grassFarGeo.dispose();q.field.grassMat.dispose();q.scene.remove(q.field.field);q.train.visible=false;q.tunnel.g.visible=false;
 forestStream(f,RK_X,RK_Z,10);document.getElementById('hud').firstChild.textContent='THE RAINWOOD';document.getElementById('district').textContent='THE RAINWOOD';metroUI.style.display='none';
 rkScreen(a,'EMERGENCY LANDING','CREW LIFT / AIRLOCK EXIT');
}
// Keep the landed vehicle walkable. The original lift and sliding door code is reused.
function rkLandedStep(q,dt,t){
 const a=q.rocket,now=Date.now(),[u,v]=rkLocal(q.x,q.z),rad=Math.hypot(u,v);
 if(a.deck==='upper'&&Math.abs(u)<.85&&Math.abs(v-RK_LIFT_Z)<.82&&!a.liftAt&&now>a.liftCooldown){a.liftFrom=RK_HIGH;a.liftTo=RK_LOW;a.liftAt=now;a.deck='lift';}
 if(a.deck==='lower'&&Math.abs(u)<.85&&Math.abs(v-RK_LIFT_Z)<.82&&!a.liftAt&&now>a.liftCooldown){a.liftFrom=RK_LOW;a.liftTo=RK_HIGH;a.liftAt=now;a.deck='lift';}
 if(a.deck==='lift'){let k=msmooth((now-a.liftAt)/6500);a.liftY=a.liftFrom+(a.liftTo-a.liftFrom)*k;q.feet=a.liftY;q.vy=0;q.grounded=true;if(k>=1){a.deck=a.liftTo===RK_LOW?'lower':'upper';a.liftAt=0;a.liftCooldown=now+2500;}}
 a.lift.position.y=a.liftY;let near=a.deck==='lower'||a.deck==='ground'&&Math.abs(u)<4&&v>5&&v<23;
 a.door=mclamp(a.door+(near?1:-1)*dt*.85,0,1);for(let {leaf,side} of a.doors)leaf.position.x=side*(.78+a.door*1.57);
 if(a.deck==='lower'&&rad>6.75)a.deck='ground';if(a.deck==='ground'&&rad<6.35&&q.feet>RK_LOW-.55){a.deck='lower';q.feet=RK_LOW;q.grounded=true;}
 a.hud.style.display=a.deck==='ground'?'none':'block';a.hud.textContent=a.deck==='upper'?'EMERGENCY LANDING · Walk onto crew lift to descend':a.deck==='lift'?'CREW LIFT · '+Math.round(a.liftY)+' M':'AIRLOCK · Walk through the open door and down the ramp';
}

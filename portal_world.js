// HORIZON RIFT / THE RAINWOOD. All distances and collision coordinates are in meters.
// The distant visual proxy preserves the true bearing/angular size without extending the camera to 40 km.
const PORTAL_X=0,PORTAL_Z=-36500,PORTAL_Y=4500,PORTAL_RADIUS=3700,PORTAL_INFLUENCE=20*1609.344,PORTAL_DURATION=11.5;
const FOREST_CELL=24;
function portalDistance(x,z){return Math.hypot(x-PORTAL_X,z-PORTAL_Z);}
function journeyWorld(q){return q?.forest?.entered?'rainwood':'hay:'+q.id;}
function portalHud(){
 const el=document.createElement('div');el.style.cssText='position:fixed;top:100px;left:50%;transform:translateX(-50%);padding:8px 16px;background:#131c23aa;border:1px solid #bbdffd55;color:#dbeaf1;font:600 13px monospace;letter-spacing:.7px;text-align:center;z-index:18;display:none;pointer-events:none';document.body.append(el);return el;
}
function portalMake(q){
 const root=new T.Group();q.field.field.add(root);root.visible=false;
 const time={value:0},pull={value:0};
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,uniforms:{uTime:time,uPull:pull},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 vUv;uniform float uTime,uPull;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){return .52*noise(p)+.27*noise(p*2.07)+.14*noise(p*4.13)+.07*noise(p*8.31);}
 void main(){
 vec2 p=(vUv-.5)*2.9;float r=length(p),a=atan(p.y,p.x),t=uTime*.42;
 if(r>1.43)discard;
 float n=fbm(vec2(a*2.8+sin(r*7.)*.7,r*8.-t*.5));
 float twist=a+5.2*log(max(r,.045))+t;
 float arms=pow(.5+.5*sin(5.*twist+n*5.),3.0);
 float filaments=pow(.5+.5*sin(13.*(a+2.6*log(max(r,.07)))+t*2.7+n*6.),12.);
 float edge=exp(-pow((r-(.82+.04*sin(a*7.+t)+.028*n))*7.5,2.));
 float core=1.-smoothstep(.29,.58,r);
 float dust=fbm(vec2(p.x*8.+t*.15,p.y*8.-t*.11)+vec2(sin(a+2.*r+t),cos(a+2.*r+t))*.7);
 float outer=(1.-smoothstep(.94,1.43,r))*(.10+.44*dust)*smoothstep(.55,.86,r);
 vec3 c=mix(vec3(.035,.065,.10),vec3(.19,.32,.39),dust);
 c=mix(c,vec3(.006,.012,.025),core*.98);
 c+=vec3(.32,.64,.91)*edge*(.38+arms*.85+filaments*.46);
 c+=vec3(.91,.61,.25)*arms*outer*.8;
 c+=vec3(.44,.82,1.)*filaments*edge*.7;
 c+=vec3(.32,.48,.69)*exp(-abs(r-.52)*15.)*arms*.45;
 float alpha=max((1.-smoothstep(.82,1.13,r))*(.88+.10*core),outer*.67);
 alpha=max(alpha,edge*.89);gl_FragColor=vec4(c,alpha);
 }`});
 const disk=new T.Mesh(new T.PlaneGeometry(2.9,2.9),mat);disk.renderOrder=1;disk.frustumCulled=false;root.add(disk);
 // Hundreds of individual wheat heads, chaff and dark debris curl into the throat.
 const count=metroQuality===0?900:1800,buf=new Float32Array(count*3);
 for(let i=0;i<count;i++){buf[i*3]=hayRand(i,474,5);buf[i*3+1]=hayRand(i,474,9);buf[i*3+2]=hayRand(i,474,13);}
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(buf,3));
 const dustMat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{uTime:time,uPull:pull},
 vertexShader:`uniform float uTime,uPull;varying float vAlpha,vGold; 
 void main(){float phase=fract(position.x+uTime*(.041+.046*position.z));float rr=mix(1.68,.13,phase*phase);
 float a=position.y*6.28318+phase*8.1+uTime*.35;vec3 p=vec3(cos(a)*rr,sin(a)*rr*.89-(1.-phase)*.55,.02);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(1.1+position.z*3.1+uPull*2.,1.,6.);
 vAlpha=smoothstep(0.,.12,phase)*(1.-smoothstep(.83,1.,phase));vGold=position.z;}`,
 fragmentShader:`varying float vAlpha,vGold;void main(){vec2 p=gl_PointCoord-.5;float a=1.-smoothstep(.13,.5,length(p*vec2(.8,1.2)));vec3 c=mix(vec3(.12,.10,.075),vec3(1.,.73,.32),vGold);gl_FragColor=vec4(c,a*vAlpha*.8);}`});
 const dust=new T.Points(geom,dustMat);dust.frustumCulled=false;dust.renderOrder=2;root.add(dust);
 // Ground-level chaff streams forward and upward; vertices are advected entirely on the GPU.
 const n=metroQuality===0?260:650,verts=new Float32Array(n*6);
 for(let i=0;i<n;i++){let a=hayRand(i,919,1),b=hayRand(i,919,2);for(let j=0;j<2;j++){let o=(i*2+j)*3;verts[o]=a;verts[o+1]=b;verts[o+2]=j;}}
 const streakGeo=new T.BufferGeometry();streakGeo.setAttribute('position',new T.BufferAttribute(verts,3));
 const windDir={value:new T.Vector2(0,-1)};
 const streakMat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{uTime:time,uPull:pull,uDir:windDir},
 vertexShader:`uniform float uTime,uPull;uniform vec2 uDir;varying float va;void main(){
 float f=fract(position.x+uTime*(.16+.24*uPull));float side=(position.y-.5)*65.;
 float a=(f-.5)*92.;vec2 across=vec2(-uDir.y,uDir.x);vec2 p=uDir*a+across*side;
 float lift=.2+pow(f,2.)*(2.+uPull*14.);float tip=position.z*(.12+uPull*.65);
 vec3 v=vec3(p.x+uDir.x*tip,lift+position.z*.1,p.y+uDir.y*tip);va=(1.-smoothstep(.28,.5,abs(f-.5)))*(.15+uPull*.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
 fragmentShader:'varying float va;void main(){gl_FragColor=vec4(.87,.70,.38,va);}'});
 const streaks=new T.LineSegments(streakGeo,streakMat);streaks.frustumCulled=false;streaks.visible=false;q.field.field.add(streaks);
 const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;background:#061019;opacity:0;pointer-events:none;z-index:90;display:none';document.body.append(overlay);
 q.portal={root,disk,dust,streaks,time,pull,windDir,hud:portalHud(),overlay,capture:null,done:false,lastHud:0,nextSound:0};
}
function portalVisual(q,t,show){
 const p=q.portal;if(!p)return;p.root.visible=show;p.streaks.visible=show&&!p.done&&q.feet<35;p.time.value=t;
 if(!show)return;
 const dx=PORTAL_X-q.x,dz=PORTAL_Z-q.z,dy=PORTAL_Y-(q.feet+1.7),d=Math.max(1,Math.hypot(dx,dy,dz)),hd=Math.max(1,Math.hypot(dx,dz));
 const far=280,scale=mclamp(far*PORTAL_RADIUS/d,16,260);
 p.root.position.set(q.x+dx/d*far,q.feet+1.7+dy/d*far,q.z+dz/d*far);p.root.lookAt(q.x,q.feet+1.7,q.z);p.root.scale.setScalar(scale);
 p.windDir.value.set(dx/hd,dz/hd);p.streaks.position.set(q.x,q.feet*.03,q.z);
 p.pull.value=p.capture?mclamp((roomTime()-p.capture.at)/1800,0,1):.15+.34*(1-mclamp((hd-PORTAL_INFLUENCE)/9000,0,1));
 q.field.vortexStrength.value=p.pull.value;
 if(performance.now()>p.lastHud){p.lastHud=performance.now()+150;p.hud.style.display=hayOutside(q)&&hayPhase(q)>=HAY_OPEN?'block':'none';const a=Math.atan2(-dx,-dz),rel=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw)),dir=Math.abs(rel)<.25?'↑':Math.abs(rel)>2.7?'↓':rel>0?'←':'→';p.hud.textContent=p.capture?'VORTEX  ·  GRAVITATIONAL CAPTURE':dir+'  VORTEX  ·  '+(hd/1609.344).toFixed(1)+' mi';}
}
function portalStart(q,now){
 if(!q.portal||q.portal.capture||q.portal.done||!started||dead)return false;
 if(!hayOutside(q)||hayPhase(q,now)<HAY_OPEN||portalDistance(q.x,q.z)>PORTAL_INFLUENCE)return false;
 const p=q.portal;p.capture={at:roomTime(now),x:q.x,z:q.z,feet:q.feet,yaw};
 q.vx=q.vz=q.vy=0;q.firstBike.visible=false;p.overlay.style.display='block';p.overlay.style.opacity=0;p.hud.style.display='block';
 // Begin preparing the destination while the camera is still outside the portal.
 q.forest=forestMake(q);forestStream(q.forest,0,0,2);
 return true;
}
function portalAdvance(q,now){
 const p=q.portal;if(!p.capture)return false;
 const elapsed=Math.max(0,(roomTime(now)-p.capture.at)/1000),c=p.capture;
 const travel=msmooth((elapsed-.65)/9.65),lift=msmooth((elapsed-.35)/9.4);
 // Pull through the field first, then lift rapidly. Movement remains continuous in world coordinates.
 const spiral=Math.sin(travel*Math.PI*5)*Math.sin(travel*Math.PI)*130;
 q.x=c.x+(PORTAL_X-c.x)*travel+spiral;q.z=c.z+(PORTAL_Z-c.z)*travel;
 q.feet=c.feet+(PORTAL_Y-c.feet)*lift;
 q.bikeSpeed=0;q.vx=q.vz=0;
 const a=Math.atan2(-(PORTAL_X-q.x),-(PORTAL_Z-q.z));yaw+=Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*.18;
 pitch=mclamp(Math.atan2(PORTAL_Y-q.feet,Math.max(2,portalDistance(q.x,q.z)))*.82-.04,-.3,.95);
 p.overlay.style.opacity=msmooth((elapsed-9.05)/1.9);
 if(elapsed>0.8&&elapsed<9.4&&now>p.nextSound&&cityAudio?.ctx.state==='running'){p.nextSound=now+500;cityTone(95+elapsed*20,36,1.1,.065+elapsed*.006,'triangle',cityAudio.fx,0,0,true);}
 forestStream(q.forest,0,0,3);
 if(elapsed>=PORTAL_DURATION){forestArrive(q,now);return true;}
 return false;
}
// RAINWOOD — deterministic terrain and forest, streamed in bounded 24m tiles.
function forestTrail(z){return 4*Math.sin(z*.028)+2.2*Math.sin(z*.079);}
function forestHeight(x,z){
 const away=Math.abs(x-forestTrail(z)),blend=msmooth((away-1.1)/5.2);
 return .20*Math.sin(z*.063)+blend*(1.35*Math.sin(x*.045+z*.027)+.62*Math.cos(z*.088-x*.044)+.24*Math.sin(x*.18+z*.13));
}
function forestNoiseTex(bark=false){
 const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d'),im=c.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  let k=(y*256+x)*4,n=hayRand(x,y,bark?931:932),v;
  if(bark){let grain=Math.sin(x*.145+2*Math.sin(y*.024)+.4*Math.sin(y*.11)),fine=Math.sin(x*.54+Math.sin(y*.035));v=19*grain+10*fine+18*n;im.data[k]=70+v;im.data[k+1]=63+v*.83;im.data[k+2]=48+v*.59;}
  else{v=15*Math.sin(x*.08+Math.cos(y*.12))+10*Math.cos(y*.15)+n*38;im.data[k]=86+v;im.data[k+1]=88+v*.86;im.data[k+2]=67+v*.64;}
  im.data[k+3]=255;
 }
 c.putImageData(im,0,0);
 if(bark){for(let i=0;i<130;i++){let x=hayRand(i,725,3)*256;c.strokeStyle=i%4?'#271f19b3':'#a49a7955';c.lineWidth=.5+hayRand(i,725,5)*2.4;c.beginPath();c.moveTo(x,0);for(let y=0;y<=256;y+=16)c.lineTo(x+2.2*Math.sin(y*.07+i),y);c.stroke();}}
 else{for(let i=0;i<1700;i++){let x=hayRand(i,912,2)*256,y=hayRand(i,912,3)*256;c.fillStyle=['#283522aa','#373e2f99','#867e5355','#c0ad7955','#151e15aa'][i%5];c.fillRect(x,y,.5+hayRand(i,912,5)*3,.6+hayRand(i,912,7)*1.8);}}
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;return tex;
}
function forestGeomBuilder(){
 const p=[],c=[],uv=[],co=new T.Color();
 function tri(a,b,d,hex,tex=[[0,0],[1,0],[.5,1]]){co.setHex(hex);for(const [v,t] of [[a,tex[0]],[b,tex[1]],[d,tex[2]]]){p.push(...v);c.push(co.r,co.g,co.b);uv.push(...t);}}
 function tube(A,B,ra,rb,hex,sides=8){let a=new T.Vector3(...A),b=new T.Vector3(...B),n=b.clone().sub(a).normalize(),v=new T.Vector3(0,1,0);if(Math.abs(n.y)>.92)v.set(1,0,0);v.cross(n).normalize();let w=n.clone().cross(v);
  const points=(o,r,i)=>o.clone().addScaledVector(v,Math.cos(i/sides*6.283185)*r).addScaledVector(w,Math.sin(i/sides*6.283185)*r).toArray();
  for(let i=0;i<sides;i++){let a0=points(a,ra,i),a1=points(a,ra,i+1),b0=points(b,rb,i),b1=points(b,rb,i+1),h=Math.max(.2,a.distanceTo(b)*.35);tri(a0,a1,b1,hex,[[i/sides,0],[(i+1)/sides,0],[(i+1)/sides,h]]);tri(a0,b1,b0,hex,[[i/sides,0],[(i+1)/sides,h],[i/sides,h]]);}
 }
 function finish(){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();if(p.length)g.computeBoundingSphere();return g;}
 return {tri,tube,finish};
}
function forestTreeGeometry(kind=0,detail=true){
 const wood=forestGeomBuilder(),leaf=forestGeomBuilder(),h=kind===1?18.5:22.0,lean=kind===1?.55:.23;
 const center=y=>[lean*Math.sin(y*.12),y,lean*.45*Math.sin(y*.25)];
 for(let j=0;j<12;j++){let y0=h*j/12,y1=h*(j+1)/12,r=y=>.37*(1-y/h)+.035+(y<1?.13*(1-y):0);wood.tube(center(y0),center(y1),r(y0),r(y1),kind===1?0xaea99b:0xb4aa9b,detail?9:6);}
 // Root flare and visible crooked lower branches.
 if(detail)for(let k=0;k<5;k++){let a=k*6.283/5;wood.tube([Math.cos(a)*1.02,.02,Math.sin(a)*1.02],[0,.76,0],.019,.25,0x988f77,6);}
 if(kind===2){for(let j=0;j<6;j++){let a=j*2.399,y=6+j*2.15;wood.tube(center(y),[Math.cos(a)*(.9+j*.04),y+1.3,Math.sin(a)*(.9+j*.04)],.105,.012,0xa39c8f,5);}return {wood:wood.finish(),leaf:leaf.finish()};}
 for(let tier=0;tier<(detail?10:7);tier++){
  let y=4.8+(h-5.8)*(tier/(detail?10:7)),rad=(kind===1?3.45:4.5)*(1-y/h)+.58;
  let count=detail?7:5;
  for(let j=0;j<count;j++){
   let a=j*6.283185/count+tier*1.03,dr=rad*(.74+.46*hayRand(j,tier,kind+31)),ca=Math.cos(a),sa=Math.sin(a),origin=center(y),end=[origin[0]+ca*dr,y-.45+hayRand(j,tier,53)*.4,origin[2]+sa*dr];
   wood.tube(origin,end,.105*(1-y/h)+.02,.012,0xa59c8a,5);
   for(let k=1;k<=(detail?7:4);k++){
    let f=k/(detail?8:5),base=[origin[0]+ca*dr*f,y-.35*f,origin[2]+sa*dr*f];
    for(let side of [-1,1]){
     let width=(1-f)*dr*.38+.13,ax=ca*.45-sa*side,az=sa*.45+ca*side,tip=[base[0]+ax*width*1.8,base[1]+.11+(1-f)*.26,base[2]+az*width*1.8];
     let left=[base[0]-az*width*.5,base[1]-.10,base[2]+ax*width*.5],right=[base[0]+az*width*.5,base[1]-.08,base[2]-ax*width*.5];
     let mid=[(tip[0]+base[0])*.5,(tip[1]+base[1])*.5+.14,(tip[2]+base[2])*.5],shade=[0x253f32,0x2d4938,0x3b5940,0x304939,0x48604a][(tier+j+k+kind)%5];
     leaf.tri(left,tip,mid,shade);leaf.tri(mid,tip,right,shade);
     leaf.tri(base,left,mid,0x213b2e);leaf.tri(base,mid,right,0x385241);
     if(detail){let ly=[mid[0]-az*width*.33,mid[1]-.12,mid[2]+ax*width*.33],ry=[mid[0]+az*width*.4,mid[1]-.18,mid[2]-ax*width*.4];leaf.tri(ly,tip,ry,shade);}
    }
   }
  }
 }
 return {wood:wood.finish(),leaf:leaf.finish()};
}
function forestFernGeometry(){
 const g=forestGeomBuilder();
 for(let j=0;j<7;j++){let a=j*6.283/7,ca=Math.cos(a),sa=Math.sin(a),l=.48+j%3*.15;
  for(let k=1;k<7;k++){let t=k/7,x=ca*l*t,z=sa*l*t,y=.30*Math.sin(t*Math.PI*.75),w=.13*Math.sin(t*Math.PI);
   for(let side of [-1,1])g.tri([x-ca*.06,y-.035,z-sa*.06],[x+ca*.07-sa*w*side,y+.035,z+sa*.07+ca*w*side],[x+ca*.13,y+.016,z+sa*.13],k%2?0x375a36:0x4c6c42);
  }
 }
 return g.finish();
}
function forestTreeList(ix,iz){
 const out=[];
 for(let j=0;j<25;j++){let cx=j%5,cz=Math.floor(j/5),x=(ix+(cx+.22+hayRand(ix,iz,j*7)*.58)/5)*FOREST_CELL,z=(iz+(cz+.22+hayRand(ix,iz,j*7+1)*.58)/5)*FOREST_CELL;
  if(Math.abs(x-forestTrail(z))<3.0+hayRand(ix,iz,j*7+2)*.9||hayRand(ix,iz,j*7+3)<.11)continue;
  const scale=.76+hayRand(ix,iz,j*7+4)*.64,kind=hayRand(ix,iz,j*7+5)<.12?2:hayRand(ix,iz,j*7+5)<.33?1:0;
  out.push({x,z,y:forestHeight(x,z),scale,kind,rot:hayRand(ix,iz,j*7+6)*6.283185,r:.48*scale});
 }
 return out;
}
function forestTerrain(ix,iz){
 const g=new T.PlaneGeometry(FOREST_CELL,FOREST_CELL,16,16).rotateX(-Math.PI/2),p=g.attributes.position,uv=g.attributes.uv,colors=[],co=new T.Color();
 for(let i=0;i<p.count;i++){let x=p.getX(i)+ix*FOREST_CELL+FOREST_CELL/2,z=p.getZ(i)+iz*FOREST_CELL+FOREST_CELL/2;p.setXYZ(i,x,forestHeight(x,z),z);uv.setXY(i,x*.25,z*.25);let side=msmooth((Math.abs(x-forestTrail(z))-1.1)/1.7),n=.79+hayRand(Math.round(x*10),Math.round(z*10),991)*.19;co.setHex(0x927e6e).lerp(new T.Color(0x526749),side).multiplyScalar(n);colors.push(co.r,co.g,co.b);}
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function forestRain(quality){
 const n=quality===0?1450:quality===3?3600:2400,buf=new Float32Array(n*6);
 for(let i=0;i<n;i++)for(let j=0;j<2;j++){let k=(i*2+j)*3;buf[k]=hayRand(i,818,1);buf[k+1]=hayRand(i,818,2);buf[k+2]=hayRand(i,818,3)+j*2;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(buf,3));
 const time={value:0},mat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:{uTime:time},
 vertexShader:`uniform float uTime;varying float vAlpha;void main(){float tip=step(1.5,position.z),r=fract(position.z);float x=mod(position.x*68.+uTime*4.+34.,68.)-34.;float z=mod(position.y*68.+uTime*1.8+34.,68.)-34.;float y=mod(r*31.-uTime*(18.+r*8.),31.)-3.;vec3 pos=vec3(x-tip*.20,y+tip*(.45+r*.50),z-tip*.09);vAlpha=(1.-smoothstep(9.,36.,length(pos.xz)))*(.22+r*.22);gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
 fragmentShader:'varying float vAlpha;void main(){gl_FragColor=vec4(.69,.82,.91,vAlpha);}'});
 const mesh=new T.LineSegments(g,mat);mesh.frustumCulled=false;mesh.renderOrder=4;return {mesh,time};
}
function forestMake(q){
 const scene=new T.Scene();scene.background=new T.Color(0x52616a);scene.fog=new T.FogExp2(0x52616a,.027);
 const sky=new T.HemisphereLight(0xc3d5e3,0x4a4935,1.12),sun=new T.DirectionalLight(0xb7d1e5,1.18);sun.position.set(-40,68,-26);scene.add(sky,sun);
 const flash=new T.SpotLight(0xe5efff,0,48,.50,.42,1.8);scene.add(flash,flash.target);
 const bark=new T.MeshStandardMaterial({map:forestNoiseTex(true),vertexColors:true,roughness:.85,side:T.DoubleSide}),
 foliage=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,side:T.DoubleSide}),
 soil=new T.MeshStandardMaterial({map:forestNoiseTex(),vertexColors:true,roughness:.78,metalness:.02}),
 stone=new T.MeshStandardMaterial({color:0x5d695b,roughness:.91}),wet=new T.MeshStandardMaterial({color:0x3a4d48,roughness:.13,metalness:.18,envMapIntensity:.5,transparent:true,opacity:.82,depthWrite:false,side:T.DoubleSide});
 // Cheap reflected sky and cloud tones shared by all wet surfaces.
 const cv=document.createElement('canvas');cv.width=256;cv.height=128;let c=cv.getContext('2d'),gr=c.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#a2b7c3');gr.addColorStop(.55,'#536970');gr.addColorStop(1,'#252b24');c.fillStyle=gr;c.fillRect(0,0,256,128);let env=new T.CanvasTexture(cv);env.colorSpace=T.SRGBColorSpace;env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;
 const rain=forestRain(metroQuality);scene.add(rain.mesh);
 return {scene,sky,sun,flash,rain,bark,foliage,soil,stone,wet,trees:[0,1,2].map(k=>[forestTreeGeometry(k,true),forestTreeGeometry(k,false)]),fern:forestFernGeometry(),rock:new T.IcosahedronGeometry(1,1),chunks:new Map(),treeCache:new Map(),dummy:new T.Object3D(),entered:false,nextRain:0,nextFoot:0,nextThunder:0};
}
function forestGetTrees(f,ix,iz){const k=ix+','+iz;if(!f.treeCache.has(k))f.treeCache.set(k,forestTreeList(ix,iz));return f.treeCache.get(k);}
function forestBuild(f,ix,iz,near){
 const key=ix+','+iz,g=new T.Group();g.userData.own=[];g.userData.near=near;const terrain=forestTerrain(ix,iz);g.add(new T.Mesh(terrain,f.soil));g.userData.own.push(terrain);
 const d=f.dummy,trees=forestGetTrees(f,ix,iz);
 function batch(geo,mat,items,apply){if(!items.length||!geo.attributes.position.count)return;let m=new T.InstancedMesh(geo,mat,items.length);items.forEach((v,i)=>{apply(v);d.updateMatrix();m.setMatrixAt(i,d.matrix);});m.computeBoundingSphere();g.add(m);}
 for(let kind=0;kind<3;kind++){let subset=trees.filter(t=>t.kind===kind),assets=f.trees[kind][near?0:1],apply=t=>{d.position.set(t.x,t.y-.045,t.z);d.rotation.set(0,t.rot,0);d.scale.set(t.scale,t.scale,t.scale);};batch(assets.wood,f.bark,subset,apply);batch(assets.leaf,f.foliage,subset,apply);}
 const plants=[],rocks=[],puddles=forestGeomBuilder();
 for(let j=0;j<(near?50:20);j++){
  let x=(ix+hayRand(ix,iz,j*4+100))*FOREST_CELL,z=(iz+hayRand(ix,iz,j*4+101))*FOREST_CELL;
  if(Math.abs(x-forestTrail(z))>1.75)plants.push({x,z,scale:.65+hayRand(ix,iz,j+400)*1.2,rot:hayRand(ix,iz,j+500)*6.283});
  if(j<9&&Math.abs(x-forestTrail(z))>2.25)rocks.push({x,z,scale:.10+hayRand(ix,iz,j+601)*.34,rot:hayRand(ix,iz,j+602)*6.283});
 }
 for(let j=0;j<4;j++){
  let z=(iz+(j+.25+hayRand(ix,iz,j+751)*.5)/4)*FOREST_CELL,x=forestTrail(z)+(hayRand(ix,iz,j+752)-.5)*2.25;
  if(Math.floor(x/FOREST_CELL)!==ix)continue;
  let rx=.36+hayRand(ix,iz,j+753)*.65,rz=.65+hayRand(ix,iz,j+754)*1.5;
  for(let k=0;k<14;k++){let a=k/14*6.283,b=(k+1)/14*6.283;let A=[x+rx*Math.cos(a),0,z+rz*Math.sin(a)],B=[x+rx*Math.cos(b),0,z+rz*Math.sin(b)];A[1]=forestHeight(A[0],A[2])+.021;B[1]=forestHeight(B[0],B[2])+.021;puddles.tri([x,forestHeight(x,z)+.023,z],A,B,0xffffff);}
 }
 const pg=puddles.finish();if(pg.attributes.position.count){g.add(new T.Mesh(pg,f.wet));g.userData.own.push(pg);}else pg.dispose();
 batch(f.fern,f.foliage,plants,t=>{d.position.set(t.x,forestHeight(t.x,t.z),t.z);d.rotation.set(0,t.rot,0);d.scale.setScalar(t.scale);});
 batch(f.rock,f.stone,rocks,t=>{d.position.set(t.x,forestHeight(t.x,t.z)+t.scale*.19,t.z);d.rotation.set(.1,t.rot,.2);d.scale.set(t.scale*1.4,t.scale*.52,t.scale);});
 f.scene.add(g);f.chunks.set(key,g);
}
function forestStream(f,x,z,budget=3){
 let ix=Math.floor(x/FOREST_CELL),iz=Math.floor(z/FOREST_CELL),r=metroQuality>=2?3:2,want=[];
 for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)want.push([ix+a,iz+b,Math.max(Math.abs(a),Math.abs(b))]);want.sort((a,b)=>a[2]-b[2]);
 const keys=new Set(want.map(a=>a[0]+','+a[1]));
 for(let [k,g] of f.chunks)if(!keys.has(k)){g.removeFromParent();g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});for(let geo of g.userData.own)geo.dispose();f.chunks.delete(k);f.treeCache.delete(k);}
 for(let [a,b,d] of want){let k=a+','+b;if(f.chunks.has(k))continue;if(budget--<=0)break;forestBuild(f,a,b,d<=1);}
 for(let k of f.treeCache.keys())if(!keys.has(k))f.treeCache.delete(k);
}
function forestWalk(f,x,z){
 let ix=Math.floor(x/FOREST_CELL),iz=Math.floor(z/FOREST_CELL);
 for(let a=ix-1;a<=ix+1;a++)for(let b=iz-1;b<=iz+1;b++)for(let t of forestGetTrees(f,a,b)){let dx=x-t.x,dz=z-t.z,r=t.r+.29;if(dx*dx+dz*dz<r*r)return false;}
 return true;
}
function forestArrive(q,now){
 const p=q.portal,f=q.forest;
 if(q.bike){let b=q.bikes.get(q.bike);if(b){b.consumed=true;b.model.visible=false;b.stamp=now;q.bikeChanges[b.id]={x:b.x,z:b.z,yaw:b.yaw,stamp:now,consumed:true};}}
 q.bike=null;q.bikeSpeed=0;q.firstBike.visible=false;q.bikeHUD.style.display='none';
 p.done=true;p.capture=null;p.root.visible=p.streaks.visible=false;p.hud.style.display='none';p.overlay.style.opacity=1;
 f.entered=true;f.arrival=roomTime(now);let h=0;for(const ch of String(roomSelfId))h=(Math.imul(h,31)+ch.charCodeAt(0))|0;
 q.z=((h>>>0)%8)*.78;q.x=forestTrail(q.z)+(((h>>>5)&3)-1.5)*.43;q.feet=forestHeight(q.x,q.z);q.vx=q.vz=q.vy=0;q.grounded=true;q.jump=false;
 yaw=0;pitch=0;metroEye=1.7;metroCrouch=false;q.scene.remove(q.field.field);q.field.field.visible=false;
 // Retire the now-inaccessible metro/hay world and its streamed geometry.
 for(let mesh of q.field.chunks.values()){mesh.removeFromParent();mesh.dispose();}q.field.chunks.clear();
 q.field.wake.texture.dispose();q.field.grassGeo.dispose();q.field.grassFarGeo.dispose();q.field.grassMat.dispose();
 q.train.visible=false;q.tunnel.g.visible=false;forestStream(f,q.x,q.z,9);
 document.getElementById('hud').firstChild.textContent='THE RAINWOOD';document.getElementById('district').textContent='THE RAINWOOD';metroUI.style.display='none';
}
function forestFrame(q,dt,now){
 const f=q.forest,t=roomTime(now)/1000,age=(roomTime(now)-f.arrival)/1000;
 forestStream(f,q.x,q.z,2);hayMove(q,dt,age);
 metroEye+=( (metroCrouch?1.1:1.7)-metroEye)*(1-Math.exp(-dt*12));
 pos.set(q.x,q.feet+metroEye,q.z);camera.position.copy(pos);camera.rotation.set(pitch,yaw,0);
 f.flash.position.copy(pos);camera.getWorldDirection(mVec);f.flash.target.position.copy(pos).addScaledVector(mVec,20);f.flash.intensity=torchOn?95:0;
 f.rain.mesh.position.set(q.x,q.feet,q.z);f.rain.time.value=t;
 const phase=(t%27+27)%27,flash=.42*Math.exp(-Math.pow((phase-.3)*8,2))+.21*Math.exp(-Math.pow((phase-.82)*10,2));
 f.sun.intensity=1.15+flash*4;f.sky.intensity=1.10+flash*1.5;
 f.scene.background.setHex(0x52616a).lerp(new T.Color(0x96a9b5),flash);f.scene.fog.color.copy(f.scene.background);
 if(age<2){q.portal.overlay.style.opacity=1-msmooth(age/1.75);}else q.portal.overlay.style.display='none';
 if(cityAudio?.ctx.state==='running'&&!document.hidden){
  if(now>f.nextRain){f.nextRain=now+900;cityTone(2600,2600,1.85,.16,'sine',cityAudio.fx,0,0,true);cityTone(180,160,1.8,.06,'sine',cityAudio.fx,0,0,true);}
  if(now>f.nextFoot&&Math.hypot(q.vx,q.vz)>.5&&q.grounded){f.nextFoot=now+(keys.shift?225:380);cityTone(380,70,.18,.095,'sine',cityAudio.fx,0,0,true);}
  if(phase>2.0&&phase<2.4&&now>f.nextThunder){f.nextThunder=now+22000;cityTone(55,22,3.8,.19,'triangle',cityAudio.fx,-.4,0,true);}
 }
 hurt=Math.max(0,hurt-dt*2);document.getElementById('hurt').style.opacity=hurt;
 r.render(f.scene,camera);return true;
}

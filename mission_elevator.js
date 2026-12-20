// The supplied Sector 07 model itself is rendered, not a replacement texture or icon.
let hallSector=null,hallSectorLoading=false;
async function sectorHallLoad(){
 if(hallSector||hallSectorLoading)return;hallSectorLoading=true;
 try{const [T,{GLTFLoader}]=await Promise.all([import('/assets/three.mjs'),import('/assets/street-loader.mjs')]);const model=(await new GLTFLoader().loadAsync('/assets/sector07.glb')).scene;
 const gr=new T.Group();gr.add(model);const w=new T.Scene();w.add(gr);w.add(new T.HemisphereLight(0xcbd9db,0x51483b,2.0));const fill=new T.PointLight(0xffd9a4,12,9,1.6);fill.position.set(0,1.4,2);w.add(fill);const interior=new T.PointLight(0xe8f7ff,8,4,1.4);interior.position.set(0,1.5,-.8);w.add(interior);
 let webgl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});webgl.setClearColor(0,0);webgl.setPixelRatio(1);webgl.setSize(320,200,false);webgl.toneMapping=T.ACESFilmicToneMapping;webgl.toneMappingExposure=1.35;
 const cam=new T.PerspectiveCamera(70,1,.035,24),L=model.getObjectByName('Door_L'),R=model.getObjectByName('Door_R');if(!L||!R)throw Error('Sector elevator door nodes missing');
 hallSector={T,gr,model,w,webgl,cam,L,R};
 }catch(err){console.warn('Sector 07 asset could not load; using legacy cabin',err);}finally{hallSectorLoading=false;}
}
function sectorHallDraw(canvas,ang,isRear,ceil,focal,depths){
 const l=elevatorPoint;if(!l||outside||Math.hypot(p.x-l.x,p.y-l.y)>22)return;
 if(!hallSector){if(!hallSectorLoading)sectorHallLoad();return;}
 try{
 const h=hallSector,W=canvas.width,H=canvas.height,D=(p.x-l.x)*l.dx+(p.y-l.y)*l.dy-.5,S=(p.x-l.x)*(-l.dy)+(p.y-l.y)*l.dx,inside=D>=0&&D<2.0&&Math.abs(S)<.52;
 const op=liftPhase==='open'?1:liftPhase==='opening'?clamp((performance.now()-liftStamp)/850,0,1):liftPhase==='ride'?1-clamp((performance.now()-liftRide)/850,0,1):0;
 h.L.position.x=-.95*op;h.R.position.x=.95*op;
 h.gr.scale.set(.54,ceil/2.51,.72);h.gr.position.set(0,-.30*h.gr.scale.y,-1.32*.72);
 const vx=-Math.cos(ang)*l.dy+Math.sin(ang)*l.dx,vz=-(Math.cos(ang)*l.dx+Math.sin(ang)*l.dy);h.cam.position.set(S,ceil*.49,-D);h.cam.lookAt(S+vx,ceil*.49,-D+vz);h.cam.aspect=W/H;h.cam.fov=2*Math.atan(H/(2*focal))*180/Math.PI;h.cam.updateProjectionMatrix();h.cam.projectionMatrix.elements[9]=isRear?0:2*pitch*W/H;
 if(h.webgl.domElement.width!==W||h.webgl.domElement.height!==H)h.webgl.setSize(W,H,false);h.webgl.render(h.w,h.cam);
 const g=canvas.getContext('2d');g.save();if(!inside){g.beginPath();for(let x=0;x<W;x++){let u=(x-W/2)/focal,rd=Math.cos(ang)*l.dx+Math.sin(ang)*l.dy+u*(-Math.sin(ang)*l.dx+Math.cos(ang)*l.dy),entry=rd>0?-D/rd:Infinity;if(entry>=0&&entry<=depths[x]+.17)g.rect(x,0,1,H);}g.clip();}
 g.drawImage(h.webgl.domElement,0,0,W,H);g.restore();
 }catch(e){console.warn('Sector cabin render failed',e);hallSector=null;}
}
// Load in the background during the introductory screens; no effect on the existing raycast/collision loop.
sectorHallLoad();

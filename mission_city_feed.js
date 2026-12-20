// Capture the same WebGL canvas immediately after rendering (before the framebuffer is cleared).
let cityFeedEnabled=false,cityFeedAt=0,cityFeedCanvas=null;
window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='surveillance-subscribe')cityFeedEnabled=!!e.data.enabled;});
function cityFeedFrame(){
 if(!cityFeedEnabled||!started||dead||performance.now()<cityFeedAt||parent===window)return;
 cityFeedAt=performance.now()+300;
 try{const src=r.domElement;if(!src.width||!src.height)return;cityFeedCanvas??=document.createElement('canvas');let w=384,h=Math.max(120,Math.min(300,Math.round(w*src.height/src.width)));cityFeedCanvas.width=w;cityFeedCanvas.height=h;const g=cityFeedCanvas.getContext('2d');g.drawImage(src,0,0,w,h);
 const overlay=hayJourney?.rocket?.mission?.overlay;if(overlay&&overlay.style.display==='block'){const alpha=Number(overlay.style.opacity);if(alpha>0){g.globalAlpha=Math.min(1,alpha);g.fillStyle=overlay.style.background;g.fillRect(0,0,w,h);g.globalAlpha=1;}}
 parent.postMessage({type:'surveillance-frame',image:cityFeedCanvas.toDataURL('image/jpeg',.52)},'*');}catch(err){}
}

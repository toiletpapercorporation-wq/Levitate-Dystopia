// Real rendered frames, not reconstructed camera coordinates. Send only when a dead party member is watching.
const liveFeeds=new Map(),feedSequence=new Map();
let feedNext=0,feedFrameToken=0,feedCanvas=null,feedSubscribedFrame=null,feedSubscribedValue=false,feedSubscribeAt=0;
function feedHasAudience(){return !!netRole&&Object.values(players).some(q=>q.finished&&!q.active&&Date.now()-q.seen<ROOM_TTL);}
function feedAccept(id,m){if(typeof id!=='string'||!m||typeof m.image!=='string'||m.image.length>95000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.image)||!Number.isSafeInteger(m.seq)||m.round!==roomRound())return false;
 if((feedSequence.get(id)||-1)>=m.seq)return false;feedSequence.set(id,m.seq);liveFeeds.set(id,{image:m.image,at:Date.now(),seq:m.seq,round:m.round});return true;}
function feedSend(image){if(!active||finished||!feedHasAudience()||typeof image!=='string'||image.length>95000)return;const packet={type:'surveillance-frame',image,seq:++feedFrameToken,round:roomRound()};
 if(netRole==='host'){packet.source=netPeer?.id;for(const c of connections.values())if(c.open&&c.lobbyReady&&players[c.peer]?.finished&&!players[c.peer]?.active&&(c.bufferSize||0)<8)sendRoom(c,packet);}
 else if(netConn?.open&&(netConn.bufferSize||0)<8)sendRoom(netConn,packet);
}
function feedReceive(c,m){if(m.type!=='surveillance-frame')return false;if(m.round!==roomRound())return true;
 if(netRole==='host'){const q=players[c.peer];if(!q?.active||q.finished||(!deathSpectating&&!feedHasAudience()))return true;if(feedAccept(c.peer,m)){if(!deathSpectating)liveFeeds.delete(c.peer);const out={type:m.type,source:c.peer,round:m.round,seq:m.seq,image:m.image};for(const v of connections.values())if(v.peer!==c.peer&&v.open&&v.lobbyReady&&players[v.peer]?.finished&&!players[v.peer]?.active&&(v.bufferSize||0)<8)sendRoom(v,out);}}
 else if(deathSpectating&&c.peer===netConn?.peer&&(m.source===c.peer||players[m.source]?.active))feedAccept(m.source,m);return true;
}
function feedHallFrame(canvas){if(!active||finished||!feedHasAudience()||performance.now()<feedNext||replacementCityFrame)return;feedNext=performance.now()+300;try{feedCanvas??=document.createElement('canvas');let w=384,h=Math.max(120,Math.min(300,Math.round(w*canvas.height/canvas.width)));feedCanvas.width=w;feedCanvas.height=h;feedCanvas.getContext('2d').drawImage(canvas,0,0,w,h);feedSend(feedCanvas.toDataURL('image/jpeg',.52));}catch(e){}}
function feedSubscription(){if(!replacementCityFrame){feedSubscribedFrame=null;return;}const enabled=active&&!finished&&feedHasAudience();if(feedSubscribedFrame!==replacementCityFrame||enabled!==feedSubscribedValue||performance.now()>feedSubscribeAt){feedSubscribeAt=performance.now()+1000;feedSubscribedFrame=replacementCityFrame;feedSubscribedValue=enabled;replacementCityFrame.contentWindow.postMessage({type:'surveillance-subscribe',enabled},'*');}}
window.addEventListener('message',e=>{if(e.source===replacementCityFrame?.contentWindow&&e.data?.type==='surveillance-frame')feedSend(e.data.image);});
// Keep the original CRT UI; paint actual camera captures using image decoding outside the render loop.
function feedDraw(f){
 const frame=liveFeeds.get(f.id);if(!frame||frame.round!==roomRound()||Date.now()-frame.at>3500){let g=f.cv.getContext('2d');g.fillStyle='#101b15';g.fillRect(0,0,f.cv.width,f.cv.height);g.fillStyle='#b6d5b9';g.font='12px monospace';g.textAlign='center';g.fillText('WAITING FOR LIVE SIGNAL',f.cv.width/2,f.cv.height/2);return;}
 if(f.lastSeq===frame.seq)return;f.lastSeq=frame.seq;const im=new Image();im.onload=()=>{if(f.lastSeq!==frame.seq)return;let cv=f.cv,g=cv.getContext('2d'),ratio=Math.min(cv.width/im.width,cv.height/im.height),w=im.width*ratio,h=im.height*ratio;g.fillStyle='#060a08';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,(cv.width-w)/2,(cv.height-h)/2,w,h);};im.src=frame.image;
}

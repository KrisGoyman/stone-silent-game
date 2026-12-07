import {rng} from './scene.js';
import {createPattern,setRelicImage} from './patterns.js';
import {fireLightAt,GRIP,HAND_PIXEL_SIZE} from './staging.js';
import {loadSceneAssets} from './weather.js';
import {buildStoneMesh,stoneProfile,stoneOutline} from './stone-shape.js';
import {setFossilImages} from './fossils.js';
export {minerals} from './patterns.js';
const vertex=[
'attribute vec3 aPosition;attribute vec3 aNormal;attribute float aFace;',
'uniform vec2 uRotation;uniform float uScale;uniform float uAspect;uniform vec2 uOffset;',
'varying vec3 vLocal;varying vec3 vNormal;varying vec3 vView;varying float vFace;',
'vec3 rotate(vec3 p){float cy=cos(uRotation.y),sy=sin(uRotation.y),cx=cos(uRotation.x),sx=sin(uRotation.x);vec3 q=vec3(cy*p.x+sy*p.z,p.y,-sy*p.x+cy*p.z);return vec3(q.x,cx*q.y-sx*q.z,sx*q.y+cx*q.z);}',
'void main(){vec3 p=rotate(aPosition);vNormal=rotate(aNormal);vLocal=aPosition;vFace=aFace;vView=p;float depth=3.8-p.z;gl_Position=vec4((p.x*uScale+uOffset.x)*2.8/uAspect,(p.y*uScale+uOffset.y)*2.8,-p.z*.3,depth);}'
].join('\n');
const fragment=[
'precision highp float;',
'varying vec3 vLocal;varying vec3 vNormal;varying vec3 vView;varying float vFace;',
'uniform sampler2D uPattern;uniform sampler2D uShell;uniform float uHits;uniform float uSheen;uniform float uFire;',
'void main(){',
' vec3 n=normalize(vNormal);vec2 shellUV=vLocal.xy*.43+.5+vLocal.z*.1;if(vFace<.5){float hL=texture2D(uShell,shellUV-vec2(.008,0.)).r;float hR=texture2D(uShell,shellUV+vec2(.008,0.)).r;float hB=texture2D(uShell,shellUV-vec2(0.,.008)).r;float hT=texture2D(uShell,shellUV+vec2(0.,.008)).r;n=normalize(n+vec3(hL-hR,hB-hT,0.)*1.5);}vec3 light=normalize(vec3(.65,.9,.65));float diffuse=max(0.,dot(n,light));float moon=max(0.,dot(n,normalize(vec3(-.6,.6,.7))));',
' vec3 tex=texture2D(uPattern,vLocal.xy*.5+.5).rgb;',
' vec3 shell=texture2D(uShell,shellUV).rgb;float gray=dot(shell,vec3(.3,.59,.11));shell=mix(vec3(gray),shell,.35);shell=clamp((shell-.32)*1.35+.36,0.,1.);',
' vec3 col=vFace>.5?tex:shell;',
' if(vFace<.5&&uHits>.1){float crack=abs(vLocal.x+.18*sin(vLocal.y*12.)+.045*sin(vLocal.y*43.));float branch=abs(vLocal.y+.3*vLocal.x+.06*sin(vLocal.x*27.));float line=1.-smoothstep(.007,.018,crack);if(uHits>1.5)line=max(line,(1.-smoothstep(.006,.015,branch))*step(vLocal.x,.3));col=mix(col,vec3(.045,.052,.047),line);}',
' col*=vec3(.32,.34,.40)+vec3(.76,.50,.27)*diffuse*uFire+vec3(.10,.15,.25)*moon;col+=vec3(.12,.053,.013)*pow(diffuse,4.)*uFire;',
' float spec=pow(max(0.,dot(reflect(-light,n),normalize(vec3(0.,0.,4.)-vView))),35.);',
' col+=vec3(.95,.81,.60)*spec*(vFace>.5?uSheen:.025);',
' col+=vec3(.09,.13,.13)*pow(1.-max(0.,n.z),3.);gl_FragColor=vec4(col,1.);',
'}'
].join('\n');
export class Mineral {
 constructor(canvas){this.canvas=canvas;this.rotation=[-.16,.22];this.zoom=1;this.seed=1;this.type=0;this.hits=0;this.broken=false;this.signature='';this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true});this.ready=loadSceneAssets().then(a=>{this.shellImage=a.shell;setRelicImage(a.relic);setFossilImages(Array.from({length:12},(_,i)=>a['fossil'+i]));if(this.pattern&&this.gl)this.makeShell();this.signature='';});
  this.heldCanvas=document.createElement('canvas');this.heldCanvas.width=154;this.heldCanvas.height=134;this.heldFrames=[];
  this.ready=this.ready.then(async()=>{const a=await loadSceneAssets();this.shellImages=Array(8).fill(a.shell);this.heldImages=Array.from({length:6},(_,i)=>a['held'+i]);});
  if(!this.gl){this.fallback=canvas.getContext('2d');return;}
  const gl=this.gl;
  function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
  this.program=gl.createProgram();gl.attachShader(this.program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(this.program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));
  this.loc={};for(const k of ['aPosition','aNormal','aFace'])this.loc[k]=gl.getAttribLocation(this.program,k);for(const k of ['uRotation','uScale','uAspect','uOffset','uHits','uPattern','uShell','uSheen','uFire'])this.loc[k]=gl.getUniformLocation(this.program,k);
  this.buffer=gl.createBuffer();this.texture=gl.createTexture();this.shellTexture=gl.createTexture();this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 }
 select(seed,type){this.seed=seed;this.type=type;this.rotation=[-.16,.22];this.zoom=1;this.broken=false;this.hits=0;this.signature='';this.contactPending=true;this.profile=stoneProfile(seed);this.pattern=createPattern(seed,type);this.build();this.buildHeld();
  if(this.gl){const g=this.gl;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.texture);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,this.pattern);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.generateMipmap(g.TEXTURE_2D);const ext=g.getExtension('EXT_texture_filter_anisotropic');if(ext)g.texParameterf(g.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,g.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));this.makeShell();}
 }
 makeShell(){const g=this.gl,image=this.shellImage;g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.shellTexture);if(image){const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d'),r=rng(this.seed^0x7199);c.fillStyle='#73685a';c.fillRect(0,0,256,256);c.drawImage(image,r()*220,r()*220,290,290,0,0,256,256);this.shellSurface=cv;g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);}else{const r=rng(this.seed^0x7199),data=new Uint8Array(64*64*4);for(let i=0;i<data.length;i+=4){const v=98+r()*25;data[i]=v+8;data[i+1]=v+4;data[i+2]=v;data[i+3]=255;}g.texImage2D(g.TEXTURE_2D,0,g.RGBA,64,64,0,g.RGBA,g.UNSIGNED_BYTE,data);}g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);g.generateMipmap(g.TEXTURE_2D);}
 split(time){this.broken=true;this.splitTime=time;this.rotation=[-.22,-.30];this.signature='';this.build();}
 build(){
  if(!this.gl)return;const mesh=buildStoneMesh(this.seed,this.broken);this.profile=mesh.profile;this.count=mesh.count;this.gl.bindBuffer(this.gl.ARRAY_BUFFER,this.buffer);this.gl.bufferData(this.gl.ARRAY_BUFFER,mesh.vertices,this.gl.STATIC_DRAW);
 }
 draw(time){
  if(!this.broken)this.drawHeld(time);
  // Untransformed layout dimensions stay fixed while the stone is lifted.
  const cw=this.broken?this.canvas.clientWidth:260,ch=this.broken?this.canvas.clientHeight:240;if(!cw||!ch)return;
  const w=this.broken?Math.round(cw*.65):Math.round(GRIP.stone.w/HAND_PIXEL_SIZE),h=this.broken?Math.round(ch*.65):Math.round(GRIP.stone.h/HAND_PIXEL_SIZE),splitting=this.broken&&time-this.splitTime<900,light=fireLightAt(time/1000,this.reduced);
  const sig=[w,h,...this.rotation,this.zoom,this.hits,this.broken,light].join('|');
  if(sig===this.signature&&!splitting&&!this.wasSplitting)return;
  this.signature=sig;this.wasSplitting=splitting;
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  if(!this.gl){this.drawFallback();return;}const g=this.gl;g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.useProgram(this.program);g.bindBuffer(g.ARRAY_BUFFER,this.buffer);
  for(const [k,size,offset] of [['aPosition',3,0],['aNormal',3,12],['aFace',1,24]]){g.enableVertexAttribArray(this.loc[k]);g.vertexAttribPointer(this.loc[k],size,g.FLOAT,false,28,offset);}
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.texture);g.uniform1i(this.loc.uPattern,0);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.shellTexture);g.uniform1i(this.loc.uShell,1);g.uniform1f(this.loc.uFire,.90+light*.04);
  g.uniform2f(this.loc.uRotation,...this.rotation);g.uniform1f(this.loc.uScale,this.zoom);g.uniform1f(this.loc.uAspect,w/h);g.uniform2f(this.loc.uOffset,0,0);g.uniform1f(this.loc.uHits,this.hits);g.uniform1f(this.loc.uSheen,this.type===15||this.type===16?.25:.10);g.drawArrays(g.TRIANGLES,0,this.count);
  if(splitting){const f=(time-this.splitTime)/900;g.uniform2f(this.loc.uOffset,Math.sin(f*Math.PI/2)*2.6,-f*.55);g.uniform2f(this.loc.uRotation,.3+f*2,2.9+f);g.uniform1f(this.loc.uScale,this.zoom*(1-f*.3));g.drawArrays(g.TRIANGLES,0,this.count);}
  if(!this.broken&&this.contactPending)this.captureContact();
 }
 captureContact(){const target=!this.broken?this.heldCanvas:this.canvas,g=target===this.canvas?this.gl:null,w=target.width,h=target.height;let pixels;if(g){pixels=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,pixels);}else pixels=target.getContext('2d').getImageData(0,0,w,h).data;let best=-Infinity,point=null;
  for(let y=Math.floor(h*.51);y<h*.86;y++)for(let x=Math.floor(w*.51);x<w*.88;x++){if(pixels[((g?y:h-1-y)*w+x)*4+3]<245)continue;const worldX=GRIP.stone.x+((x+.5)/w-.5)*GRIP.stone.w,worldY=GRIP.stone.y+(.5-(y+.5)/h)*GRIP.stone.h;if(worldX>864&&worldY<752)continue;const score=-((worldX-850)**2+(worldY-708)**2);if(score>best){best=score;point={x,y};}}
  if(point){const x=point.x-(point.x-w*.5)*.035,y=point.y-(point.y-h*.5)*.035;target.stoneContact={x:GRIP.stone.x+((x+.5)/w-.5)*GRIP.stone.w,y:GRIP.stone.y+(.5-(y+.5)/h)*GRIP.stone.h};target.stoneContactId=`${this.seed}:${this.type}`;this.canvas.stoneContact=target.stoneContact;this.canvas.stoneContactId=target.stoneContactId;}this.contactPending=false;
 }
 get visibleCanvas(){return this.broken?this.canvas:this.heldCanvas;}
 buildHeld(){const image=this.heldImages?.[this.profile.kind];if(!image)return;this.heldFrames=[];const cv=document.createElement('canvas');cv.width=154;cv.height=134;const c=cv.getContext('2d',{willReadFrequently:true}),sizes=[[137,137],[120,159],[161,124],[146,142],[153,136],[143,146]],r=rng(this.seed^0x8129),scale=.96+r()*.08,[worldW,worldH]=sizes[this.profile.kind],w=worldW/GRIP.stone.w*cv.width*scale,h=worldH/GRIP.stone.h*cv.height*scale;c.save();c.translate(cv.width/2,cv.height/2);c.rotate(this.profile.tilt*.40);c.drawImage(image,-w/2,-h/2,w,h);c.restore();const source=c.getImageData(0,0,cv.width,cv.height);
  for(let level=0;level<8;level++){const frame=document.createElement('canvas');frame.width=cv.width;frame.height=cv.height;const g=frame.getContext('2d'),im=g.createImageData(cv.width,cv.height);im.data.set(source.data);for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){const i=(y*cv.width+x)*4,face=Math.max(.1,Math.min(1,.65+(x/cv.width-y/cv.height)*.45)),light=(level-4)*.025*face;im.data[i]*=1+light;im.data[i+1]*=1+light*.65;im.data[i+2]*=1+light*.25;}g.putImageData(im,0,0);this.heldFrames.push(frame);}
 }
 drawHeld(time){const frame=this.heldFrames[fireLightAt(time/1000,this.reduced)];if(!frame)return;const c=this.heldCanvas.getContext('2d');c.clearRect(0,0,154,134);c.drawImage(frame,0,0);if(this.hits){c.save();c.globalCompositeOperation='source-atop';c.strokeStyle='#251e1bc0';c.lineWidth=.8;c.beginPath();c.moveTo(82,27);c.lineTo(77,48);c.lineTo(85,61);c.lineTo(78,88);if(this.hits>1){c.moveTo(80,61);c.lineTo(103,67);c.lineTo(114,78);}c.stroke();c.restore();}}
 drawFallback(){const c=this.fallback,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.rotate(this.rotation[1]*.2);c.scale(Math.abs(Math.cos(this.rotation[1]))*.55+.45,1);const rad=Math.min(w,h)*.34*this.zoom,p=this.profile||stoneProfile(this.seed);c.beginPath();for(let i=0;i<p.sides;i++){const [x,y]=stoneOutline(p,i/p.sides*Math.PI*2);c.lineTo(x*rad,y*rad);}c.closePath();c.fillStyle='#5c6053';c.fill();c.clip();const image=this.broken?this.pattern:this.shellImages?.[((this.seed^this.seed>>>11)>>>0)%8]||this.shellImage;if(image)c.drawImage(image,-rad*1.2,-rad*1.2,rad*2.4,rad*2.4);if(!this.broken){const g=c.createLinearGradient(-rad,rad,rad,-rad);g.addColorStop(0,'#080d20b0');g.addColorStop(1,'#d8832b38');c.fillStyle=g;c.fillRect(-rad*1.4,-rad*1.4,rad*2.8,rad*2.8);}c.restore();if(!this.broken&&this.contactPending)this.captureContact();}
}

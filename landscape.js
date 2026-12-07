import {FIRE} from './staging.js';
const clamp=v=>Math.max(0,Math.min(1,v));
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
// Complete authored landscape frames, with the painted grass baked into each one.
export class LivingLandscape {
 constructor(terrain,cave){this.base=terrain;this.frames=new Map();this.pending=new Map();this.blobs=new Map();this.caveFrames=[];this.current=0;this.shown=0;this.disposed=false;this.errors=[];this.buildCave(cave);
  this.ready=fetch(new URL('assets/landscape-v8/frames.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Landscape frames: '+r.status);return r.json();}).then(async config=>{this.config=config;await this.loadFrame(0);await Promise.all([1,2,3].map(i=>this.loadFrame(i)));});
 }
 async loadFrame(index){if(this.frames.has(index))return this.frames.get(index);if(this.pending.has(index))return this.pending.get(index);
  const promise=(async()=>{const url=new URL('assets/landscape-v8/'+this.config.frames[index],import.meta.url);let blob=this.blobs.get(index);if(!blob){const r=await fetch(url,{cache:'force-cache'});if(!r.ok)throw Error('Landscape frame '+index+': '+r.status);blob=await r.blob();this.blobs.set(index,blob);}let bitmap;if(typeof createImageBitmap==='function')bitmap=await createImageBitmap(blob);else{bitmap=new Image();bitmap.src=url.href;await bitmap.decode();}if(index>0&&this.config.encoding==='lossless-delta'){const cv=canvas(this.config.width,this.config.height),g=cv.getContext('2d');g.drawImage(this.reference,0,0);g.drawImage(bitmap,0,0);bitmap.close?.();bitmap=typeof createImageBitmap==='function'?await createImageBitmap(cv):cv;}if(index===0)this.reference=bitmap;if(this.disposed){bitmap.close?.();return null;}this.frames.set(index,bitmap);this.trim();return bitmap;})();
  this.pending.set(index,promise);try{return await promise;}finally{this.pending.delete(index);}
 }
 trim(){if(this.frames.size<=8)return;for(const [key,bitmap] of this.frames){if(key===0||key===this.current||key===this.shown)continue;bitmap.close?.();this.frames.delete(key);if(this.frames.size<=8)break;}}
 frameIndex(t,reduced=false){return reduced?0:Math.floor(t*this.config.fps)%this.config.frames.length;}
 drawTerrain(c,t,reduced=false){if(!this.config){c.drawImage(this.base,0,0,1600,1000);return;}const i=this.frameIndex(t,reduced);this.current=i;
  if(this.frames.has(i)){this.shown=i;const b=this.frames.get(i);this.frames.delete(i);this.frames.set(i,b);}
  c.drawImage(this.frames.get(this.shown)||this.base,0,0,1600,1000);
  if(!reduced)for(let n=0;n<5;n++)this.loadFrame((i+n)%this.config.frames.length).catch(e=>{if(!this.errors.includes(e.message))this.errors.push(e.message);});
 }
 buildCave(cave){const source=canvas(1600,1000),g=source.getContext('2d',{willReadFrequently:true});g.drawImage(cave,0,0,1600,1000);const original=g.getImageData(0,0,1600,1000);
  for(let f=0;f<4;f++){const cv=canvas(1600,1000),c=cv.getContext('2d'),im=c.createImageData(1600,1000),out=im.data,src=original.data,strength=f/3;
   for(let y=0;y<1000;y++)for(let x=0;x<1600;x++){const i=(y*1600+x)*4;if(!src[i+3])continue;const warm=clamp((src[i]-src[i+2]*.82)/58),reach=clamp(1-Math.hypot((x-FIRE.x)*.55,(y-FIRE.y)*.8)/1150),light=warm*reach*strength;out[i]=src[i]*(.89+light*.25)+light*11;out[i+1]=src[i+1]*(.89+light*.14)+light*3;out[i+2]=src[i+2]*.89;out[i+3]=src[i+3];}
   c.putImageData(im,0,0);this.caveFrames.push(cv);
  }
 }
 drawCave(c,sky,light=4){const f=clamp(light/7)*3,i=Math.floor(f),blend=f-i;c.save();c.drawImage(this.caveFrames[i],0,-sky*1600);if(blend>.001){c.globalAlpha=blend;c.drawImage(this.caveFrames[Math.min(3,i+1)],0,-sky*1600);}c.restore();}
 dispose(){this.disposed=true;for(const bitmap of this.frames.values())bitmap.close?.();this.frames.clear();this.blobs.clear();}
}

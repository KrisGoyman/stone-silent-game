import {Weather,windAt} from './weather.js';
import {Sprites} from './sprites.js';
import {LivingLandscape} from './landscape.js';
import {FIRE,GRIP,strikeProgress,fireLightAt} from './staging.js';
export function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const TAU=Math.PI*2;
function layer(){const c=document.createElement('canvas');c.width=1600;c.height=1000;return c;}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
export class Scene {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.sky=0;this.inspect=0;this.hover=-1;this.last=0;this.particles=[];this.debris=[];this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  this.stones=[[525,795,26],[578,845,35],[681,788,23],[1147,766,31],[1210,832,34],[1033,880,22],[473,894,31],[1310,735,23],[999,754,18],[615,938,22],[1350,917,34],[375,795,21],[1155,930,28],[752,908,17],[1318,799,19]].map((p,i)=>({x:p[0],y:p[1],r:p[2],seed:32134+i*7166}));
  this.ring=Array.from({length:13},(_,i)=>({x:FIRE.x+Math.cos(i/13*TAU)*94,y:686+Math.sin(i/13*TAU)*28,r:16+(i*7)%8,seed:i*929}));
  this.weather=new Weather();this.sprites=new Sprites();this.resize();this.ready=Promise.all([this.weather.ready,this.sprites.ready]).then(()=>this.build());
 }
 resize(){this.w=innerWidth;this.h=innerHeight;this.dpr=1;this.canvas.width=Math.max(1,Math.round(this.w*this.dpr));this.canvas.height=Math.max(1,Math.round(this.h*this.dpr));this.scale=Math.max(this.w/1600,this.h/1000);this.ox=(this.w-1600*this.scale)/2;this.oy=(this.h-1000*this.scale)/2;}
 rock(c,s,hot=1){const image=this.weather.assets['rock'+(s.seed%8)];if(!image)return;c.save();c.imageSmoothingEnabled=false;c.translate(s.x,s.y);if(s.x>FIRE.x)c.scale(-1,1);c.globalAlpha=.96;c.drawImage(image,-s.r*1.08,-s.r*.75,s.r*2.16,s.r*1.5);c.restore();}
 build(){const a=this.weather.assets;this.shadowLayer=layer();let c=this.shadowLayer.getContext('2d');c.scale(1,1);c.imageSmoothingEnabled=false;
  for(const s of [...this.ring,...this.stones]){if(!a.shadows)continue;const ring=this.ring.includes(s),i=s.seed%8,dx=s.x-FIRE.x,dy=(s.y-FIRE.y)*1.1,length=Math.min(410,s.r*(ring?4.4:6.6)+Math.hypot(dx,dy)*.11);c.save();c.globalAlpha=ring?.65:.90;c.translate(s.x,s.y+s.r*.25);c.rotate(Math.atan2(dy,dx)-Math.PI/2);c.drawImage(a.shadows,(i%4)*128,Math.floor(i/4)*256,128,256,-s.r*.9,-3,s.r*1.8,length);c.restore();}
  this.cave=a.cave;this.landscape=new LivingLandscape(a.terrain,a.cave);return this.landscape.ready;
 }
 coords(x,y){return {x:(x-this.ox)/this.scale,y:(y-this.oy)/this.scale-this.sky*570};}
 hit(x,y){if(this.sky>.2)return -1;const p=this.coords(x,y);return this.stones.findIndex(s=>Math.hypot(p.x-s.x,(p.y-s.y)*1.3)<s.r+13);}
 break(){for(let i=0;i<20;i++)this.debris.push({x:GRIP.stone.x,y:GRIP.stone.y,vx:(Math.random()-.5)*240,vy:-40-Math.random()*200,size:2+Math.random()*6,age:0});}
 draw(time,state,heldCanvas=null){const c=this.ctx,dt=Math.min(.05,(time-this.last)/1000||.016),t=time/1000;this.last=time;
  this.sky+=(Number(state.sky)-this.sky)*(this.reduced?1:1-Math.exp(-dt*4));this.inspect+=(Number(state.broken)-this.inspect)*(this.reduced?1:1-Math.exp(-dt*6));
  if(Math.abs(Number(state.sky)-this.sky)<.0005)this.sky=Number(state.sky);if(Math.abs(Number(state.broken)-this.inspect)<.0005)this.inspect=Number(state.broken);
  const strike=state.striking?strikeProgress(time-state.strikeAt):0,light=fireLightAt(t,this.reduced),a=this.weather.assets;
  if(state.hasStone&&!state.broken&&heldCanvas?.stoneContact&&this.contactId!==heldCanvas.stoneContactId){GRIP.hammer.target={...heldCanvas.stoneContact};this.contactId=heldCanvas.stoneContactId;}
  c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.w,this.h);c.translate(this.ox,this.oy);c.scale(this.scale,this.scale);c.imageSmoothingEnabled=false;
  this.weather.drawSky(c,this,t);this.weather.drawClouds(c,this,this.reduced?0:t);
  c.save();c.translate(0,this.sky*570);this.weather.drawStorm(c,this,t);this.landscape?.drawTerrain(c,t,this.reduced);
  c.save();c.globalCompositeOperation='screen';c.scale(1,.7);glow(c,FIRE.x,FIRE.y/.7,290,'rgba(176,77,16,'+(.05+light*.006)+')');c.restore();
  if(this.shadowLayer){c.save();c.globalAlpha=.68+light*.010;c.drawImage(this.shadowLayer,0,0,1600,1000);c.restore();}
  this.landscape?.drawCave(c,this.sky,light);
  for(const s of this.ring)this.rock(c,s);this.sprites.drawFire(c,t,this.reduced);glow(c,951,652,70,'#e99a3514');
  if(!this.reduced){if(Math.random()<dt*9)this.particles.push({x:920+Math.random()*60,y:656,vx:(Math.random()-.5)*12,vy:20+Math.random()*35,age:0,life:1+Math.random()*3});for(const p of this.particles){p.age+=dt;p.x+=(p.vx+windAt(t).strength*45)*dt;p.y-=p.vy*dt;c.fillStyle='rgba(245,164,71,'+Math.max(0,1-p.age/p.life)*.7+')';c.fillRect(p.x,p.y,2,2);}this.particles=this.particles.filter(p=>p.age<p.life);}
  for(const [i,s] of this.stones.entries()){this.rock(c,s);if(i===this.hover&&!state.sky){c.strokeStyle='#dec7a278';c.lineWidth=1.5;c.beginPath();c.ellipse(s.x,s.y+s.r*.15,s.r*1.3,s.r*.8,0,0,TAU);c.stroke();}}
  if(state.hasStone){c.save();c.translate(0,this.inspect*35);this.sprites.drawLeft(c,light,false);if(!state.broken&&heldCanvas){const p=GRIP.stone;c.drawImage(heldCanvas,p.x-p.w/2,p.y-p.h/2,p.w,p.h);this.sprites.drawLeft(c,light,true);}this.sprites.drawRight(c,strike,light,state.striking?time-state.strikeAt:null);c.restore();}
  for(const p of this.debris){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=460*dt;c.save();c.globalAlpha=Math.max(0,1-p.age/1.4);this.rock(c,{x:p.x,y:p.y,r:p.size,seed:17});c.restore();}this.debris=this.debris.filter(p=>p.age<1.4);
  c.restore();
 }
}

import {rng} from './scene.js';
import {fossilTypes,createFossilPattern} from './fossils.js';

// Minerals and rock varieties, grouped by their visual structure rather than rarity.
export const minerals=[
 ['Малахит','Зелёные реки внутри камня','Тонкие кольца, словно следы воды. Можно просто смотреть.','rings'],
 ['Полосчатый агат','Медленные волны тёплого света','Слой за слоем. Камень никуда не торопился.','rings'],
 ['Яшма','Охра, глина и красная земля','Кажется, внутри спрятался совсем другой мир.','clouds'],
 ['Содалит','Синие глубины и белые прожилки','Ещё немного ночи. Теперь у тебя в руках.','veins'],
 ['Родонит','Пыльная роза и тёмные ветви','Неровные линии. Ни одной лишней.','veins'],
 ['Кремень','Дымчатые слои древней земли','Даже самый скромный камень умеет удивлять.','clouds'],
 ['Моховой агат','Зелёные заросли в молочном тумане','Похож на крошечный лес. Но это следы минералов.','branches'],
 ['Дендритовый халцедон','Тёмные веточки на светлом камне','Камень нарисовал ветви, не зная о деревьях.','branches'],
 ['Сердолик','Облака мёда и тёплого янтарного света','Можно подержать ещё немного тепла.','clouds'],
 ['Сардоникс','Белые ленты в красно-бурой земле','Светлое и тёмное. Слой за слоем.','bands'],
 ['Пейзажная яшма','Песчаные холмы под древним небом','У каждого склона свой маленький горизонт.','bands'],
 ['Брекчиевая яшма','Обломки, сшитые светлыми жилами','Камень тоже когда-то разбился. И стал целым снова.','grains'],
 ['Орбикулярная яшма','Круглые острова кремового и зелёного','Ни один из этих островов не нанесён на карту.','rings'],
 ['Унакит','Розовые зёрна среди зелёных','Два цвета встретились глубоко под землёй.','grains'],
 ['Серпентинит','Оливковые облака и тонкие светлые жилы','Мягкий цвет леса, которого здесь никогда не было.','veins'],
 ['Снежный обсидиан','Светлые розетки в вулканической ночи','Маленькие снежинки, родившиеся в камне.','spots'],
 ['Махагоновый обсидиан','Каштановые острова в чёрном стекле','Тёмный камень помнит тепло вулкана.','clouds'],
 ['Риолит','Застывшие потоки розового и охры','Когда-то эти линии были движением.','bands'],
 ['Гранит','Розовый полевой шпат, кварц и тёмные зёрна','Совсем обычный камень. Посмотри, сколько в нём всего.','grains'],
 ['Гнейс','Складки светлых и тёмных слоёв','Земля медленно сложила эти полосы.','bands'],
 ['Мрамор','Светлый туман с дымчатыми прожилками','Каждая линия находит свой путь.','veins'],
 ['Полосчатый кальцит','Слои сливок, мёда и карамели','Тёплые полосы. Никакой спешки.','bands'],
 ['Окаменелое дерево','Древние кольца и минеральные трещинки','Когда-то этот камень был деревом.','wood'],
 ['Ракушечный известняк','Следы маленьких морей в песочном камне','Море ушло. Его маленькие жители остались.','fossils']
].map(([name,description,note,family])=>({name,description,note,family})).concat(fossilTypes);
export const COMMON_MINERAL_COUNT=minerals.length;
export const RARE_TYPE=COMMON_MINERAL_COUNT;
export const RARE_DENOMINATOR=30;
minerals.push({name:'След ушедшей эпохи',description:'Чужие знаки в древнем камне',note:'Под сколом — незнакомый знак. Быть может, его оставили те, чей мир обратился в пыль за миллионы зим до твоего рождения.',family:'relic',rare:true});
let relicImage=null;
export function setRelicImage(image){relicImage=image;}
// Rejection sampling keeps the chance exactly 1/30 with a uniform 32-bit source.
export function rollRareStone(nextUint32=()=>Math.floor(Math.random()*4294967296)){const limit=4294967296-4294967296%RARE_DENOMINATOR;let n;do n=nextUint32()>>>0;while(n>=limit);return n%RARE_DENOMINATOR===0;}

export class MineralDeck {
 constructor(storage=null,randomSeed=()=>Math.random()*4294967296){this.storage=storage;this.randomSeed=randomSeed;this.bag=[];this.last=-1;try{const s=JSON.parse(storage?.getItem('stone-minerals-v2')||'null');if(s&&Array.isArray(s.bag)&&new Set(s.bag).size===s.bag.length&&s.bag.every(i=>Number.isInteger(i)&&i>=0&&i<COMMON_MINERAL_COUNT)){this.bag=s.bag;this.last=Number.isInteger(s.last)&&s.last<COMMON_MINERAL_COUNT?s.last:-1;const previous=Number.isInteger(s.catalogSize)?s.catalogSize:24;if(previous<COMMON_MINERAL_COUNT){for(let i=previous;i<COMMON_MINERAL_COUNT;i++)if(!this.bag.includes(i))this.bag.push(i);const r=rng(this.randomSeed());for(let i=this.bag.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];}}}}catch{}}
 next(){const random=rng(this.randomSeed());if(!this.bag.length){this.bag=Array.from({length:COMMON_MINERAL_COUNT},(_,i)=>i);for(let i=this.bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];}}
  let index=this.bag.findIndex(i=>i!==this.last&&minerals[i].family!==minerals[this.last]?.family);if(index<0)index=this.bag.findIndex(i=>i!==this.last);if(index<0)index=0;const type=this.bag.splice(index,1)[0];this.last=type;
  try{this.storage?.setItem('stone-minerals-v2',JSON.stringify({bag:this.bag,last:this.last,catalogSize:COMMON_MINERAL_COUNT}));}catch{}return type;
 }
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*clamp(t);
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const hex=s=>s.match(/\w\w/g).map(x=>parseInt(x,16));
const palettes=[
 ['123c2d','52945e','a1bd7e'],['4e5a60','c2b18a','e5dcc2'],['703b2c','be7548','d4b877'],['152d57','3e638b','c9d0c8'],
 ['292f29','b87878','d9a6a0'],['293c40','768a85','c9c6aa'],['d9d6b6','638966','153c2c'],['e1d7b7','b1a17d','323a31'],
 ['8e3219','db7c35','efd0a2'],['582b25','ae5840','eee2cd'],['5c4832','b49662','e3d2a8'],['6e3026','b66a43','dfc5a0'],
 ['2b5344','b0ac72','e0cba0'],['527146','9aa36c','cf8e81'],['223d25','6b8650','b9bc83'],['101a21','85918e','b5bbb0'],
 ['131d22','633522','a4613d'],['725b46','b49b72','d3b5a0'],['303633','b4aba0','cba299'],['303a39','87978e','d8d2b9'],
 ['526967','c6d1c3','e9e5d3'],['8c6035','cda367','f1dfb1'],['4a3022','9b7148','d7bd8a'],['9e9275','c1b795','e4d9b8']
].map(p=>p.map(hex));
class Noise {
 constructor(seed){const random=rng(seed);this.grid=Float32Array.from({length:65536},()=>random());}
 at(x,y){let ix=Math.floor(x),iy=Math.floor(y);x-=ix;y-=iy;x=x*x*(3-2*x);y=y*y*(3-2*y);const g=this.grid,a=((iy&255)<<8)+(ix&255),b=((iy+1&255)<<8)+(ix&255);return mix(mix(g[a],g[(a&65280)+((ix+1)&255)],x),mix(g[b],g[(b&65280)+((ix+1)&255)],x),y);}
 fbm(x,y){return this.at(x,y)*.57+this.at(x*2.07+11.2,y*2.07-4.7)*.28+this.at(x*4.17-7.6,y*4.17+2.8)*.15;}
}
// Texture is baked once per stone. Mipmaps remove fine-pattern shimmer during rotation.
export function createPattern(seed,type,size=512){
 if(type===RARE_TYPE)return createRelicPattern(seed,size);
 if(minerals[type]?.fossil)return createFossilPattern(seed,minerals[type].fossilKind,size);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const c=canvas.getContext('2d'),image=c.createImageData(size,size),out=image.data;
 const random=rng(seed),noise=new Noise(seed),pal=palettes[type].map(col=>col.map(v=>clamp(v*(.91+random()*.17),0,255)));
 const angle=random()*Math.PI*2,ca=Math.cos(angle),sa=Math.sin(angle),freq=9+random()*17,stretch=.65+random()*.85,phase=random()*8,warp=.1+random()*.32;
 const cx=(random()-.5)*1.1,cy=(random()-.5)*.8;
 const centers=Array.from({length:3+Math.floor(random()*8)},()=>({x:random()*3-1.5,y:random()*3-1.5,r:.12+random()*.32}));
 const grains=Array.from({length:type===18?170:type===11?24:90},()=>({x:random()*3-1.5,y:random()*3-1.5,v:random()}));
 for(let iy=0;iy<size;iy++)for(let ix=0;ix<size;ix++){
  let xx=ix/(size-1)*2-1,yy=iy/(size-1)*2-1,x=xx*ca-yy*sa,y=(xx*sa+yy*ca)*stretch;
  const n=noise.fbm(x*3+12,y*3+17),m=noise.fbm(x*7-5,y*7+1),detail=noise.at(x*43+21,y*43+10),grain=(random()-.5)*7;
  let a=0,b=0,brightness=1;const wx=x+(n-.5)*warp,wy=y+(m-.5)*warp;
  const radial=Math.hypot((wx-cx)*.92,wy-cy),strata=y*freq+Math.sin(x*2+phase)*1.3+(n-.5)*3.5;
  switch(type){
   case 0:{let dist=10;for(const s of centers){const d=Math.hypot(wx-s.x,wy-s.y);const h=Math.max(.1-Math.abs(dist-d),0)/.1;dist=Math.min(dist,d)-h*h*.025;}const band=dist*freq+(m-.5)*.4;a=smooth(.07,.8,.5+.5*Math.sin(band*6.283));b=Math.pow(.5+.5*Math.sin(band*1.4+phase),5)*.4;brightness=.85+n*.3;break;}
   case 1:{const agateRadius=Math.hypot((x-cx)*.92,y-cy)+(n-.5)*.045;const band=agateRadius*(freq*.5+3)+(n-.5)*.25;a=smooth(.13,.8,.5+.5*Math.sin(band*6.283));b=Math.pow(.5+.5*Math.sin(band*6.283),14)*.8;brightness=.88+n*.19;if(agateRadius<.11){a=detail*.5;b=detail*.5;}break;}
   case 2:a=smooth(.25,.7,n);b=smooth(.46,.64,noise.fbm(x*2.7+8,y*2.7-9))*.8;break;
   case 3:a=n;b=1-smooth(.009,.045,Math.abs(noise.fbm(wx*5,wy*5)-.49));break;
   case 4:a=.2+n*.8;b=smooth(.008,.048,Math.abs(noise.fbm(wx*5,wy*5)-.48));a*=b;b=(1-b)*0;break;
   case 5:{const layer=n+Math.sin(y*5+x*2)*.08;a=layer;b=Math.pow(.5+.5*Math.sin(layer*(freq+25)),8)*.4;break;}
   case 6:a=smooth(.4,.7,n)*.38;b=smooth(.46,.62,noise.fbm(wx*7,wy*7));break;
   case 7:a=n*.28;b=smooth(.56,.72,m)*.3;break;
   case 8:a=smooth(.25,.8,n);b=Math.pow(smooth(.2,.8,m),3)*.55;brightness=.9+detail*.12;break;
   case 9:{const line=.5+.5*Math.sin(strata*2.5);a=.25+n*.6;b=smooth(.68,.89,line);break;}
   case 10:{const layer=(y+.2*Math.sin(x*1.6+phase)+(n-.5)*.27)*12;a=.5+.5*Math.sin(layer);b=smooth(.68,.88,.5+.5*Math.sin(layer*2.1+phase))*.7;brightness=.65+.35*smooth(.012,.07,Math.abs(Math.sin(layer*1.3)));break;}
   case 11:case 13:case 18:{let d1=20,d2=20,value=0;const px=wx+(type===11?0:(m-.5)*.15),py=wy+(type===11?0:(n-.5)*.1);for(const s of grains){const d=(px-s.x)**2+(py-s.y)**2;if(d<d1){d2=d1;d1=d;value=s.v;}else if(d<d2)d2=d;}
    if(type===11){a=value*.8;b=1-smooth(.004,.017,d2-d1);brightness=.85+detail*.2;}
    else if(type===13){a=detail*.35;b=smooth(.40,.60,value+(m-.5)*.22);brightness=.8+n*.3;}
    else{a=smooth(.08,.23,value);b=smooth(.58,.69,value)*.85;brightness=.7+detail*.42;}
    break;}
   case 12:{let dist=10;for(const s of centers)dist=Math.min(dist,Math.hypot(wx-s.x,wy-s.y)/s.r);a=.5+.5*Math.sin(dist*9+phase);b=Math.pow(.5+.5*Math.sin(dist*19),7)*.75;break;}
   case 14:a=smooth(.2,.8,n);b=(1-smooth(.007,.024,Math.abs(noise.fbm(wx*4,wy*4)-.5)))*.7;break;
   case 15:a=n*.12;b=0;brightness=.75+detail*.25;break;
   case 16:a=smooth(.44,.64,n);b=smooth(.58,.75,n)*.6;break;
   case 17:a=.25+.5*Math.sin(strata*.8);b=smooth(.65,.82,m)*.8;brightness=.86+detail*.22;break;
   case 19:{const folded=y*11+Math.sin(x*2.3+phase)*2.3+(n-.5)*1.6;a=smooth(.15,.85,.5+.5*Math.sin(folded*3));b=Math.pow(.5+.5*Math.sin(folded*7),5)*.5;brightness=.82+detail*.26;break;}
   case 20:{const vein=Math.abs(noise.fbm(wx*2.5,wy*2.5)-(.45+Math.sin(x*2)*.08));a=smooth(.012,.08,vein);b=.3+n*.45;brightness=.87+detail*.16;break;}
   case 21:{const layer=y*(freq*.7)+Math.sin(x*2.1+phase)*.7+(n-.5)*.7;a=.5+.5*Math.sin(layer*3);b=smooth(.65,.9,.5+.5*Math.sin(layer*6+phase));break;}
   case 22:{const woodRadius=Math.hypot((x-cx)*.92,y-cy)+(n-.5)*.018;const growth=woodRadius*(freq*.5+8)+(n-.5)*.1;a=.5+.5*Math.sin(growth*5);b=Math.pow(.5+.5*Math.sin(growth*5),12)*.4;const ray=Math.abs(Math.sin(Math.atan2(y-cy,x-cx)*(8+Math.floor(phase))));brightness=.6+.4*smooth(.009,.037,ray);break;}
   case 23:a=n;b=smooth(.65,.88,m)*.3;brightness=.94+detail*.09;break;
  }
  const off=(iy*size+ix)*4;for(let ch=0;ch<3;ch++)out[off+ch]=clamp(mix(mix(pal[0][ch],pal[1][ch],a),pal[2][ch],b)*brightness+grain,0,255);out[off+3]=255;
 }
 c.putImageData(image,0,0);
 // Inclusions are grown in texture space once, never randomized during a frame.
 if(type===6||type===7){
  const color=type===6?'#21482bc0':'#343b30bb';
  function branch(x,y,angle,len,depth){if(depth<0||len<1)return;const ex=x+Math.cos(angle)*len,ey=y+Math.sin(angle)*len;c.strokeStyle=color;c.lineWidth=Math.max(.5,depth*.45);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+ex)/2+(random()-.5)*8,(y+ey)/2,ex,ey);c.stroke();if(depth>0){branch(ex,ey,angle+(random()-.5)*.6,len*(.65+random()*.12),depth-1);branch(x+(ex-x)*.65,y+(ey-y)*.65,angle+(random()<.5?-1:1)*(.4+random()*.7),len*.52,depth-1);}}
  for(let j=0;j<(type===6?35:9);j++)branch(random()*size,random()*size,random()*6.283,size*(.045+random()*.08),type===6?5:7);
 }
 if(type===15){for(let j=0;j<20+random()*16;j++){const x=random()*size,y=random()*size,r=size*(.012+random()*.04);c.save();c.translate(x,y);c.fillStyle='#a3aea570';c.beginPath();for(let k=0;k<25;k++){const a=k/25*Math.PI*2,rr=r*(.7+random()*.3);c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}c.closePath();c.fill();for(let k=0;k<28;k++){const a=random()*6.283,l=r*(.35+random()*.65);c.strokeStyle='#c9cdc475';c.lineWidth=.6+random();c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*l,Math.sin(a)*l);c.stroke();}c.restore();}}
 if(type===23){for(let j=0;j<10+random()*9;j++){c.save();c.translate(random()*size,random()*size);c.rotate(random()*6.283);const r=size*(.015+random()*.045);c.strokeStyle='#e5dbbbd0';c.lineWidth=1.3;for(let k=0;k<3;k++){c.beginPath();c.ellipse(0,0,r*(.65+k*.15),r*(.4+k*.12),0,.15,Math.PI*1.8);c.stroke();}for(let k=0;k<8;k++){const a=k/8*Math.PI;c.strokeStyle='#625e465a';c.lineWidth=.6;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r*.65);c.stroke();}c.restore();}}
 return canvas;
}
function createRelicPattern(seed,size){const canvas=createPattern(seed,5,size),c=canvas.getContext('2d'),r=rng(seed^0x528),w=size*.77,h=size*.77;c.save();c.translate(size*.5,size*.50);c.rotate((r()-.5)*.035);c.beginPath();c.moveTo(0,-h*.48);c.lineTo(w*.39,0);c.lineTo(0,h*.49);c.lineTo(-w*.39,0);c.closePath();c.clip();c.globalAlpha=.88;if(relicImage)c.drawImage(relicImage,-w/2,-h/2,w,h);c.restore();const im=c.getImageData(0,0,size,size),d=im.data;for(let i=0;i<d.length;i+=4){const grain=(r()-.5)*7;d[i]+=grain;d[i+1]+=grain;d[i+2]+=grain;}c.putImageData(im,0,0);c.strokeStyle='#b4a98429';c.lineWidth=Math.max(1,size/512);c.beginPath();c.moveTo(size*.18,size*.2);c.lineTo(size*.28,size*.33);c.lineTo(size*.25,size*.41);c.moveTo(size*.82,size*.76);c.lineTo(size*.74,size*.69);c.stroke();return canvas;}

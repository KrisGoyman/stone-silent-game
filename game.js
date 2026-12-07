import {Scene} from './scene.js';
import {Mineral,minerals} from './mineral.js';
import {MineralDeck,rollRareStone,RARE_TYPE} from './patterns.js';
import {Ambience} from './audio.js';
import {windAt} from './weather.js';
import {setupPixelIcons,setSoundIcon} from './pixel-ui.js';
const $=id=>document.getElementById(id);
const scene=new Scene($('world')),mineral=new Mineral($('stone')),audio=new Ambience();
const state={sky:false,hasStone:false,broken:false,hits:0,striking:false,strikeAt:0,seed:0,type:0};
let toastTimer,drag=null,lastFrame=0,raf,assetsReady=false;
let storage;try{storage=window.localStorage;}catch{}
const deck=new MineralDeck(storage,nextSeed);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600);}
function poem(eyebrow,heading,desc,aside){$('eyebrow').textContent=eyebrow;$('heading').innerHTML=heading;$('description').textContent=desc;$('aside').textContent=aside;}
function update(){
 $('heading').hidden=state.broken&&!state.sky;
 document.body.classList.toggle('sky',state.sky);document.body.classList.toggle('inspecting',state.broken&&!state.sky);
 $('stoneStage').hidden=!state.hasStone;$('stoneStage').classList.toggle('inspect',state.broken);
 $('stoneStage').classList.toggle('held',!state.broken);
 $('rotateHint').hidden=!state.broken;$('stoneTag').hidden=!state.broken;$('groundHint').hidden=state.hasStone||state.sky;
 $('skyLabel').textContent=state.sky?'Вернуться к огню':'Посмотреть на небо';$('skyKey').textContent=state.sky?'↓':'↑';$('sky').setAttribute('aria-pressed',String(state.sky));
 $('next').hidden=!state.hasStone||state.sky;$('actionDivider').hidden=!state.hasStone||state.sky;
 $('primaryKey').textContent=state.sky?'↓':!state.hasStone||state.broken?'E':'Пробел';
 $('primaryLabel').textContent=state.sky?'Вернуться к огню':!state.hasStone?'Взять камень':state.broken?'Взять новый камень':'Ударить камнем';
 $('primary').disabled=state.striking||!assetsReady;
 if(state.broken)$('next').hidden=true;$('actionDivider').hidden=$('next').hidden;
 if(state.sky){poem('БОЛЬШЕ НИЧЕГО НЕ НУЖНО','Выше —<br>только звёзды.','Этому небу всё равно, сколько ты успел. Оно просто есть.','Костёр внизу. Можно вернуться, когда захочется.');}
 else if(!state.hasStone){poem('ТОЛЬКО ЭТА НОЧЬ','Никуда<br>не спеши.','Огонь греет. Мир подождёт. Возьми камень. Посмотри, что внутри.','Ни целей, ни правильных ответов. Просто побудь здесь.');}
 else if(!state.broken){poem('ТЯЖЕСТЬ В ЛАДОНИ','Обычный<br>камень.','Шершавый. Прохладный. Твой. Пара ударов — и он откроется.','Не нужно делать ничего идеально. Даже здесь.');}
 else{let m=minerals[state.type];poem('ТО, ЧТО БЫЛО ВНУТРИ','',m.note,'Этот рисунок — только у этого камня. Побудь с ним сколько хочется.');$('mineralName').textContent=m.name;$('mineralDescription').textContent=m.description;}
}
function nextSeed(){let a=new Uint32Array(1);if(window.crypto?.getRandomValues)crypto.getRandomValues(a);else a[0]=Math.random()*4294967296;return a[0];}
function pick(index=-1){if(state.striking||!assetsReady)return;if(state.sky)look(false);state.seed=nextSeed();state.type=rollRareStone(nextSeed)?RARE_TYPE:deck.next();state.hits=0;state.hasStone=true;state.broken=false;mineral.select(state.seed,state.type);if(index>=0)scene.stones[index].seed=nextSeed();update();}
function strike(){if(state.striking||!state.hasStone||state.broken||state.sky)return;state.striking=true;state.strikeApplied=false;state.strikeAt=performance.now();update();}
function advanceStrike(time){if(!state.striking)return;const elapsed=time-state.strikeAt;if(elapsed>=330&&!state.strikeApplied){state.strikeApplied=true;
 state.hits++;mineral.hits=state.hits;const split=state.hits>=3;audio.hit(split);
 if(split){state.broken=true;mineral.split(performance.now());scene.break();clearTimeout(toastTimer);$('toast').classList.remove('show');}
 else toast(state.hits===1?'На поверхности появилась тонкая трещина.':'Ещё один спокойный удар.');
 update();}if(elapsed>=720){state.striking=false;update();}}
function look(up){if(state.striking)return;state.sky=up;audio.sky(up);update();}
function primary(){if(state.sky)look(false);else if(!state.hasStone||state.broken)pick();else strike();}
function syncSound(){const enabled=audio.enabled;$('sound').setAttribute('aria-pressed',String(enabled));$('sound').setAttribute('aria-label',enabled?'Выключить звуки природы':'Включить звуки природы');$('sound').title=enabled?'Выключить звуки природы':'Включить звуки природы';setSoundIcon(enabled);}
function toggleSound(){const pending=audio.toggle();syncSound();audio.sky(state.sky);pending.catch(()=>toast('Браузер не смог включить звук. Попробуй ещё раз.'));}
function unlockSound(event){if(!audio.enabled||audio.ctx?.state==='running'||event.target.closest?.('#sound')||event.code==='KeyM')return;audio.start().catch(()=>{});}
for(const name of ['pointerdown','pointerup','keydown'])document.addEventListener(name,unlockSound,{capture:true,passive:true});
function help(){if(!$('helpDialog').open)$('helpDialog').showModal();}
$('primary').addEventListener('click',primary);$('next').addEventListener('click',()=>pick());$('sky').addEventListener('click',()=>look(!state.sky));$('sound').addEventListener('click',toggleSound);$('help').addEventListener('click',help);
for(let id of ['closeHelp','backToFire'])$(id).addEventListener('click',()=>$('helpDialog').close());
$('helpDialog').addEventListener('click',e=>{if(e.target===$('helpDialog')){let b=$('helpDialog').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('helpDialog').close();}});
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen();}catch{toast('Полный экран недоступен в этом браузере.');}});
$('world').addEventListener('pointermove',e=>{scene.hover=scene.hit(e.clientX,e.clientY);$('world').style.cursor=scene.hover>=0?'pointer':'default';});
$('world').addEventListener('pointerleave',()=>scene.hover=-1);
$('world').addEventListener('click',e=>{let i=scene.hit(e.clientX,e.clientY);if(i>=0)pick(i);});
$('stone').addEventListener('pointerdown',e=>{if(!state.broken||state.sky)return;drag={x:e.clientX,y:e.clientY};$('stone').setPointerCapture(e.pointerId);});
$('stone').addEventListener('pointermove',e=>{if(!drag)return;mineral.rotation[1]+=(e.clientX-drag.x)*.009;mineral.rotation[0]+=(e.clientY-drag.y)*.009;drag={x:e.clientX,y:e.clientY};});
function endDrag(){drag=null;}$('stone').addEventListener('pointerup',endDrag);$('stone').addEventListener('pointercancel',endDrag);$('stone').addEventListener('lostpointercapture',endDrag);
$('stone').addEventListener('wheel',e=>{if(!state.broken||state.sky)return;e.preventDefault();mineral.zoom=Math.max(.65,Math.min(1.5,mineral.zoom-e.deltaY*.001));},{passive:false});
document.addEventListener('keydown',e=>{
 if($('helpDialog').open)return;if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
 // Native button activation with Space/Enter is left to the browser.
 if((e.code==='Space'||e.code==='Enter')&&e.target instanceof HTMLButtonElement)return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 if(e.code==='KeyE')pick();else if(e.code==='Space')primary();else if(e.code==='ArrowUp')look(true);else if(e.code==='ArrowDown'||e.code==='Escape')look(false);else if(e.code==='KeyM')toggleSound();else if(e.code==='KeyH')help();else if(state.broken&&e.code==='ArrowLeft')mineral.rotation[1]-=.18;else if(state.broken&&e.code==='ArrowRight')mineral.rotation[1]+=.18;
});
window.addEventListener('resize',()=>scene.resize());
function frame(time){if(!document.hidden){advanceStrike(time);if(!reduced||time-lastFrame>80){if(state.hasStone&&!state.sky)mineral.draw(time);scene.draw(time,state,mineral.visibleCanvas);audio.weather(windAt(time/1000).strength);lastFrame=time;}}raf=requestAnimationFrame(frame);}
document.addEventListener('visibilitychange',()=>{if(audio.ctx){if(document.hidden)audio.ctx.suspend();else if(audio.enabled)audio.start().catch(()=>{});}});
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);scene.landscape?.dispose();if(audio.timer)clearInterval(audio.timer);});
setupPixelIcons();syncSound();audio.start().catch(()=>{});update();await Promise.all([scene.ready,mineral.ready]);assetsReady=true;update();raf=requestAnimationFrame(frame);

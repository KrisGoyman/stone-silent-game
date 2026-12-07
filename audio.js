export class Ambience {
 constructor(){this.enabled=true;this.ctx=null;this.nodes=[];this.samples=[];this.highView=false;this.lastWeather=-1;}
 applyGain(){if(!this.ctx||!this.master)return;const now=this.ctx.currentTime;this.master.gain.cancelScheduledValues(now);this.master.gain.setTargetAtTime(this.enabled?.65:0,now,this.enabled?.22:.03);}
 async start(){if(!this.ctx)this.init();if(!this.ctx)return false;this.applyGain();if(!this.enabled)return false;if(this.ctx.state!=='running')await this.ctx.resume();this.applyGain();return this.enabled&&this.ctx.state==='running';}
 setEnabled(enabled){this.enabled=enabled;this.applyGain();return enabled?this.start():Promise.resolve(false);}
 toggle(){return this.setEnabled(!this.enabled);}
 init(){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;this.ctx=new Audio();let c=this.ctx;this.master=c.createGain();this.master.gain.value=0;this.master.connect(c.destination);
  const buffer=c.createBuffer(1,c.sampleRate*6,c.sampleRate),data=buffer.getChannelData(0);let last=0;for(let i=0;i<data.length;i++){last=(last+(Math.random()*2-1)*.02)/1.02;data[i]=last*3;}
  const wind=c.createBufferSource();wind.buffer=buffer;wind.loop=true;let filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=380;let gain=c.createGain();gain.gain.value=.16;wind.connect(filter).connect(gain).connect(this.master);wind.start();this.wind=gain;
  const fire=c.createBufferSource();fire.buffer=buffer;fire.loop=true;fire.playbackRate.value=1.83;const high=c.createBiquadFilter();high.type='highpass';high.frequency.value=480;let fg=c.createGain();fg.gain.value=.14;fire.connect(high).connect(fg).connect(this.master);fire.start();this.fire=fg;
  this.timer=setInterval(()=>{if(this.enabled&&this.ctx.state==='running'&&!document.hidden&&Math.random()<.7)this.crackle();},320);
  this.sampleReady=Promise.all([1,2,3].map(async i=>{try{const r=await fetch(new URL(`assets/stone-impact-${i}.ogg`,import.meta.url));if(!r.ok)return null;return await c.decodeAudioData(await r.arrayBuffer());}catch{return null;}})).then(samples=>this.samples=samples.filter(Boolean));
 }
 sky(up){this.highView=up;if(!this.ctx)return;this.lastWeather=-1;this.weather(this.windStrength??.2);}
 weather(strength){this.windStrength=strength;if(!this.ctx||this.ctx.currentTime-this.lastWeather<.12)return;this.lastWeather=this.ctx.currentTime;this.wind.gain.setTargetAtTime((this.highView?.19:.10)+strength*.18,this.ctx.currentTime,.25);this.fire.gain.setTargetAtTime((this.highView?.04:.11)+strength*.065,this.ctx.currentTime,.3);}
 crackle(){let c=this.ctx,t=c.currentTime,len=.025+Math.random()*.05,b=c.createBuffer(1,Math.ceil(c.sampleRate*len),c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(d.length*.16));let s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=600+Math.random()*1600;g.gain.value=.025+Math.random()*.06;s.connect(f).connect(g).connect(this.master);s.start(t);}
 hit(split=false){if(!this.ctx||!this.enabled||this.ctx.state!=='running')return;const c=this.ctx,t=c.currentTime;
  if(this.samples.length){const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=this.samples[Math.floor(Math.random()*this.samples.length)];source.playbackRate.value=.92+Math.random()*.12;filter.type='lowpass';filter.frequency.value=2300;filter.Q.value=.55;gain.gain.setValueAtTime(split?.34:.27,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.24);source.connect(filter).connect(gain).connect(this.master);source.start(t);source.stop(t+.25);}
  else this.contactNoise(t,.13,.20);
  if(split){this.contactNoise(t+.018,.25,.075);this.contactNoise(t+.065,.13,.035);}
 }
 contactNoise(start,duration,volume){const c=this.ctx,count=Math.ceil(c.sampleRate*duration),buffer=c.createBuffer(1,count,c.sampleRate),data=buffer.getChannelData(0);let previous=0;for(let i=0;i<count;i++){const t=i/c.sampleRate,noise=Math.random()*2-1,body=Math.sin(t*2*Math.PI*530)*Math.exp(-t*95)*.16;previous=previous*.55+noise*.45;data[i]=(previous+body)*Math.exp(-t*(duration>.2?24:65));}const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();source.buffer=buffer;filter.type='highpass';filter.frequency.value=220;gain.gain.value=volume;source.connect(filter).connect(gain).connect(this.master);source.start(start);}
}

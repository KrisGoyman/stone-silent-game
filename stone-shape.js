const TAU=Math.PI*2;
export const STONE_FORMS=[
 {name:'окатанная галька',axes:[1,.92,.77],power:1,sides:28,bands:12,rough:.035,facets:.24},
 {name:'вытянутый камень',axes:[.82,1.08,.72],power:1,sides:24,bands:11,rough:.05,facets:.30},
 {name:'приплюснутый камень',axes:[1.09,.74,.53],power:.90,sides:23,bands:9,rough:.045,facets:.38},
 {name:'угловатый обломок',axes:[.97,.86,.72],power:.65,sides:13,bands:7,rough:.07,facets:.72},
 {name:'косой обломок',axes:[1.02,.90,.70],power:.84,sides:17,bands:8,rough:.07,facets:.55},
 {name:'неровный желвак',axes:[.98,.96,.86],power:1,sides:25,bands:11,rough:.12,facets:.32}
];
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const signedPower=(v,p)=>Math.sign(v)*Math.abs(v)**p;
function normal(a,b,c){const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l);}
export function stoneProfile(seed){const r=random((seed^0x72ae321)>>>0),kind=Math.floor(r()*STONE_FORMS.length),p=STONE_FORMS[kind];return {...p,kind,axes:p.axes.map(v=>v*(.95+r()*.1)),phase:r()*TAU,tilt:(r()-.5)*.65,sides:p.sides+Math.floor(r()*3),radii:Array.from({length:p.sides+2},()=>.92+r()*.13)};}
export function stoneOutline(p,theta){const wave=1+p.rough*(Math.sin(theta*3+p.phase)+Math.sin(theta*5-p.phase)*.45);let x=signedPower(Math.cos(theta),p.power)*p.axes[0]*wave,y=signedPower(Math.sin(theta),p.power)*p.axes[1]*wave;if(p.kind===4){x*=.85+.15*(y/p.axes[1]+1)*.5;y+=x*.14;}const ca=Math.cos(p.tilt),sa=Math.sin(p.tilt);return [x*ca-y*sa,x*sa+y*ca];}
export function buildStoneMesh(seed,broken=false){const p=stoneProfile(seed),N=p.sides,verts=[],rings=[],count=broken?Math.max(5,Math.ceil(p.bands*.6)):p.bands;
 const tri=(a,b,c,face)=>{const n=normal(a,b,c);for(const point of [a,b,c]){const s=point.map((v,i)=>v/p.axes[i]**2),l=Math.hypot(...s)||1,raw=face?n:s.map((v,i)=>v/l*(1-p.facets)+n[i]*p.facets),len=Math.hypot(...raw)||1;verts.push(...point,...raw.map(v=>v/len),face);}};
 for(let j=0;j<count;j++){const a=broken?Math.PI*.46+j/(count-1)*Math.PI*.54:j/(count-1)*Math.PI,rad=Math.sin(a),ring=[];for(let i=0;i<N;i++){const theta=i/N*TAU,[x,y]=stoneOutline(p,theta),r=p.radii[i],surface=1+p.rough*.25*Math.sin(theta*4+a*3+p.phase);ring.push([x*rad*r*surface,y*rad*r*surface,Math.cos(a)*p.axes[2]+Math.sin(a)*Math.sin(theta*3+p.phase)*p.rough*.16]);}rings.push(ring);}
 for(let j=0;j<count-1;j++)for(let i=0;i<N;i++){const k=(i+1)%N;tri(rings[j][i],rings[j+1][i],rings[j][k],0);tri(rings[j][k],rings[j+1][i],rings[j+1][k],0);}
 if(broken){const front=rings[0],z=Math.cos(Math.PI*.46)*p.axes[2]+.015,inner=front.map(q=>[q[0]*.52,q[1]*.52,z]),center=[0,0,z];for(let i=0;i<N;i++){const k=(i+1)%N;tri(center,inner[i],inner[k],1);tri(inner[i],front[i],front[k],1);tri(inner[i],front[k],inner[k],1);}}
 return {profile:p,vertices:new Float32Array(verts),count:verts.length/7};
}

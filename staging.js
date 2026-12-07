// Every sprite and the 3D stone share one set of world-space contact anchors.
export const FIRE={x:950,y:690};
export const HAND_PIXEL_SIZE=2.25;
export const GRIP={left:{x:560,y:630,w:350,h:290},stone:{x:795,y:746,w:230,h:200},thumb:[[.39,.13],[.50,.03],[.63,.09],[.57,.31],[.50,.47],[.40,.45]],fingers:[[.88,.16],[1,.18],[1,.40],[.87,.39]],hammer:{w:270,h:245,pivot:{x:.62,y:2.55},contact:{x:.22,y:.54},angles:{rest:-.12,windup:.025,impact:-.50},target:{x:854,y:710}}};
const rotate=(x,y,a)=>({x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)});
export function hammerElbow(){const h=GRIP.hammer,impact=rotate((h.contact.x-h.pivot.x)*h.w,(h.contact.y-h.pivot.y)*h.h,h.angles.impact);return {x:h.target.x-impact.x,y:h.target.y-impact.y};}
export function hammerPose(progress=0){const p=Math.max(0,Math.min(1,progress)),h=GRIP.hammer;return {...hammerElbow(),angle:h.angles.rest+(h.angles.impact-h.angles.rest)*p};}
export function hammerPoseAt(elapsed){const h=GRIP.hammer,ease=t=>t*t*(3-2*t);let angle=h.angles.rest;if(elapsed>=0&&elapsed<130)angle=h.angles.rest+(h.angles.windup-h.angles.rest)*ease(elapsed/130);else if(elapsed>=130&&elapsed<330)angle=h.angles.windup+(h.angles.impact-h.angles.windup)*ease((elapsed-130)/200);else if(elapsed>=330&&elapsed<720)angle=h.angles.impact+(h.angles.rest-h.angles.impact)*ease((elapsed-330)/390);return {...hammerElbow(),angle};}
export function hammerPointAt(point,elapsed){const h=GRIP.hammer,p=hammerPoseAt(elapsed),q=rotate((point.x-h.pivot.x)*h.w,(point.y-h.pivot.y)*h.h,p.angle);return {x:p.x+q.x,y:p.y+q.y};}
export function hammerPoint(point,progress=0){const h=GRIP.hammer,p=hammerPose(progress),q=rotate((point.x-h.pivot.x)*h.w,(point.y-h.pivot.y)*h.h,p.angle);return {x:p.x+q.x,y:p.y+q.y};}
export function strikeProgress(elapsed){const ease=x=>x*x*(3-2*x);return elapsed<=330?ease(Math.max(0,elapsed)/330):1-ease(Math.min(1,(elapsed-330)/390));}
export function fireLightAt(t,reduced=false){if(reduced)return 4;return Math.max(0,Math.min(7,Math.round(4+Math.sin(t*2.8)*1.25+Math.sin(t*6.4)*.7)));}

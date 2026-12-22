import type { Level, Platform } from '../levels/index';
export const BODY={w:10,h:16};
export const MOTION={speed:125,gravity:680,jump:270,waterGravity:230,swim:145,flightGravity:440,flap:155};
export type Input={left:boolean;right:boolean;up:boolean;down:boolean;jump:boolean};
export type EventName='jump'|'swim'|'land'|'collect'|'damage'|'checkpoint'|'victory'|'bossHit';
export type Shot={x:number;y:number;vx:number;vy:number;life:number};
export type State={
  level:Level;x:number;y:number;vx:number;vy:number;ground:boolean;age:number;coyote:number;buffer:number;prevJump:boolean;flightStarted:boolean;swimWait:number;
  deaths:number;elapsed:number;coins:Set<number>;nodes:Set<number>;checkpoint:number;touches:Map<number,number>;shifts:Map<number,number>;riding:number;shots:Shot[];fire:number;done:boolean;events:EventName[];
};
export function createState(level:Level):State {
  return {level,x:level.start.x,y:level.start.y,vx:0,vy:0,ground:false,age:0,coyote:0,buffer:0,prevJump:false,flightStarted:false,swimWait:0,deaths:0,elapsed:0,coins:new Set(),nodes:new Set(),checkpoint:-1,touches:new Map(),shifts:new Map(),riding:-1,shots:[],fire:1.8,done:false,events:[]};
}
export function nodePositions(l:Level) {
  return l.boss ? [55,38,21].map(d=>({x:l.goal.x-d,y:l.goal.y+3})) : [];
}
export function enemyX(e:Level['enemies'][number],age:number) {
  const wave=Math.sin(age*(e.behavior==='sentry'?1.5:2));
  const motion=e.behavior==='sentry'?Math.max(-1,Math.min(1,wave*1.8)):wave;
  return e.x+motion*e.range;
}
export function enemyY(e:Level['enemies'][number],age:number) {
  return e.y-(e.behavior==='hopper'?Math.max(0,Math.sin(age*3+e.x*.03))*13:0);
}
export function spikeX(s:Level['spikes'][number],age:number) {return s.x+(s.moving?Math.sin(age*2.4)*(s.range??3):0);}
function overlap(x:number,y:number,w:number,h:number, a:number,b:number,c:number,d:number) {return x<a+c&&x+w>a&&y<b+d&&y+h>b;}
function near(s:State,x:number,y:number,r=11) {return Math.abs(s.x+5-x)<r&&Math.abs(s.y+8-y)<r+3;}
// Resolve moving and triggered terrain from simulation time. Dynamic ledges
// are one-way, which avoids trapping the player against nearby walls.
export function platformAt(s:State,i:number,age=s.age):Platform {
  const p=s.level.platforms[i]!;
  if(!p.motion&&!p.shift)return p;
  let x=p.x,y=p.y;
  if(p.motion){
    const m=p.motion,offset=Math.sin(age*Math.PI*2/m.period+m.phase)*m.range;
    if(m.axis==='x')x+=offset;else y+=offset;
  }
  if(p.shift){
    const t=s.shifts.get(i),m=p.shift;
    const raw=t===undefined?0:Math.max(0,Math.min(1,(age-t-m.delay)/m.duration));
    const eased=raw*raw*(3-2*raw);
    x+=m.dx*eased;y+=m.dy*eased;
  }
  return {...p,x,y};
}
function active(s:State,p:Platform,i:number) {
  const t=s.touches.get(i);
  if(p.kind==='hidden') return Math.abs(s.x+5-(p.x+p.w/2))<58 || (t!==undefined && s.age-t<3);
  if(p.kind==='fake') return t===undefined || s.age-t<.42;
  if(p.kind==='crumble') return t===undefined || s.age-t<.85;
  return true;
}
export function platformActive(s:State,i:number) {return active(s,s.level.platforms[i]!,i);}
function respawn(s:State) {
  const p=s.checkpoint<0?s.level.start:s.level.checkpoints[s.checkpoint]!;
  s.x=p.x;s.y=p.y;s.vx=0;s.vy=0;s.ground=false;s.coyote=0;s.buffer=0;s.touches.clear();s.shifts.clear();s.riding=-1;s.flightStarted=false;s.shots=[];s.fire=1.8;s.deaths++;
  s.events.push('damage');
}
export function step(s:State,input:Input,dt=1/60) {
  if(s.done)return;
  s.age+=dt;s.elapsed+=dt;
  const l=s.level, pressed=input.jump&&!s.prevJump;s.prevJump=input.jump;
  for(let i=0;i<l.platforms.length;i++){
    const shift=l.platforms[i]!.shift;
    if(shift&&s.x+5>=shift.triggerX&&!s.shifts.has(i))s.shifts.set(i,s.age);
  }
  if(s.ground&&s.riding>=0){
    const before=platformAt(s,s.riding,s.age-dt),after=platformAt(s,s.riding);
    s.x+=after.x-before.x;s.y+=after.y-before.y;
  }
  s.buffer=pressed?.12:Math.max(0,s.buffer-dt);
  s.coyote=s.ground?.10:Math.max(0,s.coyote-dt);
  s.swimWait=Math.max(0,s.swimWait-dt);
  if(l.mode==='flight') {
    s.vx=input.left?-85:110;
    if(pressed || !s.flightStarted) {s.vy=-MOTION.flap;s.flightStarted=true;s.events.push('jump');}
    s.vy=Math.min(190,s.vy+MOTION.flightGravity*dt);
  } else {
    s.vx=((input.right?1:0)-(input.left?1:0))*MOTION.speed;
    if(l.mode==='water') {
      if((pressed||input.up||(input.jump&&s.swimWait<=0))&&s.swimWait<=0) {s.vy=-MOTION.swim;s.swimWait=.28;s.events.push('swim');}
      if(input.down) s.vy=100;
      s.vy=Math.min(125,s.vy+MOTION.waterGravity*dt);
    } else {
      if(s.buffer>0&&s.coyote>0) {s.vy=-MOTION.jump;s.ground=false;s.coyote=0;s.buffer=0;s.events.push('jump');}
      if(!input.jump&&s.vy< -110) s.vy=-110;
      s.vy=Math.min(360,s.vy+MOTION.gravity*dt);
    }
  }
  const w=BODY.w,h=BODY.h;
  s.x+=s.vx*dt;
  for(let i=0;i<l.platforms.length;i++){
    const p=platformAt(s,i);
    if(p.motion||p.shift||l.mode==='climb'||p.kind==='fake'||p.kind==='hidden'||!active(s,p,i)||!overlap(s.x,s.y,w,h,p.x,p.y,p.w,p.h))continue;
    if(s.vx>0)s.x=p.x-w;else if(s.vx<0)s.x=p.x+p.w;
    if(l.mode==='flight') {respawn(s);return;}
  }
  s.x=Math.max(0,Math.min(l.width-w,s.x));
  const wasGround=s.ground,fallSpeed=s.vy;
  const oldBottom=s.y+h;
  s.y+=s.vy*dt;s.ground=false;s.riding=-1;
  for(let i=0;i<l.platforms.length;i++){
    const p=platformAt(s,i);
    if(!active(s,p,i)||!overlap(s.x,s.y,w,h,p.x,p.y,p.w,p.h))continue;
    if((p.motion||p.shift||l.mode==='climb'||p.kind==='fake'||p.kind==='hidden')&&(s.vy<0||oldBottom>p.y+2))continue;
    if(l.mode==='flight'){respawn(s);return;}
    if(s.vy>=0) {
      s.y=p.y-h;s.ground=true;s.riding=i;
      if((p.kind==='crumble'||p.kind==='fake')&&!s.touches.has(i)) s.touches.set(i,s.age);
    } else {s.y=p.y+p.h;if(p.kind==='fake'&&!s.touches.has(i))s.touches.set(i,s.age);}
    s.vy=0;
  }
  if(!wasGround&&s.ground&&fallSpeed>100)s.events.push('land');
  if(s.y>l.height+35 || s.y< -45 || (l.mode==='flight'&&(s.y<0||s.y+h>l.height))) {respawn(s);return;}
  for(const sp of l.spikes) if(overlap(s.x+2,s.y+3,w-4,h-4,spikeX(sp,s.age)+2,sp.y+4,sp.w-4,5)) {respawn(s);return;}
  for(const e of l.enemies) if(overlap(s.x+1,s.y+2,w-2,h-3,enemyX(e,s.age),enemyY(e,s.age),11,10)) {respawn(s);return;}
  l.coins.forEach((c,i)=>{if(!s.coins.has(i)&&near(s,c.x,c.y,9)){s.coins.add(i);s.events.push('collect');}});
  l.checkpoints.forEach((c,i)=>{if(i>s.checkpoint&&near(s,c.x,c.y,15)){s.checkpoint=i;s.events.push('checkpoint');}});
  nodePositions(l).forEach((c,i)=>{if(!s.nodes.has(i)&&(l.mode==='flight'?Math.abs(s.x+5-c.x)<8&&Math.abs(s.y+8-c.y)<40:near(s,c.x,c.y,10))){s.nodes.add(i);s.events.push('bossHit');}});
  if(l.boss&&s.nodes.size<3&&Math.abs(s.x-l.goal.x)<240&&Math.abs(s.y-l.goal.y)<110) {
    s.fire-=dt;
    if(s.fire<=0){
      const x=l.goal.x-6,y=l.goal.y-35,dx=s.x+5-x,dy=s.y+8-y,d=Math.hypot(dx,dy)||1;
      const angle=Math.atan2(dy,dx);
      const offsets=l.bossStyle==='pulse'?[-.15,0,.15]:l.bossStyle==='sweep'?[Math.sin(s.age*2)*.28]:[0];
      for(const offset of offsets)s.shots.push({x,y,vx:Math.cos(angle+offset)*74,vy:Math.sin(angle+offset)*74,life:3});
      s.fire=l.bossStyle==='pulse'?2.8:2.2;
    }
  }
  for(const shot of s.shots) {
    shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;shot.life-=dt;
    if(overlap(s.x+2,s.y+2,w-4,h-4,shot.x-3,shot.y-3,6,6)) {respawn(s);return;}
  }
  s.shots=s.shots.filter(v=>v.life>0);
  if((l.mode==='flight'?Math.abs(s.x+5-l.goal.x)<15:near(s,l.goal.x,l.goal.y,15))&&(!l.boss||s.nodes.size===3)) {s.done=true;s.events.push('victory');}
}

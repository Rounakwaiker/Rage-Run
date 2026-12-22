import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLevel, WORLDS } from '../src/levels/index.ts';
import { createState, step, nodePositions, platformActive, platformAt, type Input, type State } from '../src/systems/simulation.ts';
import { freshSave, finishLevel, loadSave, writeSave, formatTime, KEY } from '../src/systems/save.ts';
const idle:Input={left:false,right:false,up:false,down:false,jump:false};
function clone(s:State):State {
  return {...s,coins:new Set(s.coins),nodes:new Set(s.nodes),touches:new Map(s.touches),shifts:new Map(s.shifts),shots:s.shots.map(v=>({...v})),events:[]};
}
const climbs=new WeakMap<State,{index:number;deaths:number}>();
function bot(s:State):Input {
  const l=s.level, center=s.x+5, bottom=s.y+16;
  if(l.mode==='flight'){
    let target=125;
    for(let i=0;i<l.platforms.length;i+=2){
      const top=l.platforms[i]!,low=l.platforms[i+1]!;
      if(top.x+top.w>=center-4){target=(top.h+low.y)/2;break;}
    }
    if(center>l.goal.x+12) return {...idle,left:true,jump:!s.prevJump&&s.y+8+Math.max(0,s.vy)*.18>125+23&&s.vy>0};
    return {...idle,jump:!s.prevJump&&s.y+8+Math.max(0,s.vy)*.18>target+23&&s.vy>0};
  }
  if(l.mode==='climb'){
    let track=climbs.get(s)??{index:0,deaths:s.deaths};
    if(track.deaths!==s.deaths) track={index:0,deaths:s.deaths};
    if(s.ground){
      const at=l.platforms.findIndex((_,i)=>{const p=platformAt(s,i);return !p.optional&&Math.abs(bottom-p.y)<2&&center>=p.x-3&&center<=p.x+p.w+3;});
      if(at>=0)track.index=at;
    }
    climbs.set(s,track);
    const next=l.platforms[track.index+1];
    if(!next||next.optional) {
      const target=nodePositions(l).find((_,i)=>!s.nodes.has(i))?.x??l.goal.x;
      return {...idle,left:center>target+2,right:center<target-2};
    }
    const resolved=platformAt(s,track.index+1);
    const target=resolved.x+resolved.w/2;
    if(track.index===0&&center<135) return {...idle,right:true};
    const canMove=bottom<=resolved.y+1;
    return {...idle,left:canMove&&center>target+2,right:canMove&&center<target-2,jump:s.ground||s.vy< -110};
  }
  if(l.mode==='water') {
    const target=center>l.goal.x-170 ? l.goal.y-8 : 90;
    return {...idle,right:true,up:s.y>target+10&&s.vy>=0,down:s.y<target-12};
  }
  if(l.boss&&center>l.goal.x-65) {
    const target=nodePositions(l).find((_,i)=>!s.nodes.has(i))?.x??l.goal.x;
    return {...idle,left:center>target+3,right:center<target-3};
  }
  if(center>l.goal.x+5) return {...idle,left:true,jump:s.vy< -110};
  if(l.boss&&center>l.goal.x-80){
    const missing=nodePositions(l).find((_,i)=>!s.nodes.has(i));
    if(missing&&center>missing.x+12) return {...idle,left:true};
    if(missing&&center<missing.x-5) return {...idle,right:true};
  }
  const p=l.platforms.find((p,i)=>platformActive(s,i)&&center>=p.x-5&&center<=p.x+p.w+4&&Math.abs(bottom-p.y)<4);
  const edge=p?p.x+p.w-center:999;
  const hazard=l.spikes.some(v=>v.x>center&&v.x-center<30&&Math.abs(v.y+9-bottom)<9)
    ||l.enemies.some(v=>v.x>center&&v.x-center<30&&Math.abs(v.y+10-bottom)<9);
  const jump=s.ground&&!s.prevJump&&(edge<40||hazard);
  if(!s.ground&&s.vy>0){
    const forward=clone(s),stop=clone(s);
    for(let i=0;i<24;i++){step(forward,{...idle,right:true});step(stop,idle);}
    if(forward.deaths>s.deaths&&stop.deaths===s.deaths) return idle;
  }
  return {...idle,right:true,jump:jump||(!s.ground&&s.vy< -110)};
}
function play(id:number,seconds=160) {
  const s=createState(makeLevel(id));
  for(let i=0;i<seconds*60&&!s.done;i++){step(s,bot(s));s.events.length=0;}
  return s;
}
// Search actual fixed-step physics for a death-free route through platforming courses.
function reachable(id:number) {
  const initial=createState(makeLevel(id));
  let beam:State[]=[initial];
  const actions:Input[]=[{...idle,right:true},{...idle,right:true,jump:true},idle,{...idle,jump:true},{...idle,left:true},{...idle,left:true,jump:true}];
  for(let frame=0;frame<1400;frame+=5){
    const candidates=new Map<string,State>();
    for(const state of beam)for(const action of actions){
      const next=clone(state);
      for(let k=0;k<5&&!next.done&&next.deaths===0;k++)step(next,action);
      if(next.done)return true;
      if(next.deaths)continue;
      const key=[Math.round(next.x/5),Math.round(next.y/5),Math.round(next.vy/45),Number(next.prevJump),next.nodes.size].join(',');
      if(!candidates.has(key))candidates.set(key,next);
    }
    const score=(v:State)=>v.x+v.nodes.size*90-Math.max(0,v.y-220)*.1;
    beam=[...candidates.values()].sort((a,b)=>score(b)-score(a)).slice(0,100);
    if(!beam.length)return false;
  }
  return false;
}
test('100 deterministic levels have valid geometry and varied modes',()=>{
  assert.equal(WORLDS.length,10);
  const modes=new Set();
  for(let id=1;id<=100;id++){
    const l=makeLevel(id);assert.deepEqual(l,makeLevel(id));assert.equal(l.id,id);assert.ok(l.platforms.length>0);
    assert.ok(l.start.x>=0&&l.goal.x<l.width&&l.goal.y<l.height);
    for(const p of l.platforms)assert.ok(p.w>0&&p.h>0&&p.x>=0&&p.x+p.w<=l.width&&p.y>=0&&p.y+p.h<=l.height);
    assert.equal(nodePositions(l).length,l.boss?3:0);modes.add(l.mode);
  }
  assert.equal(modes.size,4);assert.throws(()=>makeLevel(0));
});
test('automated player can complete every course',()=>{
  const failed=[];
  for(let id=1;id<=100;id++){const l=makeLevel(id);const ok=l.mode==='run'?reachable(id):play(id).done;if(!ok)failed.push({id});}
  assert.deepEqual(failed.map(v=>v.id),[]);
});
test('respawn, checkpoint and input modes',()=>{
  const s=createState(makeLevel(1));s.y=999;step(s,idle);assert.equal(s.deaths,1);assert.equal(s.x,s.level.start.x);
  const c=s.level.checkpoints[0]!;s.x=c.x;s.y=c.y;step(s,idle);assert.equal(s.checkpoint,0);
  s.y=999;step(s,idle);assert.equal(s.x,c.x);assert.equal(s.deaths,2);
  const f=createState(makeLevel(21));step(f,{...idle,jump:true});assert.ok(f.vy<0&&f.x>f.level.start.x);
});
test('moving ledges carry riders and triggered terrain shifts after its warning',()=>{
  const l=makeLevel(1);
  l.platforms=[
    {x:0,y:194,w:100,h:20,kind:'solid',motion:{axis:'x',range:8,period:2,phase:0}},
    {x:150,y:194,w:70,h:20,kind:'solid',shift:{triggerX:20,dx:0,dy:-12,delay:.5,duration:1}}
  ];
  l.spikes=[];l.enemies=[];
  const s=createState(l);s.x=30;s.y=178;
  step(s,idle);assert.equal(s.riding,0);
  const start=s.x,oldY=platformAt(s,1).y;
  for(let i=0;i<30;i++)step(s,idle);
  assert.ok(s.x>start+6,'Horizontal platform carries its rider');
  assert.equal(platformAt(s,1).y,oldY,'Shift waits through its warning');
  for(let i=0;i<70;i++)step(s,idle);
  assert.ok(platformAt(s,1).y<oldY-5,'Triggered floor rises');
});
test('decoy and collapsing ledges expire and respawn cleanly',()=>{
  const s=createState(makeLevel(1));
  s.level.platforms=[{x:0,y:194,w:100,h:10,kind:'fake'},{x:120,y:194,w:100,h:10,kind:'crumble'}];
  s.level.spikes=[];s.level.enemies=[];s.x=20;s.y=178;
  step(s,idle);assert.ok(platformActive(s,0));
  for(let i=0;i<30;i++)step(s,idle);
  assert.equal(platformActive(s,0),false);
  s.y=999;step(s,idle);assert.equal(s.touches.size,0);
});
test('save, progression, best times, achievements and corrupt storage',()=>{
  const data=new Map<string,string>(),store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  const s=freshSave();finishLevel(s,1,12,new Set([0,1]),20);finishLevel(s,1,15,new Set([1]),20);
  assert.equal(s.unlocked,2);assert.equal(s.best['1'],12);assert.equal(s.collected.length,2);assert.ok(s.achievements.includes('speed'));
  assert.ok(writeSave(store,s));assert.deepEqual(loadSave(store),s);
  data.set(KEY,'{bad');assert.equal(loadSave(store).unlocked,1);
  assert.equal(formatTime(65.25),'01:05.25');
  assert.equal(writeSave({setItem:()=>{throw Error()}},s),false);
});

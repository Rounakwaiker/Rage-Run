import { courseRecipe } from './recipes.ts';
export type Mode = 'run' | 'water' | 'flight' | 'climb';
export type Platform = {
  x:number; y:number; w:number; h:number; kind:'solid'|'crumble'|'fake'|'hidden';
  optional?:boolean;
  motion?:{axis:'x'|'y';range:number;period:number;phase:number};
  shift?:{triggerX:number;dx:number;dy:number;delay:number;duration:number};
};
export type Spike = { x:number; y:number; w:number; moving?:boolean; range?:number };
export type Enemy = { x:number; y:number; range:number; surprise?:boolean; behavior?:'patrol'|'hopper'|'sentry'|'ambush' };
export type Level = { id:number; name:string; world:number; mode:Mode; platforms:Platform[]; spikes:Spike[]; enemies:Enemy[]; coins:{x:number;y:number}[]; checkpoints:{x:number;y:number}[]; start:{x:number;y:number}; goal:{x:number;y:number}; width:number; height:number; boss:boolean; bossStyle:'aim'|'sweep'|'pulse'; par:number };
export const WORLDS = [
  {name:'Sunset Circuit', sub:'Copper skies & tricky rooftops', sky:0x6c47aa, top:0x312467, glow:0xffac72, far:0x8455a1, mid:0x573b80, ground:0x573d68, edge:0xffac68, accent:0xffda76, icon:'sun'},
  {name:'Tidal Vault', sub:'Submerged passages', sky:0x187b99, top:0x133c67, glow:0x65e8d1, far:0x20658b, mid:0x174b73, ground:0x254568, edge:0x50d7bd, accent:0xffdc83, icon:'wave'},
  {name:'Cloud Relay', sub:'Flight through drifting gates', sky:0x588bd1, top:0x343d89, glow:0xffd69b, far:0x7e83c0, mid:0x5865a0, ground:0x47467b, edge:0x95e5f1, accent:0xffdf84, icon:'cloud'},
  {name:'Moss Circuit', sub:'Overgrown machine trails', sky:0x609e84, top:0x23566a, glow:0xe0d889, far:0x518b78, mid:0x35685e, ground:0x39564c, edge:0x9bdb70, accent:0xffdf83, icon:'leaf'},
  {name:'Furnace Mile', sub:'Foundry towers & embers', sky:0xb05b58, top:0x5a3159, glow:0xffb56c, far:0x934856, mid:0x703b50, ground:0x573749, edge:0xff9460, accent:0xffd36b, icon:'fire'},
  {name:'Glacier Stack', sub:'Vertical ice galleries', sky:0x719dcc, top:0x344879, glow:0xa5f3eb, far:0x688bb5, mid:0x45658f, ground:0x395477, edge:0x9de8eb, accent:0xffdf9c, icon:'ice'},
  {name:'Neon Metro', sub:'Electric after-hours rails', sky:0x6543a0, top:0x251f56, glow:0xff82bc, far:0x684898, mid:0x493478, ground:0x39305e, edge:0xf184ca, accent:0x80f5e4, icon:'bolt'},
  {name:'Sand Relay', sub:'Wind-carved sky ruins', sky:0xc37c64, top:0x664477, glow:0xffdb8c, far:0xb06b65, mid:0x855563, ground:0x69465a, edge:0xf8b76b, accent:0xffe38d, icon:'sun'},
  {name:'Orbit Drift', sub:'Low-gravity looking flight lanes', sky:0x4c4e9b, top:0x222453, glow:0xa793ec, far:0x504e86, mid:0x393b72, ground:0x303559, edge:0xa6a2ff, accent:0x7af0e4, icon:'orbit'},
  {name:'Crown Engine', sub:'The final machine', sky:0x89528d, top:0x35234f, glow:0xff9f86, far:0x805083, mid:0x5d3969, ground:0x483052, edge:0xff9d81, accent:0xffdf82, icon:'crown'}
] as const;
function rng(seed:number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
export function makeLevel(id:number):Level {
  if (!Number.isInteger(id) || id < 1 || id > 100) throw new Error('Level must be 1–100');
  const world = Math.floor((id-1)/10), rank=(id-1)%10;
  const recipe=courseRecipe(world,rank);
  const mode:Mode = world===1 ? 'water' : world===2 || world===8 ? 'flight' : world===5 ? 'climb' : world===7 && rank%3===1 ? 'water' : 'run';
  const random=rng(id*7919), int=(a:number,b:number)=>Math.floor(a+random()*(b-a+1));
  const platforms:Platform[]=[], spikes:Spike[]=[], enemies:Enemy[]=[], coins:{x:number;y:number}[]=[], checkpoints:{x:number;y:number}[]=[];
  const add=(x:number,y:number,w:number,kind:Platform['kind']='solid',h=20)=>platforms.push({x,y,w,h,kind});
  const count=recipe.sections.length;
  const boss=rank===9;
  const bossStyle=(['aim','sweep','pulse'] as const)[world%3]!;
  if(mode==='flight') {
    const height=270, width=140+count*100+100;
    const start={x:35,y:125};
    for(let i=0;i<count;i++){
      const section=recipe.sections[i]!,x=140+i*100;
      const offset=section==='H'?-13:section==='D'?13:section==='S'?(i%2?12:-12):Math.round(Math.sin(i*.9+id)*8);
      const center=125+offset+int(-2,2);
      const gap=section==='X'?100-rank*.5:section==='M'?108-rank*.5:120-rank*1.5;
      add(x,0,section==='B'?22:18,'solid',center-gap/2);
      add(x,center+gap/2,section==='B'?22:18,'solid',height-center-gap/2);
      coins.push({x:x+37,y:center});
      if(i===Math.floor(count/2)) checkpoints.push({x:x+40,y:center});
    }
    return {id,name:recipe.name,world,mode,platforms,spikes,enemies,coins,checkpoints,start,goal:{x:width-45,y:125},width,height,boss,bossStyle,par:Math.ceil(width/120)+5};
  }
  if(mode==='climb'){
    const height=480+rank*12, width=480;
    add(0,height-34,150,'solid',34);
    const start={x:35,y:height-51};
    let x=105,y=height-34;
    const steps=Math.floor((height-100)/34);
    const branches:Platform[]=[];
    for(let i=1;i<=steps;i++){
      const section=recipe.sections[(i-1)%count]!;
      const side=section==='H'||section==='D'?12:section==='S'?7:0;
      x= i%2 ? 165+int(-4,4)+side : 105+int(-4,4)-side;
      y-=34; add(x,y,78, section==='C'?'crumble':'solid',12);
      if(section==='M')platforms[platforms.length-1]!.motion={axis:'x',range:5,period:2.8,phase:i*.6};
      if(section==='H'&&i>2){
        const bx=x>150?240:45;
        branches.push({x:bx,y:y-12,w:42,h:8,kind:'hidden',optional:true});
        coins.push({x:bx+20,y:y-30});
      }
      coins.push({x:x+34,y:y-20});
      if(i===Math.floor(steps/2)) checkpoints.push({x:x+15,y:y-18});
    }
    add(x,y-34,100);platforms.push(...branches); const goal={x:x+75,y:y-56};
    return {id,name:recipe.name,world,mode,platforms,spikes,enemies,coins,checkpoints,start,goal,width,height,boss,bossStyle,par:35+rank};
  }
  const ground=194, start={x:28,y:ground-18};
  add(0,ground,104);
  let right=104,lastY=ground;
  for(let i=0;i<count;i++){
    const section=recipe.sections[i]!;
    const bridge=section==='B';
    const gap=bridge?int(94,102):int(22,32+Math.min(10,world+rank));
    const x=right+gap;
    // Alternating elevations give the descent and climb a predictable rhythm.
    const change=section==='V'?18:section==='H'?-14:int(-10,10);
    const y=Math.max(158,Math.min(204,lastY+change));
    const w=int(65,78)-Math.min(8,Math.floor(rank/2));
    if(bridge){
      const bx=right+Math.floor((gap-34)/2), by=Math.round((lastY+y)/2);
      add(bx,by,34,'solid',8);
      platforms[platforms.length-1]!.motion={axis:'y',range:7,period:2.8,phase:i*.7};
    }
    const kind:Platform['kind']=section==='C'?'crumble':'solid';
    add(x,y,w,kind);
    const main=platforms[platforms.length-1]!;
    if(section==='M')main.motion={axis:i%2?'x':'y',range:9,period:2.6,phase:i*.8};
    if(section==='S')main.shift={triggerX:right-34,dx:0,dy:-12,delay:.55,duration:1.1};
    coins.push({x:x+Math.round(w/2),y:y-25});
    if(section==='X')spikes.push({x:x+w-15,y:y-9,w:12,moving:rank>2,range:3});
    if(section==='P')enemies.push({x:x+w-19,y:y-10,range:4,surprise:rank>1,
      behavior:world===3?'hopper':world===4?'sentry':world===9?'ambush':'patrol'});
    if(section==='D')add(right+Math.floor(gap/2)-10,y-24,24,'fake',8);
    if(section==='H'){
      add(x+8,y-40,40,'hidden',8);
      coins.push({x:x+24,y:y-58});
      // A high route offers extra gems and bypasses the ground hazards.
      if(i>1) {add(x+w-12,y-43,28,'hidden',8);}
    }
    if(i===Math.floor(count/2))checkpoints.push({x:x+8,y:y-18});
    right=x+w;lastY=y;
  }
  const endX=right+28; add(endX,ground,110);
  const goal={x:endX+79,y:ground-19};
  return {id,name:recipe.name,world,mode,platforms,spikes,enemies,coins,checkpoints,start,goal,width:endX+110,height:270,boss,bossStyle,par:Math.ceil((endX+79)/110)+5};
}

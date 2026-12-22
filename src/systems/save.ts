export type Save={
  version:1;unlocked:number;deaths:number;best:Record<string,number>;collected:string[];achievements:string[];
  settings:{music:boolean;effects:boolean;musicVolume:number;effectsVolume:number;reducedMotion:boolean;sponsors:boolean;touch:'auto'|'on'|'off'};
  skin:number;skins:number[];last:number;
};
export const KEY='rage-run.save.v1';
export function freshSave():Save {
  return {version:1,unlocked:1,deaths:0,best:{},collected:[],achievements:[],settings:{music:true,effects:true,musicVolume:55,effectsVolume:65,reducedMotion:false,sponsors:false,touch:'auto'},skin:0,skins:[0],last:1};
}
export function loadSave(storage:Pick<Storage,'getItem'>):Save {
  try {
    const raw=JSON.parse(storage.getItem(KEY)??'null');
    if(!raw||raw.version!==1)return freshSave();
    const d=freshSave(), validNum=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
    return {...d,unlocked:validNum(raw.unlocked)?Math.max(1,Math.min(100,Math.floor(raw.unlocked))):1,
      deaths:validNum(raw.deaths)?Math.floor(raw.deaths):0,
      best:Object.fromEntries(Object.entries(raw.best??{}).filter(([k,v])=>/^\d+$/.test(k)&&+k>=1&&+k<=100&&validNum(v)&&Number(v)>0)) as Record<string,number>,
      collected:Array.isArray(raw.collected)?[...new Set<string>(raw.collected.filter((x:unknown)=>typeof x==='string'&&/^\d+:\d+$/.test(x)))]:[],
      achievements:Array.isArray(raw.achievements)?[...new Set<string>(raw.achievements.filter((x:unknown)=>typeof x==='string'))]:[],
      settings:{music:typeof raw.settings?.music==='boolean'?raw.settings.music:true,effects:typeof raw.settings?.effects==='boolean'?raw.settings.effects:true,
        musicVolume:validNum(raw.settings?.musicVolume)?Math.min(100,raw.settings.musicVolume):validNum(raw.settings?.volume)?Math.min(100,raw.settings.volume):55,
        effectsVolume:validNum(raw.settings?.effectsVolume)?Math.min(100,raw.settings.effectsVolume):validNum(raw.settings?.volume)?Math.min(100,raw.settings.volume):65,reducedMotion:raw.settings?.reducedMotion===true,sponsors:raw.settings?.sponsors===true,
        touch:['auto','on','off'].includes(raw.settings?.touch)?raw.settings.touch:'auto'},
      skins:Array.isArray(raw.skins)?[...new Set<number>([0,...raw.skins.filter((x:unknown)=>Number.isInteger(x)&&Number(x)>=0&&Number(x)<3)])]:[0],
      skin:Number.isInteger(raw.skin)&&raw.skin>=0&&raw.skin<3?raw.skin:0,last:validNum(raw.last)?Math.max(1,Math.min(100,Math.floor(raw.last))):1};
  }catch{return freshSave();}
}
export function writeSave(storage:Pick<Storage,'setItem'>,save:Save) {try{storage.setItem(KEY,JSON.stringify(save));return true;}catch{return false;}}
export function finishLevel(save:Save,id:number,seconds:number,coins:Set<number>,par:number) {
  save.unlocked=Math.max(save.unlocked,Math.min(100,id+1));save.last=Math.min(100,id+1);
  save.best[id]=Math.min(save.best[id]??Infinity,seconds);
  for(const c of coins){const key=id+':'+c;if(!save.collected.includes(key))save.collected.push(key);}
  const earn=(a:string)=>{if(!save.achievements.includes(a))save.achievements.push(a);};
  earn('first');if(seconds<=par)earn('speed');if(id%10===0)earn('world');if(id===100)earn('all');
}
export function formatTime(t:number) {const m=Math.floor(t/60),s=Math.floor(t%60),cs=Math.floor(t*100)%100;return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;}

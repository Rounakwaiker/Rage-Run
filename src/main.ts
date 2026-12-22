import type Phaser from 'phaser';
import './style.css';
import { brandMark, icon } from './ui/icons';
import { svgArt } from './art/pixels';
import { Atlas } from './ui/atlas';
import { WORLDS, makeLevel } from './levels/index';
import { createState, type Input, type State, type EventName } from './systems/simulation';
import { loadSave, writeSave, finishLevel, formatTime, type Save } from './systems/save';
import { Synth } from './audio/synth';
import { services, PREMIUM_SKU, safeText, type CatalogItem } from './services/commerce';

type Page='home'|'worlds'|'levels'|'store'|'game';
type Modal='settings'|'pause'|'victory'|'credits'|'achievements'|null;
const app=document.querySelector<HTMLDivElement>('#app')!;
let storage:Storage;
try {storage=window.localStorage;}catch{storage={getItem:()=>null,setItem:()=>{throw Error('Unavailable');}} as unknown as Storage;}
let save:Save=loadSave(storage);
const audio=new Synth();
let page:Page='home', modal:Modal=null, world=0, state:State|null=null, game:Phaser.Game|null=null;
let compactGame=false,pendingStart=0;
let atlas:Atlas|null=null,atlasWorld=Math.floor((save.last-1)/10),atlasSelected=save.last;
let premiumItem:CatalogItem|undefined,adEligible=false,purchaseEligible=false;
if(services()){if(save.skin===2)save.skin=0;save.skins=save.skins.filter(i=>i!==2);}
let touchPointers=new Map<number,keyof Input>(), keys=new Set<string>(), lastHud=0, wasPlaying=false;
const persist=()=>writeSave(storage,save);
function syncAudio(){audio.music=save.settings.music;audio.effects=save.settings.effects;audio.musicVolume=save.settings.musicVolume/100;audio.effectsVolume=save.settings.effectsVolume/100;audio.setActive(page==='game'&&!modal);audio.setWorld(state?.level.world??0);}
syncAudio();
function header(){
  const active=page==='home'||page==='game'?'home':page==='levels'?'worlds':page;
  return `<div class="header-inner"><button class="brand" data-action="home" aria-label="Rage Run home"><span class="brand-mark">${brandMark()}</span><span>RAGE <b>RUN</b></span></button>
  <nav aria-label="Main navigation">
  ${[['home','Island'],['worlds','Worlds'],['store','Skins']].map(([id,label])=>`<button class="nav-link ${active===id?'active':''}" data-action="${id}">${label}</button>`).join('')}
  </nav><div class="header-actions"><button class="icon-btn" data-action="mute" aria-label="${save.settings.music||save.settings.effects?'Mute audio':'Enable audio'}" title="Toggle audio">${icon(save.settings.music||save.settings.effects?'sound':'mute')}</button>
  <button class="icon-btn" data-action="settings" aria-label="Settings" title="Settings">${icon('settings')}</button></div></div>`;
}
app.innerHTML='<header id="header"></header><main id="main"></main><footer id="footer"></footer><div id="overlay"></div><div id="toast" role="status" aria-live="polite"></div>';
const main=document.querySelector<HTMLElement>('#main')!, overlay=document.querySelector<HTMLElement>('#overlay')!;
function chrome(){
  document.querySelector('#header')!.innerHTML=header();
  document.querySelector('#footer')!.innerHTML=`<div class="footer-inner"><span>RAGE RUN <i>◆</i> ARCADE EDITION</span><div><button data-action="achievements">Achievements</button><button data-action="credits">Credits & licenses</button></div></div>`;
}
function completed(w:number){let n=0;for(let i=1;i<=10;i++)if(save.best[w*10+i])n++;return n;}
function worldCard(w:number){
  const t=WORLDS[w]!, n=completed(w), unlocked=save.unlocked>=w*10+1;
  return `<button class="world-card" data-action="world" data-world="${w}" aria-label="Explore ${t.name}">
  <span class="card-art">${svgArt(w)}<span class="card-index">WORLD ${String(w+1).padStart(2,'0')}</span>${!unlocked?`<span class="card-lock">${icon('lock',13)}</span>`:''}</span>
  <span class="card-body"><strong>${t.name}</strong><span class="card-meta">${unlocked?'Available':'Locked'} <i>·</i> ${n}/10 cleared</span>
  <span class="progress"><span style="width:${n*10}%"></span></span></span></button>`;
}
function stats(){return `<div class="stat-strip">
  <div><span class="stat-icon cyan">${icon('flag')}</span><span><b>${Object.keys(save.best).length}/100</b><small>Levels cleared</small></span></div>
  <div><span class="stat-icon gold">${icon('gem')}</span><span><b>${save.collected.length}</b><small>Gems collected</small></span></div>
  <div><span class="stat-icon coral">${icon('skull')}</span><span><b>${save.deaths}</b><small>Deaths</small></span></div>
  <button class="stat-more" data-action="achievements">Achievements ${icon('arrow',16)}</button></div>`;}
function home(){
  pendingStart++;
  atlas?.destroy();
  main.innerHTML=`<div id="atlas-root"></div>
    <div class="atlas-after"><span>Choose a marker to explore a level.</span><div>
      <button data-action="achievements">${icon('trophy',16)} Achievements</button>
      <button data-action="credits">${icon('flag',16)} Credits</button>
    </div></div>`;
  atlas=new Atlas(main.querySelector<HTMLElement>('#atlas-root')!,atlasWorld,atlasSelected,save);
}
async function checkServices(){
  const provider=services();if(!provider)return;
  try{
    const [eligibility,entitlements]=await Promise.all([provider.eligibility(),provider.entitlements()]);
    save.skins=save.skins.filter(i=>i!==2);
    if(entitlements.includes(PREMIUM_SKU))save.skins.push(2);
    else if(save.skin===2)save.skin=0;
    persist();
    adEligible=eligibility.contextualAdsAllowed===true;purchaseEligible=eligibility.purchasesAllowed===true;
    if(purchaseEligible) premiumItem=(await provider.catalog()).find(item=>item.sku===PREMIUM_SKU&&typeof item.priceLabel==='string');
    if(page==='store')store();if(page==='worlds')worlds();
  }catch{adEligible=false;purchaseEligible=false;premiumItem=undefined;}
}
function worlds(){
  main.innerHTML=`<section class="page-heading"><div class="kicker">WORLD MAP</div><h1>Explore worlds</h1><p>Choose a world to view its ten levels.</p></section><div class="world-grid all-worlds">${WORLDS.map((_,i)=>worldCard(i)).join('')}</div><div id="sponsor-placement"></div>`;
  const provider=services(),slot=document.querySelector<HTMLElement>('#sponsor-placement');
  if(provider&&slot&&adEligible&&save.settings.sponsors){
    slot.className='sponsor-slot';slot.innerHTML='<div class="kicker">SPONSOR</div><div class="sponsor-content"></div>';
    void provider.renderContextualAd(slot.querySelector<HTMLElement>('.sponsor-content')!,'world-map').catch(()=>slot.remove());
  }
}
function levels(){
  const t=WORLDS[world]!;
  main.innerHTML=`<button class="back-link" data-action="worlds">${icon('back',17)} World map</button>
  <section class="world-banner"><div class="banner-art">${svgArt(world)}</div><div class="banner-shade"></div><div><div class="eyebrow"><span class="diamond"></span> WORLD ${String(world+1).padStart(2,'0')}</div><h1>${t.name}</h1><p>${t.sub}</p></div></section>
  <div class="section-heading"><div><div class="kicker">LEVEL SELECT</div><h2>Choose a level</h2><p>${completed(world)} of 10 cleared</p></div></div>
  <div class="level-grid">${Array.from({length:10},(_,i)=>{
    const id=world*10+i+1,locked=id>save.unlocked,l=makeLevel(id);
    return `<button class="level-card ${locked?'locked':''}" data-action="start" data-level="${id}" ${locked?'disabled':''}><span class="level-top">LEVEL ${String(i+1).padStart(2,'0')} ${locked?icon('lock',16):save.best[id]?icon('check',16):icon('flag',16)}</span><strong>${l.name}</strong><small>${l.boss?'Boss · ':''}${save.best[id]?`Best ${formatTime(save.best[id]!)}`:locked?'Clear previous levels':'Ready to play'}</small></button>`;
  }).join('')}</div>`;
}
function store(){
  const names=['Sunset Runner','Lagoon Runner','Prism Runner'], descriptions=['Included with the game','Unlock with 20 collected gems',premiumItem&&purchaseEligible?'Premium cosmetic · '+safeText(premiumItem.priceLabel):services()?'Premium cosmetic · unavailable':'Premium cosmetic · simulated unlock'];
  main.innerHTML=`<section class="page-heading"><div class="kicker">COSMETIC SHOP</div><h1>Runner skins</h1><p>Cosmetics only. Every level is free to play.</p></section>
  <div class="skin-grid">${names.map((name,i)=>{
    const owned=save.skins.includes(i),equipped=save.skin===i;
    return `<article class="skin-card"><div class="skin-preview skin-${i}"><div class="skin-sprite">${skinArt(i)}</div></div><div class="skin-info"><div class="kicker">${i===2?'PREMIUM DEMO':'COSMETIC'}</div><h2>${name}</h2><p>${descriptions[i]}</p>
    <button class="${equipped?'secondary':'primary'}" data-action="skin" data-skin="${i}" ${equipped||i===1&&!owned&&save.collected.length<20||i===2&&!owned&&!!services()&&(!premiumItem||!purchaseEligible)?'disabled':''}>${equipped?'Equipped':owned?'Equip skin':i===1?'Unlock · 20 gems':premiumItem&&purchaseEligible?'Purchase · '+safeText(premiumItem.priceLabel):services()?'Unavailable':'Simulate unlock'}</button></div></article>`;
  }).join('')}</div><p class="note">${icon('gem',16)} ${save.collected.length} gems collected. Demo unlocks do not charge money.</p>`;
}
import { runner } from './art/pixels';
function skinArt(i:number) {
  const bits:string[]=[];
  runner({rect:(x,y,w,h,c)=>bits.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#${c.toString(16).padStart(6,'0')}"/>`),poly:()=>{}},0,0,1,1,i);
  return `<svg viewBox="0 0 14 15" shape-rendering="crispEdges">${bits.join('')}</svg>`;
}
function gamePage(){
  main.innerHTML=`<section class="game-layout"><div class="game-toolbar"><button class="back-link" data-action="levels" data-world="${state!.level.world}">${icon('back',17)} Levels</button>
  <div class="game-title"><span class="kicker">WORLD ${String(state!.level.world+1).padStart(2,'0')}</span><strong>${state!.level.name} · ${String((state!.level.id-1)%10+1).padStart(2,'0')}</strong></div>
  <div class="game-buttons"><button class="icon-btn" data-action="restart" aria-label="Restart level" title="Restart (R)">${icon('restart')}</button><button class="icon-btn" data-action="pause" aria-label="Pause" title="Pause (Esc)">${icon('pause')}</button></div></div>
  <div class="game-frame ${compactGame?'compact-game':''}"><div id="game-host"></div><div class="hud"><span>${icon('clock',15)} <b id="timer">00:00.00</b></span><span>${icon('skull',15)} <b id="deaths">0</b></span><span>${icon('gem',15)} <b id="coins">0</b></span><span id="boss-hud"></span></div></div>
  <div class="touch-controls ${save.settings.touch==='on'?'force':save.settings.touch==='off'?'off':''}" aria-label="Touch controls">
    <div><button data-touch="left" aria-label="Move left">◀</button><button data-touch="right" aria-label="Move right">▶</button></div>
    <div><button data-touch="up" aria-label="Swim up">▲</button><button class="jump-touch" data-touch="jump" aria-label="Jump or flap">JUMP</button><button data-touch="down" aria-label="Swim down">▼</button></div>
  </div>
  <div class="game-help"><span><kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd> Move</span><span><kbd>Space</kbd> / <kbd>W</kbd> Jump</span><span><kbd>Esc</kbd> Pause</span><span>Best <b>${save.best[state!.level.id]?formatTime(save.best[state!.level.id]!):'—'}</b></span></div>
  <p class="game-hint">${hint(state!.level.mode)} ${state!.level.boss?'Collect the three boss cores to open the exit.':''}</p></section>`;
}
function hint(mode:string){
  return ({run:'Watch for cracked floors, moving lifts and teal-marked shifting platforms.',water:'Hold jump or up to swim. Use down to dive.',flight:'Tap jump to flap through the gates.',climb:'Jump between ledges and climb to the exit.'} as Record<string,string>)[mode]??'';
}
function destroyGame(){if(game){game.destroy(true);game=null;}state=null;keys.clear();touchPointers.clear();}
function go(p:Page,w?:number){
  pendingStart++;
  atlas?.destroy();atlas=null;
  if(p!=='game')destroyGame();
  page=p;modal=null;overlay.innerHTML='';if(w!==undefined)world=w;
  chrome();syncAudio();
  if(p==='home')home();else if(p==='worlds')worlds();else if(p==='levels')levels();else if(p==='store')store();
  window.scrollTo(0,0);
}
async function start(id:number){
  if(id<1||id>save.unlocked||id>100)return;
  const request=++pendingStart;
  const playButton=document.querySelector<HTMLButtonElement>('.atlas-play');
  const playLabel=playButton?.innerHTML;
  if(playButton){playButton.disabled=true;playButton.textContent='Loading game…';}
  let scene:typeof import('./scenes/GameScene');
  try{scene=await import('./scenes/GameScene');}
  catch{if(playButton){playButton.disabled=false;playButton.innerHTML=playLabel??'Play level';}toast('Game could not load. Please try again.');return;}
  if(request!==pendingStart)return;
  const {Phaser,GameScene}=scene;
  atlas?.destroy();atlas=null;
  destroyGame();state=createState(makeLevel(id));world=state.level.world;page='game';modal=null;overlay.innerHTML='';
  compactGame=window.matchMedia('(pointer: coarse)').matches&&window.innerWidth<=560;
  save.last=id;atlasWorld=state.level.world;atlasSelected=id;persist();chrome();gamePage();syncAudio();window.scrollTo(0,0);
  const current=state;
  game=new Phaser.Game({type:Phaser.CANVAS,parent:'game-host',width:compactGame?320:480,height:compactGame?240:270,backgroundColor:'#211d43',pixelArt:true,roundPixels:true,
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},audio:{noAudio:true},
    scene:[new GameScene(current,getInput,()=>page==='game'&&!modal,handleEvents,()=>save.skin)]});
}
function getInput():Input {
  const t=new Set(touchPointers.values());
  return {left:keys.has('ArrowLeft')||keys.has('KeyA')||t.has('left'),right:keys.has('ArrowRight')||keys.has('KeyD')||t.has('right'),
    up:keys.has('ArrowUp')||keys.has('KeyW')||t.has('up'),down:keys.has('ArrowDown')||keys.has('KeyS')||t.has('down'),
    jump:keys.has('Space')||keys.has('ArrowUp')||keys.has('KeyW')||t.has('jump')||t.has('up')};
}
function handleEvents(events:EventName[]){
  if(!state)return;
  for(const e of events){
    audio.play(e);
    if(e==='damage'){save.deaths++;if(save.deaths>=10&&!save.achievements.includes('falls'))save.achievements.push('falls');persist();}
    if(e==='checkpoint')toast('Checkpoint reached');
    if(e==='victory'){
      finishLevel(save,state.level.id,state.elapsed,state.coins,state.level.par);persist();openModal('victory');
    }
  }
}
function hud(){
  if(page!=='game'||!state)return;
  const set=(id:string,v:string)=>{const el=document.getElementById(id);if(el)el.textContent=v;};
  set('timer',formatTime(state.elapsed));set('deaths',String(state.deaths));set('coins',String(state.coins.size));
  set('boss-hud',state.level.boss?`CORES ${state.nodes.size}/3`:'');
}
setInterval(hud,100);
let toastTimer:ReturnType<typeof setTimeout>;
function toast(message:string){
  const el=document.querySelector<HTMLElement>('#toast')!;el.textContent=message;el.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1800);
}
function settingsContent(){
  const s=save.settings;
  const toggle=(key:'music'|'effects'|'reducedMotion'|'sponsors',label:string)=>`<label class="setting-row"><span>${label}</span><input type="checkbox" data-setting="${key}" ${s[key]?'checked':''}></label>`;
  return `${toggle('music','Chiptune music')}${toggle('effects','Sound effects')}
    ${(['musicVolume','effectsVolume'] as const).map((key)=>`<label class="setting-row"><span>${key==='musicVolume'?'Music volume':'Effects volume'} <b id="${key}-value">${s[key]}%</b></span><input type="range" min="0" max="100" value="${s[key]}" data-setting="${key}"></label>`).join('')}
    ${toggle('reducedMotion','Reduce interface motion')}
    ${adEligible?toggle('sponsors','Show contextual sponsors'):''}
    <label class="setting-row"><span>Touch controls</span><select data-setting="touch">${['auto','on','off'].map(v=>`<option value="${v}" ${s.touch===v?'selected':''}>${v[0]!.toUpperCase()+v.slice(1)}</option>`).join('')}</select></label>
    <p class="modal-note">Keyboard: A/D or arrows to move, W/Space to jump, S to dive. Esc pauses, R restarts, M toggles audio.</p>`;
}
const achievementNames:Record<string,string>={first:'First finish',speed:'Beat a par time',world:'World champion',all:'Final circuit',falls:'Ten falls'};
function openModal(m:Modal){
  if(!m)return;
  if(m==='pause'&&page!=='game')return;
  if(m==='settings')wasPlaying=page==='game'&&!modal;
  modal=m;keys.clear();touchPointers.clear();syncAudio();
  let title='',body='',actions='';
  if(m==='settings'){title='Settings';body=settingsContent();actions='<button class="primary" data-action="close">Done</button>';}
  if(m==='pause'){title='Run paused';body='<p>Your timer is paused.</p>';actions='<button class="primary" data-action="close">Resume</button><button class="secondary" data-action="restart">Restart</button><button class="secondary" data-action="exit-levels">Level select</button>';}
  if(m==='victory'&&state){
    title=state.level.id===100?'Circuit complete':'Level complete';
    body=`<div class="victory-stats"><span>Time <b>${formatTime(state.elapsed)}</b></span><span>Best <b>${formatTime(save.best[state.level.id]!)}</b></span><span>Gems <b>${state.coins.size}</b></span><span>Deaths <b>${state.deaths}</b></span></div>
    <p>${state.elapsed<=state.level.par?'Speed challenge cleared!':`Speed challenge · ${state.level.par}s target`}</p>`;
    actions=`${state.level.id<100?`<button class="primary" data-action="start" data-level="${state.level.id+1}">Next level ${icon('arrow',17)}</button>`:''}<button class="secondary" data-action="restart">Replay</button><button class="secondary" data-action="exit-levels">Level select</button>`;
  }
  if(m==='credits'){title='Credits & licenses';body='<p>Rage Run is an original arcade platformer. Pixel artwork, level layouts and synthesized music and effects are generated by the project source.</p><p>Phaser is distributed under the MIT license. See the project licenses and README for details.</p>';actions='<button class="primary" data-action="close">Done</button>';}
  if(m==='achievements'){title='Achievements';body=`<div class="achievement-list">${Object.entries(achievementNames).map(([id,label])=>`<div><span>${icon('trophy',18)} ${label}</span><b>${save.achievements.includes(id)?'Earned':'Locked'}</b></div>`).join('')}</div>`;actions='<button class="primary" data-action="close">Done</button>';}
  overlay.innerHTML=`<div class="overlay-back"><section class="modal" role="dialog" aria-modal="true" aria-label="${title}"><div class="modal-head"><div class="kicker">RAGE RUN</div><h2>${title}</h2></div>${body}<div class="modal-actions">${actions}</div></section></div>`;
  overlay.querySelector<HTMLButtonElement>('button')?.focus();
}
function closeModal(){
  if(modal==='victory'){go('levels',state?.level.world??world);return;}
  if(modal==='settings'&&page==='game'&&!wasPlaying){openModal('pause');return;}
  modal=null;overlay.innerHTML='';syncAudio();
}
function toggleMute(){
  const enabled=save.settings.music||save.settings.effects;save.settings.music=!enabled;save.settings.effects=!enabled;persist();syncAudio();chrome();toast(enabled?'Audio muted':'Audio enabled');
}
document.addEventListener('click',e=>{
  const b=(e.target as Element).closest<HTMLButtonElement>('[data-action]');if(!b||b.disabled)return;
  audio.unlock();
  const a=b.dataset.action;
  if(a==='atlas-select'){pendingStart++;atlasSelected=Number(b.dataset.level);atlas?.update(atlasSelected);}
  else if(a==='home')go('home');else if(a==='worlds')go('worlds');else if(a==='store')go('store');
  else if(a==='world'||a==='levels')go('levels',Number(b.dataset.world??world));
  else if(a==='start')start(Number(b.dataset.level));
  else if(a==='restart'&&state)start(state.level.id);
  else if(a==='exit-levels'){if(state&&!state.done)audio.play('gameover');go('levels',state?.level.world??world);}
  else if(a==='mute')toggleMute();
  else if(a==='pause')openModal('pause');
  else if(a==='settings'||a==='credits'||a==='achievements')openModal(a);
  else if(a==='close')closeModal();
  else if(a==='skin'){
    const i=Number(b.dataset.skin);
    if(![0,1,2].includes(i))return;
    if(i===2&&!save.skins.includes(i)&&services()&&(!premiumItem||!purchaseEligible))return;
    if(i===2&&!save.skins.includes(i)&&premiumItem&&purchaseEligible&&services()){
      b.disabled=true;
      void services()!.purchase(PREMIUM_SKU).then(confirmed=>{
        if(!confirmed){toast('Purchase not completed');return;}
        if(!save.skins.includes(2))save.skins.push(2);
        save.skin=2;persist();if(page==='store')store();toast('Skin equipped');
      }).catch(()=>toast('Purchase unavailable')).finally(()=>{b.disabled=false;});
      return;
    }
    if(!save.skins.includes(i)){
      if(i===1&&save.collected.length<20)return;
      save.skins.push(i);
    }
    save.skin=i;persist();store();toast('Skin equipped');
  }
});
document.addEventListener('change',e=>{
  const el=e.target as HTMLSelectElement;
  if(el.id==='atlas-world'){
    atlasWorld=Number(el.value);atlasSelected=atlasWorld*10+1;home();
    document.querySelector<HTMLSelectElement>('#atlas-world')?.focus();
  }
});
document.addEventListener('input',e=>{
  const el=e.target as HTMLInputElement|HTMLSelectElement,key=el.dataset.setting;if(!key)return;
  if(key==='music'||key==='effects'||key==='reducedMotion'||key==='sponsors')save.settings[key]=(el as HTMLInputElement).checked;
  if(key==='musicVolume'||key==='effectsVolume'){save.settings[key]=Number(el.value);const v=document.getElementById(key+'-value');if(v)v.textContent=el.value+'%';}
  if(key==='touch'){save.settings.touch=el.value as Save['settings']['touch'];document.querySelector('.touch-controls')?.setAttribute('class','touch-controls '+(el.value==='auto'?'':el.value==='on'?'force':'off'));}
  persist();syncAudio();document.body.classList.toggle('reduced-motion',save.settings.reducedMotion);
});
document.addEventListener('keydown',e=>{
  if(e.code==='Escape'||e.code==='KeyP'){
    if(e.repeat)return;
    if(modal){closeModal();e.preventDefault();}else if(page==='game'){openModal('pause');e.preventDefault();}return;
  }
  if(e.code==='KeyM'&&!e.repeat&&!modal){audio.unlock();toggleMute();return;}
  if(page!=='game'||modal)return;
  if(e.code==='KeyR'&&!e.repeat&&state){start(state.level.id);e.preventDefault();return;}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
    e.preventDefault();keys.add(e.code);audio.unlock();
  }
});
document.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerdown',e=>{
  audio.unlock();const b=(e.target as Element).closest<HTMLElement>('[data-touch]');
  if(!b||page!=='game'||modal)return;
  e.preventDefault();touchPointers.set(e.pointerId,b.dataset.touch as keyof Input);b.setPointerCapture(e.pointerId);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>touchPointers.delete((e as PointerEvent).pointerId));
window.addEventListener('blur',()=>{keys.clear();touchPointers.clear();if(page==='game'&&!modal)openModal('pause');});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&page==='game'&&!modal)openModal('pause');});
document.body.classList.toggle('reduced-motion',save.settings.reducedMotion);
go('home');

// Read-only inspection for local browser tests. Removed from production builds.
if(import.meta.env.DEV&&new URLSearchParams(location.search).has('test')){
  Object.assign(window,{__rageTest:{snapshot:()=>state?structuredClone(state):null}});
}
void checkServices();

import { IslandArt, MAP_W, MAP_H, STOPS } from '../art/island';
import { pixelWord } from '../art/pixels';
import { makeLevel, WORLDS } from '../levels/index';
import { formatTime, type Save } from '../systems/save';
import { icon } from './icons';

export class Atlas {
  private art:IslandArt;
  private frameId=0;
  private observer:ResizeObserver;
  private lastFrame=0;
  private root:HTMLElement;
  private selected:number;
  constructor(root:HTMLElement,private world:number,selected:number,private save:Save){
    this.root=root;this.selected=selected;
    root.innerHTML=`<section class="atlas-shell" aria-label="Island level atlas">
      <div class="atlas-heading">
        <div class="atlas-title"><div class="atlas-wordmark" role="img" aria-label="Rage Run"><span>${pixelWord('RAGE')}</span><span>${pixelWord('RUN')}</span></div>
          <div class="atlas-title-caption">ISLAND ATLAS</div></div>
        <label class="atlas-world-select"><span>WORLD ${String(world+1).padStart(2,'0')} / 10</span>
          <select id="atlas-world" aria-label="Select world">${WORLDS.map((w,i)=>`<option value="${i}" ${i===world?'selected':''}>${w.name}</option>`).join('')}</select>
        </label>
      </div>
      <div class="atlas-layout">
        <div class="island-map">
          <canvas width="${MAP_W}" height="${MAP_H}" aria-hidden="true"></canvas>
          <div class="map-markers" aria-label="Level markers">${STOPS.map(([x,y],i)=>{
            const id=world*10+i+1,done=!!save.best[id],locked=id>save.unlocked;
            const status=done?'complete':locked?'locked':'available';
            const level=makeLevel(id);
            return `<button class="atlas-marker ${status} ${id===selected?'selected':''}" data-action="atlas-select" data-level="${id}"
              style="left:${x/MAP_W*100}%;top:${y/MAP_H*100}%"
              aria-label="Level ${i+1}, ${level.name}, ${done?'completed':locked?'locked':'unlocked'}" aria-pressed="${id===selected}">
              <svg viewBox="0 0 30 34" shape-rendering="crispEdges" aria-hidden="true">
                <path class="marker-shadow" d="M3 13h3V8h4V5h10v3h4v5h3v18H3z"/>
                <path class="marker-frame" d="M4 12h3V8h4V5h8v3h4v4h3v18H4z"/>
                <path class="marker-door" d="M8 15h3v-4h8v4h3v13H8z"/>
                <path class="marker-highlight" d="M8 11h3V8h8v2h-7v3H8z"/>
                <path class="marker-step" d="M2 29h26v3H2z"/>
              </svg><span>${String(i+1).padStart(2,'0')}</span>
            </button>`;
          }).join('')}</div>
        </div>
        <svg class="atlas-connector" aria-hidden="true"><path class="connector-shadow"/><path class="connector-line"/><circle r="3"/></svg>
        <aside class="atlas-panel" aria-live="polite"></aside>
      </div>
      <div class="atlas-bottom"><div class="atlas-legend"><span><i class="legend-available"></i> Unlocked</span><span><i class="legend-complete"></i> Completed</span><span><i class="legend-locked"></i> Locked</span></div>
      <div class="atlas-totals"><div class="atlas-total">${icon('skull',16)} <b>${save.deaths}</b> deaths</div>
      <div class="atlas-total">${icon('flag',16)} <b>${Object.keys(save.best).length}</b> / 100 cleared</div></div></div>
    </section>`;
    this.art=new IslandArt(root.querySelector('canvas')!,world,Math.max(0,Math.min(10,save.unlocked-world*10)));
    this.observer=new ResizeObserver(()=>this.connect());
    this.observer.observe(root.querySelector('.atlas-layout')!);
    this.observer.observe(root.querySelector('.atlas-panel')!);
    this.update(selected);
    this.frame(0);
  }
  update(id:number){
    if(id<this.world*10+1||id>this.world*10+10)return;
    this.selected=id;
    this.root.querySelectorAll<HTMLButtonElement>('.atlas-marker').forEach(b=>{
      const selected=Number(b.dataset.level)===id;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));
    });
    const level=makeLevel(id),rank=(id-1)%10+1,locked=id>this.save.unlocked,done=!!this.save.best[id];
    const gems=this.save.collected.filter(k=>k.startsWith(id+':')).length;
    const difficulty=rank<=3?'Intro':rank<=6?'Tricky':rank<=8?'Hard':'Expert';
    const panel=this.root.querySelector<HTMLElement>('.atlas-panel')!;
    panel.innerHTML=`<div class="panel-top"><span>LEVEL ${String(rank).padStart(2,'0')}</span><span class="panel-status ${locked?'is-locked':done?'is-complete':''}">${icon(locked?'lock':done?'check':'flag',13)} ${locked?'Locked':done?'Cleared':'Unlocked'}</span></div>
      <h2>${level.name}</h2><p class="panel-world">${WORLDS[this.world]!.name}</p>
      <div class="panel-divider"></div>
      <div class="difficulty-block"><div class="difficulty-row"><span>Difficulty</span><b>${difficulty}</b></div>
      <div class="difficulty-meter" aria-label="Difficulty: ${difficulty}">${Array.from({length:5},(_,i)=>`<i class="${i<Math.ceil(rank/2)?'filled':''}"></i>`).join('')}</div></div>
      <div class="panel-stat"><span>${icon('clock',16)} Best time</span><b>${done?formatTime(this.save.best[id]!):'—'}</b></div>
      <div class="panel-stat"><span>${icon('gem',16)} Collectibles</span><b>${gems} / ${level.coins.length}</b></div>
      <button class="atlas-play" data-action="start" data-level="${id}" ${locked?'disabled':''}>${icon(locked?'lock':'play',19)} ${locked?'Level locked':'Play level'}</button>
      ${locked?`<p class="panel-help">Clear level ${rank===1?10:rank-1} in ${rank===1?'the previous world':'this world'} to unlock.</p>`:`<p class="panel-help">${level.boss?'Boss encounter':({run:'Platform run',water:'Underwater course',flight:'Flight course',climb:'Vertical climb'}[level.mode])}</p>`}`;
    this.connect();
  }
  private connect(){
    const layout=this.root.querySelector<HTMLElement>('.atlas-layout'),panel=this.root.querySelector<HTMLElement>('.atlas-panel');
    const marker=this.root.querySelector<HTMLElement>('.atlas-marker.selected'),svg=this.root.querySelector<SVGSVGElement>('.atlas-connector');
    if(!layout||!panel||!marker||!svg)return;
    const a=layout.getBoundingClientRect(),m=marker.getBoundingClientRect(),p=panel.getBoundingClientRect();
    if(!a.width||!a.height)return;
    const x=m.left+m.width/2-a.left,y=m.top+m.height*.42-a.top;
    const stacked=p.top>=a.top+this.root.querySelector('.island-map')!.getBoundingClientRect().height-2;
    const ex=stacked?p.left+p.width*.5-a.left:p.left-a.left;
    const ey=stacked?p.top-a.top:p.top+52-a.top;
    const d=stacked?`M ${x} ${y} C ${x} ${y+35}, ${ex} ${ey-25}, ${ex} ${ey}`:
      `M ${x} ${y} C ${x+45} ${y}, ${ex-40} ${ey}, ${ex} ${ey}`;
    svg.setAttribute('viewBox',`0 0 ${a.width} ${a.height}`);
    svg.querySelectorAll('path').forEach(path=>path.setAttribute('d',d));
    const dot=svg.querySelector('circle')!;dot.setAttribute('cx',String(ex));dot.setAttribute('cy',String(ey));
  }
  private frame=(time:number)=>{
    if(time-this.lastFrame>=33||time===0){
      this.art.frame(time,!document.hidden&&!this.save.settings.reducedMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.lastFrame=time;
    }
    this.frameId=requestAnimationFrame(this.frame);
  };
  destroy(){cancelAnimationFrame(this.frameId);this.observer.disconnect();}
}

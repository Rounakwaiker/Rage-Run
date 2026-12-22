export type Sound='jump'|'swim'|'land'|'collect'|'damage'|'checkpoint'|'victory'|'bossHit'|'gameover';
type Voice={release:()=>void};
export class Synth {
  private ctx?:AudioContext;
  private timer?:ReturnType<typeof setInterval>;
  private next=0;private beat=0;private world=0;private active=false;
  private jumpVoice?:Voice;
  private lastJump=-1;
  music=true;effects=true;musicVolume=.55;effectsVolume=.65;
  unlock(){
    try {
      if(!this.ctx)this.ctx=new AudioContext();
      if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});
      if(!this.timer)this.timer=setInterval(()=>this.schedule(),80);
    }catch{/* Audio is optional on unsupported browsers. */}
  }
  setWorld(w:number){if(w!==this.world){this.world=w;this.beat=0;}}
  setActive(v:boolean){this.active=v;}
  private tone(freq:number,t:number,d:number,type:OscillatorType,vol:number,end?:number,channel:'music'|'effects'='effects'):Voice|undefined{
    const c=this.ctx,level=channel==='music'?this.musicVolume:this.effectsVolume;
    if(!c||c.state!=='running'||level<=0)return;
    const o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(freq,t);
    if(end)o.frequency.exponentialRampToValueAtTime(end,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol*level),t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.01);
    o.onended=()=>{o.disconnect();g.disconnect();};
    return {release:()=>{
      const now=c.currentTime;
      try{g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(.0001,now,.003);o.stop(now+.015);}catch{/* Voice has ended. */}
    }};
  }
  private schedule(){
    const c=this.ctx;if(!c)return;
    if(!this.active||!this.music||c.state!=='running'){this.next=0;return;}
    if(this.next<c.currentTime)this.next=c.currentTime+.025;
    const roots=[60,57,62,55,60,58,61,56,59,62];
    const melody=[0,4,7,9,7,4,2,4, 0,7,9,12,9,7,4,2, 5,9,12,14,12,9,7,5, 4,7,11,14,11,7,4,2];
    const hz=(m:number)=>440*Math.pow(2,(m-69)/12);
    const note=(f:number,t:number,d:number,type:OscillatorType,v:number,end?:number)=>this.tone(f,t,d,type,v,end,'music');
    while(this.next<c.currentTime+.22){
      const b=this.beat%32,root=roots[this.world%10]!;
      note(hz(root+melody[b]!),this.next,.14,'square',.035);
      if(b%2===0)note(hz(root-24+[0,0,5,7][Math.floor(b/8)]!),this.next,.23,'triangle',.09);
      if(b%4===2)note(180,this.next,.045,'triangle',.035,65);
      this.next+=60/(132+this.world*2)/2;this.beat++;
    }
  }
  play(s:Sound){
    const c=this.ctx;if(!c||!this.effects)return;
    const t=c.currentTime+.006;
    if(s==='jump'){
      // One short rising glide per accepted jump. A new jump replaces its tail.
      if(t-this.lastJump<.075)return;
      this.jumpVoice?.release();this.lastJump=t;
      this.jumpVoice=this.tone(340,t,.12,'square',.065,690);
      return;
    }
    if(s==='land'){this.tone(155,t,.065,'triangle',.095,74);return;}
    if(s==='swim'){this.tone(310,t,.09,'triangle',.055,490);return;}
    const seq:Record<Exclude<Sound,'jump'|'land'|'swim'>,number[]>={
      collect:[740,988],damage:[220,110,75],checkpoint:[440,660,880],
      victory:[523,659,784,1047],bossHit:[280,560,840],gameover:[330,220,110]
    };
    seq[s].forEach((f,i)=>this.tone(f,t+i*.065,.14,s==='damage'?'triangle':'square',.095));
  }
}

import Phaser from 'phaser';
export { Phaser };
import { backdrop, bossSprite, gem, runnerPose, tile, shade, hex, type Painter } from '../art/pixels';
import { WORLDS } from '../levels/index';
import { BODY, enemyX, enemyY, nodePositions, platformActive, platformAt, spikeX, step, type Input, type State, type EventName } from '../systems/simulation';
function painter(g:Phaser.GameObjects.Graphics):Painter {
  return {
    rect:(x,y,w,h,c)=>{if(w>0&&h>0){g.fillStyle(c);g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}},
    poly:(pts,c)=>{g.fillStyle(c);const points=[];for(let i=0;i<pts.length;i+=2)points.push(new Phaser.Geom.Point(Math.round(pts[i]!),Math.round(pts[i+1]!)));g.fillPoints(points,true);}
  };
}
export class GameScene extends Phaser.Scene {
  private backdropTexture!:Phaser.Textures.CanvasTexture;private fg!:Phaser.GameObjects.Graphics;
  private facing=1;private lastLand=-10;
  private particles:{x:number;y:number;vx:number;vy:number;life:number;color:number;size:number}[]=[];
  private accumulator=0;private lastBg='';private state:State;
  private controls:()=>Input;private running:()=>boolean;private notify:(events:EventName[])=>void;private skin:()=>number;
  constructor(state:State,controls:()=>Input,running:()=>boolean,notify:(events:EventName[])=>void,skin:()=>number){
    super('run');this.state=state;this.controls=controls;this.running=running;this.notify=notify;this.skin=skin;
  }
  create(){
    this.backdropTexture=this.textures.createCanvas('scene-backdrop',this.scale.width,this.scale.height)!;
    this.add.image(0,0,'scene-backdrop').setOrigin(0);
    this.fg=this.add.graphics();this.drawWorld();
  }
  update(_time:number,delta:number){
    if(!this.fg)return;
    if(this.running()&&!this.state.done){
      this.accumulator+=Math.min(delta,100)/1000;
      while(this.accumulator>=1/60&&!this.state.done){
        const beforeX=this.state.x,beforeY=this.state.y;
        step(this.state,this.controls());this.accumulator-=1/60;
        if(this.state.vx!==0)this.facing=Math.sign(this.state.vx);
        for(const v of this.particles){v.x+=v.vx/60;v.y+=v.vy/60;v.vy+=190/60;v.life-=1/60;}
        this.particles=this.particles.filter(v=>v.life>0);
        if(this.state.events.length){
          const events=this.state.events.splice(0);
          if(events.includes('land')){
            this.lastLand=this.state.age;
            for(let i=0;i<6;i++)this.particles.push({x:this.state.x+5,y:this.state.y+16,vx:(i-2.5)*17,vy:-18-(i%3)*12,life:.19+(i%3)*.035,color:0xffd58a,size:2});
          }
          if(events.includes('damage')){
            for(let i=0;i<14;i++)this.particles.push({x:beforeX+5,y:beforeY+8,vx:Math.cos(i*2.4)*42,vy:-35+Math.sin(i*2.4)*42,life:.3+(i%4)*.035,color:i%2?0xffcb67:0x70e8dc,size:i%3===0?3:2});
          }
          this.notify(events);
        }
      }
    } else this.accumulator=0;
    this.drawWorld();
  }
  private drawWorld(){
    const s=this.state,l=s.level,t=WORLDS[l.world]!;
    const viewW=this.scale.width,viewH=this.scale.height;
    const cx=Math.round(Math.max(0,Math.min(l.width-viewW,s.x-viewW*.28)));
    const cy=Math.round(Math.max(0,Math.min(l.height-viewH,s.y-viewH*.54)));
    const key=l.world+':'+Math.floor(cx/12)+':'+Math.floor(cy/12);
    if(key!==this.lastBg){
      const ctx=this.backdropTexture.context;
      const paint:Painter={
        rect:(x,y,w,h,c)=>{ctx.fillStyle=hex(c);ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));},
        poly:(points,c)=>{ctx.fillStyle=hex(c);ctx.beginPath();ctx.moveTo(points[0]!,points[1]!);
          for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i]!,points[i+1]!);
          ctx.closePath();ctx.fill();}
      };
      backdrop(paint,l.world,viewW,viewH,Math.floor(cx/12)*12+Math.floor(cy/12)*3);
      this.backdropTexture.refresh();this.lastBg=key;
    }
    this.fg.clear();const p=painter(this.fg);
    const rect=(x:number,y:number,w:number,h:number,c:number)=>p.rect(x-cx,y-cy,w,h,c);
    const poly=(pts:number[],c:number)=>p.poly(pts.map((v,i)=>v-(i%2===0?cx:cy)),c);
    const world:Painter={rect,poly};
    for(let i=0;i<l.platforms.length;i++){
      const b=platformAt(s,i);
      if(b.x+b.w<cx-20||b.x>cx+viewW+20)continue;
      if(!platformActive(s,i)) {
        if(b.kind==='hidden') for(let x=b.x;x<b.x+b.w;x+=7)rect(x,b.y,3,1,0x9384ae);
        continue;
      }
      tile(world,b.x,b.y,b.w,b.h,l.world,b.kind);
      if(b.shift){
        const tx=b.shift.triggerX;
        const floor=l.platforms.find(v=>tx>=v.x&&tx<v.x+v.w);
        if(floor)rect(tx,floor.y-2,3,2,0xffcf67);
      }
      if(b.motion||b.shift){
        for(let x=b.x+3;x<b.x+b.w-2;x+=8)rect(x,b.y+4,4,2,0x71e4d2);
        if(b.shift){
          const started=s.shifts.get(i);
          if(started!==undefined&&s.age-started<b.shift.delay)rect(b.x,b.y,b.w,2,0xff706c);
        }
      }
      if(b.kind==='fake') {for(let x=b.x+3;x<b.x+b.w-2;x+=7)rect(x,b.y+4,3,2,0xff8277);}
      if((b.kind==='crumble'||b.kind==='fake')&&s.touches.has(i))rect(b.x,b.y,b.w,1,0xff655c);
    }
    for(const sp of l.spikes){
      const x=spikeX(sp,s.age);
      for(let xx=x;xx<x+sp.w;xx+=6)poly([xx,sp.y+9,xx+3,sp.y,xx+6,sp.y+9],0xff706c);
      rect(x,sp.y+8,sp.w,2,0xa43b59);
    }
    for(const e of l.enemies){
      const x=enemyX(e,s.age),distance=Math.abs(s.x+5-x);
      if(e.surprise&&distance>90)continue;
      if(e.surprise&&distance>70){rect(e.x,e.y-6,2,4,0xffcf67);continue;}
      const rise=e.surprise?Math.round(Math.max(0,Math.min(1,(distance-52)/38))*10):0;
      const y=enemyY(e,s.age)+rise;
      rect(x,y+3,11,7,0x30264d);rect(x+1,y+2,9,6,0xff785f);
      if(e.behavior==='hopper'){rect(x+2,y-1,2,4,0xffcf67);rect(x+7,y-1,2,4,0xffcf67);}
      if(e.behavior==='sentry'){rect(x+5,y-3,1,5,0x30264d);rect(x+4,y-4,3,2,0x71e4d2);}
      rect(x+2,y+3,2,2,0xffe7a8);rect(x+7,y+3,2,2,0xffe7a8);
      rect(x+1,y+9,3,2,0x30264d);rect(x+7,y+9,3,2,0x30264d);
    }
    l.coins.forEach((c,i)=>{if(!s.coins.has(i))gem(world,c.x-4,c.y-4+Math.round(Math.sin(s.age*4+i)*2));});
    l.checkpoints.forEach((c,i)=>{
      rect(c.x-3,c.y-17,2,24,0x30264d);
      poly([c.x-1,c.y-17,c.x+10,c.y-13,c.x-1,c.y-9],i<=s.checkpoint?0x66ead3:0xffc66d);
    });
    const goal=l.goal;
    if(l.mode==='flight'){
      for(let y=0;y<l.height;y+=12)rect(goal.x,y,2,5,0xffcf67);
      if(l.boss)nodePositions(l).forEach(n=>{for(let y=n.y-35;y<n.y+35;y+=8)rect(n.x-1,y,2,3,0x64bdb5);});
    }
    rect(goal.x-3,goal.y-15,3,25,0x292441);
    poly([goal.x,goal.y-15,goal.x+12,goal.y-11,goal.x,goal.y-6],0xffcf67);
    if(l.boss) {
      const bx=goal.x-6,by=goal.y-35;
      bossSprite(world,bx,by,l.bossStyle,s.age,l.world,s.nodes.size===3);
      if(s.nodes.size<3&&s.fire<.65)rect(bx-12,by-12,25,2,0xffdb72);
      nodePositions(l).forEach((n,i)=>{if(!s.nodes.has(i))gem(world,n.x-4,n.y-4,1);});
    }
    for(const shot of s.shots){rect(shot.x-3,shot.y-3,6,6,0xff745f);rect(shot.x-1,shot.y-1,2,2,0xffe69b);}
    const pose=s.ground?(s.age-this.lastLand<.09?'land':Math.abs(s.vx)>0?'run':'idle'):s.vy< -25?'jump':'fall';
    runnerPose(p,s.x-cx-1,s.y-cy-1,pose,Math.floor(s.age*(pose==='run'?12:2)),this.skin(),this.facing);
    for(const v of this.particles)rect(v.x,v.y,v.size,v.size,v.color);
    if(l.mode==='water'){
      for(let i=0;i<18;i++){
        const x=(i*71+Math.sin(s.age+i)*7+480)%viewW,y=(i*41-s.age*14%(viewH+30)+viewH+30)%(viewH+30);
        p.rect(x,y,2,2,shade(t.glow,t.sky,.4));
      }
    }
    void BODY;
  }
}

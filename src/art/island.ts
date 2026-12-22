import { WORLDS } from '../levels/index';

export const MAP_W=720, MAP_H=420;
export const STOPS=[
  [116,255],[162,185],[211,238],[252,295],[292,220],
  [322,151],[389,122],[433,199],[499,250],[592,192]
] as const;
type Point=readonly [number,number];
const shore:Point[]=[
  [51,192],[68,165],[96,146],[120,139],[137,107],[170,92],[207,100],
  [234,76],[274,68],[305,80],[331,94],[361,91],[383,66],[420,55],
  [457,62],[480,82],[515,80],[548,98],[576,105],[596,127],[630,139],
  [659,159],[677,187],[671,210],[690,233],[680,257],[651,270],[624,276],
  [603,299],[569,307],[544,332],[508,342],[477,331],[443,347],[410,351],
  [374,343],[341,363],[299,367],[267,347],[229,350],[193,335],[164,328],
  [139,311],[109,302],[94,279],[67,265],[55,241],[65,217]
];
const center:Point=[366,213];
function rng(seed:number){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function inside(x:number,y:number,poly:readonly Point[]){
  let yes=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i]!,b=poly[j]!;
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
}
function distanceToRoute(x:number,y:number){
  let best=1000;
  for(let i=0;i<STOPS.length;i++){
    const a=STOPS[i]!,b=STOPS[Math.min(i+1,STOPS.length-1)]!;
    const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));
  }
  return best;
}
function scaled(f:number,dy=0):Point[]{return shore.map(([x,y])=>[center[0]+(x-center[0])*f,center[1]+(y-center[1])*f+dy]);}
function color(c:number){return '#'+Math.round(c).toString(16).padStart(6,'0');}
function mix(a:number,b:number,t:number){
  const f=(n:number)=>Math.round(((a>>n)&255)*(1-t)+((b>>n)&255)*t);
  return (f(16)<<16)|(f(8)<<8)|f(0);
}
type Brush={rect:(x:number,y:number,w:number,h:number,c:number)=>void;poly:(p:readonly Point[],c:number)=>void};
function brush(ctx:CanvasRenderingContext2D):Brush {
  return {
    rect(x,y,w,h,c){ctx.fillStyle=color(c);ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));},
    // Two-pixel scanlines keep silhouettes crisp at every display size.
    poly(points,c){
      ctx.fillStyle=color(c);
      const min=Math.floor(Math.min(...points.map(p=>p[1]))/2)*2,max=Math.ceil(Math.max(...points.map(p=>p[1]))/2)*2;
      for(let y=min;y<max;y+=2){
        const cuts:number[]=[];
        for(let i=0,j=points.length-1;i<points.length;j=i++){
          const a=points[i]!,b=points[j]!;
          if((a[1]>y+1)!==(b[1]>y+1))cuts.push(a[0]+(y+1-a[1])*(b[0]-a[0])/(b[1]-a[1]));
        }
        cuts.sort((a,b)=>a-b);
        for(let i=0;i+1<cuts.length;i+=2){
          const x=Math.round(cuts[i]!/2)*2,r=Math.round(cuts[i+1]!/2)*2;
          if(r>x)ctx.fillRect(x,y,r-x,2);
        }
      }
    }
  };
}
function pine(p:Brush,x:number,y:number,s:number,variant:number){
  const r=(a:number,b:number,w:number,h:number,c:number)=>p.rect(x+a*s,y+b*s,w*s,h*s,c);
  const q=(pts:Point[],c:number)=>p.poly(pts.map(([a,b])=>[x+a*s,y+b*s]),c);
  r(-2,0,4,4,0x153b40);r(-1,-7,3,9,0x8b6653);
  const dark=variant?0x194b50:0x174b4b,mid=variant?0x278875:0x25866e,lit=variant?0x53b99a:0x45b68a;
  q([[-9,-5],[-5,-12],[-7,-12],[-3,-19],[-4,-19],[0,-27],[5,-19],[4,-19],[8,-12],[6,-12],[10,-5],[4,-3],[-4,-3]],dark);
  q([[-8,-7],[-3,-15],[-5,-14],[0,-25],[5,-16],[3,-16],[8,-8],[1,-6]],mid);
  q([[-6,-9],[-2,-15],[-3,-15],[0,-22],[1,-17],[-1,-16],[1,-13],[-3,-11]],lit);
  r(3,-11,3,2,0x267765);r(-4,-8,4,2,0x54b58d);
}
function bloom(p:Brush,x:number,y:number,s:number,purple:boolean){
  const q=(pts:Point[],c:number)=>p.poly(pts.map(([a,b])=>[x+a*s,y+b*s]),c);
  const r=(a:number,b:number,w:number,h:number,c:number)=>p.rect(x+a*s,y+b*s,w*s,h*s,c);
  r(-2,0,5,3,0x16444a);r(-1,-12,3,14,0x8e7356);
  q([[-10,-12],[-8,-20],[-3,-24],[4,-24],[10,-19],[11,-13],[7,-9],[-6,-9]],purple?0x51417b:0x866135);
  q([[-9,-15],[-6,-21],[0,-24],[6,-21],[8,-16],[2,-13],[-5,-12]],purple?0x8066b6:0xd3a749);
  r(-5,-20,5,3,purple?0xb18cda:0xf4cf70);r(3,-17,3,3,purple?0x9a78cc:0xe6b751);
}
function rock(p:Brush,x:number,y:number,s:number){
  const q=(a:Point[],c:number)=>p.poly(a.map(([u,v])=>[x+u*s,y+v*s]),c);
  q([[-8,0],[-5,-6],[1,-9],[6,-6],[9,0],[4,3],[-5,3]],0x23565a);
  q([[-7,-1],[-4,-6],[1,-8],[4,-5],[0,-1]],0x52837a);
  q([[1,-8],[6,-5],[8,0],[1,1],[0,-1]],0x35646a);
}
function peak(p:Brush,x:number,y:number,s:number,seed:number){
  const q=(a:Point[],c:number)=>p.poly(a.map(([u,v])=>[x+u*s,y+v*s]),c);
  q([[-41,4],[-29,-13],[-24,-14],[-11,-36],[-5,-38],[2,-53],[9,-44],[15,-42],[27,-20],[34,-15],[43,4]],0x30345e);
  q([[-39,1],[-23,-17],[-9,-37],[1,-50],[4,-36],[-3,-21],[-1,-8],[-8,2]],0x655495);
  q([[1,-50],[12,-40],[24,-21],[36,-8],[42,2],[4,0],[-2,-12],[5,-32]],0x494275);
  q([[-10,-35],[1,-50],[10,-40],[15,-34],[8,-36],[4,-32],[0,-36],[-6,-30]],0xb49cce);
  q([[-7,-34],[1,-48],[3,-39],[-1,-36]],0xe5c49c);
  const rand=rng(seed);
  for(let i=0;i<16;i++){
    const xx=(rand()*45-22)*s,yy=(-rand()*22-3)*s;
    p.rect(x+xx,y+yy,3*s,2*s,rand()>.5?0x7562a0:0x403c72);
  }
}
function tower(p:Brush,x:number,y:number){
  p.poly([[x-17,y],[x-13,y-5],[x+12,y-5],[x+17,y],[x+12,y+5],[x-12,y+5]],0x214b50);
  p.rect(x-10,y-23,20,24,0x483d6a);p.rect(x-8,y-22,12,22,0x75629b);p.rect(x+5,y-21,5,21,0x34365e);
  p.rect(x-12,y-25,24,4,0xe0b65c);p.poly([[x-15,y-26],[x-7,y-34],[x,y-43],[x+8,y-34],[x+15,y-26]],0x362f61);
  p.poly([[x-12,y-27],[x-5,y-35],[x,y-41],[x+4,y-28]],0x8e6abd);
  p.rect(x-1,y-47,2,6,0xf3ce70);p.rect(x-3,y-48,6,3,0xf3ce70);
  p.rect(x-3,y-13,6,11,0x2d3150);p.rect(x-2,y-12,4,8,0xf3ca72);
}
const falls=[{x:149,y:303,w:17,base:352},{x:537,y:318,w:20,base:369},{x:308,y:349,w:11,base:387}];
function waterfall(p:Brush,f:typeof falls[number]){
  const {x,y,w,base}=f;
  p.poly([[x-6,y],[x+w+5,y-2],[x+w+3,base-3],[x+w-2,base+2],[x-5,base]],0x185c6a);
  p.rect(x,y,w,base-y,0x249a9d);p.rect(x+2,y,4,base-y-2,0x67d5bf);
  p.rect(x+w-5,y+2,3,base-y-4,0x3db5ae);
  p.rect(x-3,y-2,w+6,3,0x98e3c7);
  for(let i=0;i<6;i++)p.rect(x-7+i*5,base-2+(i%2)*2,6,2,0x93ddc5);
}
function pathPoint(i:number,t:number):Point {
  const a=STOPS[i]!,b=STOPS[i+1]!,bend=Math.sin(Math.PI*t)*(i%2?11:-11);
  return [a[0]+(b[0]-a[0])*t+bend*.5,a[1]+(b[1]-a[1])*t+bend];
}
function drawPath(p:Brush,unlocked:number){
  for(let i=0;i<STOPS.length-1;i++){
    for(let j=0;j<=48;j++){
      const [x,y]=pathPoint(i,j/48);
      p.rect(x-3,y-2,6,5,0x376d5d);
    }
    for(let j=0;j<=48;j+=3){
      const [x,y]=pathPoint(i,j/48);
      p.rect(x-1,y-1,3,2,i<unlocked-1?0xe6bd65:0x9c9b61);
    }
  }
}
export class IslandArt {
  private base:HTMLCanvasElement;
  private ctx:CanvasRenderingContext2D;
  constructor(private canvas:HTMLCanvasElement,world:number,unlocked:number){
    this.ctx=canvas.getContext('2d')!;
    this.base=document.createElement('canvas');this.base.width=MAP_W/2;this.base.height=MAP_H/2;
    this.paint(world,unlocked);
  }
  private paint(world:number,unlocked:number){
    const ctx=this.base.getContext('2d')!;ctx.save();ctx.scale(.5,.5);
    const p=brush(ctx),rand=rng(8821+world*713),theme=WORLDS[world]!;
    const waterTop=mix(0x102d41,theme.top,.25),waterLow=0x123e49;
    for(let y=0;y<MAP_H;y+=4)p.rect(0,y,MAP_W,4,mix(waterTop,waterLow,y/MAP_H));
    // Ocean ripples and distant reefs.
    for(let i=0;i<360;i++){
      const x=rand()*MAP_W,y=rand()*MAP_H;
      p.rect(x,y,3+rand()*13,1+Math.floor(rand()*2),rand()>.55?0x215363:0x194954);
      if(rand()>.78)p.rect(x+4,y-2,5,1,0x286370);
    }
    for(const [x,y,s] of [[32,110,.65],[681,97,.65],[54,340,.85],[647,341,.9],[399,398,.55]] as const){
      const q=(pts:Point[],c:number)=>p.poly(pts.map(([a,b])=>[x+a*s,y+b*s]),c);
      q([[-27,2],[-18,-7],[4,-10],[22,-4],[30,3],[19,11],[-12,12]],0x173447);
      q([[-23,0],[-13,-8],[6,-10],[21,-5],[25,1],[12,6],[-12,5]],0x33706b);
      q([[-18,-2],[-8,-9],[6,-10],[15,-5],[1,0]],0x5c9180);
      if(s>.7){pine(p,x-4,y-4,s*.52,0);rock(p,x+10,y-2,s*.55);}
    }
    // Foam, deep shadow, stratified cliffs and the warm shoreline.
    p.poly(scaled(1.035,24),0x102e3e);
    p.poly(scaled(1.024,18),0x1e6770);
    p.poly(scaled(1.015,15),0x276f75);
    p.poly(scaled(1,17),0x3a395a);
    p.poly(scaled(1,12),0x58486c);
    p.poly(scaled(1,8),0x77607a);
    p.poly(shore,0xc49957);
    p.poly(scaled(.982,-1),0xe3bb69);
    p.poly(scaled(.957,-2),0x398477);
    p.poly(scaled(.935,-4),mix(0x247867,theme.mid,.13));
    // Land texture clipped to the interior.
    const land=scaled(.925,-4);
    for(let i=0;i<1650;i++){
      const x=55+rand()*620,y=62+rand()*300;
      if(!inside(x,y,land))continue;
      const c=[0x32846c,0x1e705f,0x3a8b70,0x479175,0x287764][Math.floor(rand()*5)]!;
      p.rect(x,y,2+rand()*5,2,c);
      if(rand()>.8)p.rect(x+2,y-2,2,2,0x559779);
    }
    // Exposed rock strata along the seaward face.
    for(let i=0;i<190;i++){
      const x=60+rand()*620,y=240+rand()*136;
      if(inside(x,y-3,shore)&&!inside(x,y+9,shore)){
        p.rect(x,y,3+rand()*8,2,rand()>.5?0x8f7181:0x4b4265);
        if(rand()>.5)p.rect(x+3,y+3,2,4,0x514465);
      }
    }
    // Purple highlands and their gold-lit ridges.
    peak(p,263,123,.85,12+world);peak(p,307,112,1.0,31+world);
    peak(p,365,102,.84,14+world);peak(p,421,95,.65,83+world);
    peak(p,482,111,.73,29+world);peak(p,530,123,.68,53+world);
    tower(p,391,96);
    // Forests are depth sorted so the canopy overlaps naturally.
    const trees:{x:number;y:number;s:number;type:number}[]=[];
    for(let i=0;i<330;i++){
      const x=75+rand()*580,y=108+rand()*207;
      if(!inside(x,y,land)||distanceToRoute(x,y)<22||y<135&&x>232&&x<550)continue;
      if(Math.hypot(x-391,y-96)<25||falls.some(f=>Math.abs(x-f.x)<20&&Math.abs(y-f.y)<26))continue;
      trees.push({x,y,s:.48+rand()*.42,type:Math.floor(rand()*5)});
    }
    trees.sort((a,b)=>a.y-b.y);
    for(const t of trees){
      if(t.type<3)pine(p,t.x,t.y,t.s,t.type===1?1:0);
      else bloom(p,t.x,t.y,t.s,t.type===4);
    }
    for(let i=0;i<75;i++){
      const x=75+rand()*570,y=130+rand()*200;
      if(inside(x,y,land)&&distanceToRoute(x,y)>16&&rand()>.35)rock(p,x,y,.35+rand()*.4);
    }
    // Small ruins and crystal outcrops.
    for(const [x,y] of [[192,144],[469,148],[555,274],[342,312]] as const){
      p.rect(x-8,y,20,3,0x28534f);p.rect(x-6,y-10,5,10,0x646586);p.rect(x+4,y-7,5,7,0x565779);
      p.rect(x-7,y-12,7,3,0xa29ba3);p.rect(x+3,y-9,7,3,0x8885a3);
    }
    drawPath(p,unlocked);
    falls.forEach(f=>waterfall(p,f));
    ctx.restore();
  }
  frame(time:number,animate:boolean){
    const c=this.ctx;c.imageSmoothingEnabled=false;c.clearRect(0,0,MAP_W,MAP_H);
    c.drawImage(this.base,0,0,MAP_W,MAP_H);
    if(!animate)return;
    const p=brush(c),t=time/1000;
    // Moving glints, falling water and drifting fireflies.
    for(let i=0;i<32;i++){
      const x=(i*113+Math.floor(t*9)*(i%2?1:-1)+MAP_W*100)%MAP_W,y=(i*67+19)%MAP_H;
      if(!inside(x,y,scaled(1.045,19)))p.rect(x,y,4+(i%3)*3,1,0x39818a);
    }
    for(const f of falls)for(let i=0;i<6;i++){
      const y=f.y+((t*38+i*11)%(f.base-f.y-3));
      p.rect(f.x+3+(i*3)%(f.w-5),y,2,5,0xa2ead3);
    }
    for(let i=0;i<22;i++){
      const x=82+(i*97)%560+Math.sin(t*1.2+i)*5,y=105+(i*53)%215+Math.cos(t*1.7+i)*4;
      if(inside(x,y,shore)&&Math.sin(t*2+i)>-.1){p.rect(x,y,2,2,0xffdc85);p.rect(x-1,y+1,4,1,0xc9a75c);}
    }
    // Slow pixel cloud banks stay in the open water around the island.
    for(let i=0;i<3;i++){
      const x=((i*271+t*4)%800)-50,y=18+i*14;
      p.rect(x,y,30,3,0x315567);p.rect(x+7,y-3,15,3,0x385c6b);
    }
  }
}

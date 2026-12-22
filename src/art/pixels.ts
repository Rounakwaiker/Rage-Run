import { WORLDS } from '../levels/index';
export type Painter = { rect:(x:number,y:number,w:number,h:number,c:number)=>void; poly:(points:number[],c:number)=>void };
export const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
export function shade(a:number,b:number,t:number) {
  const ch=(s:number)=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t);
  return (ch(16)<<16)|(ch(8)<<8)|ch(0);
}
function random(seed:number) { return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}; }
export function runner(p:Painter,x:number,y:number,scale=1,frame=0,skin=0) {
  const palette=[{A:0xffcf67,B:0xff785e,C:0x28305c,D:0xffebc7,E:0x61e6de},{A:0x91f1db,B:0x4e9dbf,C:0x28305c,D:0xffebc7,E:0xffcc70},{A:0xf2a1e2,B:0xb968c6,C:0x28305c,D:0xffebc7,E:0x88e9d6}][skin%3]!;
  const pixels=[
    '     AAAA     ',
    '   AAAAAAAA   ',
    '  AAAADDAAAA  ',
    '  AAADDDCCCA  ',
    '   AADDDCDCA  ',
    '    ADDDDDA   ',
    '   BBCCCCC    ',
    '  BBBBEEBB    ',
    ' CBBBBEEBBC   ',
    ' CCBBBEEBBCC  ',
    '  CCCCCCCC C  ',
    '   CC CC      ',
    frame%2?'  CCC  CCC    ':'   CCCCCC     ',
    frame%2?' CCCC   CCC   ':'  CCC  CCC    ',
    frame%2?' AAAA    AAA  ':' AAAA  AAAA   '
  ];
  for(let r=0;r<pixels.length;r++) for(let c=0;c<pixels[r]!.length;c++){
    const k=pixels[r]![c] as keyof typeof palette;
    if(k in palette) p.rect(x+c*scale,y+r*scale,scale,scale,palette[k]);
  }
}
export function gem(p:Painter,x:number,y:number,s=1) {
  p.poly([x+4*s,y,x+8*s,y+4*s,x+4*s,y+9*s,x,y+4*s],0x26305c);
  p.poly([x+4*s,y+s,x+7*s,y+4*s,x+4*s,y+8*s,x+s,y+4*s],0x64e8db);
  p.rect(x+3*s,y+2*s,2*s,3*s,0xc7fff0);
}
export function tile(p:Painter,x:number,y:number,w:number,h:number,world:number,kind='solid') {
  const t=WORLDS[world]!;
  p.rect(x,y,w,h,0x292441);
  p.rect(x+1,y+3,w-2,h-4,t.ground);
  for(let xx=5;xx<w-3;xx+=12) {
    p.rect(x+xx,y+7,5,2,shade(t.ground,0xffffff,.12));
    if(h>12) p.rect(x+xx-3,y+13,6,2,shade(t.ground,0x17152e,.3));
  }
  p.rect(x,y,w,3,t.edge);
  for(let xx=1;xx<w-2;xx+=8) p.rect(x+xx,y+1,4,1,t.accent);
  if(kind==='crumble') for(let xx=8;xx<w-4;xx+=16) p.poly([x+xx,y+3,x+xx+3,y+8,x+xx+1,y+12,x+xx+1,y+7],0x292441);
}
export function backdrop(p:Painter,world:number,w:number,h:number,offset=0) {
  const t=WORLDS[world]!;
  for(let y=0;y<h;y+=3) p.rect(0,y,w,3,shade(t.top,t.sky,Math.min(1,y/(h*.77))));
  const rand=random(world*321+41);
  const sx=w*.76, sy=h*.28, rad=h*.17;
  for(let y=-Math.ceil(rad);y<=rad;y+=2){
    const half=Math.floor(Math.sqrt(Math.max(0,rad*rad-y*y))/2)*2;
    const sunColor=y>rad*.38 && Math.floor(y/2)%3===0 ? shade(t.glow,t.sky,.48) : t.glow;
    p.rect(Math.floor(sx-half),Math.floor(sy+y),half*2,2,sunColor);
  }
  for(let i=0;i<45;i++){
    const x=(rand()*w-offset*.08%w+w)%w, y=rand()*h*.48;
    p.rect(Math.floor(x),Math.floor(y),rand()>.85?3:1,1,shade(t.glow,t.sky,.35));
  }
  for(let i=0;i<5;i++){
    const x=Math.floor((rand()*w-offset*.06%w+w)%w),y=Math.floor(h*(.16+rand()*.35));
    const col=shade(t.sky,t.glow,.28);
    p.rect(x,y,20+rand()*18,2,col);p.rect(x+5,y-2,13,2,col);
  }
  for(let layer=0;layer<2;layer++){
    const col=layer?t.mid:t.far, base=h*(layer?.80:.64), step=layer?10:14;
    for(let x=-step;x<w+step;x+=step){
      const wave=Math.sin((x+offset*(layer?.23:.12))*.027+world)*h*.09;
      const yy=Math.floor((base+wave-rand()*h*.09)/2)*2;
      p.rect(x,yy,step+1,h-yy,col);
    }
  }
  const shift=Math.floor(offset*.38)%28;
  for(let x=-28-shift;x<w+28;x+=28) {
    const bh=Math.floor(12+rand()*h*.19), y=h*.87-bh;
    p.rect(x,y,20,bh+20,shade(t.mid,t.top,.24));
    p.rect(x+3,y-3,13,3,shade(t.mid,t.top,.24));
    for(let yy=y+5;yy<h*.86;yy+=6) for(let xx=x+4;xx<x+17;xx+=6)
      if(rand()>.27) p.rect(xx,yy,2,2,shade(t.edge,t.mid,.35));
  }
  // Distinct silhouettes give each world its own skyline.
  for(let i=0;i<5;i++){
    const x=Math.floor((i*113+45-offset*.28%113+w*2)%(w+70))-25, y=Math.floor(h*.79);
    const dark=shade(t.mid,t.top,.27),light=shade(t.edge,t.mid,.28);
    if(world===1){
      p.rect(x,y-20,4,22,dark);p.rect(x-5,y-15,4,9,dark);p.rect(x+4,y-11,5,4,dark);
      p.rect(x-4,y-17,3,3,light);p.rect(x+5,y-12,3,3,light);
    }else if(world===2){
      p.rect(x,y-19,25,4,light);p.rect(x+5,y-23,13,4,light);p.rect(x+12,y-27,7,4,light);
    }else if(world===3){
      p.rect(x+6,y-25,4,26,dark);
      for(let j=0;j<5;j++)p.rect(x-5+j*3,y-24-j*4,28-j*6,4,light);
    }else if(world===4){
      p.rect(x,y-37,8,38,dark);p.rect(x-2,y-38,12,4,light);
      p.rect(x+2,y-44,5,3,shade(t.glow,t.sky,.3));p.rect(x+6,y-49,7,2,light);
    }else if(world===5){
      p.poly([x,y,x+6,y-31,x+13,y-40,x+20,y-20,x+23,y],light);
      p.poly([x+13,y-40,x+12,y-13,x+20,y-20],t.edge);
    }else if(world===6){
      p.rect(x,y-34,17,34,dark);p.rect(x+4,y-39,9,5,dark);
      for(let j=0;j<4;j++)p.rect(x+3,y-30+j*7,11,2,light);
    }else if(world===7){
      p.poly([x-12,y,x+11,y-30,x+35,y],dark);p.poly([x+11,y-30,x+13,y,x+35,y],light);
    }else if(world===8){
      p.rect(x,y-21,24,5,dark);p.rect(x+5,y-26,14,5,light);p.rect(x-5,y-17,34,3,light);
    }else if(world===9){
      p.rect(x,y-26,24,26,dark);p.rect(x-3,y-30,30,5,light);
      for(let j=0;j<4;j++)p.rect(x+j*7,y-35,4,6,light);
    }else{
      p.rect(x+7,y-26,3,25,dark);p.rect(x+3,y-27,12,3,dark);
      p.rect(x+8,y-34,1,8,light);
    }
  }
  if(world===1) for(let i=0;i<24;i++) {const x=rand()*w,y=rand()*h;p.rect(x,y,2,2,t.glow);}
}
export function showcase(p:Painter,world=0,w=480,h=210,hero=false) {
  backdrop(p,world,w,h);
  const floor=Math.round(h*.82),t=WORLDS[world]!;
  if(!hero&&(world===2||world===8)){
    for(let x=80;x<w;x+=100){
      const top=35+(x%3)*12;
      tile(p,x,0,18,top,world);tile(p,x,top+88,18,h-top-88,world);
    }
    runner(p,250,82,1.8,1);gem(p,304,84,1.6);
    return;
  }
  tile(p,0,floor,w*.63,h-floor,world);
  tile(p,w*.70,floor-12,w*.30,h-floor+12,world);
  if(world===1&&!hero){
    for(let i=0;i<13;i++){const x=35+i*34,y=35+(i*23)%100;p.rect(x,y,3,3,t.glow);p.rect(x+2,y-2,2,2,t.edge);}
    for(let x=12;x<290;x+=34){
      p.rect(x,floor-19,3,19,t.edge);p.rect(x-6,floor-14,6,3,t.edge);p.rect(x+3,floor-11,5,3,t.edge);
    }
  }else if(world===3&&!hero){
    for(let x=16;x<270;x+=46){p.rect(x+8,floor-22,4,22,0x604b51);for(let j=0;j<4;j++)p.rect(x+j*3,floor-23-j*5,24-j*6,5,t.edge);}
  }else if(world===5&&!hero){
    for(let x=0;x<290;x+=23)p.poly([x,floor,x+6,floor-13,x+12,floor],t.edge);
  }else if(world===6&&!hero){
    for(let x=0;x<290;x+=22)p.rect(x,floor+7,12,2,t.accent);
    p.rect(125,floor-4,125,2,t.accent);
  }else{
    for(let x=w*.50;x<w*.63;x+=10) p.poly([x,floor,x+5,floor-10,x+10,floor],0xff746b);
  }
  if(!hero)runner(p,w*.62,floor-30,1.7,1);
  gem(p,w*.78,floor-35,1.5);
  if(hero) {
    for(let i=0;i<4;i++) {p.rect(w*.59-i*8,floor-22+i*3,5-i*.5,2,0xffc574);}
    p.rect(w*.88,floor-22,3,22,0x32315d);
    p.poly([w*.88+3,floor-22,w*.88+17,floor-18,w*.88+3,floor-13],0xff7969);
  }
}
export function svgArt(world:number,hero=false) {
  const parts:string[]=[];
  const p:Painter={
    rect:(x,y,w,h,c)=>{if(w>0&&h>0)parts.push(`<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" fill="${hex(c)}"/>`);},
    poly:(pts,c)=>parts.push(`<polygon points="${pts.map(Math.round).reduce((a,v,i)=>a+(i%2===0?' ':' ,')+v,'')}" fill="${hex(c)}"/>`)
  };
  showcase(p,world,480,210,hero);
  if(hero){
    const start=parts.length;
    runner(p,295,111,3.5,1);
    const sprite=parts.splice(start).join('');
    parts.push(`<g class="hero-runner">${sprite}</g>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 210" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${parts.join('')}</svg>`;
}
const glyphs:Record<string,string>={
 R:'11110/10001/10001/11110/10100/10010/10001',A:'01110/10001/10001/11111/10001/10001/10001',
 G:'01111/10000/10000/10111/10001/10001/01111',E:'11111/10000/10000/11110/10000/10000/11111',
 U:'10001/10001/10001/10001/10001/10001/01110',N:'10001/11001/11001/10101/10011/10011/10001'
};
export function pixelWord(word:string) {
  const rects:string[]=[];
  [...word].forEach((ch,i)=>glyphs[ch]?.split('/').forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')rects.push(`<rect x="${i*6+x}" y="${y}" width="1" height="1"/>`)})));
  return `<svg viewBox="0 0 ${word.length*6-1} 7" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}
export function bossSprite(p:Painter,x:number,y:number,style:'aim'|'sweep'|'pulse',age:number,world:number,disabled:boolean) {
  const t=WORLDS[world]!,rim=0x30264d,light=disabled?0x71e4d2:0xff7569;
  if(style==='pulse'){
    p.poly([x-14,y,x-8,y-10,x+8,y-10,x+14,y,x+8,y+10,x-8,y+10],rim);
    p.poly([x-11,y,x-6,y-8,x+6,y-8,x+11,y,x+6,y+7,x-6,y+7],light);
    p.rect(x-4,y-4,8,8,rim);p.rect(x-2,y-2,4,4,t.accent);
  }else if(style==='sweep'){
    const fin=Math.round(Math.sin(age*4)*3);
    p.rect(x-14,y-5,28,10,rim);p.rect(x-10,y-8,20,15,light);
    p.rect(x-16,y-3+fin,6,3,t.accent);p.rect(x+10,y+fin,6,3,t.accent);
    p.rect(x-5,y-4,10,7,rim);p.rect(x-2,y-2,4,3,t.accent);
  }else{
    p.rect(x-12,y-7,24,15,rim);p.rect(x-10,y-5,20,10,light);
    p.rect(x-6,y-3,4,4,t.accent);p.rect(x+3,y-3,4,4,t.accent);
    p.rect(x-8,y-10,3,3,t.edge);p.rect(x+5,y-10,3,3,t.edge);
  }
}
export type RunnerPose='idle'|'run'|'jump'|'fall'|'land';
const bodyRows=[
  '    KAAK    ',
  '   KAAAAK   ',
  '  KAAADAAK  ',
  '  KAAVVVVK  ',
  '   KDVKDDK  ',
  '   KDDDDK   ',
  '  SSKKKK    ',
  ' SSBBAABK   ',
  'SSKBBVVBK   ',
  '  KKBBVBK   ',
  '   KBBBBK   ',
  '   KKKKKK   '
];
const legs:Record<RunnerPose,string[][]>={
  idle:[['   KBBKBK   ','   KBBKBK   ','   KAAKAK   ','   KAAKAAK  ','   KKKKKKK  '],
        ['   KBBKBK   ','   KBBKBK   ','   KAAKAK   ','   KAAKAAK  ','   KKKKKKK  ']],
  run:[['  KKBBK BK  ',' KBBK KBBK  ',' KAAK  KAAK ',' KKKK   KKK ','            '],
       ['   KBBKBK   ','  KBBK KBBK ','  KAAK KAAK ','  KKKK KKKK ','            '],
       ['   KBBK KBBK','    KBBK KAAK','    KAAK KKK ','    KKKK    ','            '],
       ['   KBBKBK   ','  KBBK KBBK ','  KAAK KAAK ','  KKKK KKKK ','            ']],
  jump:[['   KBBK  BK ','    KBBKKBBK','    KAAKAAK ','     KKKKK  ','            ']],
  fall:[['   KBBKBK   ','  KBBK KBBK ','  KAAK KAAK ','  KKKK KKKK ','            ']],
  land:[['  KKBBBBKK  ','  KAAKKAAK   ','  KKKKKKKK   ','            ','            ']]
};
export function runnerPose(p:Painter,x:number,y:number,pose:RunnerPose,frame:number,skin=0,facing=1){
  const skins=[
    {A:0xffcb67,B:0xf36e59,V:0x70e8dc,S:0xf5955e},
    {A:0x9debd6,B:0x418dac,V:0xffdb79,S:0x69d8c3},
    {A:0xf1a0d6,B:0xa768c6,V:0x8be9d6,S:0xe7a7d4}
  ];
  const colors:Record<string,number>={K:0x292846,D:0xffe4bc,...skins[skin%3]!};
  const torso=[...bodyRows];
  if(pose==='idle'&&frame%6===5)torso[3]='  KAAADDDVK  ';
  const rows=[...torso,...legs[pose][Math.abs(frame)%legs[pose].length]!];
  for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r]!.length;c++){
    const col=colors[rows[r]![c]!];if(col!==undefined)p.rect(x+(facing<0?11-c:c),y+r,1,1,col);
  }
}

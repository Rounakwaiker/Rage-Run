import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const choices=[process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
  process.env.LOCALAPPDATA&&process.env.LOCALAPPDATA+'\\Google\\Chrome\\Application\\chrome.exe'];
const executablePath=choices.find(p=>p&&existsSync(p));
if(!executablePath)throw Error('Set CHROME_PATH to a Chrome or Chromium executable.');
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4175','--strictPort'],{stdio:'pipe'});
let browser;
try{
  let ready=false;
  for(let i=0;i<100;i++){
    try{if((await fetch('http://127.0.0.1:4175/')).ok){ready=true;break;}}catch{}
    if(server.exitCode!==null)throw Error('Vite exited early.');
    await new Promise(r=>setTimeout(r,100));
  }
  assert.ok(ready,'Development server started');
  browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    window.__tones=0;
    const original=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){window.__tones++;return original.call(this);};
  });
  await page.goto('http://127.0.0.1:4175/?test=1',{waitUntil:'networkidle'});
  await page.waitForTimeout(700);
  assert.equal(await page.locator('.atlas-marker').count(),10);
  await page.getByRole('button',{name:/Level 3,.*locked/}).click();
  assert.ok(await page.getByRole('button',{name:'Level locked'}).isDisabled());
  await page.locator('#atlas-world').selectOption('1');
  assert.match(await page.locator('.atlas-panel').innerText(),/Tidal Vault/);
  await page.locator('#atlas-world').selectOption('0');
  await page.getByRole('button',{name:/Level 1,.*unlocked/}).click();
  await page.getByRole('button',{name:'Play level'}).click();
  await page.locator('#game-host canvas').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').getByText('Run paused').count(),1);
  await page.getByRole('button',{name:'Resume'}).click();
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByText('Chiptune music').click();
  await page.getByRole('slider',{name:/Music volume/}).fill('23');
  await page.getByRole('slider',{name:/Effects volume/}).fill('72');
  await page.getByRole('button',{name:'Done'}).click();
  const settings=await page.evaluate(()=>JSON.parse(localStorage.getItem('rage-run.save.v1')).settings);
  assert.equal(settings.music,false);assert.equal(settings.musicVolume,23);assert.equal(settings.effectsVolume,72);
  const result=await page.evaluate(()=>new Promise(resolve=>{
    let jumpDown=false,frames=0;
    const key=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
    key('KeyD',true);
    function frame(){
      const s=window.__rageTest.snapshot();
      if(!s||s.done||frames++>2400){
        key('KeyD',false);key('Space',false);resolve({done:!!s?.done,frames});return;
      }
      const center=s.x+5,bottom=s.y+16;
      const p=s.level.platforms.find(p=>center>=p.x-5&&center<=p.x+p.w+4&&Math.abs(bottom-p.y)<4);
      const edge=p?p.x+p.w-center:999;
      const hazard=s.level.spikes.some(v=>v.x>center&&v.x-center<30&&Math.abs(v.y+9-bottom)<9)
        ||s.level.enemies.some(v=>v.x>center&&v.x-center<30&&Math.abs(v.y+10-bottom)<9);
      const jump=(s.ground&&!s.prevJump&&(edge<40||hazard))||(!s.ground&&s.vy< -110);
      if(jump!==jumpDown){jumpDown=jump;key('Space',jump);}
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }));
  assert.ok(result.done,'First level completed with keyboard input');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('rage-run.save.v1')));
  assert.ok(saved.unlocked>=2&&saved.best['1']>0&&saved.achievements.includes('first'));
  assert.ok(await page.evaluate(()=>window.__tones>0),'Sound effects generated');
  await page.getByRole('button',{name:'Next level'}).click();
  await page.locator('.game-title').getByText(/· 02/).waitFor();
  await page.getByRole('button',{name:'Levels',exact:true}).click();
  assert.equal(await page.locator('.level-card').count(),10);
  await page.reload();
  assert.equal(await page.getByRole('button',{name:'Play level'}).count(),1);
  assert.match(await page.locator('.atlas-marker.selected').getAttribute('aria-label'),/Level 2/);
  await page.getByRole('button',{name:'Worlds',exact:true}).first().click();
  assert.equal(await page.locator('.world-card').count(),10);
  await page.getByRole('button',{name:'Skins',exact:true}).click();
  await page.getByRole('button',{name:'Simulate unlock'}).click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rage-run.save.v1')).skin),2);
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  mobile.on('pageerror',e=>errors.push(e.message));
  await mobile.goto('http://127.0.0.1:4175/?test=1');
  await mobile.getByRole('button',{name:'Play level'}).tap();
  const right=mobile.getByRole('button',{name:'Move right'});
  await right.waitFor();
  assert.ok(await right.isVisible());
  const box=await right.boundingBox(),jump=await mobile.getByRole('button',{name:'Jump or flap'}).boundingBox();
  const cdp=await mobile.context().newCDPSession(mobile);
  const r={x:box.x+box.width/2,y:box.y+box.height/2,id:1};
  const j={x:jump.x+jump.width/2,y:jump.y+jump.height/2,id:2};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[r]});
  await mobile.waitForTimeout(180);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[r,j]});
  await mobile.waitForTimeout(100);
  const moved=await mobile.evaluate(()=>window.__rageTest.snapshot());
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(moved.x>28&&moved.vy<0,'Multi-touch movement and jump');
  const integrated=await browser.newPage();
  await integrated.addInitScript(()=>{
    window.RageRunServices={
      eligibility:async()=>({purchasesAllowed:true,contextualAdsAllowed:true}),
      catalog:async()=>[{sku:'prism-runner',priceLabel:'$1.99'}],
      entitlements:async()=>[],
      purchase:async()=>true,
      renderContextualAd:async container=>{container.textContent='Test sponsor';}
    };
  });
  await integrated.goto('http://127.0.0.1:4175/');
  await integrated.getByRole('button',{name:'Skins',exact:true}).click();
  await integrated.getByRole('button',{name:'Purchase · $1.99'}).click();
  assert.equal(await integrated.evaluate(()=>JSON.parse(localStorage.getItem('rage-run.save.v1')).skin),2);
  await integrated.getByRole('button',{name:'Settings',exact:true}).click();
  await integrated.getByText('Show contextual sponsors').click();
  await integrated.getByRole('button',{name:'Done'}).click();
  await integrated.getByRole('button',{name:'Worlds',exact:true}).first().click();
  assert.ok(await integrated.getByText('Test sponsor').isVisible());
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed: keyboard completion, saves, audio, menus and multi-touch.');
}finally{await browser?.close();server.kill();}

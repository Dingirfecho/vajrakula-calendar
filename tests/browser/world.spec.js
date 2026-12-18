import {test,expect} from '@playwright/test';
const start=async page=>{await page.goto('/?lang=es&date=2026-12-13');await page.waitForFunction(()=>window.vajrakulaState?.webgl && window.vajrakulaState.readings===730);await page.locator('#enter').click();};
test('walk, stop at central plinth, turn, enter a date and read it',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
 const initial=await page.evaluate(()=>window.vajrakulaState.position.z);await page.keyboard.down('KeyW');await page.waitForTimeout(1600);await page.keyboard.up('KeyW');
 await expect.poll(()=>page.evaluate(()=>window.vajrakulaState.position.z)).toBeLessThan(initial-1);
 await page.keyboard.down('KeyW');await page.waitForTimeout(3500);await page.keyboard.up('KeyW');expect((await page.evaluate(()=>window.vajrakulaState.position.z))).toBeGreaterThan(4.2);
 await page.keyboard.down('KeyQ');try{await expect.poll(()=>page.evaluate(()=>window.vajrakulaState.position.yaw),{timeout:10000}).toBeGreaterThan(0);}finally{await page.keyboard.up('KeyQ');}
 await page.locator('#mapButton').click();await page.locator('[data-date="2026-12-13"]').click();await expect(page.locator('#readPrompt')).toBeVisible();await page.keyboard.press('KeyE');await expect(page.locator('#readingDialog')).toBeVisible();await expect(page.locator('#elementReading')).toContainText('Fuego · Tierra');expect(errors).toEqual([]);
});
test('all months and all six languages, sharing and persistence',async({page})=>{
 await start(page);await page.locator('#mapButton').click();
 let count=0;for(let m=0;m<12;m++){await page.locator('#monthChoices button').nth(m).click();count+=await page.locator('#days button').count();}expect(count).toBe(365);
 await page.locator('#monthChoices button').nth(1).click();await page.locator('[data-date="2026-02-28"]').click();await page.locator('#nextDay').click();await expect.poll(()=>page.evaluate(()=>window.vajrakulaState.date)).toBe('2026-03-01');
 for(const lang of ['en','pt','fr','es','hi','zh']){await page.selectOption('#language',lang);await expect(page.locator('html')).toHaveAttribute('lang',lang);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await expect(page).toHaveURL(/lang=zh/);await expect(page).toHaveURL(/date=2026-03-01/);await page.reload();await expect(page.locator('html')).toHaveAttribute('lang','zh');await expect.poll(()=>page.evaluate(()=>window.vajrakulaState?.date)).toBe('2026-03-01');
});
test('touch movement, look, responsive dialogs and no horizontal overflow',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const page=await context.newPage();await start(page);await expect(page.locator('#touchControls')).toBeVisible();
 const initial=await page.evaluate(()=>window.vajrakulaState.position.z);const up=page.locator('[data-move=forward]');await up.dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch',bubbles:true});await page.waitForTimeout(500);await up.dispatchEvent('pointerup',{pointerId:1,pointerType:'touch',bubbles:true});await expect.poll(()=>page.evaluate(()=>window.vajrakulaState.position.z)).toBeLessThan(initial);
 await page.locator('#mapButton').click();await page.locator('[data-date="2026-12-20"]').click();await expect(page.locator('#readPrompt')).toBeHidden();await page.locator('#touchRead').click();await expect(page.locator('#readingDialog')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await context.close();
});
test('WebGL failure preserves accessible date navigation',async({browser})=>{
 const context=await browser.newContext();await context.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return String(type).startsWith('webgl')?null:original.call(this,type,...args);};});const page=await context.newPage();await page.goto('/?lang=en');await expect(page.locator('#errorBanner')).toBeVisible();await page.locator('#mapButton').click();await page.locator('#days button').first().click();await expect(page.locator('#readingDialog')).toBeVisible();await context.close();
});

test('2027 daily readings expose source attribution, leap-month conventions and shifted observances',async({page})=>{
 await start(page);await page.locator('#mapButton').click();await page.selectOption('#yearSelect','2027');
 await page.locator('#monthChoices button').nth(3).click();await page.locator('[data-date="2027-04-07"]').click();await page.keyboard.press('KeyE');
 await expect(page.locator('#lunarReading')).toContainText('Mes intercalar');await expect(page.locator('#elementReading')).toHaveText('Agua · Agua');await expect(page.locator('#conventionNote')).toBeVisible();
 await expect(page.locator('#readingSourceLink')).toHaveAttribute('href','https://zangli.org/en/date/2027-04-07');await expect(page.locator('#elementSourceLink')).toHaveAttribute('href',/arxiv/);
 await page.keyboard.press('Escape');await page.locator('#mapButton').click();await page.locator('#dateInput').fill('2027-06-13');await page.locator('#travelForm button').click();await page.keyboard.press('KeyE');await expect(page.locator('#observanceReading')).toContainText('Guru Rinpoche');await expect(page.locator('#observanceReading')).toContainText('Adelantado');
});

test('midnight sky has 28 stars, updates by date, and music is opt-in',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
 await expect(page.locator('#mapButton')).toHaveText('Calendario');await expect(page.locator('#musicButton')).toHaveAttribute('aria-pressed','false');
 await page.locator('#musicButton').click();await expect(page.locator('#musicButton')).toHaveAttribute('aria-pressed','true');await page.locator('#musicButton').click();await expect(page.locator('#musicButton')).toHaveAttribute('aria-pressed','false');
 await page.locator('#skyButton').click();await expect(page.locator('#starList .starRow')).toHaveCount(28);const before=await page.locator('#moonStats').textContent();await page.keyboard.press('Escape');await page.locator('#nextDay').click();await page.locator('#skyButton').click();expect(await page.locator('#moonStats').textContent()).not.toBe(before);await expect(page.locator('#skyElements')).toContainText('Tierra');expect(errors).toEqual([]);
 await page.screenshot({path:'/tmp/vajrakula-sky.png'});
});

test('resume walking after the WebGL context recovers',async({page})=>{
 await start(page);
 await page.evaluate(()=>{
  window.loss=document.querySelector('#world').getContext('webgl2').getExtension('WEBGL_lose_context');
  window.loss.loseContext();
 });
 await expect(page.locator('#errorBanner')).toBeVisible({timeout:15000});
 await page.evaluate(()=>window.loss.restoreContext());
 await expect(page.locator('#errorBanner')).toBeHidden({timeout:20000});
 const before=await page.evaluate(()=>window.vajrakulaState.position.z);
 await page.keyboard.down('KeyW');
 await page.waitForFunction(z=>window.vajrakulaState.position.z<z,before);
 await page.keyboard.up('KeyW');
});

test('touch pad releases, two-finger look, rapid day changes and reading',async({browser})=>{
 const context=await browser.newContext({viewport:{width:440,height:956},hasTouch:true,isMobile:true});
 const page=await context.newPage();
 await start(page);
 const up=page.locator('[data-move=forward]');
 const center=async locator=>{
   const {x,y,width,height}=await locator.boundingBox();
   return {x:Math.round(x+width/2),y:Math.round(y+height/2)};
 };
 const finger={...await center(up),id:1};
 const cdp=await context.newCDPSession(page);
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
 await send('touchStart',finger);
 await page.waitForTimeout(700);
 await expect(up).toHaveClass(/held/);
 expect(await page.evaluate(()=>getSelection().toString())).toBe('');
 const yaw=await page.evaluate(()=>window.vajrakulaState.position.yaw);
 await send('touchStart',finger,{x:270,y:360,id:2});
 await send('touchMove',finger,{x:330,y:360,id:2});
 await expect.poll(()=>page.evaluate(()=>window.vajrakulaState.position.yaw)).not.toBe(yaw);
 await send('touchMove',{x:220,y:500,id:1},{x:330,y:360,id:2});
 await expect(up).not.toHaveClass(/held/);
 await send('touchCancel');
 await send('touchStart',finger);
 await send('touchCancel');
 await expect(up).not.toHaveClass(/held/);
 await send('touchStart',finger);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 await expect(up).not.toHaveClass(/held/);
 await send('touchEnd');
 const next=await center(page.locator('#nextDay'));
 for(let i=0;i<2;i++)await page.touchscreen.tap(next.x,next.y);
 await expect(page.locator('#touchRead')).toContainText('15');
 await page.locator('#touchRead').tap();
 await expect(page.locator('#readingDialog')).toBeVisible();
 expect(await page.evaluate(()=>visualViewport.scale)).toBe(1);
 const box=await page.locator('#readingDialog').boundingBox();
 expect(box.x).toBeGreaterThanOrEqual(0);
 expect(box.x+box.width).toBeLessThanOrEqual(440);
 await context.close();
});

test('long press on the center reticle cannot select game text',async({browser})=>{
 const context=await browser.newContext({viewport:{width:440,height:956},hasTouch:true,isMobile:true});
 const page=await context.newPage();
 await start(page);
 await page.locator('#mapButton').tap();
 await page.locator('[data-date="2026-12-17"]').tap();
 const sight=page.locator('#crosshair');
 await expect(sight).toBeVisible();
 await expect(sight).toBeEmpty();
 await expect(sight).toHaveCSS('pointer-events','none');
 await expect(page.locator('#currentDate')).toHaveCSS('user-select','none');
 const client=await context.newCDPSession(page);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:220,y:478}]});
 await page.waitForTimeout(1100);
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 expect(await page.evaluate(()=>getSelection().toString())).toBe('');
 expect(await page.evaluate(()=>document.elementFromPoint(220,478).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})))).toBe(false);
 await page.locator('#touchRead').tap();
 await expect(page.locator('#readingDialog')).toBeVisible();
 await context.close();
});

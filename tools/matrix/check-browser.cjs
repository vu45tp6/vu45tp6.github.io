const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const E=require('../../source/js/matrix/engine.js');
// One portable browser check for the published pages, matrix tool and skateboard catalog.
const output=path.resolve(__dirname,'../../.artifacts/browser');fs.mkdirSync(output,{recursive:true});
const directory=path.resolve(__dirname,'../../public');
const server=http.createServer((request,response)=>{
 try{
  let file=path.resolve(directory,'.'+decodeURIComponent(new URL(request.url,'http://localhost').pathname));
  if(!file.startsWith(directory+path.sep)&&file!==directory){response.writeHead(403).end();return;}
  if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
  const type={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.JPG':'image/jpeg','.xml':'application/xml','.mp4':'video/mp4'}[path.extname(file)];
  if(type)response.setHeader('Content-Type',type);
  const size=fs.statSync(file).size;
  if(type==='video/mp4'&&request.headers.range){
   const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.range);
   if(!range){response.writeHead(416,{'Content-Range':'bytes */'+size}).end();return;}
   const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),size-1):size-1;
   if(start>=size||end<start){response.writeHead(416,{'Content-Range':'bytes */'+size}).end();return;}
   response.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes','Content-Length':end-start+1});fs.createReadStream(file,{start,end}).pipe(response);
  }else{response.setHeader('Content-Length',size);fs.createReadStream(file).pipe(response);}
 }catch{response.writeHead(404).end();}
});
(async()=>{
 if(!process.argv[2])await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base=process.argv[2]||'http://127.0.0.1:'+server.address().port;
 const executablePath=process.env.BROWSER_EXECUTABLE||(fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined);
 const browser=await chromium.launch({executablePath,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1100},permissions:['clipboard-read','clipboard-write']});
  const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[],failures=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.url().startsWith(base)&&response.status()>=400)failures.push(response.url());});
  await context.addInitScript(()=>{const NativeWorker=window.Worker;window.__workers=[];window.Worker=class extends NativeWorker{constructor(url,...args){super(url,...args);this.__url=String(url);this.__plots=0;window.__workers.push(this);}postMessage(...args){if(args[0].action==='plot')this.__plots++;return super.postMessage(...args);}};});
  await page.goto(base+'/about/',{waitUntil:'networkidle'});assert(await page.locator('#banner').isVisible());
  assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'data:,');
  // Exercise our player lifecycle without depending on third-party ads or regional availability in CI.
  await context.route('https://www.youtube.com/iframe_api',route=>route.fulfill({contentType:'text/javascript',body:`
   window.__ytPlayers=[];
   window.YT={Player:class {
    constructor(frame,options){this.frame=frame;this.events=options.events;this.destroyed=false;window.__ytPlayers.push(this);setTimeout(()=>this.events.onReady({target:this}),0);}
    mute(){this.muted=true;}
    playVideo(){this.played=true;}
    pauseVideo(){this.paused=true;}
    destroy(){this.destroyed=true;this.frame.remove();}
   }};
   window.onYouTubeIframeAPIReady();
  `}));
  await context.route('https://www.youtube-nocookie.com/embed/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Player test</title>'}));
  await page.locator('#navbar a[href="/skateboarding/"]').click();
  await page.waitForFunction(()=>document.getElementById('sk-search-count')?.textContent.includes('基本招式'));
  const catalogCount=await page.locator('.sk-trick').count();assert(catalogCount>=100);
  assert.equal(await page.locator('#comments').count(),0);
  await page.locator('#sk-search').fill('old school');assert.equal(await page.locator('.sk-trick:visible').count(),1);assert.equal(await page.locator('.sk-trick:visible').getAttribute('href'),'/skateboarding/kickflip/');
  await page.locator('#sk-search').fill('不存在的招式');assert(await page.locator('#sk-empty').isVisible());
  await page.locator('.sk-search button[type="reset"]').click();assert.equal(await page.locator('.sk-trick:visible').count(),catalogCount);
  await page.locator('#sk-search').fill('卡招');assert(await page.locator('#grinds').isVisible());assert(await page.locator('#transition').isVisible());assert(await page.locator('#footwork').isHidden());
  await page.locator('.sk-search button[type="reset"]').click();
  await page.screenshot({path:path.join(output,'skateboarding-desktop.png'),fullPage:true});
  await page.locator('.sk-trick[href="/skateboarding/kickflip/"]').click();
  await page.locator('[data-variation="kickflip"]').waitFor();
  await page.waitForFunction(()=>document.getElementById('skateboarding')?.dataset.ready==='true');
  assert.deepEqual(await page.locator('[data-variation]').evaluateAll(nodes=>nodes.map(node=>node.dataset.variation)),['kickflip','switch-kickflip','fakie-kickflip','nollie-kickflip']);
  await page.waitForFunction(()=>document.getElementById('sk-local-video')?.videoWidth===960);
  assert(await page.locator('#sk-credit').innerText().then(text=>text.includes('CC BY-SA 3.0')&&text.includes('Medvedev')));
  await page.locator('#sk-speed').selectOption('0.5');assert.equal(await page.locator('video').evaluate(video=>video.playbackRate),0.5);
  await page.locator('video').evaluate(video=>video.pause());await page.locator('#sk-toggle-play').click();await page.waitForFunction(()=>!document.querySelector('video').paused);await page.locator('#sk-toggle-play').click();assert(await page.locator('video').evaluate(video=>video.paused));
  await page.locator('[data-variation="switch-kickflip"]').click();
  await page.waitForFunction(()=>window.__ytPlayers?.at(-1)?.played);
  assert.equal(await page.locator('video').count(),0);assert.equal(await page.locator('#sk-youtube').getAttribute('referrerpolicy'),'strict-origin-when-cross-origin');
  assert.equal(new URL(await page.locator('#sk-youtube').getAttribute('src')).searchParams.get('origin'),base);
  await page.locator('[data-variation="nollie-kickflip"]').click();await page.waitForFunction(()=>window.__ytPlayers?.filter(player=>!player.destroyed).length===1&&window.__ytPlayers.at(-1).played);
  assert.equal(await page.locator('#sk-player iframe').count(),1);
  await page.evaluate(()=>window.__ytPlayers.at(-1).events.onError({data:101}));assert((await page.locator('#sk-player-status').innerText()).includes('不再允許嵌入'));
  await page.locator('[data-variation="kickflip"]').click();await page.waitForFunction(()=>!!document.querySelector('video'));assert(await page.evaluate(()=>window.__ytPlayers.every(player=>player.destroyed)));assert.equal(await page.locator('iframe').count(),0);
  await page.goto(base+'/skateboarding/kickflip/#nollie-kickflip');assert.equal(await page.locator('[data-variation][aria-current]').getAttribute('data-variation'),'nollie-kickflip');assert(await page.locator('#sk-play').isVisible());
  await page.locator('#sk-play').click();await page.waitForFunction(()=>window.__ytPlayers?.at(-1)?.played);
  await page.goBack();await page.waitForFunction(()=>!!document.querySelector('#sk-local-video'));
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>document.documentElement.setAttribute('data-user-color-scheme','dark'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert((await page.locator('#sk-player').boundingBox()).width>340);await page.screenshot({path:path.join(output,'skateboarding-mobile.png'),fullPage:true});
  const motion=await browser.newContext({reducedMotion:'reduce'}),motionPage=await motion.newPage();await motionPage.goto(base+'/skateboarding/ollie/');await motionPage.waitForFunction(()=>document.querySelector('video')?.readyState>=1);assert(await motionPage.locator('video').evaluate(video=>video.paused));await motion.close();
  await page.setViewportSize({width:1440,height:1100});
  await page.locator('#navbar a[href="/matrix/"]').click();
  const ready=async()=>{await page.waitForFunction(()=>document.getElementById('matrix-lab')?.getAttribute('aria-busy')==='false');assert(await page.locator('#ml-error').isHidden(),await page.locator('#ml-error').textContent());};await ready();
  assert.equal(await page.locator('#matrix-lab').getAttribute('data-execution'),'worker');
  assert.equal(await page.locator('#ml-decomposition').getAttribute('data-exact'),'true');
  assert.equal(await page.locator('#ml-template select,#ml-template summary').count(),0);
  assert.equal(await page.locator('#ml-template-hint').count(),0);
  const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
  try{
   for(const n of [1,3,12]){await page.locator('#ml-template-size').fill(String(n));await page.locator('#ml-copy-template').click();await page.waitForFunction(()=>document.getElementById('ml-copy-template').textContent==='已複製');const value=E.parse(await page.evaluate(()=>navigator.clipboard.readText()));assert.equal(value.length,n);assert(value.every(row=>row.length===n));}
  }finally{await page.evaluate(value=>navigator.clipboard.writeText(value),clipboard);}
  await page.locator('#ml-template-size').fill('3');
  await page.locator('#ml-matrix').fill('[2 1 1;1 2 1;1 1 2]');await page.locator('#ml-method').selectOption('spectral');await page.locator('#ml-run').click();await ready();
  assert.equal(await page.locator('#ml-decomposition').getAttribute('data-exact'),'true');assert(!(await page.locator('#ml-equation').getAttribute('data-tex')).includes('\\approx'));
  const alignment=await page.evaluate(()=>{const a=document.getElementById('ml-matrix').getBoundingClientRect(),b=document.querySelector('.ml-right-controls').getBoundingClientRect();return Math.abs(a.bottom-b.bottom);});assert(alignment<2);
  await page.screenshot({path:path.join(output,'decomposition-desktop.png'),fullPage:true});
  await page.evaluate(()=>{const input=document.getElementById('ml-matrix'),form=document.getElementById('ml-form');input.value='[2 0;0 2]';form.requestSubmit();input.value='[4 0;0 4]';form.requestSubmit();});await ready();assert((await page.locator('#ml-eigenvalues').getAttribute('data-tex')).includes('=4'));
  await page.locator('#ml-matrix').fill('[2 1;1 2；]');await page.locator('#ml-run').click();await page.waitForFunction(()=>document.getElementById('matrix-lab').getAttribute('aria-busy')==='false');assert((await page.locator('#ml-error').innerText()).includes('半形'));
  await page.locator('#ml-matrix').fill('[2 i;-i 2]');await page.locator('#ml-run').click();await ready();
  await page.locator('[data-view="quadratic"]').click();await ready();
  await page.locator('#ml-domain').selectOption('real');await ready();const original=await page.evaluate(()=>document.getElementById('ml-plot').data[0].z[0]);
  await page.locator('#ml-coordinate').selectOption('eigen');await ready();assert.deepEqual(await page.evaluate(()=>document.getElementById('ml-plot').data[0].z[0]),original);
  await page.locator('#ml-domain').selectOption('complex');await ready();assert(await page.locator('#ml-slice-settings').isVisible());
  await page.locator('#ml-domain').selectOption('real');await ready();await page.locator('#ml-coordinate').selectOption('original');await ready();
  await page.locator('#ml-matrix').fill('[1 0 0;0 1 0;0 0 1]');await page.locator('#ml-level').fill('1');await page.locator('#ml-bound').fill('1000');await page.locator('#ml-plot-run').click();await ready();
  const sphere=await page.evaluate(()=>{const p=document.getElementById('ml-plot'),t=p.data[0];return{type:t.type,radius:Math.max(...t.z.flat().filter(v=>v!==null).map(Math.abs)),range:p._fullLayout.scene.xaxis.range};});
  assert.equal(sphere.type,'surface');assert(Math.abs(sphere.radius-1)<1e-8);assert.deepEqual(sphere.range,[-1000,1000]);
  await page.locator('#ml-plot-fullscreen').click();await page.waitForFunction(()=>document.fullscreenElement?.id==='ml-plot-panel');
  await page.evaluate(()=>document.documentElement.setAttribute('data-user-color-scheme','dark'));await ready();assert.equal(await page.evaluate(()=>document.fullscreenElement?.id),'ml-plot-panel');
  await page.locator('#ml-plot-fullscreen').click();await page.waitForFunction(()=>!document.fullscreenElement);
  await page.locator('#ml-matrix').fill('[2 1;1 2]');await page.locator('#ml-bound').fill('25.5');await page.locator('#ml-plot-run').click();await ready();
  const scene=await page.evaluate(()=>{const p=document.getElementById('ml-plot');return {range:p._fullLayout.scene.xaxis.range,q:p.data[0].z[0][0]};});assert.deepEqual(scene.range,[-25.5,25.5]);assert.equal(scene.q,6*25.5**2);
  assert((await page.locator('#ml-plot').boundingBox()).height>=680);
  const sent=await page.evaluate(()=>window.__workers.find(w=>w.__url.includes('compute-worker')).__plots);await page.locator('#ml-plot-run').click();await ready();assert.equal(await page.evaluate(()=>window.__workers.find(w=>w.__url.includes('compute-worker')).__plots),sent);
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(400);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert((await page.locator('#ml-plot').boundingBox()).height>=560);
  await page.screenshot({path:path.join(output,'quadratic-mobile.png'),fullPage:true});
  await page.locator('#navbar-toggler-btn').click();await page.locator('#mobile-grid-menu a[href="/about/"]').waitFor({state:'visible'});
  const fallback=await browser.newContext();await fallback.addInitScript(()=>{window.Worker=undefined;});const fallbackPage=await fallback.newPage();await fallbackPage.goto(base+'/matrix/#quadratic-form');await fallbackPage.waitForFunction(()=>document.getElementById('ml-status').textContent==='已計算');assert.equal(await fallbackPage.locator('#matrix-lab').getAttribute('data-execution'),'main');
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  console.log(JSON.stringify({base,about:'PASS',icons:'PASS',skateCatalog:'PASS',skateSearch:'PASS',kickflipFootPositions:'PASS',nativeVideo:'PASS',embedLifecycle:'PASS',reducedMotion:'PASS',exact3x3:'PASS',clipboard:'PASS',latestInput:'PASS',halfWidthOnly:'PASS',complexSlices:'PASS',smallSphereLargeView:'PASS',fullscreen:'PASS',cache:'PASS',mobile:'PASS',workerFallback:'PASS',errors,failures}));
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});

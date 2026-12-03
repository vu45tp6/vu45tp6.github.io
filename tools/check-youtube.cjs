const {chromium}=require('playwright'),sharp=require('sharp');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
let base=process.argv[2],server;const out=path.resolve(__dirname,'../.artifacts/youtube');fs.mkdirSync(out,{recursive:true});
const commandBuilder=require('../source/js/youtube.js');
const slash=String.fromCharCode(92),toolDirectory='D:'+slash+'yt-dlp';assert.equal(commandBuilder.buildCommand({urls:'https://youtu.be/BaW_jenozKc',toolPath:toolDirectory}).executable,toolDirectory+slash+'yt-dlp.exe');
const ps=process.platform==='win32'?'powershell.exe':'pwsh',bash=process.platform==='win32'?'C:/Program Files/Git/bin/bash.exe':'bash';
let shellCases=0;
for(const shell of ['powershell','bash'])for(const mode of ['binary','pip','source'])for(const format of ['mp3','m4a','mp4'])for(const clipped of [false,true]){
 const result=commandBuilder.buildCommand({shell,mode,format,toolPath:'',urls:['https://youtu.be/BaW_jenozKc','https://youtube.com/shorts/jNQXAC9IVRw'],start:clipped?'0:01.125':'0:00',end:clipped?'0:02.75':'',subtitles:true,cover:true,quality:2160,outputPath:"音樂's $(echo SHOULD_NOT_RUN) ; files"});
 const actual=shell==='powershell'?JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',"[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new(); function capture { [Console]::Out.Write((ConvertTo-Json -InputObject @($args) -Compress)) }; Set-Alias yt-dlp capture; Set-Alias python capture; "+result.command],{encoding:'utf8'}).replace(/^\uFEFF/,'')):execFileSync(bash,['-c',"capture() { printf '%s\\0' \"$@\"; }; yt-dlp() { capture \"$@\"; }; python3() { capture \"$@\"; }; "+result.command],{encoding:'utf8'}).split('\0').slice(0,-1);
 assert.deepEqual(actual,[...result.launcherArgs,...result.args],'Shell arguments changed');
 assert.equal(result.args.includes('--download-sections'),clipped);assert(result.args.includes('--'));shellCases++;
}
assert.throws(()=>commandBuilder.buildCommand({urls:'https://youtube.com.evil.test/watch?v=BaW_jenozKc'}));
assert.throws(()=>commandBuilder.buildCommand({urls:'https://youtu.be/BaW_jenozKc;echo'}));
assert.throws(()=>commandBuilder.buildCommand({urls:'https://youtu.be/BaW_jenozKc',start:'1:99'}));
const playlist=commandBuilder.buildCommand({urls:'https://www.youtube.com/playlist?list=PL1234567890'});assert(playlist.args.includes('--yes-playlist'));
let installCases=0;
for(const platform of ['windows','macos','linux'])for(const mode of ['binary','pip','source']){
 const result=commandBuilder.buildInstallation({platform,mode,toolPath:platform==='windows'?toolDirectory:"/tmp/音樂's $(echo SHOULD_NOT_RUN) ; files"});
 assert(result.command.includes('\n'));assert(result.command.endsWith('--version'));
 if(platform==='windows'){
  const parser="$tokens=$null; $errors=$null; [System.Management.Automation.Language.Parser]::ParseInput("+commandBuilder.psQuote(result.command)+",[ref]$tokens,[ref]$errors) | Out-Null; if($errors.Count){throw ($errors | Out-String)}";
  execFileSync(ps,['-NoProfile','-NonInteractive','-Command',parser]);
 }else execFileSync(bash,['-n'],{input:result.command});
 installCases++;
}
(async()=>{
 if(!base){
  const root=path.resolve(__dirname,'../public');server=require('node:http').createServer((request,response)=>{try{let file=path.resolve(root,'.'+decodeURIComponent(new URL(request.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)&&file!==root){response.writeHead(403).end();return;}if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');const type={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'}[path.extname(file).toLowerCase()];if(type)response.setHeader('Content-Type',type);fs.createReadStream(file).pipe(response);}catch{response.writeHead(404).end();}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;
 }
 const browser=await chromium.launch({executablePath:['C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome'].find(file=>fs.existsSync(file)),headless:true,args:['--mute-audio']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1100},acceptDownloads:true,permissions:['clipboard-read','clipboard-write']});const page=await context.newPage();page.setDefaultTimeout(45000);const errors=[],posts=[];page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{if(request.method()==='POST')posts.push(request.url());});
  await page.goto(base+'/about/');assert(await page.locator('#banner').isVisible());
  await page.goto(base+'/youtube/',{waitUntil:'networkidle'});
  await page.locator('#yt-urls').fill('https://youtu.be/BaW_jenozKc\nhttps://youtube.com/shorts/jNQXAC9IVRw');await page.locator('#yt-generate').click();assert((await page.locator('#yt-command').innerText()).includes('--audio-format'));
  await page.locator('.yt-formats label').filter({hasText:'MP4'}).click();await page.locator('.yt-options summary').first().click();await page.locator('#yt-quality').selectOption('2160');await page.locator('#yt-start').fill('0:00.5');await page.locator('#yt-end').fill('0:02.5');await page.locator('#yt-subtitles').check();await page.locator('#yt-cover').check();await page.locator('#yt-generate').click();
  let command=await page.locator('#yt-command').innerText();for(const fragment of ['height<=2160','*0.5-2.5','--write-subs','--write-thumbnail','--force-keyframes-at-cuts'])assert(command.includes(fragment),fragment);
  const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
  try{await page.locator('#yt-copy-command').click();await page.waitForFunction(()=>document.getElementById('yt-copy-command').textContent==='已複製');assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r\n','\n'),command);}
  finally{await page.evaluate(value=>navigator.clipboard.writeText(value),clipboard);}
  await page.locator('.yt-project summary').click();
  assert.equal(await page.locator('.yt-project a[href="https://github.com/yt-dlp/yt-dlp"]').count(),1);
  assert((await page.locator('#yt-install-command').textContent()).includes('releases/latest/download/yt-dlp.exe'));
  for(const mode of ['pip','source']){
   await page.locator('.yt-methods label').filter({has:page.locator('input[value="'+mode+'"]')}).click();
   const install=await page.locator('#yt-install-command').textContent();
   assert(install.includes('-m venv'));assert(install.includes('-m pip install'));assert(install.includes('[default]'));
   if(mode==='source'){assert(install.includes('git clone --depth 1 https://github.com/yt-dlp/yt-dlp.git'));assert(install.includes('--editable'));}
   assert((await page.locator('#yt-command').textContent()).includes('.venv'));
   assert((await page.locator('#yt-command').textContent()).includes('-m yt_dlp'));
   const oldClipboard=await page.evaluate(()=>navigator.clipboard.readText());
   try{await page.locator('#yt-copy-install').click();await page.waitForFunction(()=>document.getElementById('yt-copy-install').textContent==='已複製');assert.equal((await page.evaluate(()=>navigator.clipboard.readText())).replaceAll('\r\n','\n'),install);}
   finally{await page.evaluate(value=>navigator.clipboard.writeText(value),oldClipboard);}
  }
  for(const platform of ['macos','linux']){
   await page.locator('.yt-platforms label').filter({has:page.locator('input[value="'+platform+'"]')}).click();
   assert((await page.locator('#yt-command').textContent()).startsWith('"$HOME"/'));assert((await page.locator('#yt-install-command').textContent()).includes('python3 -m venv'));
   assert.equal(await page.locator('#yt-install-filename').textContent(),'install.sh');
   await page.locator('.yt-methods label').first().click();const binary=await page.locator('#yt-install-command').textContent();assert(binary.includes('/download/'+(platform==='macos'?'yt-dlp_macos':'yt-dlp')+"'"));
   await page.locator('.yt-methods label').last().click();
  }
  assert.equal(await page.locator('.yt-code .code-widget').count(),0);
  await page.locator('.yt-platforms label').first().click();await page.locator('.yt-methods label').first().click();assert.equal(await page.locator('#yt-command').innerText(),command);await page.locator('.yt-project summary').click();
  assert.equal(await page.locator('input[type=file],audio,video,[download],#yt-export-png,#yt-export-svg').count(),0);
  assert.equal(await page.locator('#yt-wave-style').inputValue(),'bars');
  assert.equal(await page.locator('#yt-wave-color').inputValue(),await page.locator('#youtube-tool').evaluate(e=>getComputedStyle(e).getPropertyValue('--ml-accent').trim()));
  await page.locator('#color-toggle-btn').click();await page.waitForFunction(()=>document.getElementById('yt-wave-color').value===getComputedStyle(document.getElementById('youtube-tool')).getPropertyValue('--ml-accent').trim());
  assert.equal(await page.locator('.yt-credit a').getAttribute('href'),'https://commons.wikimedia.org/wiki/File:En-us-hello.ogg');
  await page.locator('#yt-wave-width').fill('800');await page.locator('#yt-wave-height').fill('240');await page.locator('#yt-wave-stroke').fill('1.2');
  assert.equal(await page.locator('#yt-wave-preview path').getAttribute('stroke-width'),'1.2');
  await page.locator('#yt-wave-width').fill('100');assert(await page.locator('#yt-wave-error').isVisible());assert.equal(await page.locator('#yt-wave-width').getAttribute('aria-invalid'),'true');
  const previous=await page.locator('#yt-wave-preview path').getAttribute('d');await page.locator('#yt-wave-style').selectOption('line');assert.notEqual(await page.locator('#yt-wave-preview path').getAttribute('d'),previous);
  assert.equal(await page.locator('#yt-wave-preview svg').getAttribute('width'),'800');
  await page.locator('#yt-wave-color').evaluate(input=>{input.value='#e54b4b';input.dispatchEvent(new Event('change',{bubbles:true}));});assert.equal(await page.locator('#yt-wave-preview path').getAttribute('stroke'),'#e54b4b');
  await page.locator('#yt-wave-width').fill('800');assert(await page.locator('#yt-wave-error').isHidden());
  const pictures=[];
  for(const style of ['fill','line','bars']){
   await page.locator('#yt-wave-style').selectOption(style);
   const svg=page.locator('#yt-wave-preview svg');assert.equal(await svg.getAttribute('width'),'800');assert.equal(await svg.getAttribute('height'),'240');
   const shape=page.locator('#yt-wave-preview path');assert.equal(await shape.getAttribute(style==='fill'?'fill':'stroke'),'#e54b4b');assert.equal(await page.locator('#yt-wave-preview rect').count(),0);
   assert.equal(await page.locator('#yt-wave-stroke').isDisabled(),style==='fill');
   pictures.push(await sharp(await svg.screenshot()).resize(256,80).removeAlpha().raw().toBuffer());
  }
  for(let i=0;i<pictures.length;i++)for(let j=i+1;j<pictures.length;j++)assert(!pictures[i].equals(pictures[j]),'Rendered waveform styles did not change');
  await page.locator('#yt-wave-transparent').scrollIntoViewIfNeeded();await page.locator('#yt-wave-transparent').uncheck();await page.locator('#yt-wave-bg').evaluate(input=>{input.value='#0d1726';input.dispatchEvent(new Event('change',{bubbles:true}));});
  assert.equal(await page.locator('#yt-wave-preview rect').getAttribute('fill'),'#0d1726');
  await page.locator('#color-toggle-btn').click();await page.waitForTimeout(100);assert.equal(await page.locator('#yt-wave-color').inputValue(),'#e54b4b');
  assert.equal(await page.locator('#yt-command').innerText(),command,'Preview controls changed the download command');
  await page.reload({waitUntil:'networkidle'});await page.locator('#yt-urls').fill('https://youtu.be/BaW_jenozKc');await page.locator('#yt-generate').click();await page.locator('.yt-project summary').click();
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,0)});await page.screenshot({path:path.join(out,'waveform-desktop.png'),fullPage:true});
  await page.locator('#color-toggle-btn').click();await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,'waveform-desktop-theme.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('#yt-wave-transparent').scrollIntoViewIfNeeded();await page.locator('#yt-wave-transparent').uncheck();assert.equal(await page.locator('#yt-wave-preview rect').count(),1);await page.locator('#yt-wave-transparent').check();await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,'waveform-mobile.png'),fullPage:true});
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);console.log(JSON.stringify({shellRoundTrips:shellCases,installationSyntaxChecks:installCases,platforms:['windows','macos','linux'],commandGeneration:'PASS',clipboard:'PASS',officialProjectAndInstall:'PASS',fixedRecordingPreview:'PASS',styles:['fill','line','bars'],previewDimensions:[800,240],background:'PASS',previewDoesNotChangeCommands:'PASS',invalidFieldDoesNotFreezePreview:'PASS',renderedPixels:'PASS',themeColors:'PASS',installationModes:['binary','pip','source'],noUploadPlaybackOrExport:'PASS',mobile:'PASS',errors}));
 }finally{await browser.close();if(server)server.close();}
})().catch(error=>{console.error(error);if(server)server.close();process.exit(1)});

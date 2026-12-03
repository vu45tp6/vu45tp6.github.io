(function () {
  'use strict';
  function parseTime(text,empty=null){
    text=String(text??'').trim();if(!text)return empty;
    if(!/^\d+(?::\d{1,2}){0,2}(?:\.\d{1,3})?$/.test(text))throw new Error('時間請輸入秒數或 分:秒。');
    const parts=text.split(':').map(Number);if(parts.slice(1).some(v=>v>=60))throw new Error('時間格式不正確。');
    const value=parts.reduce((sum,v)=>sum*60+v,0);if(value>86400)throw new Error('時間超過 24 小時。');return value;
  }
  const psQuote=value=>"'"+String(value).replaceAll("'","''")+"'";
  const bashQuote=value=>"'"+String(value).replaceAll("'","'\\''")+"'";
  function normalizeURL(text,playlist){
    let url;try{url=new URL(text);}catch(_){throw new Error('請輸入完整的 YouTube 連結。');}
    if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443')throw new Error('請使用 HTTPS 的 YouTube 連結。');
    const host=url.hostname.toLowerCase(),parts=url.pathname.split('/').filter(Boolean),query=url.searchParams;
    if(!['youtu.be','youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(host))throw new Error('支援 YouTube、Shorts 與播放清單連結。');
    const list=query.get('list');
    if(url.pathname==='/playlist'||playlist&&list){if(!list||!/^[-\w]{10,128}$/.test(list))throw new Error('播放清單 ID 不正確。');return {url:'https://www.youtube.com/playlist?list='+list,playlist:true};}
    const id=host==='youtu.be'?parts[0]:parts[0]==='watch'?query.get('v'):['shorts','live','embed'].includes(parts[0])?parts[1]:null;
    if(!id||!/^[-\w]{11}$/.test(id))throw new Error('影片 ID 不正確。');
    return {url:'https://www.youtube.com/watch?v='+id,playlist:false};
  }
  function shellPath(value,shell){
    return shell==='bash'&&value.startsWith('~/')?'"$HOME"/'+bashQuote(value.slice(2)):(shell==='powershell'?psQuote:bashQuote)(value);
  }
  function environment(value){
    if(value.shell&&!['powershell','bash'].includes(value.shell))throw new Error('Shell 不正確。');
    const platform=value.platform||(value.shell==='bash'?'linux':'windows'),shell=platform==='windows'?'powershell':'bash',mode=value.mode||'binary',rawFolder=String(value.toolPath??'').trim(),folder=rawFolder.replace(/[\\/]+$/,'')||(rawFolder.startsWith('/')?'/':'');
    if(!['windows','macos','linux'].includes(platform)||!['powershell','bash'].includes(shell)||!['binary','pip','source'].includes(mode))throw new Error('執行環境不正確。');
    if(folder.length>2048||/[\r\n\0]/.test(folder))throw new Error('資料夾路徑不正確。');
    const win=shell==='powershell',join=(first,...parts)=>[first.replace(/[\\/]+$/,''),...parts].join(win?'\\':'/');
    const executable=mode==='binary'?(folder?join(folder,win?'yt-dlp.exe':'yt-dlp'):'yt-dlp'):(folder?join(folder,'.venv',win?'Scripts':'bin',win?'python.exe':'python'):(win?'python':'python3'));
    const launcherArgs=mode==='binary'?[]:['-m','yt_dlp'];
    const prefix=(win?'& ':'')+shellPath(executable,shell)+(launcherArgs.length?' -m yt_dlp':'');
    return {platform,shell,mode,folder,win,join,executable,launcherArgs,prefix};
  }
  function buildInstallation(value){
    const env=environment(value),{shell,mode,folder,win,join}=env,quote=win?psQuote:bashQuote,qpath=path=>shellPath(path,shell),invoke=path=>(win?'& ':'')+qpath(path);
    if(!folder)return {command:env.prefix+' --version',note:'使用 PATH 中的程式。若需安裝，請先指定工具資料夾。'};
    if(mode==='binary'){
      const url='https://github.com/yt-dlp/yt-dlp/releases/latest/download/'+(win?'yt-dlp.exe':env.platform==='macos'?'yt-dlp_macos':'yt-dlp');
      return {command:win?'New-Item -ItemType Directory -Force -Path '+quote(folder)+' | Out-Null\nInvoke-WebRequest -Uri '+quote(url)+' -OutFile '+quote(env.executable)+'\n'+env.prefix+' --version':'mkdir -p '+qpath(folder)+'\ncurl --fail --location '+quote(url)+' --output '+qpath(env.executable)+'\nchmod a+rx '+qpath(env.executable)+'\n'+env.prefix+' --version',note:win?'Windows x64 執行檔，內含 Python。其他架構請見官方發行頁。':env.platform==='macos'?'macOS 10.15+ 通用執行檔，支援 Apple Silicon／Intel，內含 Python。':'Linux 通用版本，需要 Python 3.11+。'};
    }
    const python=win?'python':'python3',venv=join(folder,'.venv'),source=join(folder,'source');
    const commands=[];
    if(mode==='source')commands.push('git clone --depth 1 https://github.com/yt-dlp/yt-dlp.git '+qpath(source));
    commands.push(python+' -m venv '+qpath(venv));
    commands.push(invoke(env.executable)+' -m pip install '+(mode==='source'?'--editable '+qpath(source+'[default]'):'--upgrade '+quote('yt-dlp[default]')));
    commands.push(env.prefix+' --version');
    return {command:commands.join('\n'),note:mode==='source'?'需要 Git 與 Python 3.11+。clone 後建立獨立 Python 環境，再安裝原始碼與預設套件。':'需要 Python 3.11+。在工具資料夾建立獨立 Python 環境，安裝官方套件與預設依賴。'};
  }
  function buildCommand(value){
    const env=environment(value),{shell,executable,launcherArgs,prefix}=env;
    const format=value.format||'mp3';if(!['mp3','m4a','mp4'].includes(format))throw new Error('格式不正確。');
    const raw=Array.isArray(value.urls)?value.urls:String(value.urls||'').split(/\r?\n/);const urls=[...new Set(raw.map(v=>v.trim()).filter(Boolean))];
    if(!urls.length||urls.length>50)throw new Error('每次可輸入 1～50 個連結。');
    const normalized=urls.map(url=>normalizeURL(url,value.playlist)),unique=[...new Set(normalized.map(item=>item.url))];
    const output=String(value.outputPath??'downloads').trim();
    if(output.length>2048||/[\r\n\0]/.test(output))throw new Error('資料夾路徑不正確。');
    const start=parseTime(value.start,0),end=parseTime(value.end);if(end!==null&&end<=start)throw new Error('結束時間必須晚於開始時間。');
    const clipped=start>0||end!==null,args=['--ignore-config','--js-runtimes','node',normalized.some(v=>v.playlist)?'--yes-playlist':'--no-playlist'];
    if(format==='mp4'){
      const quality=String(value.quality||1080);if(!['360','480','720','1080','1440','2160','best'].includes(quality))throw new Error('畫質設定不正確。');
      const height=quality==='best'?'':'[height<='+quality+']';
      args.push('-f','bestvideo[ext=mp4]'+height+'+bestaudio[ext=m4a]/best[ext=mp4]'+height+'/best'+height,'--merge-output-format','mp4','--remux-video','mp4');
    }else{
      const bitrate=Number(value.bitrate||192);if(![128,192,256,320].includes(bitrate))throw new Error('音質設定不正確。');
      args.push('-f','bestaudio/best','--extract-audio','--audio-format',format,'--audio-quality',bitrate+'K');
    }
    if(clipped){args.push('--download-sections','*'+start+'-'+(end===null?'inf':end));if(value.precise!==false)args.push('--force-keyframes-at-cuts');}
    if(value.subtitles){const language=value.language||'zh-Hant';if(!['zh-Hant','zh-Hans','en','ja','ko','all'].includes(language))throw new Error('字幕語言不正確。');args.push('--write-subs','--write-auto-subs','--sub-langs',language==='zh-Hant'?'zh-Hant,zh-TW':language,'--sub-format','vtt/best','--convert-subs','srt');}
    if(value.cover){args.push('--write-thumbnail','--convert-thumbnails','png');if(format!=='mp4')args.push('--embed-thumbnail');}
    if(shell==='powershell')args.push('--windows-filenames');
    if(output)args.push('--paths',output);
    args.push('--output','%(title)s [%(id)s]'+(clipped?' [%(section_start)s-%(section_end)s]':'')+'.%(ext)s','--',...unique);
    const quote=shell==='powershell'?psQuote:bashQuote;
    const groups=[];
    for(let i=0;i<args.length;i++){
      const flag=args[i];
      if(['--js-runtimes','-f','--merge-output-format','--remux-video','--audio-format','--audio-quality','--download-sections','--sub-langs','--sub-format','--convert-subs','--convert-thumbnails','--paths','--output'].includes(flag))groups.push(flag+' '+quote(args[++i]));
      else groups.push(flag.startsWith('-')&&flag!=='--'?flag:quote(flag));
    }
    const continuation=shell==='powershell'?' `\n  ':' \\\n  ';
    const command=[prefix,...groups].join(continuation);
    if(command.length>24000)throw new Error('指令過長，請分成較小的批次。');
    return {command,args,executable,launcherArgs,shell,format,count:unique.length,clipped};
  }
  const builder={buildCommand,buildInstallation,normalizeURL,parseTime,psQuote,bashQuote};
  if(typeof module==='object'&&module.exports)module.exports=builder;
  if(typeof document==='undefined')return;
  const app=document.getElementById('youtube-tool');if(!app)return;
  const $=id=>document.getElementById(id);
  const make=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  function error(message){$('yt-error').textContent=message||'';$('yt-error').hidden=!message;}
  const selectedPlatform=()=>document.querySelector('[name=yt-platform]:checked').value;
  const selectedShell=()=>selectedPlatform()==='windows'?'powershell':'bash';
  function settings(){return {urls:$('yt-urls').value,platform:selectedPlatform(),shell:selectedShell(),mode:document.querySelector('[name=yt-mode]:checked').value,toolPath:$('yt-tool-path').value,outputPath:$('yt-output-path').value,format:document.querySelector('[name=yt-format]:checked').value,quality:$('yt-quality').value,bitrate:Number($('yt-bitrate').value),start:$('yt-start').value,end:$('yt-end').value,subtitles:$('yt-subtitles').checked,language:$('yt-language').value,cover:$('yt-cover').checked,playlist:$('yt-playlist').checked,precise:$('yt-precise').checked};}
  function generate(){
    error('');try{const result=buildCommand(settings());renderCode('yt-command',result.command);$('yt-command-summary').textContent=result.format.toUpperCase()+' · '+result.count+' 個連結';$('yt-command-panel').hidden=false;$('yt-subtitle-note').hidden=!(result.clipped&&$('yt-subtitles').checked);$('yt-copy-command').textContent='複製指令';return true;}
    catch(exception){error(exception.message);$('yt-command-panel').hidden=true;return false;}
  }
  $('yt-form').addEventListener('submit',event=>{event.preventDefault();generate();});
  $('yt-form').addEventListener('input',()=>{if(!$('yt-command-panel').hidden)generate();});
  document.querySelectorAll('[name=yt-format]').forEach(input=>input.addEventListener('change',()=>{const video=document.querySelector('[name=yt-format]:checked').value==='mp4';$('yt-audio-setting').hidden=video;$('yt-video-setting').hidden=!video;}));
  // Only generated shell snippets are highlighted; textContent remains the exact command.
  function renderCode(id,text){
    const fragment=document.createDocumentFragment();
    text.split('\n').forEach((line,index)=>{
      if(index)fragment.append(document.createTextNode('\n'));
      const row=make('span',undefined,'line yt-code-line');
      const tokens=/("(?:[^"`\\]|[`\\].)*"|'(?:[^']|'')*'|--?[A-Za-z][\w-]*|\$[A-Za-z_]\w*|\b(?:git|clone|python3?|pip|curl|chmod|mkdir|New-Item|Invoke-WebRequest|Out-Null)\b)/g;
      let position=0;
      for(const match of line.matchAll(tokens)){
        row.append(document.createTextNode(line.slice(position,match.index)));
        const token=match[0],kind=/^["']/.test(token)?'string':token[0]==='$'?'variable':token[0]==='-'?'option':'keyword';
        row.append(make('span',token,'yt-token-'+kind));position=match.index+token.length;
      }
      row.append(document.createTextNode(line.slice(position)));fragment.append(row);
    });
    $(id).replaceChildren(fragment);
    $(id).className='language-'+selectedShell();
  }
  function installation(){
    try{const result=buildInstallation(settings());renderCode('yt-install-command',result.command);$('yt-install-note').textContent=result.note;}
    catch(exception){renderCode('yt-install-command','');$('yt-install-note').textContent=exception.message;}
    const win=selectedShell()==='powershell';
    document.querySelectorAll('[data-code-language]').forEach(node=>node.textContent=win?'PowerShell':'Bash');
    $('yt-download-filename').textContent=win?'download.ps1':'download.sh';
    $('yt-install-filename').textContent=win?'install.ps1':'install.sh';
    $('yt-copy-install').textContent='複製';
  }
  function changeEnvironment(){installation();if(!$('yt-command-panel').hidden)generate();}
  document.querySelectorAll('[name=yt-platform]').forEach(input=>input.addEventListener('change',()=>{$('yt-tool-path').value=selectedShell()==='powershell'?'D:\\yt-dlp':document.querySelector('[name=yt-mode]:checked').value==='binary'?'~/.local/bin':'~/.local/share/yt-dlp';changeEnvironment();}));
  document.querySelectorAll('[name=yt-mode]').forEach(input=>input.addEventListener('change',()=>{if(selectedShell()==='bash'&&['~/.local/bin','~/.local/share/yt-dlp'].includes($('yt-tool-path').value))$('yt-tool-path').value=input.value==='binary'?'~/.local/bin':'~/.local/share/yt-dlp';changeEnvironment();}));
  $('yt-tool-path').addEventListener('input',changeEnvironment);installation();renderCode('yt-command','');
  async function copy(id,button){
    const text=$(id).textContent;let copied=false;
    try{await navigator.clipboard.writeText(text);copied=true;}catch(_){const field=make('textarea');field.value=text;field.style.cssText='position:fixed;left:-9999px';document.body.append(field);field.select();try{copied=document.execCommand('copy');}catch(_){}field.remove();}
    $(button).textContent=copied?'已複製':'請手動複製';$('yt-copy-status').textContent=copied?'已複製指令。':'請選取並複製指令。';
  }
  $('yt-copy-command').addEventListener('click',()=>copy('yt-command','yt-copy-command'));
  $('yt-copy-install').addEventListener('click',()=>copy('yt-install-command','yt-copy-install'));

  // Public-domain recording: Dvortygirl, En-us-hello.ogg (Wikimedia Commons).
  // 44.1 kHz mono, 512 min/max bins, quantized to signed 16-bit amplitudes.
  // https://commons.wikimedia.org/wiki/File:En-us-hello.ogg
  const sample = {"min":[-31,-15,-57,-34,-115,-34,-171,-160,-105,-142,-261,-86,-144,-166,-61,-440,-178,-227,-266,-422,-89,-30,168,-174,-337,-134,-248,-228,-482,-988,-265,-424,-271,-212,-264,-490,-642,-440,-481,-634,-675,-1152,-571,-1140,-1431,-851,-1105,-1225,-1051,-1852,-1813,-1359,-1179,-1630,-2164,-1859,-1458,-1383,-1089,-1292,-2213,-1184,-1232,-1127,-484,-396,-97,-892,-757,-508,-685,-1128,-1419,-732,1330,-2819,-2345,-1606,-6225,-7236,-5574,1032,-6132,-3344,-5417,1802,-4840,-3442,-4427,2506,-6082,-4057,-4590,2839,-5445,-2972,-3737,3155,-5185,-3094,-3425,3730,-6231,-3233,-3499,3556,-6599,-3487,-3955,3431,-6782,-3700,-3682,2048,-6500,-3483,-3373,699,-5784,-3075,-2687,187,-5363,-2772,-2139,-626,-4899,-2404,-1712,-1553,-4795,-2273,-815,-2158,-4183,-1799,-541,-2891,-3727,-1456,-1,-3329,-3552,-1613,152,-3310,-3208,-1466,429,-3060,-3201,-1387,834,-3101,-2926,-1542,772,-3696,-2842,-2640,-348,-5784,-4610,-3601,-8881,-8879,-7360,1028,-11162,-2751,-9347,2832,-12542,-10039,-7886,-11486,-12268,-10699,3063,-11590,-4647,-9590,3873,-11681,-10543,-8210,-11971,-12743,-10149,3578,-12027,-7751,-10538,-1727,-12830,-10993,-1403,-11639,-7922,-11045,3555,-12227,-11372,-5600,-11992,-11557,-11235,3124,-11461,-11998,-9654,-11469,-11138,-11661,2322,-11735,-11622,-4210,-10842,-6928,-11417,-1044,-10923,-11103,2621,-10341,-9717,-11013,-9326,-10180,-10351,2523,-10603,-9466,-5985,-10083,-7562,-9793,-1310,-10675,-9859,2332,-10343,-9259,-9640,-8686,-10655,-10113,1467,-11495,-10007,-9136,-10098,-10323,-8825,265,-11225,-9368,-8823,-8709,-13056,-10375,-1051,-12522,-4296,-10921,-2809,-12649,-10313,-10696,615,-15224,-11929,-5958,1839,-14586,-10772,-3691,-502,-14114,-9419,-8634,-2827,-15885,-6924,-12182,-2758,-13936,-17237,-11969,-3488,-4117,-16675,-6244,-12389,-6371,2891,-16559,-13182,-12354,-5626,1251,-12737,-7919,-7177,-4149,2334,-9163,-3770,-5315,-3627,-260,-8143,-3922,-4599,-3294,-3234,-1830,-7800,-4733,-4339,-3024,1418,-5627,-2871,-2516,-1280,-1679,-4965,-6394,-2869,-1683,-2107,1120,-4940,-824,-2002,-1974,-2017,-584,-4439,-1562,-1643,-1456,-938,-3223,-3534,-1085,-905,-1142,234,-3564,-2780,-1230,-683,-1030,1199,-3712,-470,-1036,-1342,-628,-296,-3257,-261,-1000,-969,-571,-1849,-3155,-789,-777,-1126,20,-2985,-2922,-894,-881,-893,490,-2525,-1629,-506,-778,-476,800,-3101,-581,-999,-355,187,-2963,-3047,-1173,-1304,-665,1612,-2776,-912,-960,-540,1241,-2153,-2085,-1198,-797,-299,1043,-1777,-1158,-761,-498,958,-1018,-1107,-936,-668,-63,797,-820,-1092,-591,-580,664,-154,-936,-890,-762,-279,827,-184,-780,-773,-666,-67,663,-220,-649,-845,-454,28,686,-177,-444,-822,-621,-124,465,-80,-477,-683,-736,-301,249,102,-266,-430,-507,-384,-149,345,-316,-438,-225,-376,-393,147,-20,-31,-80,-98,-174,-33,-40,-37,48,33,-10,73,-11,3,-110,-11,-11,50,16,-88,-93,34,97,-78,-117,-145,-17,-11,-168,-203,-191,-106,13,1,-60,-35,-133,-229,-272,-231,-264,-228,-221,-81,-208],"max":[147,167,103,156,87,118,101,190,288,210,296,350,353,500,418,344,316,660,688,844,645,647,732,828,851,954,638,952,1126,1321,1078,1124,1219,1175,912,1622,708,1190,405,1486,852,901,1607,816,1086,1899,721,192,586,1061,423,337,275,510,350,-86,194,-237,275,289,735,739,1057,1111,707,857,817,823,492,1174,2324,736,-320,2554,3607,1149,-1377,4680,6668,634,917,7046,7996,1193,1577,6738,7054,823,2246,6317,6328,1309,3263,6554,5223,1774,2950,6573,5886,2423,3595,7651,6063,2431,3674,7043,3948,1713,3235,6396,3159,1556,3500,6431,1263,1948,3444,6080,-257,1934,3384,6201,-500,1793,3602,5821,-1302,1820,3424,5874,-2106,1708,3491,5436,-1709,1073,3523,5229,-1334,566,3363,4948,-953,698,3724,4762,-201,602,4400,4958,83,911,4809,4847,195,941,4755,3751,942,2112,5908,-924,2163,6048,7138,2682,3037,7760,7064,3027,3644,8048,2764,3579,7061,6919,3413,2699,6844,5141,3327,4745,5896,3911,2404,6580,6406,4528,4195,6186,5434,3984,4523,6386,4930,2166,6345,6077,4620,5737,6610,5275,4247,6385,6340,5272,6232,6147,5728,5609,8018,6127,6147,8099,6932,6724,5362,8275,6829,6402,8491,6837,6242,2767,8346,5188,5655,7774,6737,5931,7806,7411,5751,5757,7710,6263,5723,7536,6075,6275,4320,7991,4120,5902,7679,5710,6151,8018,7640,6556,7021,8503,6052,6888,7606,6330,6917,7669,8017,5955,8502,8144,8265,5415,8440,9416,6757,8613,7724,8406,8299,9431,3119,7514,8977,7685,3276,4446,7741,6728,5139,4699,7657,8578,8836,4558,7620,9015,8073,3952,4749,8593,8788,9070,4609,1931,9849,8500,5670,5468,4662,7669,5509,3665,2835,2191,6645,4094,3784,2427,1174,6602,4803,3499,2179,2431,3604,6228,3654,2538,3897,1286,4973,3401,1177,1620,1607,3875,4026,2017,567,2137,975,3952,3481,917,1171,1195,2155,3758,798,548,1047,2,2311,3393,474,358,593,102,3024,3062,546,97,559,1043,3038,2530,341,830,867,2107,2943,-10,292,502,217,2751,2811,516,412,161,120,3052,2721,350,165,155,423,3494,1920,84,9,-241,2322,2999,573,374,388,109,2418,2534,2,525,275,2047,2903,1612,270,193,1106,2163,2719,-456,172,-189,1499,2502,869,-133,-40,941,1934,2260,-827,-251,-94,1314,1860,1163,-521,-450,613,1293,1751,-143,-655,-284,912,1290,1280,-219,-429,-115,787,1477,661,-214,-388,0,680,1229,609,-206,-387,-116,734,1171,916,221,80,-119,638,850,1003,210,124,-157,-152,591,954,489,209,216,242,292,486,438,169,309,274,67,203,340,279,239,167,343,357,154,413,256,135,390,358,303,307,251,237,319,276,279,429,228,371,370,343,395,436,345,304,214,178,303,336,316,177,179,223,306,78,299]};
  const peak = Math.max(...sample.min.map(Math.abs), ...sample.max.map(Math.abs));
  const numericFields=['yt-wave-width','yt-wave-height','yt-wave-stroke'];
  const dimensions={};
  let customColor=false,customBackground=false;
  function themeColors(){
    const theme=getComputedStyle(app);
    if(!customColor)$('yt-wave-color').value=theme.getPropertyValue('--ml-accent').trim();
    if(!customBackground)$('yt-wave-bg').value=theme.getPropertyValue('--ml-bg').trim();
    drawPreview();
  }
  function drawPreview(){
    const style=$('yt-wave-style').value,filled=style==='fill';
    $('yt-wave-stroke').disabled=filled;
    const messages=[];
    for(const id of numericFields){
      const field=$(id),valid=field.disabled||field.checkValidity();
      field.setAttribute('aria-invalid',String(!valid));
      if(!field.disabled&&valid)dimensions[id]=Number(field.value);
      if(!valid)messages.push(field.labels[0].textContent+'：'+field.min+'–'+field.max+(id==='yt-wave-stroke'?'。':'，限整數。'));
    }
    $('yt-wave-error').textContent=messages.join(' ');$('yt-wave-error').hidden=!messages.length;
    const width=dimensions['yt-wave-width']||1600,height=dimensions['yt-wave-height']||400,stroke=dimensions['yt-wave-stroke']||3;
    const color=$('yt-wave-color').value,background=$('yt-wave-bg').value,transparent=$('yt-wave-transparent').checked;
    if(!['fill','line','bars'].includes(style)||![color,background].every(value=>/^#[\da-f]{6}$/i.test(value)))return;
    const viewport=$('yt-wave-preview'),maxHeight=parseFloat(getComputedStyle(viewport).getPropertyValue('--yt-wave-max-height'))||340;
    const displayWidth=Math.max(1,Math.min(width,viewport.clientWidth||width,width*maxHeight/height));
    const count=style==='bars'?Math.max(2,Math.min(180,Math.floor(displayWidth/Math.max(6,stroke*2)))):sample.min.length;
    const center=height/2,scale=(center-16)/peak,lows=[],highs=[];
    for(let i=0;i<count;i++){
      const start=Math.floor(i*sample.min.length/count),end=Math.ceil((i+1)*sample.min.length/count);
      const lo=Math.min(...sample.min.slice(start,end)),hi=Math.max(...sample.max.slice(start,end));
      const amplitude=Math.max(Math.abs(lo),Math.abs(hi));
      lows.push((style==='bars'?-amplitude:lo)*scale);highs.push((style==='bars'?amplitude:hi)*scale);
    }
    const padding=Math.max(4,stroke*width/displayWidth/2+2),point=(i,value)=>(padding+i*(width-padding*2)/(count-1)).toFixed(2)+' '+(center-value).toFixed(2);
    let d;
    if(style==='bars')d=highs.map((value,i)=>'M'+point(i,value)+'L'+point(i,lows[i])).join('');
    else{
      d=highs.map((value,i)=>(i?'L':'M')+point(i,value)).join('');
      if(filled)d+=lows.map((_,i)=>{const j=count-1-i;return'L'+point(j,lows[j]);}).join('')+'Z';
      else d+=lows.map((value,i)=>(i?'L':'M')+point(i,value)).join('');
    }
    $('yt-wave-preview').innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="yt-wave-title"><title id="yt-wave-title">範例錄音 hello 的波形樣式預覽</title>${transparent?'':`<rect width="100%" height="100%" fill="${background}"/>`}<path d="${d}" fill="${filled?color:'none'}" stroke="${filled?'none':color}" stroke-width="${stroke}" vector-effect="non-scaling-stroke"/></svg>`;
    $('yt-wave-dimensions').textContent=width+' × '+height;
    $('yt-wave-bg').disabled=transparent;
  }
  document.querySelectorAll('.yt-wave-options input,.yt-wave-options select').forEach(input=>{
    const update=()=>{if(input.id==='yt-wave-color')customColor=true;if(input.id==='yt-wave-bg')customBackground=true;drawPreview();};
    input.addEventListener('input',update);input.addEventListener('change',update);
  });
  new MutationObserver(themeColors).observe(document.documentElement,{attributes:true,attributeFilter:['data-user-color-scheme']});
  let previewWidth;
  new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(width!==previewWidth){previewWidth=width;drawPreview();}}).observe($('yt-wave-preview'));
  themeColors();
})();

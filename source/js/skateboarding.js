(() => {
  'use strict';
  const root = document.getElementById('skateboarding');
  if (!root) return;
  const search = document.getElementById('sk-search');
  if (search) {
    const normalize = value => value.normalize('NFKC').toLowerCase().replace(/frontside|\bf\/s\b/g,'fs').replace(/backside|\bb\/s\b/g,'bs').replace(/shove?[ -]?it|shuv[ -]?it/g,'shuvit').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const entries = [...root.querySelectorAll('.sk-trick')].map(element=>({element,text:normalize(element.dataset.search)}));
    const filter = () => {
      const terms = normalize(search.value).split(' ').filter(Boolean);
      let count = 0;
      for (const {element,text} of entries) { element.hidden = !terms.every(term=>text.includes(term)); if (!element.hidden) count++; }
      for (const section of root.querySelectorAll('.sk-category')) section.hidden = ![...section.querySelectorAll('.sk-trick')].some(element=>!element.hidden);
      document.getElementById('sk-search-count').textContent = terms.length ? `${count} 個符合的基本招式` : `${count} 個基本招式`;
      document.getElementById('sk-empty').hidden = count > 0;
    };
    search.addEventListener('input',filter);
    search.form.addEventListener('submit',event=>event.preventDefault());
    search.form.addEventListener('reset',()=>{search.value='';filter();search.focus();});
    filter();
    root.dataset.ready='true';
    return;
  }

  const {trick,sources} = JSON.parse(document.getElementById('sk-trick-data').textContent);
  const player = document.getElementById('sk-player');
  const status = document.getElementById('sk-player-status');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let selected, youtubePlayer, mediaToken=0, apiPromise;
  const make = (tag,text,className) => { const element=document.createElement(tag); if(text)element.textContent=text; if(className)element.className=className; return element; };
  const sourceLink = (url,text) => { const a=make('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a; };
  const localVideo = () => document.getElementById('sk-local-video');
  function stop() {
    mediaToken++;
    localVideo()?.pause();
    youtubePlayer?.destroy();youtubePlayer=undefined;
  }
  function api() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error('影片播放器載入逾時，請重試。')),15000);
      const previous=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);previous?.();resolve(window.YT);};
      const script=make('script');script.src='https://www.youtube.com/iframe_api';
      script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error('無法載入影片播放器，請檢查連線後重試。'));};
      document.head.append(script);
    }).catch(error=>{apiPromise=undefined;throw error;});
    return apiPromise;
  }
  async function loadYoutube(example,token) {
    status.textContent='正在載入示範…';
    try {
      const YT=await api();if(token!==mediaToken)return;
      const frame=make('iframe');frame.id='sk-youtube';frame.title=selected.name+' 示範';
      const url=new URL('https://www.youtube-nocookie.com/embed/'+example.youtube);
      url.search=new URLSearchParams({enablejsapi:'1',origin:location.origin,playsinline:'1',rel:'0',start:String(example.start||0)});
      frame.src=url.href;frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
      player.replaceChildren(frame);
      youtubePlayer=new YT.Player(frame,{events:{
        onReady:event=>{if(token!==mediaToken)return;status.textContent='';event.target.mute();event.target.playVideo();},
        onError:event=>{if(token!==mediaToken)return;status.textContent=([100,101,150].includes(event.data)?'這段示範已移除或不再允許嵌入。請切換其他示範。':'目前無法播放這段示範，請重試或切換其他示範。');},
        onAutoplayBlocked:()=>{if(token===mediaToken)status.textContent='按影片中的播放按鈕即可觀看。';}
      }});
    } catch(error) { if(token===mediaToken){status.textContent=error.message;placeholder(example);} }
  }
  function placeholder(example) {
    const button=make('button','播放示範','sk-play');button.type='button';button.id='sk-play';
    button.append(make('span',sources.find(source=>source.id===example.source).name));
    button.addEventListener('click',()=>{button.disabled=true;loadYoutube(example,mediaToken);});
    player.replaceChildren(button);
  }
  function renderExample(index,clicked) {
    stop();
    const example=selected.examples[index], source=sources.find(source=>source.id===example.source);
    status.textContent='';document.getElementById('sk-caption').textContent=example.file?trick.name+' · 循環示範':example.title.replace(/^How[- ]To Skateboa(?:r|)ding\s*[:-]?\s*/i,'').replace(/^How To:\s*/i,'').replace(/ - Skateboard Trick Tip.*$/i,'');
    document.getElementById('sk-local-controls').hidden=!example.file;
    if(example.file) {
      const video=make('video');video.id='sk-local-video';video.controls=true;video.muted=true;video.loop=true;video.playsInline=true;video.preload='metadata';video.poster=example.poster;video.src=example.file;video.setAttribute('aria-label',selected.name+' 示範');
      video.addEventListener('error',()=>{status.textContent='目前無法載入示範影片，請重試或切換其他示範。';});
      video.playbackRate=Number(document.getElementById('sk-speed').value);
      player.replaceChildren(video);if(!reducedMotion.matches)video.play().catch(()=>{});
    } else if(clicked) loadYoutube(example,mediaToken); else placeholder(example);
    const examples=document.getElementById('sk-examples');examples.replaceChildren();
    document.getElementById('sk-example-picker').hidden=selected.examples.length<2;
    document.getElementById('sk-example-summary').textContent=`切換示範 · ${selected.examples.length}`;
    if(selected.examples.length>1)selected.examples.forEach((item,i)=>{
      const title=item.title?.replace(/^How[- ]To Skateboa(?:r|)ding\s*[:-]?\s*/i,'').replace(/^How To:\s*/i,'').replace(/\s+with\s+.+$/i,'').replace(/ - Skateboard Trick Tip.*$/i,'');
      const label=item.file?'本站循環示範':(title||selected.name)+' · '+(item.performer||item.publisher||sources.find(source=>source.id===item.source).name);
      const button=make('button',label);button.type='button';button.setAttribute('aria-pressed',String(i===index));button.addEventListener('click',()=>renderExample(i,true));examples.append(button);
    });
    const credit=document.getElementById('sk-credit');credit.replaceChildren();
    const original=make('p');original.append(sourceLink(example.sourceUrl,source.name+' · 原始來源'));credit.append(original);
    if(example.credit){const text=make('p');text.append(`影片與預覽圖：${example.credit.author} · `,sourceLink(example.credit.licenseUrl,example.credit.license),`。${example.credit.changes}`);credit.append(text);}
  }
  function selectVariation(id,clicked=false) {
    selected=trick.variations.find(variation=>variation.id===id)||trick.variations[0];
    for(const a of root.querySelectorAll('[data-variation]')) { if(a.dataset.variation===selected.id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current'); }
    renderExample(0,clicked);
  }
  root.querySelectorAll('[data-variation]').forEach(a=>a.addEventListener('click',event=>{
    event.preventDefault();history.pushState(null,'','#'+a.dataset.variation);selectVariation(a.dataset.variation,true);
  }));
  window.addEventListener('hashchange',()=>selectVariation(location.hash.slice(1)));
  document.getElementById('sk-toggle-play').addEventListener('click',()=>{const video=localVideo();if(!video)return;if(video.paused)video.play().catch(()=>{});else video.pause();});
  document.getElementById('sk-replay').addEventListener('click',()=>{const video=localVideo();if(video){video.currentTime=0;video.play().catch(()=>{});}});
  document.getElementById('sk-speed').addEventListener('change',event=>{const video=localVideo();if(video)video.playbackRate=Number(event.target.value);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){localVideo()?.pause();youtubePlayer?.pauseVideo?.();}});
  reducedMotion.addEventListener('change',event=>{if(event.matches)localVideo()?.pause();});
  selectVariation(location.hash.slice(1));
  root.dataset.ready='true';
})();

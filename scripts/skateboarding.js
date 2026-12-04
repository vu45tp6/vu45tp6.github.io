'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const link = (url, label) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
const route = trick => `/skateboarding/${trick.id}/`;
const total = tricks => tricks.reduce((count, trick) => count + trick.variations.length, 0);

// Standard Hexo data + generator; Fluid remains an unmodified npm theme.
hexo.extend.generator.register('skateboarding', function(locals) {
  const data = locals.data.skateboarding;
  assert(data?.tricks?.length, 'Missing skateboard catalog.');
  const { categories, tricks, sources, checked } = data;
  const categoryIds = new Set(categories.map(category => category.id));
  const sourceIds = new Set(sources.map(source => source.id));
  const ids = new Set();
  for (const trick of tricks) {
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trick.id) && !ids.has(trick.id), 'Invalid or duplicate trick: ' + trick.id);
    ids.add(trick.id);
    assert(categoryIds.has(trick.category) && trick.summary && trick.variations.length, 'Incomplete trick: ' + trick.id);
    const variations = new Set();
    for (const variation of trick.variations) {
      assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(variation.id) && !variations.has(variation.id), 'Duplicate variation: ' + trick.id + '/' + variation.id);
      variations.add(variation.id);
      assert(variation.examples.length, 'No playable example: ' + variation.id);
      for (const example of variation.examples) {
        assert(sourceIds.has(example.source) && /^https:\/\//.test(example.sourceUrl), 'Missing source: ' + variation.id);
        assert(Boolean(example.youtube) !== Boolean(example.file), 'Choose one media type: ' + variation.id);
        if (example.youtube) assert(/^[\w-]{11}$/.test(example.youtube), 'Invalid video ID.');
        if (example.start !== undefined) assert(Number.isInteger(example.start) && example.start >= 0, 'Invalid start time.');
        if (example.file) {
          for (const file of [example.file, example.poster]) {
            assert(/^\/skateboarding\/media\/[a-z-]+\.(mp4|jpg)$/.test(file), 'Invalid local media path.');
            assert(fs.existsSync(path.join(hexo.source_dir, file.slice(1))), 'Missing media: ' + file);
          }
          assert(example.credit?.author && /^https:\/\/creativecommons.org\/licenses\//.test(example.credit.licenseUrl), 'Missing media license.');
        }
      }
    }
  }

  function shell(content, active) {
    return `<script>document.documentElement.classList.add('skate-page');</script>
<link rel="stylesheet" href="/css/skateboarding.css?v=20261204">
<div class="sk-shell" id="skateboarding">
  <aside class="sk-sidebar"><a class="sk-directory-title" href="/skateboarding/">滑板招式</a>
    <nav aria-label="招式分類">${categories.map(category => `<a href="/skateboarding/#${category.id}"${active===category.id?' aria-current="page"':''}>${escape(category.name)}<span>${tricks.filter(trick=>trick.category===category.id).length}</span></a>`).join('')}</nav>
    <a class="sk-source-link" href="/skateboarding/#sources">來源與收錄方式</a>
  </aside>
  <div class="sk-content">${content}</div>
</div><script src="/js/skateboarding.js?v=20261204" defer></script>`;
  }
  const entry = (url, title, content, description) => ({
    path: url,
    layout: 'page',
    data: { title, description, layout:'page', __page:true, banner_img_height:1, comments:false, comment:false, date:new Date(checked+'T00:00:00+08:00'), content }
  });

  const index = `<header class="sk-heading"><h1>滑板招式</h1><p>${tricks.length} 個基本招式 · ${total(tricks)} 個已記錄項目與變化</p></header>
  <form class="sk-search" role="search"><label for="sk-search">搜尋招式、站姿或滑手</label><div class="sk-search-row"><input id="sk-search" type="search" placeholder="例如 Shuvit、FS、Nollie、卡招" autocomplete="off"><button type="reset">清除</button></div></form>
  <p class="sk-search-count" id="sk-search-count" role="status" aria-live="polite"></p>
  <div id="sk-catalog">${categories.map(category => `<section class="sk-category" id="${category.id}"><header><h2>${escape(category.name)}</h2><p>${escape(category.description)}</p></header><div class="sk-trick-list">${tricks.filter(trick=>trick.category===category.id).map(trick => {
    const search = [trick.name, trick.summary, ...(trick.aliases||[]), category.name, ...trick.variations.flatMap(variation=>[variation.name,...variation.examples.flatMap(example=>[example.performer||'',example.title||''])])].join(' ');
    return `<a class="sk-trick" href="${route(trick)}" data-search="${escape(search)}"><span>${escape(trick.name)}</span><span class="sk-trick-count">${trick.variations.length} 項</span></a>`;
  }).join('')}</div></section>`).join('')}</div>
  <p id="sk-empty" hidden>找不到符合的招式。</p>
  <section class="sk-sources" id="sources"><h2>來源與收錄方式</h2>
    <p>依基本動作分類，頁內列出有示範記錄的方向、站姿與組合。FS／BS 是方向；Switch／Fakie／Nollie 是站姿或起跳方式，不自動排列出未經證實的變化。</p>
    <p>收錄範圍以以下來源及可在本站播放的示範為準；這不是全球統一或封閉的完整招式名冊。來源核對：<time datetime="${checked}">${checked}</time>。</p>
    <ul>${sources.map(source=>`<li>${link(source.url,source.name)}</li>`).join('')}</ul>
    <p>Ollie、Pop Shuvit、Kickflip 的本站片段與預覽圖依原授權標示作者，剪輯後保留授權。其他示範使用原發布者的官方嵌入播放器。</p>
  </section>`;
  const pages = [entry('skateboarding/index.html', '滑板招式', shell(index), '依分類瀏覽滑板基本招式，查看有影片記錄的 FS、BS、Switch、Fakie、Nollie 與組合變化。')];

  for (const trick of tricks) {
    const category = categories.find(category=>category.id===trick.category);
    const first = trick.variations[0], example = first.examples[0];
    const source = sources.find(source=>source.id===example.source);
    const local = example.file ? `<video id="sk-local-video" controls muted loop playsinline preload="metadata" poster="${example.poster}" aria-label="${escape(first.name)} 示範"><source src="${example.file}" type="video/mp4"></video>` : `<button type="button" class="sk-play" id="sk-play">播放示範<span>${escape(source.name)}</span></button>`;
    const fallback = example.youtube ? `<noscript><iframe title="${escape(first.name)} 示範" src="https://www.youtube-nocookie.com/embed/${example.youtube}?start=${example.start||0}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></noscript>` : '';
    const content = `<a class="sk-back" href="/skateboarding/#${category.id}">滑板招式 / ${escape(category.name)}</a>
    <header class="sk-heading"><h1>${escape(trick.name)}</h1><p class="sk-summary">${escape(trick.summary)}</p></header>
    <div class="sk-detail">
      <div class="sk-demonstration"><figure class="sk-figure"><div class="sk-player" id="sk-player">${local}${fallback}</div><figcaption id="sk-caption">${escape(first.name)}</figcaption></figure>
        <div class="sk-playback" id="sk-local-controls"${example.file?'':' hidden'}><button type="button" id="sk-toggle-play">播放 / 暫停</button><button type="button" id="sk-replay">重播</button><label for="sk-speed">速度</label><select id="sk-speed"><option value="1">1×</option><option value="0.5">0.5×</option><option value="0.25">0.25×</option></select></div>
        <p class="sk-player-status" id="sk-player-status" role="status" aria-live="polite"></p>
        <details class="sk-example-picker" id="sk-example-picker" hidden><summary id="sk-example-summary">切換示範</summary><div class="sk-examples" id="sk-examples" aria-label="示範來源"></div></details>
        <div class="sk-credit" id="sk-credit"><p>${link(example.sourceUrl,source.name)}</p>${example.credit?`<p>影片與預覽圖：${escape(example.credit.author)} · ${link(example.credit.licenseUrl,example.credit.license)}。${escape(example.credit.changes)}</p>`:''}</div>
      </div>
      <section class="sk-variations${trick.variationLabel?' sk-foot-positions':''}" aria-labelledby="sk-variation-heading"><h2 id="sk-variation-heading">${escape(trick.variationLabel||'已記錄的變化')} <span>${trick.variations.length}</span></h2><nav aria-label="示範變化">${trick.variations.map((variation,index)=>`<a href="#${variation.id}" data-variation="${variation.id}"${index===0?' aria-current="true"':''}>${escape(variation.name)}<span>${variation.examples.length>1?variation.examples.length+' 段示範':''}</span></a>`).join('')}</nav></section>
    </div>
    <p class="sk-detail-note">變化依原來源名稱整理。FS／BS 的判讀需配合障礙物或轉向情境；示範未標明的方向與站姿不另行推定。</p>
    <script type="application/json" id="sk-trick-data">${JSON.stringify({trick,sources}).replace(/</g,'\\u003c')}</script>`;
    pages.push(entry(`skateboarding/${trick.id}/index.html`, trick.name+' · 滑板招式', shell(content,trick.category), trick.summary));
  }
  hexo.log.info('Skateboarding catalog: %s base tricks, %s recorded variations.', tricks.length, total(tricks));
  return pages;
});

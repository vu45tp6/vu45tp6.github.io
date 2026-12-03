(function () {
  'use strict';
  const app = document.getElementById('matrix-lab');
  if (!app) return;
  const $ = id => document.getElementById(id), lab = window.MatrixEngine, tex = window.MatrixTypesetting;
  let view = location.hash === '#quadratic-form' ? 'quadratic' : 'decomposition';
  let state, sequence = 0, proofJob, plotlyPromise, plotCache, domainChosen = false, sliceKey = '';
  let free = [], dimension = 0, fixed = {};
  let computeWorker, computeSequence = 0, fallbackSession, proofWorker, proofSource;
  const computeJobs = new Map(), proofCache = new Map();
  function compute(action, payload) {
    const fallback = () => {
      app.dataset.execution = 'main';
      fallbackSession ||= MatrixComputation.createSession();
      return Promise.resolve().then(() => fallbackSession.run(action, payload));
    };
    if (!window.Worker) return fallback();
    if (!computeWorker) {
      try { computeWorker = new Worker('/js/matrix/compute-worker.js?v=20261203-2'); } catch (_) { return fallback(); }
      app.dataset.execution = 'worker';
      computeWorker.onmessage = event => {
        const job = computeJobs.get(event.data.id);
        if (!job) return;
        clearTimeout(job.timer); computeJobs.delete(event.data.id);
        if (event.data.error) job.reject(new Error(event.data.error)); else job.resolve(event.data.result);
      };
      computeWorker.onerror = () => stopCompute('背景計算模組載入失敗，請重新整理後重試。');
    }
    return new Promise((resolve, reject) => {
      const id = ++computeSequence, timer = setTimeout(() => stopCompute('計算時間過長，請調整輸入後重試。'), 20000);
      computeJobs.set(id, { resolve, reject, timer });
      try { computeWorker.postMessage({ id, action, payload }); }
      catch (_) { clearTimeout(timer); computeJobs.delete(id); reject(new Error('無法傳送計算資料。')); }
    });
  }
  function stopCompute(message) {
    computeWorker?.terminate(); computeWorker = null;
    for (const job of computeJobs.values()) { clearTimeout(job.timer); job.reject(new Error(message)); }
    computeJobs.clear();
  }
  function cancelProof() {
    if (!proofJob) return;
    const job = proofJob; proofJob = null; clearTimeout(job.timer);
    job.worker.terminate(); if (proofWorker === job.worker) proofWorker = null;
    job.resolve({});
  }
  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function template() {
    const source = $('ml-template-size').value.trim(), size = Number(source);
    const valid = /^\d+$/.test(source) && Number.isInteger(size) && size >= 1 && size <= 12;
    $('ml-template-size').setAttribute('aria-invalid', String(!valid)); $('ml-copy-template').disabled = !valid;
    $('ml-template-preview').hidden = !valid;
    $('ml-template-size').title = valid ? '' : 'n 請輸入 1～12 的整數。';
    $('ml-copy-template').textContent = '複製格式'; $('ml-template-status').textContent = valid ? '' : 'n 請輸入 1～12 的整數。';
    if (!valid) { $('ml-template-preview').textContent = ''; return; }
    const row = Array(size).fill('0').join(' ');
    $('ml-template-preview').textContent = '[' + Array(size).fill(row).join(';\n ') + ']';
  }
  $('ml-template-size').addEventListener('input', template);
  $('ml-copy-template').addEventListener('click', async () => {
    const text = $('ml-template-preview').textContent;
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch (_) { /* Fall back when the Clipboard API is unavailable. */ }
    if (!copied) {
      const field = element('textarea'); field.value = text; field.setAttribute('aria-hidden', 'true');
      field.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.append(field); field.select();
      try { copied = document.execCommand('copy'); } catch (_) { /* Leave the format selectable for manual copying. */ }
      field.remove(); $('ml-copy-template').focus();
    }
    if (copied) {
      $('ml-copy-template').textContent = '已複製';
      $('ml-template-status').textContent = '已複製 ' + $('ml-template-size').value + ' × ' + $('ml-template-size').value + ' 格式。';
    } else {
      const selection = window.getSelection(), range = document.createRange(); range.selectNodeContents($('ml-template-preview'));
      selection.removeAllRanges(); selection.addRange(range);
      $('ml-copy-template').textContent = '請手動複製'; $('ml-template-status').textContent = '格式已選取，請手動複製。';
    }
  });
  template();
  $('ml-plot-fullscreen').hidden = !document.fullscreenEnabled;
  $('ml-plot-fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === $('ml-plot-panel')) await document.exitFullscreen();
      else await $('ml-plot-panel').requestFullscreen();
    } catch (_) {
      $('ml-geometry-message').textContent = '瀏覽器未允許全螢幕。'; $('ml-geometry-message').hidden = false;
    }
  });
  document.addEventListener('fullscreenchange', () => {
    $('ml-plot-fullscreen').textContent = document.fullscreenElement === $('ml-plot-panel') ? '退出全螢幕' : '全螢幕';
    requestAnimationFrame(() => { if (window.Plotly && $('ml-plot')._fullLayout) Plotly.Plots.resize($('ml-plot')); });
  });
  function math(id, source, display = true) {
    const host = $(id);
    if (host.dataset.tex === source && host.dataset.display === String(display) && host.childElementCount) return;
    katex.render(source, host, { displayMode: display, throwOnError: true, trust: false, strict: 'error' });
    host.dataset.tex = source; host.dataset.display = String(display);
  }
  function setView() {
    const quadratic = view === 'quadratic';
    app.dataset.view = view;
    $('ml-title').textContent = quadratic ? 'Quadratic form' : 'Matrix decomposition';
    document.querySelectorAll('[data-view]').forEach(link => {
      if (link.dataset.view === view) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    });
    $('ml-method-controls').hidden = quadratic; $('ml-method').disabled = quadratic;
    $('ml-plot-controls').hidden = !quadratic;
    $('ml-level').disabled = !quadratic; $('ml-bound').disabled = !quadratic;
    $('ml-slice-settings').hidden = !quadratic;
    $('ml-output').hidden = quadratic || !state; $('ml-geometry').hidden = !quadratic || !state;
  }
  function exactProof(candidate, id) {
    if (proofSource !== candidate.source) {
      cancelProof(); proofWorker?.terminate(); proofWorker = null;
      proofSource = candidate.source; proofCache.clear();
    }
    if (proofCache.has(candidate.result.method)) return Promise.resolve(proofCache.get(candidate.result.method));
    cancelProof();
    return new Promise(resolve => {
      if (!window.Worker) return resolve({});
      try { proofWorker ||= new Worker('/js/matrix/exact-worker.js?v=20261203-2'); } catch (_) { return resolve({}); }
      const worker = proofWorker;
      function done(proof, cacheable = false) {
        if (proofJob && proofJob.worker === worker) { clearTimeout(proofJob.timer); proofJob = null; }
        if (cacheable && proofSource === candidate.source) proofCache.set(candidate.result.method, proof);
        resolve(proof || {});
      }
      function failed() { worker.terminate(); if (proofWorker === worker) proofWorker = null; done({}); }
      const timer = setTimeout(failed, 4500);
      proofJob = { worker, timer, resolve };
      worker.onmessage = event => { if (event.data.id === id) done(event.data.proof, true); };
      worker.onerror = failed;
      worker.postMessage({ id, input: candidate.parsed.exact, result: candidate.result, properties: candidate.properties });
    });
  }
  function decomposition() {
    const result = state.result, props = state.properties, proof = state.proof;
    $('ml-decomposition').dataset.method = result.method; $('ml-decomposition').dataset.status = result.status;
    $('ml-decomposition').dataset.exact = String(Boolean(proof.exact));
    $('ml-unavailable').hidden = result.status === 'ok';
    if (result.status === 'ok') math('ml-equation', tex.equation(state.rows, result, state.input, proof));
    else {
      $('ml-equation').replaceChildren();
      $('ml-unavailable').textContent = result.status === 'warning' ? '無法得到穩定的數值結果。' : result.note || '此矩陣不適用所選的分解。';
    }
    const rank = proof.rank === undefined ? props.rank : proof.rank, nullity = state.rows[0].length - rank;
    const numericalRank = proof.rank === undefined;
    math('ml-dimension', 'A\\in\\mathbb ' + (state.parsed.isReal ? 'R' : 'C') + '^{' + props.shape[0] + '\\times ' + props.shape[1] + '}');
    $('ml-rank-title').textContent = numericalRank ? 'Numerical rank' : 'Rank';
    $('ml-nullity-title').textContent = numericalRank ? 'Numerical nullity' : 'Nullity';
    math('ml-rank', '\\operatorname{rank}' + (numericalRank ? '_{\\mathrm{num}}' : '') + '(A)=' + rank);
    math('ml-nullity', (numericalRank ? '\\operatorname{nullity}_{\\mathrm{num}}(A)' : '\\dim\\ker A') + '=' + nullity);
    const types = [];
    if (props.shape[0] !== props.shape[1]) types.push('Rectangular');
    else {
      if (props.hermitian) types.push(props.isReal ? 'Symmetric' : 'Hermitian');
      else if (props.normal && proof.normal !== false) types.push('Normal');
      else types.push('General');
      if (rank < props.shape[0]) types.push(numericalRank ? 'Numerically singular' : 'Singular');
      if (props.definiteness && props.definiteness !== 'Zero') types.push(props.definiteness);
    }
    $('ml-matrix-type').textContent = types.join(', ');
    document.querySelectorAll('[data-square]').forEach(row => row.hidden = !props.spectrum);
    if (props.spectrum) {
      const exact = proof.propertyTex || {};
      math('ml-determinant', '\\det A' + (exact.determinant ? '=' + exact.determinant : '\\approx ' + tex.complex(props.determinant)));
      math('ml-trace', '\\operatorname{tr}A' + (exact.trace ? '=' + exact.trace : '\\approx ' + tex.complex(props.trace)));
      math('ml-eigenvalues', tex.eigenvalues(props.spectrum, proof));
      math('ml-eigenvector-identity', 'A\\mathbf v=\\lambda\\mathbf v');
      math('ml-eigenvectors', tex.eigenvectors(props.spectrum, proof));
    }
  }
  function loadPlotly() {
    if (window.Plotly) return Promise.resolve(Plotly);
    if (!plotlyPromise) plotlyPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = '/js/matrix/vendor/plotly-gl3d-4.3.1.min.js';
      script.onload = () => resolve(window.Plotly);
      script.onerror = () => { plotlyPromise = null; reject(new Error('繪圖元件載入失敗。')); };
      document.head.append(script);
    });
    return plotlyPromise;
  }
  function variable(index) {
    const n = state.rows.length, complex = $('ml-domain').value === 'complex', principal = $('ml-coordinate').value === 'eigen';
    const base = complex ? (principal ? 'u' : 'z') : (principal ? 'y' : 'x'), j = index % n + 1;
    if (!complex) return { plain: base + ['₁','₂','₃','₄','₅','₆','₇','₈','₉','₁₀','₁₁','₁₂'][j - 1], latex: base + '_{' + j + '}' };
    const part = index < n ? 'Re' : 'Im';
    return { plain: part + ' ' + base + j, latex: '\\operatorname{' + part + '}' + base + '_{' + j + '}' };
  }
  function configureSlice() {
    const n = state.rows.length, complex = $('ml-domain').value === 'complex', total = complex ? 2 * n : n;
    const key = n + ':' + complex;
    if (key !== sliceKey) {
      sliceKey = key; dimension = Math.min(3, total); free = Array.from({ length: dimension }, (_, i) => i); fixed = {};
      $('ml-slice-settings').open = complex || total > 3;
    }
    $('ml-slice-settings').hidden = total < 2;
    $('ml-slice-dimension').querySelector('option[value="3"]').disabled = total < 3;
    $('ml-slice-dimension').value = String(dimension);
    const axes = $('ml-slice-axes'); axes.replaceChildren();
    for (let axis = 0; axis < dimension; axis++) {
      const wrapper = element('div', 'ml-field'), label = element('label', '', ['橫軸','縱軸','第三軸'][axis]);
      const select = element('select'); select.id = 'ml-free-' + axis; label.htmlFor = select.id;
      for (let j = 0; j < total; j++) {
        const option = element('option', '', variable(j).plain); option.value = String(j);
        option.disabled = free.some((value, k) => k !== axis && value === j); select.append(option);
      }
      select.value = String(free[axis]);
      select.addEventListener('change', () => { free[axis] = Number(select.value); calculate(); });
      wrapper.append(label, select); axes.append(wrapper);
    }
    const host = $('ml-fixed-variables'); host.replaceChildren();
    for (let j = 0; j < total; j++) if (!free.includes(j)) {
      const wrapper = element('div', 'ml-field'), label = element('label', '', variable(j).plain + ' =');
      const input = element('input'); input.id = 'ml-fixed-' + j; label.htmlFor = input.id;
      input.value = fixed[j] || '0'; input.inputMode = 'decimal';
      input.addEventListener('change', () => { fixed[j] = input.value; calculate(); });
      wrapper.append(label, input); host.append(wrapper);
    }
    $('ml-component-field').hidden = state.parsed.isReal && !complex;
    if ($('ml-component-field').hidden) $('ml-component').value = 'real';
    return total;
  }
  async function geometry(id) {
    const props = state.properties, n = state.rows.length;
    $('ml-geometry-message').hidden = true;
    if (!props.spectrum) {
      $('ml-plot-panel').hidden = true;
      $('ml-plot').hidden = true; $('ml-slice-settings').hidden = true;
      ['ml-quadratic-equation','ml-coordinate-equation','ml-slice-equation'].forEach(name => $(name).replaceChildren());
      $('ml-geometry-message').textContent = 'Quadratic form 需要方陣。'; $('ml-geometry-message').hidden = false; return;
    }
    if (!domainChosen) $('ml-domain').value = state.parsed.isReal ? 'real' : 'complex';
    const total = configureSlice(), complex = $('ml-domain').value === 'complex', principal = $('ml-coordinate').value === 'eigen';
    if (total < 2) {
      $('ml-plot-panel').hidden = true;
      $('ml-plot').hidden = true; $('ml-geometry-message').textContent = '繪圖至少需要兩個實數座標。'; $('ml-geometry-message').hidden = false; return;
    }
    const part = $('ml-component').value, c = lab.scalar($('ml-level').value), bound = Number($('ml-bound').value);
    if (!Number.isFinite(bound) || bound < .5 || bound > 1000) throw new Error('範圍須介於 0.5 與 1000。');
    const offsets = Array.from({ length: total }, (_, j) => free.includes(j) ? 0 : lab.scalar(fixed[j] || '0'));
    const vector = principal ? (complex ? 'u' : 'y') : (complex ? 'z' : 'x');
    const original = complex ? 'z' : 'x', restricted = !complex && !state.parsed.isReal;
    const star = complex ? '\\mathsf H' : '\\mathsf T';
    const symbol = part === 'imag' ? 'K' : 'H';
    const componentMatrix = part === 'real' ? (props.hermitian ? 'A' : '\\frac{A+A^{\\mathsf H}}{2}') : '\\frac{A-A^{\\mathsf H}}{2\\mathrm i}';
    const realOperator = '\\operatorname{Re}\\!\\left(' + componentMatrix + '\\right)';
    const functionName = (props.hermitian && part === 'real') || (state.parsed.isReal && !complex) ? 'q' : '\\operatorname{' + (part === 'real' ? 'Re' : 'Im') + '}q';
    math('ml-quadratic-equation', 'q(\\mathbf ' + original + ')=\\mathbf ' + original + '^{' + star + '}A\\mathbf ' + original);
    let coordinates;
    if (principal) {
      const operator = restricted ? 'B' : props.hermitian && part === 'real' ? 'A' : symbol;
      coordinates = '\\begin{aligned}\\mathbf ' + original + '&=Q\\mathbf ' + vector + ',\\quad \\mathbf ' + vector + '\\in\\mathbb ' + (complex ? 'C' : 'R') + '^{' + n + '}\\\\[.7em]Q^{' + star + '}' + operator + 'Q&=\\Lambda\\\\[.7em]' + functionName + '(Q\\mathbf ' + vector + ')&=\\sum_{i=1}^{' + n + '}\\lambda_i ' + (complex ? '|' + vector + '_i|^2' : vector + '_i^2');
      if (operator !== 'A') coordinates += '\\\\[.7em]' + operator + '&=' + (restricted ? realOperator : componentMatrix);
      coordinates += '\\end{aligned}';
    } else {
      coordinates = '\\mathbf ' + vector + '\\in\\mathbb ' + (complex ? 'C' : 'R') + '^{' + n + '}';
      if (restricted) coordinates += ',\\quad ' + functionName + '(\\mathbf ' + vector + ')=\\mathbf ' + vector + '^{\\mathsf T}B\\mathbf ' + vector + ',\\quad B=' + realOperator;
      else if (!props.hermitian && (!state.parsed.isReal || complex)) coordinates += ',\\quad ' + functionName + '(\\mathbf ' + vector + ')=\\mathbf ' + vector + '^{\\mathsf H}' + symbol + '\\mathbf ' + vector + ',\\quad ' + symbol + '=' + componentMatrix;
    }
    math('ml-coordinate-equation', coordinates);
    const restrictions = offsets.map((value, j) => free.includes(j) ? null : variable(j).latex + '=' + tex.scalarToken(fixed[j] || '0')).filter(Boolean);
    const level = dimension === 3 ? functionName + '(' + (principal ? 'Q' : '') + '\\mathbf ' + vector + ')=c' : 'h=' + functionName + '(' + (principal ? 'Q' : '') + '\\mathbf ' + vector + '),\\quad h=c';
    math('ml-slice-equation', restrictions.concat(level).join(',\\quad '));
    $('ml-plot-panel').hidden = false; $('ml-plot').hidden = false;
    const payload = { source: state.source, component: part, principal, complex, free, offsets, c, bound };
    const key = JSON.stringify(payload);
    const sampling = plotCache?.key === key ? Promise.resolve(plotCache.slice) : compute('plot', payload).then(slice => {
      if (id === sequence) plotCache = { key, slice };
      return slice;
    });
    const [Plotly, slice] = await Promise.all([loadPlotly(), sampling]);
    if (id !== sequence) return;
    const styles = getComputedStyle(document.documentElement), foreground = styles.getPropertyValue('--ml-ink').trim(), grid = styles.getPropertyValue('--ml-line').trim();
    const axis = label => ({ title: { text: label }, range: [-bound, bound], gridcolor: grid, zerolinecolor: grid, backgroundcolor: 'rgba(0,0,0,0)' });
    const layout = { autosize: true, margin: { l: 30, r: 30, t: 10, b: 30 }, paper_bgcolor: 'rgba(0,0,0,0)', font: { family: 'Arial, sans-serif', color: foreground, size: 12 },
      scene: { xaxis: axis(variable(free[0]).plain), yaxis: axis(variable(free[1]).plain),
        zaxis: dimension === 3 ? axis(variable(free[2]).plain) : { title: { text: part === 'imag' ? 'Im q' : 'q' }, gridcolor: grid, zerolinecolor: grid },
        bgcolor: 'rgba(0,0,0,0)', aspectmode: dimension === 3 ? 'cube' : 'auto', camera: { eye: { x: 1.55, y: 1.55, z: 1.15 } } }, showlegend: false };
    if (!slice.data.length) layout.annotations = [{ text: slice.allspace ? '切片中的所有點皆滿足此等式' : '此取樣範圍內未顯示曲面', x: .5, y: .5, xref: 'paper', yref: 'paper', showarrow: false }];
    await Plotly.react($('ml-plot'), slice.data, layout, { responsive: true, displaylogo: false, scrollZoom: true, modeBarButtons: [['toImage']],
      toImageButtonOptions: { format: 'png', filename: 'quadratic-form', width: 1000, height: 800, scale: 1.5 } });
    $('ml-plot').dataset.slice = JSON.stringify({ free, offsets, complex, component: part, principal });
  }
  async function calculate(event) {
    if (event) event.preventDefault();
    const id = ++sequence;
    cancelProof();
    $('ml-run').disabled = true; $('ml-plot-run').disabled = true;
    $('ml-run').textContent = '計算中'; $('ml-plot-run').textContent = '計算中';
    $('ml-status').textContent = '計算中'; $('ml-error').hidden = true; app.setAttribute('aria-busy', 'true');
    try {
      const source = $('ml-matrix').value, { parsed, properties } = await compute('analyze', { source });
      if (id !== sequence) return;
      const candidate = { source, parsed, rows: parsed.rows, properties, input: tex.inputMatrix(source, parsed.rows, parsed), proof: {} };
      if (view === 'decomposition') {
        candidate.result = await compute('decompose', { source, method: $('ml-method').value });
        if (id !== sequence) return;
        candidate.proof = await exactProof(candidate, id);
      }
      if (id !== sequence) return;
      state = candidate; setView();
      if (view === 'decomposition') decomposition(); else await geometry(id);
      if (id === sequence) $('ml-status').textContent = '已計算';
    } catch (error) {
      if (id !== sequence) return;
      state = null; $('ml-error').textContent = error.message; $('ml-error').hidden = false;
      $('ml-output').hidden = true; $('ml-geometry').hidden = true; $('ml-status').textContent = '';
    } finally {
      if (id === sequence) {
        $('ml-run').disabled = false; $('ml-plot-run').disabled = false;
        $('ml-run').textContent = '計算'; $('ml-plot-run').textContent = '計算'; app.setAttribute('aria-busy', 'false');
      }
    }
  }
  $('ml-form').addEventListener('submit', calculate);
  document.querySelectorAll('[data-view]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault(); view = link.dataset.view; history.replaceState(null, '', link.getAttribute('href')); setView(); calculate();
  }));
  window.addEventListener('hashchange', () => { view = location.hash === '#quadratic-form' ? 'quadratic' : 'decomposition'; setView(); calculate(); });
  $('ml-slice-dimension').addEventListener('change', () => {
    dimension = Number($('ml-slice-dimension').value);
    const total = $('ml-domain').value === 'complex' ? 2 * state.rows.length : state.rows.length;
    free = free.slice(0, dimension);
    for (let i = 0; free.length < dimension && i < total; i++) if (!free.includes(i)) free.push(i);
    calculate();
  });
  $('ml-domain').addEventListener('change', () => { domainChosen = true; calculate(); });
  ['ml-coordinate', 'ml-component'].forEach(id => $(id).addEventListener('change', calculate));
  new MutationObserver(() => { if (view === 'quadratic' && state && app.getAttribute('aria-busy') !== 'true') calculate(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-user-color-scheme'] });
  setView(); calculate();
})();

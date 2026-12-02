(function () {
  'use strict';
  const app = document.getElementById('matrix-lab');
  if (!app) return;
  const $ = id => document.getElementById(id);
  const lab = window.MatrixLab, tex = window.MatrixTypesetting;
  let view = 'decomposition', state = null, running = false, plotlyPromise;

  function math(id, source, display = true) {
    const host = $(id);
    host.dataset.tex = source;
    katex.render(source, host, { displayMode: display, throwOnError: true, trust: false, strict: 'error' });
  }
  function unavailable(result) {
    if (result.status === 'warning') return '無法得到穩定的數值結果。';
    if (result.method === 'ldu') return 'LDU 需要方陣與非零 pivot。';
    if (result.method === 'spectral') return '此分解需要實對稱矩陣。';
    if (result.method === 'cholesky') return 'Cholesky 需要實對稱正定矩陣。';
    if (result.method === 'eigen') {
      if (state.rows.length !== state.rows[0].length) return 'Eigenvalue decomposition 需要方陣。';
      if (result.factors['Im(λ)']) return '此分解需要複數矩陣因子。';
      return '此矩陣未能建立可逆的 V。';
    }
    return '此矩陣不適用所選的分解。';
  }
  function decomposition() {
    const result = lab.decompose(state.rows, $('ml-method').value);
    const host = $('ml-decomposition');
    host.dataset.method = result.method;
    host.dataset.status = result.status;
    $('ml-equation').replaceChildren();
    $('ml-unavailable').hidden = result.status === 'ok';
    if (result.status === 'ok') math('ml-equation', tex.equation(state.rows, result, state.input));
    else $('ml-unavailable').textContent = unavailable(result);
    math('ml-rank', '\\operatorname{rank}(A)=' + state.rank, false);
    $('ml-spectrum').hidden = !state.spectrum;
    if (state.spectrum) {
      math('ml-eigenvalues', tex.eigenvalues(state.spectrum));
      math('ml-eigenvector-identity', 'A\\mathbf v=\\lambda\\mathbf v');
      math('ml-eigenvectors', tex.eigenvectors(state.spectrum));
    }
  }
  function loadPlotly() {
    if (window.Plotly) return Promise.resolve(window.Plotly);
    if (!plotlyPromise) plotlyPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/js/matrix/vendor/plotly-gl3d-4.3.1.min.js';
      script.onload = () => resolve(window.Plotly);
      script.onerror = () => { plotlyPromise = null; reject(new Error('繪圖元件載入失敗。')); };
      document.head.append(script);
    });
    return plotlyPromise;
  }
  async function geometry(c, bound) {
    const rows = state.rows, analysis = state.analysis;
    const eigen = $('ml-coordinate').value === 'eigen';
    $('ml-geometry-message').hidden = true;
    if (!analysis || ![2, 3].includes(rows.length)) {
      $('ml-plot').hidden = true;
      $('ml-quadratic-equation').replaceChildren();
      $('ml-coordinate-equation').replaceChildren();
      $('ml-geometry-message').textContent = 'Quadratic form 需要 2 × 2 或 3 × 3 的實數方陣。';
      $('ml-geometry-message').hidden = false;
      return;
    }
    const base = analysis.symmetric ? 'A' : 'H';
    const q = 'q(\\mathbf x)=\\mathbf x^{\\mathsf T}A\\mathbf x' +
      (analysis.symmetric ? '' : '=\\mathbf x^{\\mathsf T}H\\mathbf x,\\quad H=\\frac{A+A^{\\mathsf T}}{2}');
    math('ml-quadratic-equation', q);
    const coordinate = eigen
      ? '\\mathbf y=Q^{\\mathsf T}\\mathbf x,\\quad Q^{\\mathsf T}' + base + 'Q=\\Lambda,\\quad q(\\mathbf x)=\\sum_{i=1}^{' + rows.length + '}\\lambda_i y_i^2'
      : rows.length === 2 ? 'z=q(\\mathbf x),\\quad z=c' : 'q(\\mathbf x)=c';
    math('ml-coordinate-equation', coordinate);
    $('ml-plot').hidden = false;
    const Plotly = await loadPlotly();
    const data = MatrixPlots.data(eigen ? analysis.D : analysis.H, c, bound, analysis, eigen ? null : analysis.Q);
    const styles = getComputedStyle(document.documentElement);
    const foreground = styles.getPropertyValue('--ml-ink').trim();
    const grid = styles.getPropertyValue('--ml-line').trim();
    const name = eigen ? 'y' : 'x';
    function axis(label) {
      return { title: { text: label }, range: [-bound, bound], gridcolor: grid, zerolinecolor: grid, backgroundcolor: 'rgba(0,0,0,0)' };
    }
    const layout = {
      autosize: true, margin: { l: 0, r: 0, t: 0, b: 0 },
      paper_bgcolor: 'rgba(0,0,0,0)', font: { family: 'Arial, sans-serif', color: foreground, size: 12 },
      scene: {
        xaxis: axis(name + '₁'), yaxis: axis(name + '₂'),
        zaxis: rows.length === 2 ? { title: { text: 'z' }, gridcolor: grid, zerolinecolor: grid } : axis(name + '₃'),
        bgcolor: 'rgba(0,0,0,0)', aspectmode: rows.length === 3 ? 'cube' : 'auto',
        camera: { eye: { x: 1.55, y: 1.55, z: 1.15 } }
      }, showlegend: false
    };
    if (!data.length) layout.annotations = [{
      text: analysis.inertia[2] === 3 && c === 0 ? '所有 x 皆滿足 q(x) = 0' : '此範圍內沒有等高面',
      x: .5, y: .5, xref: 'paper', yref: 'paper', showarrow: false
    }];
    await Plotly.react($('ml-plot'), data, layout, {
      responsive: true, displaylogo: false, scrollZoom: true, modeBarButtons: [['toImage']],
      toImageButtonOptions: { format: 'png', filename: 'quadratic-form', width: 1000, height: 800, scale: 1.5 }
    });
    $('ml-plot').dataset.coordinate = name;
  }
  function setView() {
    const quadratic = view === 'quadratic';
    $('ml-title').textContent = quadratic ? 'Quadratic form' : 'Matrix decomposition';
    $('ml-view').textContent = quadratic ? 'Matrix decomposition' : 'Quadratic form';
    $('ml-method-controls').hidden = quadratic;
    $('ml-method').disabled = quadratic;
    $('ml-plot-controls').hidden = !quadratic;
    $('ml-level').disabled = !quadratic;
    $('ml-bound').disabled = !quadratic;
    $('ml-output').hidden = quadratic || !state;
    $('ml-geometry').hidden = !quadratic || !state;
  }
  async function calculate(event) {
    if (event) event.preventDefault();
    if (running) return;
    running = true;
    $('ml-run').disabled = true; $('ml-view').disabled = true; $('ml-error').hidden = true;
    $('ml-status').textContent = '計算中';
    try {
      if (!lab || !tex || !window.katex) throw new Error('計算或公式元件載入失敗。');
      const source = $('ml-matrix').value, rows = lab.parse(source);
      state = { rows, input: tex.inputMatrix(source, rows), rank: lab.rank(rows), spectrum: lab.spectrum(rows), analysis: lab.analyze(rows) };
      setView();
      if (view === 'decomposition') decomposition();
      else {
        const c = lab.scalar($('ml-level').value), bound = Number($('ml-bound').value);
        if (!Number.isFinite(bound) || bound < .5 || bound > 10) throw new Error('範圍須介於 0.5 與 10。');
        await geometry(c, bound);
      }
      $('ml-status').textContent = '已計算';
    } catch (error) {
      state = null;
      $('ml-error').textContent = error.message; $('ml-error').hidden = false;
      $('ml-output').hidden = true; $('ml-geometry').hidden = true;
      $('ml-status').textContent = '';
    } finally {
      running = false; $('ml-run').disabled = false; $('ml-view').disabled = false;
    }
  }
  $('ml-form').addEventListener('submit', calculate);
  $('ml-view').addEventListener('click', () => {
    view = view === 'decomposition' ? 'quadratic' : 'decomposition';
    setView(); calculate();
  });
  $('ml-coordinate').addEventListener('change', () => { if (view === 'quadratic') calculate(); });
  new MutationObserver(() => {
    if (view === 'quadratic' && state && !running) calculate();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-user-color-scheme'] });
  calculate();
})();

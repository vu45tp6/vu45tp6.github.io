(function () {
  'use strict';
  const figures = [...document.querySelectorAll('[data-qf-kind]')];
  if (!figures.length) return;
  const A3 = [[2, -1, 0], [-1, 2, -1], [0, -1, 2]];
  let runtime;
  const scripts = new Map();
  const svgNS = 'http://www.w3.org/2000/svg';

  function script(url, available) {
    if (available()) return Promise.resolve();
    if (!scripts.has(url)) scripts.set(url, new Promise((resolve, reject) => {
      const element = document.createElement('script');
      element.src = url; element.async = true;
      element.onload = () => available() ? resolve() : reject(new Error('Plot dependency is unavailable.'));
      element.onerror = () => reject(new Error('Plot dependency could not load.'));
      document.head.append(element);
    }));
    return scripts.get(url);
  }
  function dependencies() {
    if (!runtime) runtime = Promise.all([
      script('/js/matrix/vendor/plotly-gl3d-4.3.1.min.js', () => Boolean(window.Plotly)),
      script('/js/matrix/vendor/ml-matrix-6.15.1.js', () => Boolean(window.mlMatrix))
        .then(() => script('/js/matrix/core.js?v=20261202-3', () => Boolean(window.MatrixLab)))
        .then(() => script('/js/matrix/plot-data.js?v=20261203-2', () => Boolean(window.MatrixPlots)))
    ]);
    return runtime;
  }
  function palette(figure) {
    const styles = getComputedStyle(figure);
    const dark = document.documentElement.getAttribute('data-user-color-scheme') === 'dark';
    return {
      ink: styles.getPropertyValue('--qf-ink').trim(),
      muted: styles.getPropertyValue('--qf-muted').trim(),
      line: styles.getPropertyValue('--qf-line').trim(),
      grid: styles.getPropertyValue('--qf-grid').trim(),
      surface: dark ? '#a3a3a3' : '#aaaaaa',
      plane: dark ? '#b0b0b0' : '#c7c7c7'
    };
  }
  function surfaceStyle(color, opacity) {
    return {
      type: 'surface', colorscale: [[0, color], [1, color]], showscale: false, opacity,
      lighting: { ambient: .5, diffuse: .85, specular: .12, roughness: .8 },
      lightposition: { x: 800, y: 600, z: 1200 }
    };
  }
  function bowl(colors) {
    const traces = window.MatrixPlots.sliceData([[5, 4], [4, 5]], [0, 1], [0, 0], 1, 1.2).data;
    Object.assign(traces[0], surfaceStyle(colors.surface, .9));
    traces[2].line.color = colors.ink;
    return traces;
  }
  function ellipsoid(colors) {
    const traces = window.MatrixPlots.sliceData(A3, [0, 1, 2], [0, 0, 0], 1, 1.5).data;
    traces.forEach(trace => Object.assign(trace, surfaceStyle(colors.surface, 1)));
    return traces;
  }
  function layout(figure, colors) {
    // Match the axes, automatic tick spacing, camera and aspect policy in /matrix/.
    const three = figure.dataset.qfKind === 'ellipsoid', bound = three ? 1.5 : 1.2;
    const axis = label => ({
      title: { text: label }, range: [-bound, bound],
      gridcolor: colors.grid, zerolinecolor: colors.grid, backgroundcolor: 'rgba(0,0,0,0)'
    });
    return {
      autosize: true, margin: { l: 30, r: 30, t: 10, b: 30 },
      paper_bgcolor: 'rgba(0,0,0,0)',
      font: { family: 'Arial, sans-serif', color: colors.ink, size: 12 },
      uirevision: figure.dataset.qfKind,
      scene: {
        uirevision: figure.dataset.qfKind,
        xaxis: axis('x₁'), yaxis: axis('x₂'),
        zaxis: three ? axis('x₃') : { title: { text: 'q' }, gridcolor: colors.grid, zerolinecolor: colors.grid },
        bgcolor: 'rgba(0,0,0,0)', aspectmode: three ? 'cube' : 'auto',
        camera: { eye: { x: 1.55, y: 1.55, z: 1.15 } }
      },
      showlegend: false
    };
  }
  function svgNode(tag, attributes = {}, text) {
    const element = document.createElementNS(svgNS, tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function ellipsePanel(principal) {
    const panel = document.createElement('div'); panel.className = 'qf-ellipse-panel';
    const title = document.createElement('div'); title.className = 'qf-panel-title';
    title.textContent = principal ? '主軸座標 Principal' : '原座標 Original';
    const svg = svgNode('svg', { viewBox: '0 0 360 360', role: 'img',
      'aria-label': principal ? '與座標軸對齊的橢圓，半軸長為三分之一與一' : '原座標中的傾斜橢圓，虛線標示兩條互相垂直的主軸' });
    const px = v => 180 + 112 * v, py = v => 180 - 112 * v;
    const line = (a, b, cls) => svg.append(svgNode('line', { x1: px(a[0]), y1: py(a[1]), x2: px(b[0]), y2: py(b[1]), class: cls }));
    for (const value of [-1, -.5, .5, 1]) {
      line([value, -1.2], [value, 1.2], 'qf-grid');
      line([-1.2, value], [1.2, value], 'qf-grid');
    }
    line([-1.25, 0], [1.25, 0], 'qf-axis');
    line([0, -1.25], [0, 1.25], 'qf-axis');
    for (const value of [-1, 1]) {
      svg.append(svgNode('text', { x: px(value), y: py(0) + 20, 'text-anchor': 'middle' }, String(value)));
      svg.append(svgNode('text', { x: px(0) - 10, y: py(value) + 5, 'text-anchor': 'end' }, String(value)));
    }
    const points = [];
    for (let j = 0; j <= 240; j++) {
      const t = 2 * Math.PI * j / 240, u = Math.cos(t) / 3, v = Math.sin(t);
      points.push(principal ? [u, v] : [(u - v) / Math.SQRT2, (u + v) / Math.SQRT2]);
    }
    if (principal) {
      line([0, 0], [1/3, 0], 'qf-half-axis'); line([0, 0], [0, 1], 'qf-half-axis');
      svg.append(svgNode('text', { x: px(1/6), y: py(0) + 42, 'text-anchor': 'middle' }, '1/3'));
    } else {
      const s = Math.SQRT1_2;
      line([-s/3, -s/3], [s/3, s/3], 'qf-principal');
      line([s, -s], [-s, s], 'qf-principal');
      svg.append(svgNode('text', { x: px(s/3) + 9, y: py(s/3) - 9, class: 'qf-axis-note' }, 'q₁'));
      svg.append(svgNode('text', { x: px(-s) - 10, y: py(s) - 8, class: 'qf-axis-note', 'text-anchor': 'end' }, 'q₂'));
    }
    svg.append(svgNode('path', { d: points.map((p, i) => (i ? 'L' : 'M') + px(p[0]).toFixed(3) + ',' + py(p[1]).toFixed(3)).join(' '), class: 'qf-curve' }));
    svg.append(svgNode('text', { x: 328, y: 173, class: 'qf-axis-title' }, principal ? 'y₁' : 'x₁'));
    svg.append(svgNode('text', { x: 190, y: 35, class: 'qf-axis-title' }, principal ? 'y₂' : 'x₂'));
    panel.append(title, svg);
    return panel;
  }
  function drawEllipse(figure) {
    const plot = figure.querySelector('.qf-plot');
    plot.classList.add('qf-ellipse-panels');
    plot.replaceChildren(ellipsePanel(false), ellipsePanel(true));
    figure.dataset.ready = 'true';
  }
  async function draw3D(figure) {
    const state = figure._qf;
    if (state.drawing) { state.dirty = true; return; }
    state.drawing = true;
    try {
      await dependencies();
      const colors = palette(figure);
      const data = figure.dataset.qfKind === 'surface' ? bowl(colors) : ellipsoid(colors);
      const nextLayout = layout(figure, colors);
      const camera = state.plot._fullLayout?.scene?._scene?.getCamera?.() || state.plot.layout?.scene?.camera;
      if (camera) nextLayout.scene.camera = structuredClone(camera);
      await window.Plotly.react(state.plot, data, nextLayout, {
        responsive: true, displaylogo: false, scrollZoom: true,
        modeBarButtons: [['toImage']],
        toImageButtonOptions: { format: 'png', filename: 'quadratic-' + figure.dataset.qfKind, width: 1200, height: 900, scale: 1.5 }
      });
      figure.dataset.ready = 'true';
      figure.querySelector('.qf-toolbar').hidden = false;
      if (!state.resize) {
        state.resize = new ResizeObserver(() => requestAnimationFrame(() => window.Plotly.Plots.resize(state.plot)));
        state.resize.observe(figure.querySelector('.qf-stage'));
      }
    } catch (error) {
      figure.dataset.error = 'true';
      console.warn('Quadratic figure kept its static preview:', error.message);
    } finally {
      state.drawing = false;
      if (state.dirty) { state.dirty = false; draw3D(figure); }
    }
  }
  const observer = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(entry => {
      observer.unobserve(entry.target); draw3D(entry.target);
    });
  }, { rootMargin: '300px' });
  figures.forEach(figure => {
    if (figure.dataset.qfKind === 'ellipse') { drawEllipse(figure); return; }
    figure._qf = { plot: figure.querySelector('.qf-plot') };
    const button = figure.querySelector('[data-qf-fullscreen]');
    if (figure.requestFullscreen) button.addEventListener('click', async () => {
      if (document.fullscreenElement === figure) await document.exitFullscreen();
      else await figure.requestFullscreen();
    });
    else button.hidden = true;
    observer.observe(figure);
  });
  document.addEventListener('fullscreenchange', () => {
    figures.forEach(figure => {
      const button = figure.querySelector('[data-qf-fullscreen]');
      if (button) button.textContent = document.fullscreenElement === figure ? '離開全螢幕' : '全螢幕';
    });
  });
  new MutationObserver(() => figures.filter(figure => figure.dataset.ready === 'true' && figure._qf).forEach(draw3D))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-user-color-scheme'] });
})();

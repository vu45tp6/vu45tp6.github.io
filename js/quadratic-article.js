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
    // The article's fixed 2-by-2 example: x=Qy, q=9*y1^2+y2^2.
    // Polar sampling gives the horizontal section a smooth boundary.
    const x = [], y = [], z = [];
    for (let i = 0; i <= 44; i++) {
      const r = Math.sqrt(2.2) * i / 44, xx = [], yy = [], zz = [];
      for (let j = 0; j <= 96; j++) {
        const angle = 2 * Math.PI * j / 96;
        const u = r * Math.cos(angle) / 3, v = r * Math.sin(angle);
        xx.push((u - v) / Math.SQRT2); yy.push((u + v) / Math.SQRT2); zz.push(r * r);
      }
      x.push(xx); y.push(yy); z.push(zz);
    }
    const ex = [], ey = [], ez = [];
    for (let j = 0; j <= 240; j++) {
      const angle = 2 * Math.PI * j / 240;
      const u = Math.cos(angle) / 3, v = Math.sin(angle);
      ex.push((u - v) / Math.SQRT2); ey.push((u + v) / Math.SQRT2); ez.push(1);
    }
    return [
      { ...surfaceStyle(colors.surface, .84), x, y, z,
        hovertemplate: 'x₁: %{x:.3f}<br>x₂: %{y:.3f}<br>q: %{z:.3f}<extra></extra>' },
      { ...surfaceStyle(colors.plane, .24), x: [-1.2, 1.2], y: [-1.2, 1.2],
        z: [[1, 1], [1, 1]], hoverinfo: 'skip' },
      { type: 'scatter3d', mode: 'lines', x: ex, y: ey, z: ez,
        line: { color: colors.ink, width: 6 }, name: 'q(x)=1',
        hovertemplate: 'x₁: %{x:.3f}<br>x₂: %{y:.3f}<br>q = 1<extra></extra>' },
      { type: 'scatter3d', mode: 'lines', x: ex, y: ey, z: ez.map(() => 0),
        line: { color: colors.muted, width: 4, dash: 'dash' }, hoverinfo: 'skip' }
    ];
  }
  function ellipsoid(colors) {
    // Use the same real quadric sampler and eigensolver as /matrix/.
    const sampled = window.MatrixPlots.sliceData(A3, [0, 1, 2], [0, 0, 0], 1, 1.5).data[0];
    // Weld the duplicate seam and pole vertices before shading the closed surface.
    const rows = sampled.z.length, columns = sampled.z[0].length - 1;
    const x = [], y = [], z = [], i = [], j = [], k = [];
    const vertex = (row, column) => {
      x.push(sampled.x[row][column]); y.push(sampled.y[row][column]); z.push(sampled.z[row][column]);
      return x.length - 1;
    };
    const top = vertex(0, 0);
    for (let row = 1; row < rows - 1; row++) for (let column = 0; column < columns; column++) vertex(row, column);
    const bottom = vertex(rows - 1, 0);
    const index = (row, column) => 1 + (row - 1) * columns + column % columns;
    function face(a, b, c) {
      const u = [x[b]-x[a], y[b]-y[a], z[b]-z[a]], v = [x[c]-x[a], y[c]-y[a], z[c]-z[a]];
      const normal = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
      const center = [x[a]+x[b]+x[c], y[a]+y[b]+y[c], z[a]+z[b]+z[c]];
      if (normal.reduce((sum, value, axis) => sum + value * center[axis], 0) < 0) [b, c] = [c, b];
      i.push(a); j.push(b); k.push(c);
    }
    for (let column = 0; column < columns; column++) {
      face(top, index(1, column), index(1, column + 1));
      face(bottom, index(rows - 2, column), index(rows - 2, column + 1));
      for (let row = 1; row < rows - 2; row++) {
        const a = index(row, column), b = index(row, column + 1);
        const c = index(row + 1, column), d = index(row + 1, column + 1);
        face(a, c, b); face(b, c, d);
      }
    }
    const { lighting, lightposition } = surfaceStyle(colors.surface, .8);
    const traces = [{
      type: 'mesh3d', x, y, z, i, j, k, color: colors.surface, opacity: 1,
      flatshading: false, lighting, lightposition,
      hovertemplate: 'x₁: %{x:.3f}<br>x₂: %{y:.3f}<br>x₃: %{z:.3f}<extra></extra>'
    }];
    const analysis = window.MatrixLab.analyze(A3);
    const styles = ['solid', 'dash', 'dot'];
    analysis.eigenvalues.forEach((lambda, j) => {
      const length = 1 / Math.sqrt(lambda);
      const points = [-1.18, 0, 1.18].map(t => analysis.Q.map(row => t * row[j] * length));
      traces.push({
        type: 'scatter3d', mode: 'lines+markers+text',
        x: points.map(p => p[0]), y: points.map(p => p[1]), z: points.map(p => p[2]),
        line: { color: j === 0 ? colors.ink : colors.muted, width: 5, dash: styles[j] },
        marker: { color: colors.ink, size: [2.5, 0, 2.5] },
        text: [['q₁', 'q₂', 'q₃'][j], '', ['q₁', 'q₂', 'q₃'][j]], textposition: 'top center',
        textfont: { color: colors.ink, size: 15 },
        hovertemplate: 'λ: ' + lambda.toFixed(3) + '<br>半軸長: ' + length.toFixed(3) + '<extra></extra>'
      });
    });
    return traces;
  }
  function layout(figure, colors) {
    const three = figure.dataset.qfKind === 'ellipsoid', bound = three ? 1.5 : 1.2;
    const axis = title => ({
      title: { text: title, font: { size: 16 } }, range: [-bound, bound],
      tickvals: [-1, 0, 1], gridcolor: colors.grid, zerolinecolor: colors.line,
      showbackground: false, showspikes: false, ticks: '', color: colors.ink
    });
    return {
      autosize: true, margin: { l: 12, r: 12, t: 12, b: 18 }, showlegend: false,
      paper_bgcolor: 'rgba(0,0,0,0)',
      font: { family: 'Arial, sans-serif', size: 13, color: colors.ink },
      uirevision: figure.dataset.qfKind,
      scene: {
        uirevision: figure.dataset.qfKind, dragmode: 'orbit', bgcolor: 'rgba(0,0,0,0)',
        xaxis: axis('x₁'), yaxis: axis('x₂'),
        zaxis: three ? axis('x₃') : { ...axis('h'), range: [0, 2.2], tickvals: [0, 1, 2] },
        aspectmode: 'manual', aspectratio: { x: 1, y: 1, z: three ? 1 : .8 },
        camera: { eye: { x: 1.3, y: three ? -1.3 : 1.3, z: .97 } }
      }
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
        modeBarButtons: [['resetCameraDefault3d', 'toImage']],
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

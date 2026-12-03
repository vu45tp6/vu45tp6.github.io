(function (root) {
  const colorscale = [[0, '#b6c8d2'], [1, '#315f7c']];
  function quad(A, x) {
    let sum = 0;
    for (let i = 0; i < A.length; i++) for (let j = 0; j < A.length; j++) sum += x[i] * A[i][j] * x[j];
    return sum;
  }
  function linspace(bound, count) { return Array.from({ length: count }, (_, i) => -bound + 2 * bound * i / (count - 1)); }
  function contour(axis, values, c) {
    const x = [], y = [], z = [];
    function triangle(points) {
      const crossings = [];
      function add(p) {
        if (!crossings.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-12)) crossings.push(p);
      }
      for (let i = 0; i < 3; i++) {
        const a = points[i], b = points[(i + 1) % 3];
        if (a[2] === c) add(a);
        if ((a[2] < c && b[2] > c) || (a[2] > c && b[2] < c)) {
          const t = (c - a[2]) / (b[2] - a[2]);
          add([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), c]);
        }
      }
      if (crossings.length === 2) {
        x.push(crossings[0][0], crossings[1][0], null);
        y.push(crossings[0][1], crossings[1][1], null); z.push(c, c, null);
      }
    }
    for (let i = 0; i < axis.length - 1; i++) for (let j = 0; j < axis.length - 1; j++) {
      const a = [axis[j], axis[i], values[i][j]], b = [axis[j + 1], axis[i], values[i][j + 1]],
        d = [axis[j], axis[i + 1], values[i + 1][j]], e = [axis[j + 1], axis[i + 1], values[i + 1][j + 1]];
      triangle([a, b, e]); triangle([a, e, d]);
    }
    return { type: 'scatter3d', mode: 'lines', x, y, z, line: { color: '#182e3d', width: 5 }, hoverinfo: 'skip' };
  }
  function plotData(A, c, bound, analysis, transform) {
    const size = A.length;
    if (size === 2) {
      const axis = linspace(bound, 51), z = axis.map(y => axis.map(x => quad(A, [x, y])));
      return [
        { type: 'surface', x: axis, y: axis, z, colorscale, showscale: false, opacity: .9,
          hovertemplate: '(%{x:.3g}, %{y:.3g})<br>f: %{z:.4g}<extra></extra>' },
        { type: 'surface', x: [-bound, bound], y: [-bound, bound], z: [[c, c], [c, c]],
          colorscale: [[0, '#b7b7b7'], [1, '#b7b7b7']], opacity: .28, showscale: false, hoverinfo: 'skip' },
        contour(axis, z, c)
      ];
    }
    // Semidefinite zero levels are lower-dimensional sets; render them explicitly.
    if (c === 0 && !(analysis.inertia[0] && analysis.inertia[1])) {
      const nullColumns = analysis.eigenvalues.map((v, i) => Math.abs(v) <= analysis.tolerance ? i : -1).filter(i => i >= 0);
      const toX = y => transform ? transform.map(row => row.reduce((sum, v, j) => sum + v * y[j], 0)) : y;
      if (!nullColumns.length) return [{ type: 'scatter3d', mode: 'markers', x: [0], y: [0], z: [0], marker: { size: 5, color: '#276b77' } }];
      if (nullColumns.length === 1) {
        const points = [-bound, bound].map(t => toX([0, 0, 0].map((_, i) => i === nullColumns[0] ? t : 0)));
        return [{ type: 'scatter3d', mode: 'lines', x: points.map(p => p[0]), y: points.map(p => p[1]), z: points.map(p => p[2]), line: { width: 6, color: '#276b77' } }];
      }
      if (nullColumns.length === 2) {
        const axis = linspace(bound, 15);
        const points = axis.map(t => axis.map(s => {
          const y = [0, 0, 0]; y[nullColumns[0]] = s; y[nullColumns[1]] = t; return toX(y);
        }));
        return [{ type: 'surface', x: points.map(row => row.map(p => p[0])), y: points.map(row => row.map(p => p[1])), z: points.map(row => row.map(p => p[2])), colorscale, opacity: .7, showscale: false }];
      }
      return [];
    }
    const axis = linspace(bound, 41), x = [], y = [], z = [], value = [];
    for (const a of axis) for (const b of axis) for (const d of axis) {
      x.push(a); y.push(b); z.push(d); value.push(quad(A, [a, b, d]));
    }
    if (c < Math.min(...value) || c > Math.max(...value)) return [];
    return [{ type: 'isosurface', x, y, z, value, isomin: c, isomax: c, surface: { count: 1 },
      caps: { x: { show: false }, y: { show: false }, z: { show: false } },
      colorscale, showscale: false, opacity: .8, hovertemplate: '(%{x:.3g}, %{y:.3g}, %{z:.3g})<extra></extra>' }];
  }
  function sliceData(G, free, offsets, c, bound) {
    const dimension = free.length;
    const fixed = offsets.slice(); free.forEach(i => fixed[i] = 0);
    const B = free.map(i => free.map(j => G[i][j]));
    const linear = free.map(i => 2 * G[i].reduce((sum, v, j) => sum + v * fixed[j], 0));
    const constant = quad(G, fixed);
    function value(coordinates) {
      return quad(B, coordinates) + linear.reduce((sum, coefficient, i) => sum + coefficient * coordinates[i], constant);
    }
    if (dimension === 2) {
      const axis = linspace(bound, 61), z = axis.map(y => axis.map(x => value([x, y])));
      return { data: [
        { type: 'surface', x: axis, y: axis, z, colorscale, opacity: .9, showscale: false, hovertemplate: '(%{x:.3g}, %{y:.3g})<br>q: %{z:.4g}<extra></extra>' },
        { type: 'surface', x: [-bound, bound], y: [-bound, bound], z: [[c, c], [c, c]], colorscale: [[0, '#b7b7b7'], [1, '#b7b7b7']], opacity: .25, showscale: false, hoverinfo: 'skip' },
        contour(axis, z, c)
      ] };
    }
    const analysis = MatrixLab.analyze(B);
    const tolerance = 100 * Number.EPSILON * Math.max(1, Math.abs(c), Math.abs(constant), ...B.flat().map(Math.abs), ...linear.map(Math.abs));
    // Complete the square to draw degenerate semidefinite level sets without sampling artifacts.
    if (!(analysis.inertia[0] && analysis.inertia[1])) {
      const center = [0, 0, 0];
      let compatible = true;
      for (let j = 0; j < 3; j++) {
        const projection = linear.reduce((sum, v, i) => sum + analysis.Q[i][j] * v, 0);
        if (Math.abs(analysis.eigenvalues[j]) <= analysis.tolerance) {
          if (Math.abs(projection) > tolerance) compatible = false;
        } else for (let i = 0; i < 3; i++) center[i] -= projection * analysis.Q[i][j] / (2 * analysis.eigenvalues[j]);
      }
      const level = c - constant - .5 * linear.reduce((sum, v, i) => sum + v * center[i], 0);
      if (compatible && Math.abs(level) <= tolerance) {
        if (analysis.inertia[2] === 3) return { data: [], allspace: true };
        const data = plotData(B, 0, bound, analysis, analysis.Q);
        const shift = (array, amount) => array.map(v => Array.isArray(v) ? shift(v, amount) : v === null ? null : v + amount);
        data.forEach(trace => { trace.x = shift(trace.x, center[0]); trace.y = shift(trace.y, center[1]); trace.z = shift(trace.z, center[2]); });
        return { data };
      }
    }
    const axis = linspace(bound, 41), count = axis.length ** 3;
    const x = new Float64Array(count), y = new Float64Array(count), z = new Float64Array(count), values = new Float64Array(count);
    let index = 0, minimum = Infinity, maximum = -Infinity;
    for (const a of axis) for (const b of axis) for (const d of axis) {
      const sample = value([a, b, d]);
      x[index] = a; y[index] = b; z[index] = d; values[index++] = sample;
      minimum = Math.min(minimum, sample); maximum = Math.max(maximum, sample);
    }
    if (c < minimum || c > maximum) return { data: [] };
    return { data: [{ type: 'isosurface', x, y, z, value: values, isomin: c, isomax: c, surface: { count: 1 },
      caps: { x: { show: false }, y: { show: false }, z: { show: false } }, colorscale, showscale: false, opacity: .85,
      hovertemplate: '(%{x:.3g}, %{y:.3g}, %{z:.3g})<extra></extra>' }] };
  }
  root.MatrixPlots = { data: plotData, sliceData };
})(globalThis);

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    root.MatrixLab = require('./core.js');
    require('./plot-data.js');
    module.exports = factory(require('./engine.js'), root.MatrixPlots);
  } else root.MatrixComputation = factory(root.MatrixEngine, root.MatrixPlots);
})(globalThis, function (engine, plots) {
  'use strict';
  function createSession() {
    let matrix;
    const counts = { matrices: 0, decompositions: 0, forms: 0, plots: 0 };
    function getMatrix(source) {
      if (matrix && matrix.source === source) return matrix;
      const parsed = engine.parseInput(source), properties = engine.properties(parsed.rows);
      matrix = { source, parsed, properties, decompositions: new Map(), forms: new Map() };
      counts.matrices++;
      return matrix;
    }
    function run(action, payload = {}) {
      if (action === 'stats') return { ...counts };
      const current = getMatrix(String(payload.source));
      if (action === 'analyze') return { parsed: current.parsed, properties: current.properties };
      if (action === 'decompose') {
        if (!current.decompositions.has(payload.method)) {
          current.decompositions.set(payload.method, engine.decompose(current.parsed.rows, payload.method));
          counts.decompositions++;
        }
        return current.decompositions.get(payload.method);
      }
      if (action === 'plot') {
        const key = JSON.stringify([payload.component, Boolean(payload.principal), Boolean(payload.complex)]);
        if (!current.forms.has(key)) {
          current.forms.set(key, engine.form(current.parsed.rows, payload.component, payload.principal, payload.complex));
          counts.forms++;
        }
        const form = current.forms.get(key);
        if (!form) throw new Error('Quadratic form 需要方陣。');
        const { free, offsets, c, bound } = payload;
        if (![2, 3].includes(free.length) || new Set(free).size !== free.length ||
            free.some(i => !Number.isInteger(i) || i < 0 || i >= form.G.length) ||
            offsets.length !== form.G.length || !offsets.every(Number.isFinite) ||
            !Number.isFinite(c) || !Number.isFinite(bound) || bound < .5 || bound > 1000) throw new Error('切片參數不正確。');
        counts.plots++;
        return plots.sliceData(form.G, free, offsets, c, bound);
      }
      throw new Error('計算項目不正確。');
    }
    return { run };
  }
  return { createSession };
});

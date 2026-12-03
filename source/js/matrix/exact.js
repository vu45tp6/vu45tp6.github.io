(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./vendor/algebrite-1.4.0.js'));
  else root.MatrixExact = factory(root.Algebrite);
})(globalThis, function (cas) {
  'use strict';
  const z = value => typeof value === 'number' ? { re: value, im: 0 } : value;
  const cache = new Map();
  function rational(value, maxDenominator = 10000) {
    for (let q = 1; q <= maxDenominator; q++) {
      const p = Math.round(value * q);
      if (Math.abs(p) < 1e9 && Math.abs(value - p / q) <= 4e-12 * Math.max(1, Math.abs(value))) return q === 1 ? String(p) : p + '/' + q;
    }
    return null;
  }
  function candidate(value) {
    if (cache.has(value)) return cache.get(value);
    let result = rational(value);
    if (!result && Math.abs(value) < 1e5) {
      const square = rational(value * value);
      if (square) {
        const [numerator, denominator = '1'] = square.split('/');
        result = (value < 0 ? '-' : '') + 'sqrt(' + (BigInt(numerator) * BigInt(denominator)) + ')' + (denominator === '1' ? '' : '/' + denominator);
      }
    }
    if (!result && Math.abs(value) < 64) {
      const roots = [2, 3, 5, 6, 7, 10, 11, 13];
      outer: for (const d of roots) for (let a = -16; a <= 16; a += .5) {
        const b = rational((value - a) / Math.sqrt(d), 8);
        if (b && b !== '0') { result = '(' + rational(a, 2) + ')+(' + b + ')*sqrt(' + d + ')'; break outer; }
      }
    }
    cache.set(value, result);
    return result;
  }
  function scalar(value) {
    value = z(value);
    const re = candidate(value.re), im = candidate(value.im);
    return re !== null && im !== null ? '(' + re + ')+(' + im + ')*i' : null;
  }
  const matrixExpression = rows => '[' + rows.map(row => '[' + row.join(',') + ']').join(',') + ']';
  const transpose = rows => rows[0].map((_, j) => rows.map(row => row[j]));
  const adjoint = rows => transpose(rows).map(row => row.map(value => 'conj(' + value + ')'));
  const product = matrices => matrices.map(matrixExpression).reduce((a, b) => 'dot(' + a + ',' + b + ')');
  function zero(expression, dimension = 1) {
    let value = cas.run('simplify(' + expression + ')').trim();
    const explicit = expression.match(/unit\((\d+)\)/);
    if (/\bI\b/.test(value)) value = cas.run('simplify(subst(unit(' + (explicit ? explicit[1] : dimension) + '),I,(' + value + ')))').trim();
    if (value === '0') return true;
    try { return JSON.parse(value).flat(Infinity).every(v => v === 0); } catch (_) { return false; }
  }
  function latex(expression) {
    let text = cas.run('printlatex(simplify(' + expression + '))').trim().replace(/\\sqrt\{-1\}/g, '\\mathrm{i}');
    // Combine positive integer radicals and rationalize their denominators.
    // These are exact display identities, independent of numerical rounding.
    while (/\\sqrt\{\d+\}\\sqrt\{\d+\}/.test(text)) text = text.replace(/\\sqrt\{(\d+)\}\\sqrt\{(\d+)\}/g,
      (_, a, b) => '\\sqrt{' + BigInt(a) * BigInt(b) + '}');
    return text.replace(/\\frac\{(\\sqrt\{(\d+)\}|[1-9]\d*|\\mathrm\{i\})\}\{\(?\\sqrt\{(\d+)\}\)?\}/g,
      (_, numerator, root, denominator) => '\\frac{' + (root ? '\\sqrt{' + BigInt(root) * BigInt(denominator) + '}' : (numerator === '1' ? '' : numerator) + '\\sqrt{' + denominator + '}') + '}{' + denominator + '}');
  }
  function guessMatrix(rows) {
    const converted = rows.map(row => row.map(scalar));
    return converted.some(row => row.some(v => v === null)) ? null : converted;
  }
  function certify(input, result, properties) {
    const output = { exact: false, factorTex: {}, adjointTex: {}, propertyTex: {}, eigenvalueTex: null, eigenvectorTex: null };
    // Numerical results remain available if a larger symbolic problem is not attempted.
    if (input.length > 5 || input[0].length > 5) return output;
    const A = matrixExpression(input), square = input.length === input[0].length;
    try {
      const echelon = input.map(row => row.slice());
      let rank = 0;
      for (let column = 0; column < input[0].length && rank < input.length; column++) {
        let pivot = rank;
        while (pivot < input.length && zero(echelon[pivot][column])) pivot++;
        if (pivot === input.length) continue;
        [echelon[rank], echelon[pivot]] = [echelon[pivot], echelon[rank]];
        for (let i = rank + 1; i < input.length; i++) {
          const ratio = '(' + echelon[i][column] + ')/(' + echelon[rank][column] + ')';
          for (let j = column + 1; j < input[0].length; j++) echelon[i][j] = cas.run('simplify((' + echelon[i][j] + ')-(' + ratio + ')*(' + echelon[rank][j] + '))');
          echelon[i][column] = '0';
        }
        rank++;
      }
      output.rank = rank;
      output.nullity = input[0].length - rank;
      if (square) {
        output.propertyTex.determinant = latex('det(' + A + ')');
        output.propertyTex.trace = latex(input.map((row, i) => '(' + row[i] + ')').join('+'));
        output.normal = zero('dot(' + matrixExpression(adjoint(input)) + ',' + A + ')-dot(' + A + ',' + matrixExpression(adjoint(input)) + ')');
      }
      if (result.status === 'ok' && !(result.method === 'rank' && !result.rank)) {
        const f = {};
        for (const [name, rows] of Object.entries(result.factors)) {
          f[name] = guessMatrix(rows);
          if (!f[name]) return finishProperties();
        }
        let products = [], checks = [];
        if (result.method === 'lu') products = [[adjoint(f.P), f.L, f.U]];
        if (result.method === 'ldu') products = [[adjoint(f.P), f.L, f.D, f.U]];
        if (result.method === 'qr') {
          products = [[f.Q, f.R, ...(f.P ? [adjoint(f.P)] : [])]];
          checks.push(product([adjoint(f.Q), f.Q]) + '-unit(' + f.Q[0].length + ')');
        }
        if (result.method === 'svd') {
          products = [[f.U, f['Σ'], adjoint(f.V)]];
          checks.push(product([adjoint(f.U), f.U]) + '-unit(' + f.U[0].length + ')');
          checks.push(product([adjoint(f.V), f.V]) + '-unit(' + f.V[0].length + ')');
        }
        if (result.method === 'eigen') {
          products = [[f.V, f['Λ'], f['V⁻¹']]];
          checks.push(product([f.V, f['V⁻¹']]) + '-unit(' + f.V.length + ')');
          checks.push(product([input, f.V]) + '-' + product([f.V, f['Λ']]));
        }
        if (result.method === 'spectral') {
          products = [[f.Q, f['Λ'], adjoint(f.Q)]];
          checks.push(product([adjoint(f.Q), f.Q]) + '-unit(' + f.Q.length + ')');
        }
        if (result.method === 'cholesky') products = [[adjoint(f.R), f.R]];
        if (result.method === 'polar') products = [[f.W, f.Hright], [f.Hleft, f.W]];
        if (result.method === 'rank') products = [[f.C, f.F]];
        if (products.length && products.every(p => zero(A + '-' + product(p), input.length)) && checks.every(check => zero(check))) {
          output.exact = true;
          for (const [name, matrix] of Object.entries(f)) {
            output.factorTex[name] = matrix.map(row => row.map(latex));
            output.adjointTex[name] = adjoint(matrix).map(row => row.map(latex));
          }
        }
      }
    } catch (_) { /* Unproved expressions retain the approximation sign. */ }
    return finishProperties();
    function finishProperties() {
      if (!properties.spectrum || !square) return output;
      try {
        const values = properties.spectrum.eigenvalues.map(scalar);
        if (values.every(v => v !== null)) {
          const variable = 'matrix_exact_lambda';
          const polynomialMatrix = input.map((row, i) => row.map((v, j) => (i === j ? variable : '0') + '-(' + v + ')'));
          const expected = values.map(value => '(' + variable + '-(' + value + '))').join('*');
          if (zero('det(' + matrixExpression(polynomialMatrix) + ')-(' + expected + ')')) output.eigenvalueTex = values.map(latex);
        }
        const pairs = [];
        for (const pair of properties.spectrum.eigenvectors) {
          const value = scalar(pair.value), vector = guessMatrix(pair.vector.map(v => [v]));
          if (!value || !vector) { pairs.push(null); continue; }
          const expression = matrixExpression(vector);
          if (zero('dot(' + A + ',' + expression + ')-(' + value + ')*' + expression) &&
              zero('dot(' + matrixExpression(adjoint(vector)) + ',' + expression + ')-[[1]]')) {
            pairs.push({ value: latex(value), vector: vector.map(row => row.map(latex)) });
          } else pairs.push(null);
        }
        output.eigenvectorTex = pairs;
      } catch (_) { /* Exact eigenpairs are optional and independently certified. */ }
      return output;
    }
  }
  return { certify, candidate, latex, zero, matrixExpression };
});

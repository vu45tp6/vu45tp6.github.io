(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MatrixTypesetting = factory();
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const labels = { lu: 'LU', ldu: 'LDU', qr: 'QR', svd: 'SVD', eigen: 'Eigenvalue decomposition',
    spectral: 'Spectral decomposition', cholesky: 'Cholesky', polar: 'Polar decomposition', rank: 'Rank decomposition' };
  function number(value, digits = 6) {
    if (value === 0) return '0';
    const rounded = Number(value.toPrecision(digits));
    const text = String(rounded);
    if (!/[eE]/.test(text)) return text;
    const [coefficient, exponent] = text.split(/[eE]/);
    return coefficient + '\\times 10^{' + Number(exponent) + '}';
  }
  function complex(value, cutoff = 0) {
    const re = Math.abs(value.re) <= cutoff ? 0 : value.re;
    const im = Math.abs(value.im) <= cutoff ? 0 : value.im;
    if (!im) return number(re);
    const imaginary = Math.abs(im) === 1 ? '\\mathrm{i}' : number(Math.abs(im)) + '\\mathrm{i}';
    return (re ? number(re) : '') + (im < 0 ? '-' : re ? '+' : '') + imaginary;
  }
  function matrix(rows, shape) {
    if (!rows.length || !rows[0].length) {
      const m = shape ? shape[0] : rows.length, n = shape ? shape[1] : 0;
      return '\\left[\\,\\right]_{' + m + '\\times ' + n + '}';
    }
    const largest = Math.max(...rows.flat().map(Math.abs));
    return '\\begin{bmatrix}' + rows.map(row => row.map(value => number(Math.abs(value) < largest * 1e-12 ? 0 : value)).join('&')).join('\\\\') + '\\end{bmatrix}';
  }
  function scalarToken(token) {
    const parts = String(token).trim().split('/');
    function exactNumber(value) {
      const text = String(Number(value));
      if (!/[eE]/.test(text)) return text;
      const [mantissa, exponent] = text.split(/[eE]/);
      return mantissa + '\\times10^{' + Number(exponent) + '}';
    }
    return parts.length === 2 ? '\\frac{' + exactNumber(parts[0]) + '}{' + exactNumber(parts[1]) + '}' : exactNumber(parts[0]);
  }
  // The input has already been validated by MatrixLab.parse. Keep typed fractions.
  function inputMatrix(text, rows) {
    if (text.trim().startsWith('[[')) return '\\begin{bmatrix}' + rows.map(row => row.map(String).map(scalarToken).join('&')).join('\\\\') + '\\end{bmatrix}';
    const clean = text.trim().replace(/^\[/, '').replace(/\]$/, '').trim().replace(/;[ \t]*(?:\r?\n[ \t]*)+/g, ';');
    return '\\begin{bmatrix}' + clean.split(/;|\r?\n/).map(row => row.trim().split(/[\s,]+/).map(scalarToken).join('&')).join('\\\\') + '\\end{bmatrix}';
  }
  const transpose = rows => rows[0].map((_, j) => rows.map(row => row[j]));
  const factor = (symbol, rows, shape) => '\\underbrace{' + matrix(rows, shape) + '}_{' + symbol + '}';
  function equation(rows, result, input) {
    const f = result.factors, m = rows.length, n = rows[0].length;
    let symbolic, product, second;
    if (result.method === 'lu') {
      symbolic = 'P^{\\mathsf T}LU';
      product = factor('P^{\\mathsf T}', transpose(f.P)) + factor('L', f.L) + factor('U', f.U);
    } else if (result.method === 'ldu') {
      symbolic = 'P^{\\mathsf T}LDU';
      product = factor('P^{\\mathsf T}', transpose(f.P)) + factor('L', f.L) + factor('D', f.D) + factor('U', f.U);
    } else if (result.method === 'qr') {
      symbolic = 'QR'; product = factor('Q', f.Q) + factor('R', f.R);
    } else if (result.method === 'svd') {
      symbolic = 'U\\Sigma V^{\\mathsf T}';
      product = factor('U', f.U) + factor('\\Sigma', f['Σ']) + factor('V^{\\mathsf T}', transpose(f.V));
    } else if (result.method === 'eigen') {
      symbolic = 'V\\Lambda V^{-1}';
      product = factor('V', f.V) + factor('\\Lambda', f['Λ']) + factor('V^{-1}', f['V⁻¹']);
    } else if (result.method === 'spectral') {
      symbolic = 'Q\\Lambda Q^{\\mathsf T}';
      product = factor('Q', f.Q) + factor('\\Lambda', f['Λ']) + factor('Q^{\\mathsf T}', transpose(f.Q));
    } else if (result.method === 'cholesky') {
      symbolic = 'R^{\\mathsf T}R';
      product = factor('R^{\\mathsf T}', transpose(f.R)) + factor('R', f.R);
    } else if (result.method === 'polar') {
      symbolic = 'WH_{\\mathrm{right}}=H_{\\mathrm{left}}W';
      product = factor('W', f.W) + factor('H_{\\mathrm{right}}', f.Hright);
      second = factor('H_{\\mathrm{left}}', f.Hleft) + factor('W', f.W);
    } else if (result.method === 'rank') {
      symbolic = 'CF';
      product = factor('C', f.C, [m, result.rank]) + factor('F', f.F, [result.rank, n]);
    }
    const relation = result.method === 'rank' ? '\\approx' : '=';
    return '\\begin{aligned}A&=' + input + '\\\\&' + relation + ' ' + symbolic +
      '\\\\&\\approx ' + product + (second ? '\\\\&\\approx ' + second : '') + '\\end{aligned}';
  }
  function eigenvalues(spectrum) {
    return '\\begin{aligned}' + spectrum.eigenvalues.map((value, i) =>
      '\\lambda_{' + (i + 1) + '}&\\approx ' + complex(value)).join('\\\\') + '\\end{aligned}';
  }
  function eigenvectors(spectrum) {
    return '\\begin{aligned}' + spectrum.eigenvectors.map((pair, i) => {
      const cutoff = 1e-12 * Math.max(...pair.vector.map(v => Math.hypot(v.re, v.im)));
      const vector = '\\begin{bmatrix}' + pair.vector.map(value => complex(value, cutoff)).join('\\\\') + '\\end{bmatrix}';
      return '\\lambda\\approx ' + complex(pair.value) + ':\\quad \\mathbf v_{' + (i + 1) + '}&\\approx ' + vector;
    }).join('\\\\') + '\\end{aligned}';
  }
  return { labels, number, complex, matrix, inputMatrix, equation, eigenvalues, eigenvectors, transpose };
});

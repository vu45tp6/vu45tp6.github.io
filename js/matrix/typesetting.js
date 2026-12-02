(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.MatrixTypesetting = factory(root.MatrixEngine);
})(globalThis, function (engine) {
  'use strict';
  const labels = { lu: 'LU decomposition', ldu: 'LDU decomposition', qr: 'QR decomposition', svd: 'Singular value decomposition (SVD)',
    eigen: 'Eigenvalue decomposition', spectral: 'Spectral decomposition', cholesky: 'Cholesky decomposition', polar: 'Polar decomposition', rank: 'Rank decomposition' };
  function number(value, digits = 6) {
    if (!Number.isFinite(value)) return '\\text{not finite}';
    if (value === 0) return '0';
    const text = String(Number(value.toPrecision(digits)));
    if (!/[eE]/.test(text)) return text;
    const [coefficient, exponent] = text.split(/[eE]/);
    return coefficient + '\\times10^{' + Number(exponent) + '}';
  }
  function complex(value, cutoff = 0) {
    value = engine.z(value);
    const re = Math.abs(value.re) <= cutoff ? 0 : value.re, im = Math.abs(value.im) <= cutoff ? 0 : value.im;
    if (!im) return number(re);
    const imaginary = Math.abs(im) === 1 ? '\\mathrm{i}' : number(Math.abs(im)) + '\\mathrm{i}';
    return (re ? number(re) : '') + (im < 0 ? '-' : re ? '+' : '') + imaginary;
  }
  function matrix(rows, shape, exactRows) {
    if (!rows.length || !rows[0].length) {
      return '\\left[\\,\\right]_{' + (shape ? shape[0] : rows.length) + '\\times ' + (shape ? shape[1] : 0) + '}';
    }
    const largest = Math.max(...rows.flat().map(engine.abs));
    const data = exactRows || rows.map(row => row.map(value => complex(value, largest * 1e-12)));
    return '\\begin{bmatrix}' + data.map(row => row.map(value => '\\displaystyle ' + value).join('&')).join('\\\\[.45em]') + '\\end{bmatrix}';
  }
  function scalarToken(token) {
    const parts = String(token).trim().split('/');
    function exactNumber(value) {
      let text = value.replace(/^\+/, '');
      if (text.startsWith('.')) text = '0' + text;
      if (text.startsWith('-.')) text = '-0' + text.slice(1);
      if (!/[eE]/.test(text)) return text;
      const [mantissa, exponent] = text.split(/[eE]/);
      return mantissa + '\\times10^{' + Number(exponent) + '}';
    }
    if (parts.length === 1) return exactNumber(parts[0]);
    const negative = (Number(parts[0]) < 0) !== (Number(parts[1]) < 0);
    return (negative ? '-' : '') + '\\frac{' + exactNumber(parts[0].replace(/^[+-]/, '')) + '}{' + exactNumber(parts[1].replace(/^[+-]/, '')) + '}';
  }
  function inputCell(source, value) {
    let token = String(source).replace(/\s+/g, '').replace(/[ij]/gi, 'i').replace(/\*i$/, 'i');
    token = token.replace(/([+-]?)i\/([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/, (_, sign, denominator) => (sign || '') + '1/' + denominator + 'i');
    token = token.replace(/^\(/, '').replace(/\)$/, '');
    if (!token.endsWith('i')) return scalarToken(token);
    const body = token.slice(0, -1);
    let split = -1;
    for (let i = 1; i < body.length; i++) if (/[+-]/.test(body[i]) && !/[eE/]/.test(body[i - 1])) split = i;
    const reToken = split < 0 ? '0' : body.slice(0, split);
    let imToken = split < 0 ? body : body.slice(split);
    if (!imToken || imToken === '+') imToken = '1';
    if (imToken === '-') imToken = '-1';
    const v = engine.z(value);
    if (!v.im) return scalarToken(reToken);
    const coefficient = Math.abs(v.im) === 1 ? '' : scalarToken(imToken).replace(/^-/, '');
    return (v.re ? scalarToken(reToken) : '') + (v.im < 0 ? '-' : v.re ? '+' : '') + coefficient + '\\mathrm{i}';
  }
  function inputMatrix(text, rows, parsed) {
    const input = parsed || engine.parseInput(text);
    return matrix(rows, null, input.tokens.map((row, i) => row.map((token, j) => inputCell(token, rows[i][j]))));
  }
  function equation(rows, result, input, proof = {}) {
    const f = result.factors, m = rows.length, n = rows[0].length;
    const complexFactors = Object.values(f).some(A => !engine.isReal(A));
    const star = complexFactors ? '\\mathsf H' : '\\mathsf T';
    const factor = (name, symbol = name, reversed = false, shape) => {
      const data = reversed ? engine.adjoint(f[name]) : f[name];
      const exactRows = proof.exact ? (reversed ? proof.adjointTex[name] : proof.factorTex[name]) : null;
      return '\\underbrace{' + matrix(data, shape, exactRows) + '}_{' + symbol + '}';
    };
    const join = factors => factors.join('\\quad ');
    let symbolic, product, second;
    if (result.method === 'lu') {
      symbolic = 'P^{\\mathsf T}LU';
      product = join([factor('P', 'P^{\\mathsf T}', true), factor('L'), factor('U')]);
    } else if (result.method === 'ldu') {
      symbolic = 'P^{\\mathsf T}LDU';
      product = join([factor('P', 'P^{\\mathsf T}', true), factor('L'), factor('D'), factor('U')]);
    } else if (result.method === 'qr') {
      symbolic = 'QR' + (f.P ? 'P^{\\mathsf T}' : '');
      product = join([factor('Q'), factor('R'), ...(f.P ? [factor('P', 'P^{\\mathsf T}', true)] : [])]);
    } else if (result.method === 'svd') {
      symbolic = 'U\\Sigma V^{' + star + '}';
      product = join([factor('U'), factor('Σ', '\\Sigma'), factor('V', 'V^{' + star + '}', true)]);
    } else if (result.method === 'eigen') {
      symbolic = 'V\\Lambda V^{-1}';
      product = join([factor('V'), factor('Λ', '\\Lambda'), factor('V⁻¹', 'V^{-1}')]);
    } else if (result.method === 'spectral') {
      symbolic = 'Q\\Lambda Q^{' + star + '}';
      product = join([factor('Q'), factor('Λ', '\\Lambda'), factor('Q', 'Q^{' + star + '}', true)]);
    } else if (result.method === 'cholesky') {
      symbolic = 'R^{' + star + '}R';
      product = join([factor('R', 'R^{' + star + '}', true), factor('R')]);
    } else if (result.method === 'polar') {
      symbolic = 'WH_{\\mathrm{right}}=H_{\\mathrm{left}}W';
      product = join([factor('W'), factor('Hright', 'H_{\\mathrm{right}}')]);
      second = join([factor('Hleft', 'H_{\\mathrm{left}}'), factor('W')]);
    } else if (result.method === 'rank') {
      symbolic = 'CF'; product = join([factor('C', 'C', false, [m, result.rank]), factor('F', 'F', false, [result.rank, n])]);
    }
    const relation = proof.exact ? '=' : '\\approx';
    const symbolicRelation = result.method === 'rank' && !proof.exact ? '\\approx' : '=';
    return '\\begin{aligned}A&=' + input + '\\\\[1.1em]&' + symbolicRelation + ' ' + symbolic +
      '\\\\[1.5em]&' + relation + ' ' + product + (second ? '\\\\[1.2em]&' + relation + ' ' + second : '') + '\\end{aligned}';
  }
  function eigenvalues(spectrum, proof = {}) {
    return '\\begin{aligned}' + spectrum.eigenvalues.map((value, i) =>
      '\\lambda_{' + (i + 1) + '}&' + (proof.eigenvalueTex ? '=' + proof.eigenvalueTex[i] : '\\approx ' + complex(value))).join('\\\\[.45em]') + '\\end{aligned}';
  }
  function eigenvectors(spectrum, proof = {}) {
    return '\\begin{aligned}' + spectrum.eigenvectors.map((pair, i) => {
      const exact = proof.eigenvectorTex && proof.eigenvectorTex[i];
      const vector = matrix(pair.vector.map(v => [v]), null, exact && exact.vector);
      return '\\lambda' + (exact ? '=' + exact.value : '\\approx ' + complex(pair.value)) +
        ':\\quad \\mathbf v_{' + (i + 1) + '}&' + (exact ? '=' : '\\approx ') + vector;
    }).join('\\\\[.9em]') + '\\end{aligned}';
  }
  return { labels, number, complex, matrix, inputMatrix, scalarToken, equation, eigenvalues, eigenvectors, transpose: engine.transpose, adjoint: engine.adjoint };
});

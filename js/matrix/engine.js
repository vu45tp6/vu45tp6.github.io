(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'), require('./vendor/jasmal-0.7.4.js'));
  else root.MatrixEngine = factory(root.MatrixLab, root.Jasmal);
})(globalThis, function (real, jasmal) {
  'use strict';
  const T = jasmal.JasmalEngine.createInstance(), EPS = Number.EPSILON;
  const z = value => typeof value === 'number' ? { re: value, im: 0 } : value;
  const cell = (re, im = 0) => im === 0 ? re : { re, im };
  const add = (a, b) => { a = z(a); b = z(b); return cell(a.re + b.re, a.im + b.im); };
  const neg = a => { a = z(a); return cell(-a.re, -a.im); };
  const sub = (a, b) => add(a, neg(b));
  const mul = (a, b) => { a = z(a); b = z(b); return cell(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); };
  const div = (a, b) => {
    a = z(a); b = z(b);
    if (Math.abs(b.re) >= Math.abs(b.im)) {
      const r = b.im / b.re, d = b.re + b.im * r;
      return cell((a.re + a.im * r) / d, (a.im - a.re * r) / d);
    }
    const r = b.re / b.im, d = b.im + b.re * r;
    return cell((a.re * r + a.im) / d, (a.im * r - a.re) / d);
  };
  const conj = a => { a = z(a); return cell(a.re, -a.im); };
  const abs = a => { a = z(a); return Math.hypot(a.re, a.im); };
  const isReal = rows => rows.every(row => row.every(value => z(value).im === 0));
  const zeros = (m, n) => Array.from({ length: m }, () => Array(n).fill(0));
  const eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  const transpose = rows => rows[0].map((_, j) => rows.map(row => row[j]));
  const adjoint = rows => transpose(rows).map(row => row.map(conj));
  const tensor = rows => {
    const re = rows.map(row => row.map(value => z(value).re));
    return isReal(rows) ? T.fromArray(re) : T.fromArray(re, rows.map(row => row.map(value => z(value).im)));
  };
  const array = X => {
    const [re, im] = X.toArray(false);
    return re.map((row, i) => row.map((value, j) => cell(value, im.length ? im[i][j] : 0)));
  };
  const mmul = (A, B) => array(T.matmul(tensor(A), tensor(B)));
  const scaleRows = (A, scale) => A.map(row => row.map(value => mul(value, scale)));
  const norm = A => Math.hypot(...A.flatMap(row => row.map(abs)));
  const difference = (A, B) => A.map((row, i) => row.map((value, j) => sub(value, B[i][j])));
  const error = (A, B) => norm(difference(A, B)) / Math.max(norm(A), Number.MIN_VALUE);
  const normalized = A => {
    const scale = Math.max(...A.flatMap(row => row.map(abs))) || 1;
    return { B: scaleRows(A, 1 / scale), scale };
  };
  // Pick a reproducible basis by projecting coordinate vectors onto each
  // eigenspace. Repeated eigenvalues otherwise yield arbitrary decimal bases.
  function canonicalColumns(V, values) {
    const result = V.map(row => row.slice()), used = new Set(), size = V.length;
    const tolerance = 100 * Math.max(size, values.length) * EPS;
    const scale = Math.max(...values.map(abs)) || 1;
    const dot = (a, b) => a.reduce((sum, value, i) => add(sum, mul(conj(value), b[i])), 0);
    function orthogonalize(vector, basis) {
      for (const previous of basis) {
        const coefficient = dot(previous, vector);
        vector = vector.map((value, i) => sub(value, mul(previous[i], coefficient)));
      }
      const length = Math.hypot(...vector.map(abs));
      return length > tolerance ? vector.map(value => div(value, length)) : null;
    }
    for (let column = 0; column < values.length; column++) {
      if (used.has(column)) continue;
      const group = values.map((value, i) => i).filter(i => !used.has(i) && abs(sub(values[i], values[column])) <= tolerance * scale);
      group.forEach(i => used.add(i));
      const basis = [];
      for (const j of group) {
        const vector = orthogonalize(V.map(row => row[j]), basis);
        if (vector) basis.push(vector);
      }
      if (basis.length !== group.length) continue;
      const selected = [];
      for (let axis = 0; axis < size && selected.length < group.length; axis++) {
        const projection = Array.from({ length: size }, (_, i) => basis.reduce((sum, vector) => add(sum, mul(vector[i], conj(vector[axis]))), 0));
        const vector = orthogonalize(projection, selected);
        if (vector) selected.push(vector);
      }
      if (selected.length === group.length) group.forEach((j, k) => result.forEach((row, i) => row[j] = selected[k][i]));
    }
    return result;
  }
  function rationalToken(text) {
    const parts = String(text).split('/');
    function decimal(value) {
      let source = value.toLowerCase(), sign = '';
      if (source[0] === '-') { sign = '-'; source = source.slice(1); }
      else if (source[0] === '+') source = source.slice(1);
      const [mantissa, exponent = '0'] = source.split('e'), pieces = mantissa.split('.');
      const digits = (pieces[0] || '0') + (pieces[1] || ''), power = Number(exponent) - (pieces[1] || '').length;
      const unscaled = BigInt(digits || '0');
      if (unscaled === 0n) return '0';
      const numerator = unscaled * (power > 0 ? 10n ** BigInt(power) : 1n);
      const denominator = power < 0 ? 10n ** BigInt(-power) : 1n;
      return sign + numerator.toString() + (denominator !== 1n ? '/' + denominator : '');
    }
    return parts.length === 1 ? decimal(parts[0]) : '(' + decimal(parts[0]) + ')/(' + decimal(parts[1]) + ')';
  }
  function parseCell(source) {
    let token = String(source).replace(/\s+/g, '').replace(/[ij]/gi, 'i').replace(/\*i$/i, 'i');
    token = token.replace(/([+-]?)i\/([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)$/, (_, sign, denominator) => (sign || '') + '1/' + denominator + 'i');
    if (token.startsWith('(') && token.endsWith(')')) token = token.slice(1, -1);
    if (!token.endsWith('i')) {
      const value = real.scalar(token);
      return { value, expression: rationalToken(token) };
    }
    const body = token.slice(0, -1);
    let split = -1;
    for (let i = 1; i < body.length; i++) if ((body[i] === '+' || body[i] === '-') && !/[eE/]/.test(body[i - 1])) split = i;
    let reToken = split < 0 ? '0' : body.slice(0, split);
    let imToken = split < 0 ? body : body.slice(split);
    if (!imToken || imToken === '+') imToken = '1';
    if (imToken === '-') imToken = '-1';
    const re = real.scalar(reToken), im = real.scalar(imToken);
    return { value: cell(re, im), expression: '(' + rationalToken(reToken) + ')+(' + rationalToken(imToken) + ')*i' };
  }
  function parseInput(source) {
    let text = String(source), tokens;
    if (text.length > 20000) throw new Error('矩陣輸入最多為 20,000 個字元。');
    text = text.trim();
    if (/[\uFF01-\uFF5E\u3000\u2212]/.test(text)) throw new Error('請使用半形數字與符號，例如 [2 1; 1 2]。');
    if (text.startsWith('[[')) {
      try { tokens = JSON.parse(text); } catch (_) { throw new Error('矩陣格式不正確。'); }
      if (!Array.isArray(tokens) || tokens.some(row => !Array.isArray(row) || row.some(v => !['number', 'string'].includes(typeof v)))) throw new Error('矩陣元素須為實數或複數。');
    } else {
      text = text.replace(/^\[/, '').replace(/\]$/, '').trim().replace(/;[ \t]*(?:\r?\n[ \t]*)+/g, ';');
      if (!text || /[\[\]]/.test(text)) throw new Error('請輸入矩陣 A。');
      tokens = text.split(/;|\r?\n/).map(row => {
        if (!row.trim()) throw new Error('矩陣有空白列。');
        return row.includes(',') ? row.split(',').map(v => v.trim()) : row.trim().split(/\s+/);
      });
    }
    if (!tokens.length || !tokens[0].length || tokens.some(row => row.length !== tokens[0].length)) throw new Error('每一列的元素個數須相同。');
    if (tokens.length > 12 || tokens[0].length > 12) throw new Error('矩陣最多為 12 × 12。');
    const parsed = tokens.map(row => row.map(parseCell));
    const rows = parsed.map(row => row.map(value => value.value));
    return { rows, tokens: tokens.map(row => row.map(String)), exact: parsed.map(row => row.map(value => value.expression)), isReal: isReal(rows), shape: [rows.length, rows[0].length] };
  }
  function hermitian(A) {
    return A.length === A[0].length && A.every((row, i) => row.every((value, j) => abs(sub(value, conj(A[j][i]))) === 0));
  }
  function normal(A) {
    return A.length === A[0].length && norm(difference(mmul(adjoint(A), A), mmul(A, adjoint(A)))) <= 100 * A.length * EPS * norm(A) ** 2;
  }
  function plu(A) {
    const m = A.length, n = A[0].length, k = Math.min(m, n);
    const U = A.map(row => row.slice()), L = zeros(m, k), P = eye(m);
    for (let i = 0; i < k; i++) L[i][i] = 1;
    for (let j = 0; j < k; j++) {
      let pivot = j;
      for (let i = j + 1; i < m; i++) if (abs(U[i][j]) > abs(U[pivot][j])) pivot = i;
      if (pivot !== j) {
        [U[j], U[pivot]] = [U[pivot], U[j]]; [P[j], P[pivot]] = [P[pivot], P[j]];
        for (let c = 0; c < j; c++) [L[j][c], L[pivot][c]] = [L[pivot][c], L[j][c]];
      }
      if (!abs(U[j][j])) continue;
      for (let i = j + 1; i < m; i++) {
        const t = div(U[i][j], U[j][j]); L[i][j] = t; U[i][j] = 0;
        for (let c = j + 1; c < n; c++) U[i][c] = sub(U[i][c], mul(t, U[j][c]));
      }
    }
    return { P, L, U: U.slice(0, k) };
  }
  function thinSvd(A) {
    const [u, s, v] = T.svd(tensor(A)), k = Math.min(A.length, A[0].length);
    let U = array(u).map(row => row.slice(0, k)), V = array(v).map(row => row.slice(0, k));
    const S = array(s).slice(0, k).map(row => row.slice(0, k)), values = S.map((row, i) => z(row[i]).re);
    // Couple the column phases explicitly. Sparse complex inputs can otherwise
    // leave opposite phases in this backend's left and right singular vectors.
    const AV = mmul(A, V);
    for (let j = 0; j < k; j++) if (values[j] > 0) {
      const dot = U.reduce((sum, row, i) => add(sum, mul(conj(row[j]), AV[i][j])), 0);
      if (abs(dot)) {
        const phase = div(dot, abs(dot));
        U.forEach(row => row[j] = mul(row[j], phase));
      }
    }
    const canonicalV = canonicalColumns(V, values);
    U = mmul(U, mmul(adjoint(V), canonicalV)); V = canonicalV;
    const tolerance = Math.max(A.length, A[0].length) * EPS * (values[0] || 0);
    return { U, S, V, values, rank: values.filter(v => v > tolerance).length, tolerance };
  }
  function eigenbasis(A) {
    const [vectors, diagonal] = T.eig(tensor(A)), V = array(vectors), D = array(diagonal);
    for (let j = 0; j < V.length; j++) {
      const length = Math.hypot(...V.map(row => abs(row[j])));
      if (!length) continue;
      let pivot = V[0][j];
      V.forEach(row => { if (abs(row[j]) > abs(pivot)) pivot = row[j]; });
      const phase = div(conj(pivot), abs(pivot));
      for (let i = 0; i < V.length; i++) V[i][j] = mul(div(V[i][j], length), phase);
    }
    const values = D.map((row, i) => z(row[i]));
    return { V: normal(A) ? canonicalColumns(V, values) : V, D, values };
  }
  function spectrum(rows) {
    if (rows.length !== rows[0].length) return null;
    const { B, scale } = normalized(rows), eig = eigenbasis(B), eigenvalues = eig.values.map(v => z(mul(v, scale)));
    const eigenvectors = [];
    eig.values.forEach((value, j) => {
      const vector = eig.V.map(row => z(row[j]));
      const duplicate = eigenvectors.some(pair => {
        if (abs(sub(pair.value, eigenvalues[j])) > 100 * B.length * EPS * scale) return false;
        const dot = pair.vector.reduce((sum, v, i) => add(sum, mul(conj(v), vector[i])), 0);
        return 1 - Math.min(1, abs(dot)) < 100 * B.length * EPS;
      });
      if (!duplicate) eigenvectors.push({ value: eigenvalues[j], vector });
    });
    return { eigenvalues, eigenvectors };
  }
  function decompose(rows, method) {
    if (isReal(rows) && !['eigen', 'spectral'].includes(method)) {
      const result = real.decompose(rows.map(row => row.map(v => z(v).re)), method);
      if (method === 'svd' && result.status === 'ok') {
        const f = result.factors, V = canonicalColumns(f.V, f['Σ'].map((row, i) => row[i]));
        f.U = mmul(f.U, mmul(adjoint(f.V), V)); f.V = V;
        result.relativeError = error(rows, mmul(mmul(f.U, f['Σ']), adjoint(f.V)));
        if (!Number.isFinite(result.relativeError) || result.relativeError > 1e-8) result.status = 'warning';
      }
      return result;
    }
    const { B, scale } = normalized(rows), m = B.length, n = B[0].length, square = m === n;
    const result = { method, status: 'ok', factors: {}, shape: [m, n], complex: !isReal(rows) };
    const skip = note => Object.assign(result, { status: 'skipped', note });
    let restored;
    if (method === 'lu' || method === 'ldu') {
      if (method === 'ldu' && !square) return skip('LDU 需要方陣。');
      const { P, L, U } = plu(B);
      restored = mmul(mmul(adjoint(P), L), U);
      if (method === 'lu') result.factors = { P, L, U: scaleRows(U, scale) };
      else {
        const pivots = U.map((row, i) => row[i]);
        if (pivots.some(v => abs(v) <= n * EPS)) return skip('LDU 需要非零 pivot。');
        const D = zeros(n, n); pivots.forEach((v, i) => D[i][i] = mul(v, scale));
        result.factors = { P, L, D, U: U.map((row, i) => row.map(v => div(v, pivots[i]))) };
      }
    } else if (method === 'qr') {
      const [q, r, p] = T.qr(tensor(B)), k = Math.min(m, n);
      const Q = array(q).map(row => row.slice(0, k)), R = array(r).slice(0, k), P = array(p);
      restored = mmul(mmul(Q, R), adjoint(P));
      result.factors = { Q, R: scaleRows(R, scale), P };
    } else if (['svd', 'polar', 'rank'].includes(method)) {
      const s = thinSvd(B);
      result.rank = s.rank;
      if (method === 'svd') {
        restored = mmul(mmul(s.U, s.S), adjoint(s.V));
        result.factors = { U: s.U, 'Σ': scaleRows(s.S, scale), V: s.V };
      } else if (method === 'polar') {
        const W = mmul(s.U, adjoint(s.V)), Hright = mmul(mmul(s.V, s.S), adjoint(s.V)), Hleft = mmul(mmul(s.U, s.S), adjoint(s.U));
        restored = mmul(W, Hright);
        result.factors = { W, Hright: scaleRows(Hright, scale), Hleft: scaleRows(Hleft, scale) };
      } else if (!s.rank) {
        restored = zeros(m, n); result.factors = { C: zeros(m, 0), F: zeros(0, n) };
      } else {
        const [, , p] = T.qr(tensor(B)), P = array(p);
        const selected = Array.from({ length: s.rank }, (_, j) => P.findIndex(row => abs(row[j]) > .5));
        const C = B.map(row => selected.map(j => row[j]));
        const cs = thinSvd(C), inverseS = zeros(cs.values.length, cs.values.length);
        cs.values.forEach((value, i) => inverseS[i][i] = value > cs.tolerance ? 1 / value : 0);
        const F = mmul(mmul(mmul(cs.V, inverseS), adjoint(cs.U)), B);
        restored = mmul(C, F); result.factors = { C: scaleRows(C, scale), F };
      }
    } else if (method === 'eigen' || method === 'spectral') {
      if (!square) return skip('此分解需要方陣。');
      if (method === 'spectral' && !normal(B)) return skip('Spectral decomposition 需要 normal matrix。');
      const eig = eigenbasis(B), V = eig.V, D = eig.D;
      if (method === 'eigen') {
        const s = thinSvd(V).values;
        if (s[s.length - 1] <= Math.sqrt(EPS) * s[0]) return skip('Eigenvector 未形成可用的可逆基底。');
        const inverse = array(T.inv(tensor(V)));
        restored = mmul(mmul(V, D), inverse);
        result.factors = { V, 'Λ': scaleRows(D, scale), 'V⁻¹': inverse };
      } else {
        // Eigenvectors for distinct eigenvalues of a normal matrix are orthogonal.
        // Complete orthonormal bases inside repeated eigenspaces.
        for (let j = 0; j < n; j++) {
          for (let k = 0; k < j; k++) {
            if (abs(sub(eig.values[j], eig.values[k])) > 100 * n * EPS) continue;
            const dot = V.reduce((sum, row) => add(sum, mul(conj(row[k]), row[j])), 0);
            V.forEach(row => row[j] = sub(row[j], mul(dot, row[k])));
          }
          const length = Math.hypot(...V.map(row => abs(row[j])));
          V.forEach(row => row[j] = div(row[j], length));
        }
        restored = mmul(mmul(V, D), adjoint(V));
        result.factors = { Q: V, 'Λ': scaleRows(D, scale) };
      }
    } else if (method === 'cholesky') {
      if (!square || !hermitian(rows)) return skip('Cholesky 需要 Hermitian positive definite matrix。');
      try {
        const R = adjoint(array(T.chol(tensor(B))));
        restored = mmul(adjoint(R), R); result.factors = { R: scaleRows(R, Math.sqrt(scale)) };
      } catch (_) { return skip('Cholesky 需要 Hermitian positive definite matrix。'); }
    } else throw new Error('未知的分解方式。');
    result.relativeError = error(B, restored);
    if (!Number.isFinite(result.relativeError) || result.relativeError > 1e-8) result.status = 'warning';
    return result;
  }
  function form(rows, component = 'real', principal = false, complexDomain = false) {
    if (rows.length !== rows[0].length) return null;
    const n = rows.length;
    const H = rows.map((row, i) => row.map((value, j) => component === 'real'
      ? mul(add(value, conj(rows[j][i])), .5) : mul(sub(value, conj(rows[j][i])), { re: 0, im: -.5 })));
    const operator = complexDomain ? H : H.map(row => row.map(value => z(value).re));
    const { B, scale } = normalized(operator), eig = eigenbasis(B);
    const order = eig.values.map((v, i) => ({ value: v.re * scale, i })).sort((a, b) => a.value - b.value);
    const values = order.map(x => x.value), Q = eig.V.map(row => order.map(x => row[x.i]));
    const D = zeros(n, n); values.forEach((v, i) => D[i][i] = v);
    const chosen = principal ? D : operator;
    let G;
    if (!complexDomain) G = chosen.map(row => row.map(v => z(v).re));
    else {
      G = zeros(2 * n, 2 * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const v = z(chosen[i][j]);
        G[i][j] = v.re; G[i][n + j] = -v.im; G[n + i][j] = v.im; G[n + i][n + j] = v.re;
      }
    }
    return { G, H, Q, D, eigenvalues: values };
  }
  function properties(rows) {
    const { B } = normalized(rows), square = rows.length === rows[0].length;
    const singular = thinSvd(B), rank = singular.rank;
    const result = { shape: [rows.length, rows[0].length], rank, nullity: rows[0].length - rank, spectrum: spectrum(rows), isReal: isReal(rows), hermitian: square && hermitian(rows), normal: square && normal(B) };
    if (square) {
      result.trace = rows.reduce((sum, row, i) => add(sum, row[i]), 0);
      result.determinant = T.det(tensor(rows));
      result.determinant = typeof result.determinant === 'number' ? result.determinant : { re: result.determinant.re, im: result.determinant.im };
      if (result.hermitian) {
        const values = form(rows, 'real', false, !isReal(rows)).eigenvalues, tolerance = rows.length * EPS * Math.max(...values.map(Math.abs));
        const positive = values.filter(v => v > tolerance).length, negative = values.filter(v => v < -tolerance).length;
        result.definiteness = positive && negative ? 'Indefinite' : positive === rows.length ? 'Positive definite' : negative === rows.length ? 'Negative definite' : positive ? 'Positive semidefinite' : negative ? 'Negative semidefinite' : 'Zero';
      }
    }
    return result;
  }
  return { parseInput, parse: text => parseInput(text).rows, scalar: real.scalar, decompose, properties, spectrum, form,
    rank: rows => properties(rows).rank, isReal, hermitian, normal,
    z, cell, add, sub, mul, div, conj, abs, eye, zeros, transpose, adjoint, mmul, scaleRows, norm, error,
    backend: T, tensor, array };
});

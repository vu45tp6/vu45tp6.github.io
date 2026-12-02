(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./vendor/ml-matrix-6.15.1.js'));
  } else root.MatrixLab = factory(root.mlMatrix);
})(typeof globalThis === 'object' ? globalThis : this, function (lib) {
  'use strict';
  const { Matrix, SingularValueDecomposition: SVD, EigenvalueDecomposition: EVD,
    CholeskyDecomposition: Cholesky, inverse, pseudoInverse } = lib;
  const EPS = Number.EPSILON;
  const methods = {
    lu: ['LU 分解', 'P A = L U'],
    ldu: ['LDU 分解', 'P A = L D U'],
    qr: ['QR 分解', 'A = Q R'],
    svd: ['奇異值分解 SVD', 'A = U Σ Vᵀ'],
    eigen: ['特徵值分解', 'A = V Λ V⁻¹'],
    spectral: ['譜分解（實對稱）', 'A = Q Λ Qᵀ'],
    cholesky: ['Cholesky 分解', 'A = Rᵀ R'],
    polar: ['極分解', 'A = W Hright = Hleft W'],
    rank: ['秩分解', 'A ≈ C F']
  };
  function scalar(text) {
    const number = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
    const token = String(text).trim();
    if (!new RegExp('^' + number + '(?:/' + number + ')?$').test(token)) {
      throw new Error('請輸入實數、小數、科學記號或分數，例如 -2、0.5、1e-3、1/2。');
    }
    const parts = token.split('/').map(Number);
    const value = parts.length === 1 ? parts[0] : parts[0] / parts[1];
    if (!Number.isFinite(value) || parts.some(v => !Number.isFinite(v)) ||
        (parts.length === 2 && parts[1] === 0)) throw new Error('數值必須有限，分母不可為零。');
    if (Math.abs(value) > 1e100 || (value !== 0 && Math.abs(value) < 1e-100) ||
        (value === 0 && /[1-9]/.test(token.split(/[eE/]/)[0]))) {
      throw new Error('此試用版的非零輸入範圍為 1e-100 到 1e100。');
    }
    return value;
  }
  function parse(text) {
    let value = String(text).trim();
    let rows;
    if (value.startsWith('[[')) {
      try { rows = JSON.parse(value); } catch (_) { throw new Error('JSON 矩陣格式不正確。'); }
      if (!Array.isArray(rows) || rows.some(row => !Array.isArray(row))) throw new Error('請輸入二維矩陣。');
      rows = rows.map(row => row.map(cell => {
        if (typeof cell !== 'number') throw new Error('矩陣元素必須是數值。');
        return scalar(String(cell));
      }));
    } else {
      if (value.startsWith('[') && value.endsWith(']')) value = value.slice(1, -1).trim();
      if (!value || /[\[\]]/.test(value)) throw new Error('請輸入矩陣，例如 [2 1; 1 2]。');
      value = value.replace(/;[ \t]*(?:\r?\n[ \t]*)+/g, ';');
      rows = value.split(/;|\r?\n/).map(row => {
        if (!row.trim() || /,\s*,|^\s*,|,\s*$/.test(row)) throw new Error('矩陣有空白列或遺漏的元素。');
        return row.trim().split(/[\s,]+/).map(scalar);
      });
    }
    if (!rows.length || !rows[0].length || rows.some(row => row.length !== rows[0].length)) {
      throw new Error('每一列的元素個數必須相同。');
    }
    if (rows.length > 12 || rows[0].length > 12) throw new Error('此試用版最多接受 12 × 12 矩陣。');
    return rows;
  }
  function fro(A) { return Math.hypot(...A.to1DArray()); }
  function relative(A, B) { return fro(Matrix.sub(A, B)) / Math.max(fro(A), Number.MIN_VALUE); }
  function svd(A) { return new SVD(A, { autoTranspose: true }); }
  function normalized(rows) {
    const A = new Matrix(rows);
    const scale = Math.max(...A.to1DArray().map(Math.abs)) || 1;
    return { A, B: A.clone().div(scale), scale };
  }
  function symmetric(A) {
    return A.isSquare() && fro(Matrix.sub(A, A.transpose())) <= 100 * A.rows * EPS * Math.max(fro(A), Number.MIN_VALUE);
  }
  function symmetrize(A) { return Matrix.add(A, A.transpose()).mul(0.5); }
  function plu(A) {
    const m = A.rows, n = A.columns, k = Math.min(m, n);
    const U = A.clone(), L = Matrix.eye(m, k), P = Matrix.eye(m);
    for (let j = 0; j < k; j++) {
      let pivot = j;
      for (let i = j + 1; i < m; i++) if (Math.abs(U.get(i, j)) > Math.abs(U.get(pivot, j))) pivot = i;
      if (pivot !== j) {
        U.swapRows(j, pivot); P.swapRows(j, pivot);
        for (let c = 0; c < j; c++) {
          const t = L.get(j, c); L.set(j, c, L.get(pivot, c)); L.set(pivot, c, t);
        }
      }
      if (U.get(j, j) === 0) continue;
      for (let i = j + 1; i < m; i++) {
        const t = U.get(i, j) / U.get(j, j); L.set(i, j, t);
        U.set(i, j, 0);
        for (let c = j + 1; c < n; c++) U.set(i, c, U.get(i, c) - t * U.get(j, c));
      }
    }
    return { L, U: U.subMatrix(0, k - 1, 0, n - 1), P };
  }
  // Householder QR also completes an orthonormal basis for rank-deficient inputs.
  function qr(A, pivoting = false) {
    const m = A.rows, n = A.columns, k = Math.min(m, n);
    const R = A.clone(), Q = Matrix.eye(m), order = Array.from({ length: n }, (_, i) => i);
    for (let j = 0; j < k; j++) {
      if (pivoting) {
        let best = j, bestNorm = -1;
        for (let c = j; c < n; c++) {
          const length = Math.hypot(...Array.from({ length: m - j }, (_, i) => R.get(i + j, c)));
          if (length > bestNorm) { bestNorm = length; best = c; }
        }
        R.swapColumns(j, best); [order[j], order[best]] = [order[best], order[j]];
      }
      const v = Array.from({ length: m - j }, (_, i) => R.get(i + j, j));
      const length = Math.hypot(...v);
      if (length === 0) continue;
      const alpha = v[0] >= 0 ? -length : length;
      v[0] -= alpha;
      const vNorm = Math.hypot(...v);
      for (let i = 0; i < v.length; i++) v[i] /= vNorm;
      for (let c = j; c < n; c++) {
        let dot = 0;
        for (let i = j; i < m; i++) dot += v[i - j] * R.get(i, c);
        for (let i = j; i < m; i++) R.set(i, c, R.get(i, c) - 2 * v[i - j] * dot);
      }
      R.set(j, j, alpha);
      for (let i = j + 1; i < m; i++) R.set(i, j, 0);
      for (let i = 0; i < m; i++) {
        let dot = 0;
        for (let c = j; c < m; c++) dot += Q.get(i, c) * v[c - j];
        for (let c = j; c < m; c++) Q.set(i, c, Q.get(i, c) - 2 * dot * v[c - j]);
      }
    }
    return { Q: Q.subMatrix(0, m - 1, 0, k - 1), R: R.subMatrix(0, k - 1, 0, n - 1), order };
  }
  function analyze(rows) {
    const { B, scale } = normalized(rows);
    if (!B.isSquare()) return null;
    const H = symmetrize(B), eig = new EVD(H, { assumeSymmetric: true });
    const pairs = eig.realEigenvalues.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const values = pairs.map(x => x.v);
    const Q = eig.eigenvectorMatrix.subMatrixColumn(pairs.map(x => x.i));
    const tolerance = B.rows * EPS * Math.max(...values.map(Math.abs));
    const positive = values.filter(x => x > tolerance).length;
    const negative = values.filter(x => x < -tolerance).length;
    const zero = values.length - positive - negative;
    const classification = positive && negative ? '不定' : positive ? (zero ? '半正定（含零特徵值）' : '正定') : negative ? (zero ? '半負定（含零特徵值）' : '負定') : '零矩陣（半正定且半負定）';
    return { classification, inertia: [positive, negative, zero], eigenvalues: values.map(v => v * scale),
      tolerance: tolerance * scale, symmetric: symmetric(B), H: H.mul(scale).to2DArray(),
      Q: Q.to2DArray(), D: Matrix.diag(values.map(v => v * scale)).to2DArray() };
  }
  function rank(rows) {
    const { B } = normalized(rows), values = svd(B).diagonal;
    const tolerance = Math.max(B.rows, B.columns) * EPS * (values[0] || 0);
    return values.filter(value => value > tolerance).length;
  }
  // This spectrum belongs to A. The quadratic form separately uses (A + A^T)/2.
  function spectrum(rows) {
    const { B, scale } = normalized(rows);
    if (!B.isSquare()) return null;
    const eig = new EVD(symmetric(B) ? symmetrize(B) : B, { assumeSymmetric: symmetric(B) });
    const re = eig.realEigenvalues, im = eig.imaginaryEigenvalues, V = eig.eigenvectorMatrix;
    const eigenvalues = re.map((value, i) => ({ re: value * scale, im: im[i] * scale }));
    const eigenvectors = [];
    for (let j = 0; j < re.length; j++) {
      const vector = Array.from({ length: B.rows }, (_, i) => im[j] > 0
        ? { re: V.get(i, j), im: V.get(i, j + 1) }
        : im[j] < 0 ? { re: V.get(i, j - 1), im: -V.get(i, j) }
          : { re: V.get(i, j), im: 0 });
      const norm = Math.hypot(...vector.flatMap(v => [v.re, v.im]));
      if (norm === 0) continue;
      const pivot = vector.reduce((best, value) => Math.hypot(value.re, value.im) > Math.hypot(best.re, best.im) ? value : best);
      const pivotNorm = Math.hypot(pivot.re, pivot.im);
      const normalizedVector = vector.map(value => ({
        re: (value.re * pivot.re + value.im * pivot.im) / (norm * pivotNorm),
        im: (value.im * pivot.re - value.re * pivot.im) / (norm * pivotNorm)
      }));
      const duplicate = eigenvectors.some(previous => {
        if (Math.hypot(previous.value.re - eigenvalues[j].re, previous.value.im - eigenvalues[j].im) > 100 * B.rows * EPS * scale) return false;
        let dotRe = 0, dotIm = 0;
        previous.vector.forEach((value, i) => {
          dotRe += value.re * normalizedVector[i].re + value.im * normalizedVector[i].im;
          dotIm += value.re * normalizedVector[i].im - value.im * normalizedVector[i].re;
        });
        return 1 - Math.min(1, Math.hypot(dotRe, dotIm)) < 100 * B.rows * EPS;
      });
      if (!duplicate) eigenvectors.push({ value: eigenvalues[j], vector: normalizedVector });
    }
    return { eigenvalues, eigenvectors };
  }
  function decompose(rows, method) {
    if (!methods[method]) throw new Error('未知的分解方式。');
    const { A, B, scale } = normalized(rows);
    const result = { method, label: methods[method][0], formula: methods[method][1], status: 'ok', factors: {}, note: '' };
    const skip = note => Object.assign(result, { status: 'skipped', note });
    let reconstruction;
    if (method === 'lu' || method === 'ldu') {
      if (method === 'ldu' && !B.isSquare()) return skip('LDU 此版本限方陣。');
      const { L, U, P } = plu(B);
      reconstruction = P.transpose().mmul(L).mmul(U);
      if (method === 'ldu') {
        const pivots = U.diagonal();
        if (pivots.some(v => Math.abs(v) <= B.rows * EPS)) return skip('樞紐為數值零，不建立此形式的 LDU。LU 或 SVD 仍可使用。');
        const unitU = U.clone();
        for (let i = 0; i < U.rows; i++) for (let j = 0; j < U.columns; j++) unitU.set(i, j, U.get(i, j) / pivots[i]);
        result.factors = { P, L, D: Matrix.diag(pivots).mul(scale), U: unitU };
      } else result.factors = { P, L, U: U.mul(scale) };
    } else if (method === 'qr') {
      const { Q, R } = qr(B);
      reconstruction = Q.mmul(R); result.factors = { Q, R: R.mul(scale) };
      result.orthogonalityError = fro(Matrix.sub(Q.transpose().mmul(Q), Matrix.eye(Q.columns)));
    } else if (['svd', 'polar', 'rank'].includes(method)) {
      const s = svd(B), U = s.leftSingularVectors, V = s.rightSingularVectors, diagonal = s.diagonal;
      const S = Matrix.diag(diagonal);
      const tolerance = Math.max(B.rows, B.columns) * EPS * (diagonal[0] || 0);
      result.rank = diagonal.filter(v => v > tolerance).length;
      if (method === 'svd') {
        reconstruction = U.mmul(S).mmul(V.transpose());
        result.factors = { U, 'Σ': S.mul(scale), V };
        result.note = '奇異值非負，不能由奇異值的符號判斷正定性。';
      } else if (method === 'polar') {
        const W = U.mmul(V.transpose()), Hright = V.mmul(S).mmul(V.transpose()), Hleft = U.mmul(S).mmul(U.transpose());
        reconstruction = W.mmul(Hright);
        result.leftRelativeError = relative(B, Hleft.mmul(W));
        result.factors = { W, Hright: Hright.mul(scale), Hleft: Hleft.mul(scale) };
      } else if (result.rank === 0) {
        reconstruction = Matrix.zeros(B.rows, B.columns);
        result.factors = { C: Matrix.zeros(B.rows, 0), F: Matrix.zeros(0, B.columns) };
        result.note = '數值秩為 0；C 有 0 個 columns，F 有 0 個 rows。';
      } else {
        const selected = qr(B, true).order.slice(0, result.rank);
        const C = B.subMatrixColumn(selected), F = pseudoInverse(C).mmul(B);
        reconstruction = C.mmul(F);
        result.factors = { C: C.mul(scale), F };
        result.note = 'C 選取 A 的第 ' + selected.map(i => i + 1).join('、') + ' 個 column；接近零的奇異值會截斷。';
      }
    } else if (method === 'eigen' || method === 'spectral') {
      if (!B.isSquare()) return skip('此分解需要方陣。');
      if (method === 'spectral' && !symmetric(B)) return skip('此網頁的譜分解支援實對稱矩陣；一般非對稱矩陣請選特徵值分解或 SVD。');
      const source = method === 'spectral' ? symmetrize(B) : B;
      const eig = new EVD(source, { assumeSymmetric: symmetric(source) });
      if (eig.imaginaryEigenvalues.some(v => v !== 0)) {
        result.factors = { 'Re(λ)': Matrix.columnVector(eig.realEigenvalues).mul(scale), 'Im(λ)': Matrix.columnVector(eig.imaginaryEigenvalues).mul(scale) };
        return Object.assign(skip('特徵值包含複數；此試用版顯示特徵值的實部與虛部，尚未建立複數特徵向量。'), { factors: Object.fromEntries(Object.entries(result.factors).map(([k, v]) => [k, v.to2DArray()])) });
      }
      const V = eig.eigenvectorMatrix, D = eig.diagonalMatrix;
      const singular = svd(V).diagonal;
      if (singular[singular.length - 1] <= Math.sqrt(EPS) * singular[0]) return skip('特徵向量基底病態或不完整，跳過對角化重建。可改用 SVD；此結果不構成精確不可對角化的證明。');
      reconstruction = method === 'spectral' ? V.mmul(D).mmul(V.transpose()) : V.mmul(D).mmul(inverse(V));
      result.factors = method === 'spectral' ? { Q: V, 'Λ': D.mul(scale) } : { V, 'Λ': D.mul(scale), 'V⁻¹': inverse(V) };
    } else if (method === 'cholesky') {
      if (!B.isSquare() || !symmetric(B)) return skip('Cholesky 需要實對稱正定矩陣。');
      const ch = new Cholesky(symmetrize(B));
      if (!ch.isPositiveDefinite()) return skip('矩陣未通過正定檢查；半正定、負定及不定矩陣都可能使 Cholesky 失敗。');
      const R = ch.lowerTriangularMatrix.transpose();
      reconstruction = R.transpose().mmul(R); result.factors = { R: R.mul(Math.sqrt(scale)) };
    }
    result.relativeError = relative(B, reconstruction);
    if (!Number.isFinite(result.relativeError) || result.relativeError > 1e-8) {
      result.status = 'warning'; result.note += ' 重建誤差偏大，請檢查矩陣尺度及病態程度。';
    }
    result.factors = Object.fromEntries(Object.entries(result.factors).map(([name, matrix]) => [name, matrix.to2DArray()]));
    result.shape = [A.rows, A.columns];
    return result;
  }
  return { methods, scalar, parse, analyze, decompose, rank, spectrum };
});

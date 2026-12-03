const assert=require('node:assert/strict');
const E=require('../../source/js/matrix/engine.js');
const X=require('../../source/js/matrix/exact.js');
const P=require('../../source/js/matrix/typesetting.js');
const katex=require('../../source/js/matrix/vendor/katex-0.19.1/katex.min.js');
const methods=['lu','ldu','qr','svd','eigen','spectral','cholesky','polar','rank'];
const inputs=['[2 1;1 2]','[2 i;-i 2]','[1 i;-i 1]','[1+i 2;3 4-i]','[0 -1;1 0]',
 '[i 2 3;2i 4 6]','[1+i 2;3 4-i;5i 6]','[1+i 2 3]','[1+i;2;3i]','[i]',
 '[0 0;0 0]','[1+i 1;0 1+i]','[0 1+i 0;0 0 2i;0 0 0]','[1/3+i/2 0;0 -2i]',
 '[0 0 2i;3 0 4;0 5i 6]','[2 -1 0;-1 2 -1;0 -1 2]'];
let seed=7163;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/2**32-.5}
const cases=inputs.map(source=>E.parseInput(source));
for(const [m,n] of [[2,3],[3,2],[3,3],[5,5],[12,12]]){
 const A=Array.from({length:m},()=>Array.from({length:n},()=>E.cell(random(),random())));
 cases.push({rows:A,isReal:false});
 if(m===n){
  const H=E.mmul(A,E.adjoint(A));
  for(let i=0;i<m;i++)H[i][i]=E.add(H[i][i],1);
  cases.push({rows:H,isReal:false});
 }
}
for(const factor of [1e-70,1e70])for(const item of cases.slice(0,10))cases.push({rows:E.scaleRows(item.rows,factor),isReal:item.isReal});
let computed=0,skipped=0,worst=0,eigenpairs=0;
for(const {rows:A} of cases){
 const scale=Math.max(...A.flat().map(E.abs))||1,B=E.scaleRows(A,1/scale);
 const properties=E.properties(A);
 if(properties.spectrum)for(const pair of properties.spectrum.eigenvectors){
  const v=pair.vector.map(value=>[value]),Av=E.mmul(B,v),lv=E.scaleRows(v,E.div(pair.value,scale));
  assert(E.norm(E.difference?E.difference(Av,lv):Av.map((row,i)=>row.map((x,j)=>E.sub(x,lv[i][j]))))<1e-8,'Invalid eigenpair');
  eigenpairs++;
 }
 for(const method of methods){
  const result=E.decompose(A,method);
  if(result.status==='skipped'){skipped++;continue}
  assert.equal(result.status,'ok',method+' unstable: '+result.relativeError);
  const f=result.factors;
  let restored;
  if(method==='lu')restored=E.mmul(E.mmul(E.adjoint(f.P),f.L),f.U);
  if(method==='ldu')restored=E.mmul(E.mmul(E.mmul(E.adjoint(f.P),f.L),f.D),f.U);
  if(method==='qr'){
   restored=E.mmul(f.Q,f.R);if(f.P)restored=E.mmul(restored,E.adjoint(f.P));
   assert(E.error(E.eye(f.Q[0].length),E.mmul(E.adjoint(f.Q),f.Q))<1e-9);
  }
  if(method==='svd'){
   restored=E.mmul(E.mmul(f.U,f['Σ']),E.adjoint(f.V));
   assert(E.error(E.eye(f.U[0].length),E.mmul(E.adjoint(f.U),f.U))<1e-9);
   assert(E.error(E.eye(f.V[0].length),E.mmul(E.adjoint(f.V),f.V))<1e-9);
  }
  if(method==='eigen')restored=E.mmul(E.mmul(f.V,f['Λ']),f['V⁻¹']);
  if(method==='spectral'){
   restored=E.mmul(E.mmul(f.Q,f['Λ']),E.adjoint(f.Q));
   assert(E.error(E.eye(A.length),E.mmul(E.adjoint(f.Q),f.Q))<1e-9);
  }
  if(method==='cholesky')restored=E.mmul(E.adjoint(f.R),f.R);
  if(method==='polar'){
   restored=E.mmul(f.W,f.Hright);
   assert(E.error(B,E.scaleRows(E.mmul(f.Hleft,f.W),1/scale))<1e-9);
  }
  if(method==='rank')restored=result.rank?E.mmul(f.C,f.F):E.zeros(A.length,A[0].length);
  const err=E.error(B,E.scaleRows(restored,1/scale));
  assert(err<1e-8,method+' reconstruction '+err);
  worst=Math.max(worst,err);computed++;
  if(A.length<=3&&A[0].length<=3){
    const input=P.matrix(A);katex.renderToString(P.equation(A,result,input),{displayMode:true,throwOnError:true,strict:'error'});
  }
 }
}
const exactA=E.parseInput('[2 1;1 2]'),complexA=E.parseInput('[2 i;-i 2]');
for(const a of [exactA,complexA])for(const method of ['svd','spectral','lu','cholesky']){
 const r=E.decompose(a.rows,method),proof=X.certify(a.exact,r,E.properties(a.rows));
 assert.equal(proof.exact,true,method+' should be certified exactly');
 assert.equal(proof.rank,2);
 const formula=P.equation(a.rows,r,P.inputMatrix('',a.rows,a),proof);
 assert(!formula.includes('\\approx'));
 katex.renderToString(formula,{displayMode:true,throwOnError:true,strict:'error'});
}
const bad=E.decompose(exactA.rows,'svd');bad.factors.U[0][0]+=0.01;
assert.equal(X.certify(exactA.exact,bad,E.properties(exactA.rows)).exact,false,'Corrupt factors must never be certified');
const near=E.parseInput('[1 0;0 1e-20]');assert.equal(X.certify(near.exact,E.decompose(near.rows,'svd'),E.properties(near.rows)).rank,2);
for(const badInput of ['[1 2;;3 4]','[1+i alert(1)]','[1/0 i]','[i/0]','[NaN]','[sqrt(2)]'])assert.throws(()=>E.parseInput(badInput));
console.log(JSON.stringify({cases:cases.length,computed,skipped,worst,eigenpairs,exactCertificates:8,LaTeX:'PASS',complexInputs:'PASS'},null,2));

require('./check-reference.cjs');
require('./check-optimization.cjs');

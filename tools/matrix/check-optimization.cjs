const assert=require('node:assert/strict');
const E=require('../../source/js/matrix/engine.js'),X=require('../../source/js/matrix/exact.js');
const C=require('../../source/js/matrix/compute.js'),P=globalThis.MatrixPlots;
let seed=19253;
const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32-.5};
const full=(G,x)=>G.reduce((sum,row,i)=>sum+row.reduce((s,value,j)=>s+x[i]*value*x[j],0),0);
let samples=0,worst=0;
for(const n of [4,12,24])for(const dimension of [2,3]){
 const raw=Array.from({length:n},()=>Array.from({length:n},random));
 const G=raw.map((row,i)=>row.map((value,j)=>(value+raw[j][i])/2+(i===j?3:0)));
 const free=Array.from({length:dimension},(_,i)=>n-1-i),offsets=Array.from({length:n},()=>random());free.forEach(i=>offsets[i]=0);
 const constant=full(G,offsets),slice=P.sliceData(G,free,offsets,constant+4,3);assert(slice.data.length);
 const trace=slice.data[0];
 if(dimension===2){
  for(let iy=0;iy<trace.y.length;iy+=5)for(let ix=0;ix<trace.x.length;ix+=5){
   const point=offsets.slice();point[free[0]]=trace.x[ix];point[free[1]]=trace.y[iy];
   const error=Math.abs(trace.z[iy][ix]-full(G,point))/Math.max(1,Math.abs(full(G,point)));assert(error<1e-12);worst=Math.max(worst,error);samples++;
  }
 }else{
  assert(trace.value instanceof Float64Array);
  for(let i=0;i<trace.value.length;i+=179){
   const point=offsets.slice();point[free[0]]=trace.x[i];point[free[1]]=trace.y[i];point[free[2]]=trace.z[i];
   const expected=full(G,point),error=Math.abs(trace.value[i]-expected)/Math.max(1,Math.abs(expected));assert(error<1e-12);worst=Math.max(worst,error);samples++;
  }
 }
}
for(const component of ['real','imag']){
 const A=E.parse('[2+i 1+2i;-i 3-i]'),original=E.form(A,component,false,false),principal=E.form(A,component,true,false);
 const restored=E.mmul(E.mmul(E.adjoint(principal.Q),original.G),principal.Q);
 assert(E.error(restored,principal.D)<1e-12);
 assert(Math.abs(original.G[0][0]+original.G[1][1]-principal.eigenvalues.reduce((a,b)=>a+b,0))<1e-12);
}
const H=E.parse('[2 i;-i 2]');assert.deepEqual(E.form(H,'real',true,false).G,[[2,0],[0,2]]);
assert.equal(E.properties(E.parse('[1 2i;-2i 1]')).definiteness,'Indefinite');
assert.equal(E.parseInput('[0e-10000]').exact[0][0],'0');assert.equal(E.parseInput('[0e1000000000]').exact[0][0],'0');
assert.throws(()=>E.parse(' '.repeat(20001)),/20,000/);
const source='[2 1 1;1 2 1;1 1 2]',parsed=E.parseInput(source),properties=E.properties(parsed.rows);
for(const method of ['lu','ldu','qr','svd','eigen','spectral','cholesky','polar','rank'])assert(X.certify(parsed.exact,E.decompose(parsed.rows,method),properties).exact,method);
const session=C.createSession();session.run('analyze',{source});session.run('analyze',{source});session.run('decompose',{source,method:'svd'});session.run('decompose',{source,method:'svd'});
const args={source,component:'real',principal:false,complex:false,free:[0,1],offsets:[0,0,0],c:1,bound:3};
session.run('plot',args);session.run('plot',{...args,c:2,bound:10});
assert.deepEqual(session.run('stats'),{matrices:1,decompositions:1,forms:1,plots:2});
session.run('analyze',{source:'[3 0;0 3]'});assert.equal(session.run('stats').matrices,2);
assert.throws(()=>session.run('analyze',{source:'[3 0;0 3；]'}),/半形/);
console.log(JSON.stringify({sliceSamples:samples,worstScaledError:worst,realDomainPrincipal:'PASS',complexDefiniteness:'PASS',zeroExponent:'PASS',inputLength:'PASS',exact3x3Methods:9,cache:'PASS',matrixChange:'PASS'},null,2));

const fs=require('node:fs'),assert=require('node:assert/strict'),E=require('../../source/js/matrix/engine.js');
const inputs=JSON.parse(fs.readFileSync(__dirname+'/fixtures/complex-reference-input.json','utf8')),reference=JSON.parse(fs.readFileSync(__dirname+'/fixtures/complex-reference-matlab.json','utf8'));
const list=v=>Array.isArray(v)?v:[v];
let worst=0;
inputs.forEach((data,index)=>{
 const A=data.re.map((row,i)=>row.map((v,j)=>E.cell(v,data.im[i][j]))),p=E.properties(A),r=reference[index],scale=Math.max(1,E.norm(A));
 assert.equal(p.rank,r.rank,'rank case '+index);
 const svd=E.decompose(A,'svd'),singular=svd.factors['Σ'].map((row,i)=>row[i]);
 singular.forEach((v,i)=>{const error=Math.abs(v-list(r.singularValues)[i])/scale;assert(error<1e-10);worst=Math.max(worst,error);});
 if(p.spectrum){
  const re=list(r.eigenReal),im=list(r.eigenImag),remaining=re.map((value,i)=>({re:value,im:im[i]}));
  for(const value of p.spectrum.eigenvalues){
   let best=0;remaining.forEach((target,j)=>{if(E.abs(E.sub(value,target))<E.abs(E.sub(value,remaining[best])))best=j;});
   const error=E.abs(E.sub(value,remaining.splice(best,1)[0]))/scale;assert(error<1e-8,'spectrum case '+index);worst=Math.max(worst,error);
  }
  assert(E.abs(E.sub(p.determinant,E.cell(r.detReal,r.detImag)))/Math.max(1,E.abs(p.determinant))<1e-10);
  assert(E.abs(E.sub(p.trace,E.cell(r.traceReal,r.traceImag)))/scale<1e-10);
 }
});
console.log(JSON.stringify({MATLABReferenceCases:inputs.length,rank:'PASS',singularValues:'PASS',eigenvalues:'PASS',determinant:'PASS',trace:'PASS',worstScaledDifference:worst},null,2));

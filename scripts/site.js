/* global hexo */
// Site-specific publication safeguards. Fluid and Hexo packages stay unmodified.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const sharp = require('sharp');
const root = path.resolve(hexo.base_dir);
// Hexo's date adjustment also reads the process zone. Keep Linux CI and local
// preview on the configured site zone without changing the machine settings.
if(hexo.config.timezone)process.env.TZ=hexo.config.timezone;
const walk = (directory, prefix = '') => fs.existsSync(directory) ? fs.readdirSync(directory, {withFileTypes:true}).flatMap(entry => entry.isDirectory() ? walk(path.join(directory, entry.name), prefix + entry.name + '/') : [prefix + entry.name]) : [];
const policy = () => hexo.config.publication;
const git = (directory, ...args) => execFileSync('git', ['-C', directory, ...args], {encoding:'utf8'}).trim();
function checkSources(sources = walk(path.join(root,'source/_posts'),'_posts/')) {
  assert.deepEqual(sources.sort(), policy().posts.map(post=>post.source).sort(), 'Unapproved file in _posts. Keep unpublished writing in source/_drafts.');
}
function checkPosts(posts) {
  const actual=posts.map(post=>({source:post.source,route:decodeURI(post.path),title:post.title})).sort((a,b)=>a.source.localeCompare(b.source));
  assert.deepEqual(actual,[...policy().posts].sort((a,b)=>a.source.localeCompare(b.source)), 'Generated articles differ from the explicit publication list.');
}
async function readRoute(route) {
  const chunks=[];for await(const chunk of hexo.route.get(route))chunks.push(Buffer.from(chunk));return Buffer.concat(chunks);
}
hexo.extend.filter.register('before_generate',function(){
  checkSources();
  if(hexo.config.render_drafts||hexo.env.args.draft)throw new Error('Draft rendering is disabled for this public site.');
  checkPosts(hexo.locals.get('posts').toArray());
});
hexo.extend.filter.register('after_generate',async function(){
  // Fluid reads this template to generate /local-search.xml; don't publish it.
  hexo.route.remove('xml/local-search.xml');
  const cache=path.join(root,'.cache/images');fs.mkdirSync(cache,{recursive:true});
  let before=0,after=0,count=0;
  // Work sequentially to bound memory when originals exceed 60 megapixels.
  for(const route of hexo.route.list().filter(route=>/^img\/.+\.(jpe?g|png)$/i.test(route))){
    const input=await readRoute(route);if(input.length<150000)continue;
    const settings={width:2200,height:2200,fit:'inside',withoutEnlargement:true};
    const key=crypto.createHash('sha256').update(input).update(JSON.stringify(settings)+':jpeg82-png80-v1:'+sharp.versions.sharp).digest('hex');
    const cached=path.join(cache,key);let output;
    if(fs.existsSync(cached))output=fs.readFileSync(cached);
    else{
      const transform=sharp(input).rotate().resize(settings);
      output=/\.png$/i.test(route)?await transform.png({quality:80,compressionLevel:9}).toBuffer():await transform.jpeg({quality:82,mozjpeg:true}).toBuffer();
      fs.writeFileSync(cached,output);
    }
    if(output.length<input.length){hexo.route.set(route,output);before+=input.length;after+=output.length;count++;}
  }
  const routes=hexo.route.list(),exists=new Set(routes);
  assert.deepEqual(routes.filter(route=>/^\d{4}\/\d{2}\/\d{2}\/.+\/index\.html$/.test(route)).sort(),policy().posts.map(post=>post.route+'index.html').sort(),'Unapproved article output.');
  for(const route of routes)assert(!/(^|\/)(?:_drafts|_posts|\.git|\.private)(\/|$)/.test(route),'Private path in output: '+route);
  const xml=(await readRoute('local-search.xml')).toString();
  assert(!xml.includes('{%')&&!xml.includes('{{'),'Unrendered search template.');
  const urls=[...xml.matchAll(/<url>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/url>/g)].map(match=>decodeURI(new URL(match[1].replaceAll('&amp;','&'),hexo.config.url).pathname).replace(/^\//,'')).sort();
  assert.deepEqual(urls,policy().posts.map(post=>post.route).sort(),'Search contains an unapproved article.');
  assert(!exists.has('search.xml'),'Duplicate search generator output.');
  const missing=[];
  for(const route of routes.filter(route=>route.endsWith('.html'))){
    const html=(await readRoute(route)).toString();
    const references=[...html.matchAll(/\b(?:src|href|data-src|poster)\s*=\s*["']([^"']+)["']/g)].map(match=>match[1]);
    for(const style of html.matchAll(/\bstyle="([^"]*)"/g))for(const match of style[1].matchAll(/url\((?:'([^']*)'|"([^"]*)"|([^\s)]+))\)/g))references.push(match[1]||match[2]||match[3]);
    for(const reference of references){
      const value=reference.replaceAll('&amp;','&');if(!value||/^(?:[a-z]+:|\/\/|#)/i.test(value))continue;
      const relative=decodeURIComponent(new URL(value,hexo.config.url+'/'+route).pathname).replace(/^\//,'');
      if(!exists.has(relative)&&!exists.has(relative+'index.html')&&!exists.has(relative+'/index.html'))missing.push({route,url:value});
    }
  }
  assert.deepEqual(missing,[],'Broken internal links or assets.');
  hexo.log.info('Publication verified: %s articles, %s pages, one search index; all internal assets resolve.',policy().posts.length,routes.filter(route=>route.endsWith('.html')).length);
  hexo.log.info('Image output: %s photos, %s -> %s bytes (originals retained)',count,before,after);
});
hexo.extend.console.register('check-policy','Test publication safeguards',async function(){
  checkSources();const posts=policy().posts.map(post=>({...post,path:post.route}));checkPosts(posts);
  assert.throws(()=>checkSources([...posts.map(post=>post.source),'_posts/unpublished.md']));
  assert.throws(()=>checkPosts([...posts,{source:'_posts/unpublished.md',path:'2026/12/03/unpublished/',title:'Unpublished'}]));
  assert.throws(()=>checkPosts(posts.map((post,i)=>i?post:{...post,path:'2026/12/03/moved/'})));
  hexo.log.info('Publication guards reject unexpected source files, articles and route changes.');
});
hexo.extend.console.register('release','Build and publish reviewed source',async function(){
  const config=policy();
  assert.equal(git(root,'branch','--show-current'),config.source_branch,'Deploy from the source branch.');
  assert.equal(git(root,'status','--porcelain'),'','Commit reviewed source changes before deploying.');
  const tracked=git(root,'ls-files','-z').split('\0').filter(Boolean);
  assert(!tracked.some(file=>/(^|\/)(?:_drafts|\.private|\.backups|\.env)(?:\/|$)/.test(file)),'Private files are tracked.');
  execFileSync(process.execPath,[path.join(root,'tools/matrix/check-core.cjs')],{cwd:root,stdio:'inherit'});
  const cli=require.resolve('hexo-cli/bin/hexo');
  for(const command of ['check-policy','clean','generate'])execFileSync(process.execPath,[cli,command],{cwd:root,stdio:'inherit'});
  execFileSync(process.execPath,[path.join(root,'tools/matrix/check-browser.cjs')],{cwd:root,stdio:'inherit'});
  execFileSync(process.execPath,[path.join(root,'tools/check-youtube.cjs')],{cwd:root,stdio:'inherit'});
  const source=git(root,'rev-parse','HEAD');
  git(root,'push','origin','HEAD:refs/heads/'+config.source_branch);
  const repository=new URL(config.repository).pathname.replace(/\.git$/,'');
  let verified=false;
  hexo.log.info('Waiting for the source CI checks for %s',source);
  for(let attempt=0;attempt<60;attempt++){
    const response=await fetch('https://api.github.com/repos'+repository+'/actions/runs?head_sha='+source+'&per_page=20',{headers:{Accept:'application/vnd.github+json','User-Agent':'hexo-source-release'}});
    if(!response.ok)throw new Error('Unable to check source CI: HTTP '+response.status);
    const result=await response.json(),run=result.workflow_runs.find(run=>run.path==='.github/workflows/check-source.yml'&&run.event==='push');
    if(run?.status==='completed'){
      assert.equal(run.conclusion,'success','Source CI must pass before publication: '+run.html_url);verified=true;break;
    }
    await new Promise(resolve=>setTimeout(resolve,10000));
  }
  assert(verified,'Source CI has not completed; the live site was not updated.');
  const release=path.resolve(root,'.deploy_git');assert.equal(release,path.join(root,'.deploy_git'));assert(release.startsWith(root+path.sep));
  if(!fs.existsSync(path.join(release,'.git')))git(root,'clone','--single-branch','--branch',config.publish_branch,config.repository,release);
  if(!git(release,'remote').split('\n').includes('origin'))git(release,'remote','add','origin',config.repository);
  assert.equal(git(release,'remote','get-url','origin'),config.repository,'Unexpected deployment repository.');
  assert.equal(git(release,'status','--porcelain'),'','Release checkout is not clean.');
  git(release,'fetch','origin',config.publish_branch);git(release,'merge','--ff-only','FETCH_HEAD');
  // Delete only inside this dedicated, verified generated-output checkout.
  for(const entry of fs.readdirSync(release)){
    if(entry==='.git')continue;const target=path.resolve(release,entry);assert(target.startsWith(release+path.sep));fs.rmSync(target,{recursive:true,force:true});
  }
  fs.cpSync(path.join(root,'public'),release,{recursive:true});fs.writeFileSync(path.join(release,'.nojekyll'),'');
  fs.mkdirSync(path.join(release,'.github'),{recursive:true});fs.copyFileSync(path.join(root,'.github/dependabot.yml'),path.join(release,'.github/dependabot.yml'));
  git(release,'config','user.name',git(root,'config','user.name'));git(release,'config','user.email',git(root,'config','user.email'));
  git(release,'add','--all');if(git(release,'status','--porcelain'))git(release,'commit','-m','Publish source '+source+' (Hexo '+require('hexo/package.json').version+', Fluid '+require('hexo-theme-fluid/package.json').version+')');
  git(release,'push','origin','HEAD:refs/heads/'+config.publish_branch);
  hexo.log.info('Published source %s; release %s',source,git(release,'rev-parse','HEAD'));
});

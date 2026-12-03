// One publication entry point. Never force-push and never copy local drafts.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {root, policy} = require('./policy.cjs');
const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], {encoding: 'utf8'}).trim();
assert.equal(git(root, 'branch', '--show-current'), policy.sourceBranch, 'Deploy from the source branch.');
assert.equal(git(root, 'status', '--porcelain'), '', 'Commit reviewed source changes before deploying.');
const tracked = git(root, 'ls-files', '-z').split('\0').filter(Boolean);
assert(!tracked.some(file => /(^|\/)(?:_drafts|\.private|\.backups|\.env)(?:\/|$)/.test(file)), 'Private files are tracked.');
for (const script of ['tools/matrix/check-core.cjs', 'tools/site/build.cjs']) execFileSync(process.execPath, [path.join(root, script)], {cwd: root, stdio: 'inherit'});
const source = git(root, 'rev-parse', 'HEAD');
git(root, 'push', 'origin', 'HEAD:refs/heads/' + policy.sourceBranch);
const release = path.resolve(root, '.release');
assert.equal(release, path.join(root, '.release'));
assert(release.startsWith(root + path.sep));
if (!fs.existsSync(path.join(release, '.git'))) git(root, 'clone', '--single-branch', '--branch', policy.publishBranch, policy.repository, release);
assert.equal(git(release, 'status', '--porcelain'), '', 'Release checkout is not clean.');
git(release, 'fetch', 'origin', policy.publishBranch);
git(release, 'merge', '--ff-only', 'FETCH_HEAD');
// Each resolved deletion is inside this dedicated, verified release checkout.
for (const entry of fs.readdirSync(release)) {
  if (entry === '.git') continue;
  const target = path.resolve(release, entry);
  assert(target.startsWith(release + path.sep));
  fs.rmSync(target, {recursive: true, force: true});
}
fs.cpSync(path.join(root, 'public'), release, {recursive: true});
fs.writeFileSync(path.join(release, '.nojekyll'), '');
// Dependabot reads its configuration from the default (published) branch.
fs.mkdirSync(path.join(release, '.github'), {recursive: true});
fs.copyFileSync(path.join(root, '.github/dependabot.yml'), path.join(release, '.github/dependabot.yml'));
fs.writeFileSync(path.join(release, 'release.json'), JSON.stringify({source, hexo: require('hexo/package.json').version, fluid: require('hexo-theme-fluid/package.json').version, posts: policy.posts.map(post => post.route)}, null, 2) + '\n');
git(release, 'config', 'user.name', git(root, 'config', 'user.name'));
git(release, 'config', 'user.email', git(root, 'config', 'user.email'));
git(release, 'add', '--all');
if (git(release, 'status', '--porcelain')) git(release, 'commit', '-m', 'Publish reviewed source ' + source.slice(0, 12));
git(release, 'push', 'origin', 'HEAD:refs/heads/' + policy.publishBranch);
console.log('Published ' + source + ' to ' + policy.siteUrl + '; release ' + git(release, 'rev-parse', 'HEAD'));

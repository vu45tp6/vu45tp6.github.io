const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const policy = require('../../publish-policy.json');
function walk(directory, prefix = '') {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
    const relative = prefix + entry.name;
    return entry.isDirectory() ? walk(path.join(directory, entry.name), relative + '/') : [relative];
  });
}
function checkSources() {
  const expected = policy.posts.map(post => post.source).sort();
  const actual = walk(path.join(root, 'source/_posts'), '_posts/').filter(file => /\.(md|markdown|html)$/i.test(file)).sort();
  assert.deepEqual(actual, expected, 'Unapproved post in _posts. Keep unpublished writing in source/_drafts; change publish-policy.json only when publishing intentionally.');
}
function checkPosts(posts) {
  const actual = posts.map(post => ({source: post.source, route: decodeURI(post.path), title: post.title})).sort((a,b) => a.source.localeCompare(b.source));
  const expected = [...policy.posts].sort((a,b) => a.source.localeCompare(b.source));
  assert.deepEqual(actual, expected, 'Generated posts differ from the explicit publication policy.');
}
module.exports = {root, policy, walk, checkSources, checkPosts};

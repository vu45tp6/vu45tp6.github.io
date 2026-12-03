const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {root, policy, walk, checkSources} = require('./policy.cjs');
checkSources();
const directory = path.join(root, 'public');
const files = walk(directory);
const exists = new Set(files);
const expectedPosts = policy.posts.map(post => post.route + 'index.html').sort();
assert.deepEqual(files.filter(file => /^\d{4}\/\d{2}\/\d{2}\/.+\/index\.html$/.test(file)).sort(), expectedPosts, 'Output contains an unapproved article.');
for (const file of files) assert(!/(^|\/)(?:_drafts|_posts|\.git|\.private)(\/|$)/.test(file), 'Private path in output: ' + file);
assert(exists.has('local-search.xml'), 'Missing active search index.');
assert(!exists.has('search.xml') && !exists.has('xml/local-search.xml'), 'Duplicate search output.');
const xml = fs.readFileSync(path.join(directory, 'local-search.xml'), 'utf8');
assert(!xml.includes('{%') && !xml.includes('{{'), 'Unrendered search template.');
const urls = [...xml.matchAll(/<url>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/url>/g)].map(match => decodeURI(new URL(match[1].replaceAll('&amp;', '&'), policy.siteUrl).pathname).replace(/^\//, '')).sort();
assert.deepEqual(urls, policy.posts.map(post => post.route).sort(), 'Search includes an unapproved article.');
const missing = [];
for (const file of files.filter(file => file.endsWith('.html'))) {
  const html = fs.readFileSync(path.join(directory, file), 'utf8');
  for (const match of html.matchAll(/\b(?:src|href|data-src|poster)\s*=\s*["']([^"']+)["']/g)) {
    const value = match[1].replaceAll('&amp;', '&');
    if (!value || /^(?:[a-z]+:|\/\/|#)/i.test(value)) continue;
    const url = new URL(value, policy.siteUrl + '/' + file);
    const relative = decodeURIComponent(url.pathname).replace(/^\//, '');
    if (!exists.has(relative) && !exists.has(relative + 'index.html') && !exists.has(relative + '/index.html')) missing.push({file, url: value});
  }
}
assert.deepEqual(missing, [], 'Broken internal links or assets.');
console.log(JSON.stringify({publicationPolicy: 'PASS', posts: expectedPosts.length, html: files.filter(file => file.endsWith('.html')).length, files: files.length, bytes: files.reduce((sum, file) => sum + fs.statSync(path.join(directory, file)).size, 0), internalLinks: 'PASS', search: 'PASS'}));

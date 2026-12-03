/* global hexo */
const {checkSources, checkPosts} = require('../tools/site/policy.cjs');
hexo.extend.filter.register('before_generate', function () {
  checkSources();
  if (hexo.config.render_drafts || hexo.env.args.draft) throw new Error('Draft rendering is disabled for this public site.');
  checkPosts(hexo.locals.get('posts').toArray());
});
hexo.extend.filter.register('after_generate', function () {
  // Fluid uses this template as generator input; it must not be a public route.
  for (const route of ['xml/local-search.xml', 'search.xml', 'css/gitalk.css', 'css/hbe-style.css']) hexo.route.remove(route);
});

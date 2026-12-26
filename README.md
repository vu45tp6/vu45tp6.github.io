# Johnson's Blog

Hexo source lives on the `source` branch. The `main` branch contains generated GitHub Pages output. Use Node 22.18 or later within Node 22 and `npm ci`.

## Preview and verify

```sh
npm ci
npm run clean
npm run server
# Open http://localhost:4000/about/
npm run test:matrix
npm run build
```

`npm run build` cleans stale output and generates the site. The standard Hexo extension `scripts/site.js` verifies every local HTML link, the search index and the article publication list. Article dates are explicit and use Asia/Taipei; builds do not derive dates from checkout modification times. `npm run test:site` checks the publication guards, and `npm run test:browser` checks the generated desktop/mobile site (install Playwright Chromium first, or use local Chrome).

## Drafts and publication

Keep unpublished writing in `source/_drafts/`. This directory, local backups and private files are ignored by Git. Draft rendering is rejected by the site hook. Only posts listed in `_config.yml` under `publication.posts` can be built; unexpected files under `_posts` stop the build. Intentionally publishing a new article requires moving that file to `_posts` and adding its exact source, title and route to that reviewed configuration.

Before publication, commit the reviewed source changes. Run:

```sh
npm run deploy
```

This runs the matrix checks, publication guards, a clean build and browser checks, pushes the source branch, waits for that exact source commit to pass CI, then replaces the generated files on `main` using Hexo's usual `.deploy_git` directory. Pushes are fast-forward only. GitHub Pages builds `main` as before. Use `npm run deploy` as the only publication command; the old staging helpers and `hexo deploy` adapter are retired.

The source workflow runs the same checks and saves the verified static output as a CI artifact. It does not publish on a routine source edit. Each release commit records the exact source commit and framework versions in its message. To roll back, revert the release commit on `main`; never rewrite release history.

## Withdrawn pages

The matrix tool and the article 「二次型的幾何意義」 are currently withdrawn. The tool's source, the article's scripts, styles and images stay in the repository but are listed under `exclude` in `_config.yml`, so they are not published.

- To bring back both, revert the commit that withdrew them.
- To bring back only the tool, remove `matrix/index.html`, `js/matrix/**` and `css/matrix-lab.css` from `exclude` and uncomment the menu entry in `_config.fluid.yml`.
- To bring back the article, restore `source/_posts/mathematics/quadratic-form.md` from Git history, add it to `publication.posts` again, and remove `js/matrix/**` and the article's files from `exclude`. The article links to the tool, so edit its last section if the tool stays withdrawn.

The browser check detects whether the tool is published.

## Images

Original images remain in `source/img/`. The image hook compresses only generated output, retains existing URLs and caches transforms locally. No original photo is overwritten.

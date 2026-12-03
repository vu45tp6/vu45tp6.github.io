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

`npm run build` cleans stale output, generates the site and verifies every local HTML link, the search index and the article publication list. Article dates are explicit and use Asia/Taipei; builds do not derive dates from checkout modification times.

## Drafts and publication

Keep unpublished writing in `source/_drafts/`. This directory, local backups and private files are ignored by Git. Draft rendering is rejected by the site hook. Only posts listed in `publish-policy.json` can be built; unexpected files under `_posts` stop the build. Intentionally publishing a new article requires moving that file to `_posts` and adding its exact source, title and route to the reviewed policy.

Before publication, commit the reviewed source changes. Run:

```sh
npm run deploy
```

This runs the matrix checks and a clean, policy-checked build, pushes the source branch, then replaces the generated files on `main` using a dedicated `.release` checkout. Pushes are fast-forward only. GitHub Pages builds `main` as before. Do not use the old `.deploy_*` folders or `hexo deploy` as alternate publication paths.

The source workflow runs the same checks and saves the verified static output as a CI artifact. It does not publish on a routine source edit. A generated `release.json` links each live release to the exact source commit and framework versions. To roll back, revert the release commit on `main`; never rewrite release history.

## Images

Original images remain in `source/img/`. The image hook compresses only generated output, retains existing URLs and caches transforms locally. No original photo is overwritten.

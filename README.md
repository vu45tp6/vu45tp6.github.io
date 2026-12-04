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

## Images

Original images remain in `source/img/`. The image hook compresses only generated output, retains existing URLs and caches transforms locally. No original photo is overwritten.

## Skateboarding directory

`source/_data/skateboarding.yml` is the reviewed catalog. The standard Hexo generator `scripts/skateboarding.js` creates the directory and individual trick pages through Fluid's page layout. Add recorded variations to an existing base trick; Kickflip is grouped only by ordinary, Switch, Fakie and Nollie foot positions. Each example needs an original source and a playable local video or official embed. Do not infer unrecorded stance/direction combinations. The source date describes when the records were checked, not a promise of a globally complete trick list.

Licensed local videos and their derived posters live in `source/skateboarding/media/`; author, original URL, license and edits are stored beside their catalog entries and displayed on the page. Other videos use the publisher's official player, loaded on request. The directory ships no download tool or cloud service. Browser checks cover filtering, foot positions, playback controls, player replacement, reduced motion and mobile layout; CI substitutes the external player API, while real publisher playback is checked manually before release.

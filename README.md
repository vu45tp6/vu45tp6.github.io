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

## YouTube commands and waveform previews

`/youtube/` generates quoted PowerShell/Bash commands for the official [yt-dlp project](https://github.com/yt-dlp/yt-dlp). It supports MP3/M4A/MP4, quality and time selection, subtitles, thumbnails, playlists and multiple links. Visitors execute the commands on their own computers. The installation section has Windows, macOS and Linux tabs, with binary, Python/pip and source-clone installation methods. Windows uses PowerShell and the x64 executable, macOS uses Bash and the universal macOS executable, and Linux uses Bash and the portable Python-based release. Python modes create a local virtual environment, and the download command uses that exact interpreter. Shell snippets have language-labelled headers, syntax colors and copy buttons; copied text excludes the UI labels.

The waveform is a fixed style preview. Its 512 min/max bins come from the public-domain [hello recording by Dvortygirl](https://commons.wikimedia.org/wiki/File:En-us-hello.ogg), decoded as 44.1 kHz mono and quantized to signed 16-bit amplitudes. Only the peak data is bundled. The default is a compact vertical-bar waveform in the current Fluid accent color. Style, color, background, dimensions and stroke controls update immediately on input or change events; an invalid numeric field retains its last valid value and shows feedback without blocking other controls. Filled waveforms disable the unused stroke control. Theme colors follow light/dark mode until customized. These controls do not change download commands. There is no audio upload, playback, waveform export or backend.

`npm run test:youtube` checks real PowerShell/Bash argument round trips, clipboard copying, command options, installation links, fixed waveform styles and mobile layout. Tests need PowerShell (`powershell.exe` on Windows, `pwsh` elsewhere), Bash and Chrome/Playwright Chromium. Tests do not fetch YouTube media. The site uses Hexo's standard source directories and Fluid's npm distribution.

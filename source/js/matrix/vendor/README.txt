Browser dependencies (vendored so this tool needs no external CDN at runtime)

ml-matrix 6.15.1 (MIT)
https://github.com/mljs/matrix
https://cdn.jsdelivr.net/npm/ml-matrix@6.15.1/matrix.umd.js
License: ml-matrix-LICENSE.txt

Plotly.js gl3d distribution 4.3.1 (MIT)
https://github.com/plotly/plotly.js
https://cdn.jsdelivr.net/npm/plotly.js-gl3d-dist-min@4.3.1/plotly-gl3d.min.js
License: plotly-LICENSE.txt

KaTeX 0.19.1 (MIT)
https://katex.org/
https://registry.npmjs.org/katex/-/katex-0.19.1.tgz
Distribution files and fonts: katex-0.19.1/
License: katex-0.19.1/LICENSE

JASMAL 0.7.4 (MIT)
https://github.com/morriswmz/jasmal
Source commit: 80815bdf435ec4b6d19c06c3678b63030022b445
Browser bundle built from src/jasmal/index.ts with esbuild 0.28.2.
License: jasmal-LICENSE.txt

Algebrite 1.4.0 (MIT)
https://github.com/davidedc/Algebrite
https://registry.npmjs.org/algebrite/-/algebrite-1.4.0.tgz
Browser bundle built from dist/algebrite.js with esbuild 0.28.2.
License: algebrite-LICENSE.txt

Rebuilding the two custom bundles (from the blog root)
Use a temporary directory outside source/. Clone JASMAL and check out the exact
commit above. Extract `npm pack algebrite@1.4.0 --ignore-scripts` into another
temporary directory. esbuild is pinned in the site's package-lock.json.

npx esbuild <jasmal>/src/jasmal/index.ts --bundle --format=iife --global-name=Jasmal --minify --target=es2020 --outfile=source/js/matrix/vendor/jasmal-0.7.4.js --footer:js="if(typeof module===\"object\"&&module.exports)module.exports=Jasmal;"
npx esbuild <algebrite>/dist/algebrite.js --bundle --format=iife --global-name=Algebrite --minify --target=es2020 --outfile=source/js/matrix/vendor/algebrite-1.4.0.js --footer:js="if(typeof module===\"object\"&&module.exports)module.exports=Algebrite;"

The remaining files are upstream distribution files, not custom builds:
- ml-matrix: matrix.umd.js from the versioned npm package.
- Plotly: plotly-gl3d.min.js from plotly.js-gl3d-dist-min@4.3.1.
- KaTeX: katex.min.js, katex.min.css and fonts from katex@0.19.1/dist/.
Retain all upstream licenses and run npm run test:matrix plus npm run test:browser
after a vendor change. Do not make vendor downloads part of visitors' requests.

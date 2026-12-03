const {execFileSync} = require('node:child_process');
const {root, checkSources} = require('./policy.cjs');
checkSources();
for (const command of ['clean', 'generate']) execFileSync(process.execPath, [require.resolve('hexo-cli/bin/hexo'), command], {cwd: root, stdio: 'inherit'});
require('./check-output.cjs');

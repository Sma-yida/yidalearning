import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const mode = process.argv[2];
const local = mode === 'preview';
const root = new URL('./', import.meta.url);
const packageFile = new URL('node_modules/astro/package.json', root);
const bin = JSON.parse(readFileSync(packageFile, 'utf8')).bin;
const astro = fileURLToPath(new URL(typeof bin === 'string' ? bin : bin.astro, packageFile));
const server = fileURLToPath(new URL('../scripts/website.py', import.meta.url));
const build = spawnSync(process.execPath, [astro, 'build'], {
  cwd: fileURLToPath(root),
  stdio: 'inherit',
  env: { ...process.env, YIDA_BUILD_MODE: mode, ASTRO_TELEMETRY_DISABLED: '1' },
});

if (build.error) throw build.error;
if (build.status !== 0 || !local) process.exit(build.status ?? 1);

const child = spawn('python3', ['-B', server, 'serve', ...process.argv.slice(3)], { stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
child.on('exit', (code) => { process.exitCode = code ?? 0; });

const { execFileSync } = require('child_process');
const fs = require('fs');
const Module = require('module');
const path = require('path');

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.test-dist');

fs.rmSync(OUT_DIR, { recursive: true, force: true });

try {
  execFileSync(
    path.join(ROOT, 'node_modules', '.bin', 'tsc'),
    ['-p', path.join(ROOT, 'tsconfig.test.json')],
    { stdio: 'inherit' },
  );

  // Register @/ alias resolution inside compiled test files
  const origResolve = Module._resolveFilename;
  Module._resolveFilename = function (request, parent, isMain, options) {
    if (request.startsWith('@/')) {
      const mapped = path.join(OUT_DIR, 'src', request.slice(2));
      return origResolve.call(this, mapped, parent, isMain, options);
    }
    return origResolve.call(this, request, parent, isMain, options);
  };

  const testsDir = path.join(OUT_DIR, 'tests');
  const testFiles = fs
    .readdirSync(testsDir)
    .filter((f) => f.endsWith('.test.js'))
    .map((f) => path.join(testsDir, f));

  if (testFiles.length === 0) {
    throw new Error('No compiled unit test files found.');
  }

  // Execute Node test runner in a clean process with preload alias hook
  const hookPath = path.join(OUT_DIR, '_alias-hook.js');
  fs.writeFileSync(
    hookPath,
    `const Module = require('module'); const path = require('path'); const orig = Module._resolveFilename;
Module._resolveFilename = function (req, parent, isMain, opts) {
  if (req.startsWith('@/')) return orig.call(this, path.join(${JSON.stringify(path.join(OUT_DIR, 'src'))}, req.slice(2)), parent, isMain, opts);
  return orig.call(this, req, parent, isMain, opts);
};`,
  );

  execFileSync(process.execPath, ['--require', hookPath, '--test', ...testFiles], {
    stdio: 'inherit',
  });
} finally {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
}

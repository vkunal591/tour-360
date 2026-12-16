const fs = require('fs');
const path = require('path');

const MAX_LINES = Number(process.env.MAX_FILE_LINES || 200);
const ROOTS = ['src', 'test', 'prisma'];
const violations = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (
      entry.isFile() &&
      (entry.name.endsWith('.ts') || entry.name.endsWith('.prisma'))
    ) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const lines = content.split(/\r?\n/).length;
      if (lines > MAX_LINES) {
        violations.push({ file: fullPath, lines });
      }
    }
  }
}

for (const root of ROOTS) {
  walk(path.join(process.cwd(), root));
}

if (violations.length > 0) {
  console.error(`Found ${violations.length} file(s) exceeding ${MAX_LINES} lines:`);
  for (const v of violations.sort((a, b) => b.lines - a.lines)) {
    console.error(`  ${v.lines}  ${path.relative(process.cwd(), v.file)}`);
  }
  process.exit(1);
}

console.log(`All .ts and .prisma files in src/, test/, and prisma/ are <= ${MAX_LINES} lines.`);

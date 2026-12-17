const fs = require('fs');
const path = require('path');

const SRC_ROOT = path.join(process.cwd(), 'src');
const issues = [];

const RULES = [
  { name: 'hardcoded /api/v1/ path', regex: /['"`]\/api\/v1\// },
  { name: 'placeholder <domain> string', regex: /<domain>/i },
  { name: 'unsafe eval or new Function', regex: /\beval\s*\(|new Function\s*\(/ },
  { name: 'dangerouslySetInnerHTML usage', regex: /dangerouslySetInnerHTML/ },
];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
      lines.forEach((line, idx) => {
        for (const rule of RULES) {
          if (rule.regex.test(line)) {
            issues.push(`${path.relative(process.cwd(), full)}:${idx + 1} [${rule.name}]`);
          }
        }
      });
    }
  }
}

walk(SRC_ROOT);

if (issues.length > 0) {
  console.error('Code hygiene check failed:');
  for (const issue of issues) console.error(`  - ${issue}`);
  process.exit(1);
}

console.log('Static hygiene checks passed across src/.');

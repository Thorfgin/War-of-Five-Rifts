import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const tscResult = spawnSync('npx', ['tsc', '-p', 'tsconfig.test.json'], {
  encoding: 'utf8',
  shell: true
});

if (tscResult.stdout) process.stdout.write(tscResult.stdout);
if (tscResult.stderr) process.stderr.write(tscResult.stderr);

if (tscResult.status !== 0) {
  const failMarkdown = [
    '## Testrapportage — War of Five Rifts',
    '',
    '- **Status:** ❌ Build / Typecheck voor tests mislukt (`tsc -p tsconfig.test.json`)',
    '',
    '### Compiler-uitvoer',
    '```text',
    (tscResult.stdout || '').trim(),
    (tscResult.stderr || '').trim(),
    '```',
    ''
  ].join('\n');

  fs.writeFileSync('test-report.md', failMarkdown, 'utf8');
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, failMarkdown + '\n', 'utf8');
  }
  process.exit(tscResult.status || 1);
}

const testFiles = fs
  .readdirSync(path.resolve('tests/unit'))
  .filter((f) => f.endsWith('.test.mjs'))
  .sort()
  .map((f) => path.posix.join('tests/unit', f));

const testResult = spawnSync(
  process.execPath,
  ['--test', '--reporter=spec', ...testFiles],
  {
    encoding: 'utf8'
  }
);

const combinedOutput = `${testResult.stdout || ''}${testResult.stderr || ''}`;
process.stdout.write(testResult.stdout || '');
process.stderr.write(testResult.stderr || '');

// Parse ✔ / ✖ lines and summary lines to mirror WebStorm's clear test overview in GitHub
const lines = combinedOutput.split(/\r?\n/);
const passedTests = [];
const failedTests = [];
let summaryLine = '';
let durationLine = '';

for (const line of lines) {
  const trimmed = line.trim();
  if (trimmed.startsWith('✔ ')) {
    passedTests.push(trimmed.slice(2).trim());
  } else if (trimmed.startsWith('✖ ') && !trimmed.includes('failing tests:')) {
    failedTests.push(trimmed.slice(2).trim());
  } else if (trimmed.startsWith('ℹ tests ')) {
    summaryLine = trimmed.replace(/^ℹ\s*/, '');
  } else if (trimmed.startsWith('ℹ duration_ms ')) {
    durationLine = trimmed.replace(/^ℹ\s*/, '');
  }
}

const statusBadge = failedTests.length === 0 ? '✅ Geslaagd' : '❌ Mislukt';
const mdSections = [
  '## Testrapportage — War of Five Rifts',
  '',
  `- **Status:** ${statusBadge}`,
  summaryLine ? `- **Overzicht:** \`${summaryLine}\`` : '',
  durationLine ? `- **Duur:** \`${durationLine}\`` : '',
  ''
];

if (failedTests.length > 0) {
  mdSections.push('### Gefaalde tests');
  for (const ft of failedTests) {
    mdSections.push(`- ❌ ${ft}`);
  }
  mdSections.push('');
}

mdSections.push('### Alle testresultaten');
mdSections.push('| Status | Testcase |');
mdSections.push('| --- | --- |');
for (const pt of passedTests) {
  mdSections.push(`| ✔ | ${pt} |`);
}
for (const ft of failedTests) {
  mdSections.push(`| ✖ | ${ft} |`);
}
mdSections.push('');

if (failedTests.length > 0) {
  mdSections.push('### Foutdetails');
  mdSections.push('```text');
  mdSections.push(combinedOutput.trim());
  mdSections.push('```');
  mdSections.push('');
}

const reportMarkdown = mdSections.filter(Boolean).join('\n');
fs.writeFileSync('test-report.md', reportMarkdown, 'utf8');

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, reportMarkdown + '\n', 'utf8');
}

process.exit(testResult.status ?? 1);

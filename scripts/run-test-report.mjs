import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const tscResult = spawnSync('npx', ['tsc', '-p', 'tsconfig.test.json'], {
  encoding: 'utf8',
  shell: true
});

if (tscResult.stdout) process.stdout.write(tscResult.stdout);
if (tscResult.stderr) process.stderr.write(tscResult.stderr);

if (tscResult.status !== 0) {
  const compilerOutput = `${tscResult.stdout || ''}\n${tscResult.stderr || ''}`.trim();
  const failMarkdown = [
    '## Testrapportage — War of Five Rifts',
    '',
    '- **Status:** ❌ Build / Typecheck voor tests mislukt (`tsc -p tsconfig.test.json`)',
    '',
    '### Verbeterpunten (direct over te nemen)',
    '',
    '```text',
    'Verbeterpunt-ID: DEF-BUILD-001',
    'Gekoppelde Eis / Taak: Testbuild & Typecheck (tsconfig.test.json)',
    'Ernst: Hoog',
    'Reproduceerbare stappen: Draai `npm run test:report` of `npx tsc -p tsconfig.test.json`.',
    'Verwacht vs. Werkelijk: TypeScript-testbuild slaagt met exit code 0; werkelijk mislukt.',
    'Mogelijke oorzaak: Typefout, ontbrekende import of fout pad in src/ of tests/.',
    'Voorgestelde fix: Los de onderstaande compilerfouten op en draai `npm run test:report` opnieuw.',
    '```',
    '',
    '### Compiler-uitvoer',
    '```text',
    compilerOutput || '(Geen compiler-uitvoer ontvangen)',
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
  ['--test', '--test-reporter=spec', ...testFiles],
  {
    encoding: 'utf8'
  }
);

const combinedOutput = `${testResult.stdout || ''}${testResult.stderr || ''}`;
process.stdout.write(testResult.stdout || '');
process.stderr.write(testResult.stderr || '');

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

const totalCount = passedTests.length + failedTests.length;
const fallbackSummary =
  summaryLine ||
  (totalCount > 0
    ? `tests ${totalCount} | pass ${passedTests.length} | fail ${failedTests.length}`
    : '');

const isSuccess = testResult.status === 0 && failedTests.length === 0;
const statusBadge = isSuccess ? '✅ Geslaagd' : '❌ Mislukt';

const mdSections = [
  '## Testrapportage — War of Five Rifts',
  '',
  `- **Status:** ${statusBadge}`,
  fallbackSummary ? `- **Overzicht:** \`${fallbackSummary}\`` : '',
  durationLine ? `- **Duur:** \`${durationLine}\`` : '',
  ''
];

if (failedTests.length > 0) {
  mdSections.push('### Verbeterpunten (direct over te nemen)');
  mdSections.push('');
  failedTests.forEach((ft, idx) => {
    const idNum = String(idx + 1).padStart(3, '0');
    const idMatch = ft.match(/^(ATC-[A-Z0-9-]+)/i);
    const linkedId = idMatch ? idMatch[1] : 'Unit-Test';
    mdSections.push('```text');
    mdSections.push(`Verbeterpunt-ID: DEF-TEST-${idNum}`);
    mdSections.push(`Gekoppelde Eis / Taak: ${linkedId}`);
    mdSections.push('Ernst: Hoog');
    mdSections.push('Reproduceerbare stappen: Draai `npm run test:report` of `npm test`.');
    mdSections.push(`Verwacht vs. Werkelijk: Testcase "${ft}" slaagt; werkelijk gefaald.`);
    mdSections.push('Mogelijke oorzaak: Zie uitvoerdetails hieronder voor de exacte assertion of foutmelding.');
    mdSections.push('Voorgestelde fix: Pas de getroffen gameplay-logica of testcase aan en herhaal `npm run test:report`.');
    mdSections.push('```');
    mdSections.push('');
  });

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

if (!isSuccess || totalCount === 0) {
  mdSections.push('### Uitvoerdetails');
  mdSections.push('```text');
  mdSections.push(combinedOutput.trim() || '(Geen testuitvoer ontvangen)');
  mdSections.push('```');
  mdSections.push('');
}

const reportMarkdown = mdSections.filter(Boolean).join('\n');
fs.writeFileSync('test-report.md', reportMarkdown, 'utf8');

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, reportMarkdown + '\n', 'utf8');
}

process.exit(testResult.status ?? (isSuccess ? 0 : 1));

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ATC_FILE_HINTS = {
  'ATC-02': {
    files: ['src/config/arenaConfig.ts', 'src/math/isometry.ts', 'src/render/IsoArenaRenderer.ts', 'tests/unit/renderer.test.mjs'],
    area: 'isometrische projectie, arena-configuratie, viewport-culling of Fog-of-War'
  },
  'ATC-03': {
    files: ['src/config/movementConfig.ts', 'src/gameplay/isometricMovement.ts', 'tests/unit/movement.test.mjs'],
    area: '8-richtingen WASD-beweging, invoer-normalisatie, arena-clamping of ground hitbox'
  },
  'ATC-04': {
    files: ['src/config/weaponConfig.ts', 'src/gameplay/primaryWeapon.ts', 'src/math/isometry.ts', 'tests/unit/combat.test.mjs'],
    area: 'screenToWorld-richten, primaire wapen-cooldown of ObjectPool-recycling'
  },
  'ATC-05': {
    files: ['src/config/enemyConfig.ts', 'src/gameplay/enemySystem.ts', 'src/gameplay/groundCollision.ts', 'tests/unit/combat.test.mjs'],
    area: 'enemy wave spawning, vijandelijke projectielen of ground-plane collision/invulnerability'
  }
};

function getHintForTestcase(testcaseName) {
  const match = testcaseName.match(/^(ATC-[0-9]+[A-Z0-9]*)/i);
  if (!match) {
    return {
      files: ['src/', 'tests/unit/'],
      area: 'test- of gameplay-logica'
    };
  }
  const upper = match[1].toUpperCase();
  const prefix = upper.split('-').slice(0, 2).join('-');
  return (
    ATC_FILE_HINTS[prefix] || {
      files: ['src/', 'tests/unit/'],
      area: `${upper}-logica`
    }
  );
}

function extractFailureDetails(combinedOutput, failedTestTitle) {
  const cleanTitle = failedTestTitle.replace(/\s*\([^)]+\)\s*$/, '').trim();
  const lines = combinedOutput.split(/\r?\n/);

  const actualMatch = combinedOutput.match(/\+ actual\s+- expected\s*\r?\n\s*\+\s*(.+)\s*\r?\n\s*-\s*(.+)/);
  const errorMatch = combinedOutput.match(/((?:AssertionError|ReferenceError|TypeError|RangeError|Error)(?:\s*\[[^\]]+\])?:[^\r\n]+)/);
  const repoLocationMatch = combinedOutput.match(/(?:src|tests|scripts)\/[A-Za-z0-9_./-]+\.(?:ts|mjs|js):\d+(?::\d+)?/);

  let cause = '';
  let fix = '';

  if (errorMatch && errorMatch[1].includes('window is not defined')) {
    cause =
      'Een unit-test of geïmporteerde module laadt browser-/DOM-globals (zoals `window` via Phaser) in een headless Node.js-omgeving.';
    fix =
      'Verplaats pure logica/helpers uit browser-scènes naar een aparte module zonder DOM/Phaser-import en importeer die in de unit-test.';
  } else if (actualMatch) {
    const actualVal = actualMatch[1].trim();
    const expectedVal = actualMatch[2].trim();
    const locText = repoLocationMatch ? ` (${repoLocationMatch[0]})` : '';
    cause = `Assertion mismatch${locText}: werkelijke waarde \`${actualVal}\` wijkt af van verwachte waarde \`${expectedVal}\`.`;
    const hint = getHintForTestcase(cleanTitle);
    fix = `Controleer berekening en randvoorwaarden rond ${hint.area} in ${hint.files.join(', ')} en pas de implementatie of verwachting in de test aan.`;
  } else if (errorMatch) {
    const locText = repoLocationMatch ? ` (${repoLocationMatch[0]})` : '';
    cause = `${errorMatch[1].trim()}${locText}.`;
    const hint = getHintForTestcase(cleanTitle);
    fix = `Los de fout in ${repoLocationMatch ? repoLocationMatch[0] : hint.files.join(', ')} op (${hint.area}).`;
  } else {
    const hint = getHintForTestcase(cleanTitle);
    cause = `Fout tijdens uitvoeren van "${cleanTitle}" rond ${hint.area} (${hint.files.join(', ')}).`;
    fix = `Inspecteer de stacktrace bij ${hint.files.join(', ')} en corrigeer de afwijkende waarde of voorwaarde.`;
  }

  return { cause, fix };
}

const tscResult = spawnSync('npx', ['tsc', '-p', 'tsconfig.test.json'], {
  encoding: 'utf8',
  shell: true
});

if (tscResult.stdout) process.stdout.write(tscResult.stdout);
if (tscResult.stderr) process.stderr.write(tscResult.stderr);

if (tscResult.status !== 0) {
  const compilerOutput = `${tscResult.stdout || ''}\n${tscResult.stderr || ''}`.trim();
  const tsErrors = compilerOutput
    .split(/\r?\n/)
    .filter((l) => /error TS\d+:/.test(l));
  const firstTsError = tsErrors[0] || compilerOutput.split(/\r?\n/)[0] || 'TypeScript-fout';
  const fileMatch = firstTsError.match(/([A-Za-z0-9_./-]+\.(?:ts|tsx|mjs)):(\d+:\d+)/);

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
    'Reproduceerbare stappen: Draai `npx tsc -p tsconfig.test.json`.',
    'Verwacht vs. Werkelijk: TypeScript-testbuild compileert zonder fouten; werkelijk mislukt.',
    `Mogelijke oorzaak: ${firstTsError}`,
    `Voorgestelde fix: Herstel de type-/importfout${fileMatch ? ` op ${fileMatch[1]}:${fileMatch[2]}` : ''} en controleer tsconfig.test.json.`,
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
    const { cause, fix } = extractFailureDetails(combinedOutput, ft);

    mdSections.push('```text');
    mdSections.push(`Verbeterpunt-ID: DEF-TEST-${idNum}`);
    mdSections.push(`Gekoppelde Eis / Taak: ${linkedId}`);
    mdSections.push('Ernst: Hoog');
    mdSections.push('Reproduceerbare stappen: Draai `npm run test:report`.');
    mdSections.push(`Verwacht vs. Werkelijk: Testcase "${ft}" slaagt; werkelijk gefaald.`);
    mdSections.push(`Mogelijke oorzaak: ${cause}`);
    mdSections.push(`Voorgestelde fix: ${fix}`);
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

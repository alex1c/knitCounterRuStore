/**
 * Real Windows wrapper and validator regressions.
 * These spawn the actual Node scripts instead of mocking spawnSync.
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..');
const WRAPPER = path.join(ROOT, 'scripts', 'run-with-store-env.cjs');
const VALIDATOR = path.join(ROOT, 'scripts', 'validate-release-config.cjs');
const PROD_ID = 'com.calculatorplatform.knitcounter';
const QA_ID = 'com.calculatorplatform.knitcounter.qa';

function runNode(
  script: string,
  args: string[],
  env: Record<string, string> = {}
) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      ...env,
    },
    shell: false,
  });
}

function writeGradleFixture(applicationId: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'knit-g214-'));
  const file = path.join(dir, 'build.gradle');
  fs.writeFileSync(
    file,
    [
      'android {',
      '    defaultConfig {',
      `        applicationId '${applicationId}'`,
      '        versionCode 2',
      '        versionName "1.1.0"',
      '    }',
      '}',
      '',
    ].join('\n')
  );
  return file;
}

describe('Windows store wrapper', () => {
  jest.setTimeout(60000);

  it('launches the local Expo CLI help without ENOENT', () => {
    const result = runNode(WRAPPER, [
      '--variant=development',
      '--store=rustore',
      '--',
      'expo',
      '--help',
    ]);
    expect(result.status).toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(/expo/i);
    expect(`${result.stdout}${result.stderr}`).not.toMatch(/ENOENT/);
  });

  it('preserves arguments, store env, and child exit codes', () => {
    const probe = path.join(
      os.tmpdir(),
      `knit-g214-probe-${process.pid}.cjs`
    );
    fs.writeFileSync(
      probe,
      [
        'console.log(JSON.stringify({',
        '  variant: process.env.APP_VARIANT,',
        '  store: process.env.APP_STORE,',
        '  args: process.argv.slice(2),',
        '}));',
        'process.exit(7);',
        '',
      ].join('\n')
    );
    const result = runNode(WRAPPER, [
      '--variant=qa',
      '--store=googleplay',
      '--',
      process.execPath,
      probe,
      'alpha',
      'beta',
    ]);
    expect(result.status).toBe(7);
    expect(result.stdout).toContain('"variant":"qa"');
    expect(result.stdout).toContain('"store":"googleplay"');
    expect(result.stdout).toContain('"alpha"');
    expect(result.stdout).toContain('"beta"');
    fs.unlinkSync(probe);
  });

  it('fails closed when the wrapped command is missing', () => {
    const result = runNode(WRAPPER, [
      '--variant=development',
      '--store=rustore',
      '--',
      'definitely-missing-knit-command',
    ]);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toMatch(
      /run-with-store-env FAIL/
    );
  });
});

describe('variant-aware native applicationId validator', () => {
  jest.setTimeout(60000);

  it('accepts production ID for production and QA ID for QA', () => {
    const productionGradle = writeGradleFixture(PROD_ID);
    const qaGradle = writeGradleFixture(QA_ID);

    const production = runNode(
      VALIDATOR,
      [
        '--store=rustore',
        '--stage=prebuild',
        `--gradle=${productionGradle}`,
      ],
      { APP_VARIANT: 'production', APP_STORE: 'rustore' }
    );
    expect(production.status).toBe(0);
    expect(production.stdout).toContain(
      `production identity ${PROD_ID}`
    );

    const qa = runNode(
      VALIDATOR,
      ['--store=googleplay', '--stage=prebuild', `--gradle=${qaGradle}`],
      { APP_VARIANT: 'qa', APP_STORE: 'googleplay' }
    );
    expect(qa.status).toBe(0);
    expect(qa.stdout).toContain(`qa identity ${QA_ID}`);
  });

  it('rejects a production native ID on a QA build and a QA ID on production', () => {
    const productionGradle = writeGradleFixture(PROD_ID);
    const qaGradle = writeGradleFixture(QA_ID);

    const qaWithProductionId = runNode(
      VALIDATOR,
      [
        '--store=rustore',
        '--stage=prebuild',
        `--gradle=${productionGradle}`,
      ],
      { APP_VARIANT: 'qa', APP_STORE: 'rustore' }
    );
    expect(qaWithProductionId.status).not.toBe(0);
    expect(`${qaWithProductionId.stdout}${qaWithProductionId.stderr}`).toMatch(
      /qa native applicationId must be com\.calculatorplatform\.knitcounter\.qa/
    );

    const productionWithQaId = runNode(
      VALIDATOR,
      [
        '--store=googleplay',
        '--stage=prebuild',
        `--gradle=${qaGradle}`,
      ],
      { APP_VARIANT: 'production', APP_STORE: 'googleplay' }
    );
    expect(productionWithQaId.status).not.toBe(0);
    expect(
      `${productionWithQaId.stdout}${productionWithQaId.stderr}`
    ).toMatch(
      /production native applicationId must be com\.calculatorplatform\.knitcounter /
    );
  });
});

/**
 * Integration regression tests against the real Expo config evaluator.
 * These cases reproduce the G2.1.1 Codex P2 defects instead of only
 * exercising isolated helper functions.
 */

import { spawnSync } from 'child_process';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..');
const EXPO_CLI = path.join(ROOT, 'node_modules', 'expo', 'bin', 'cli');

function runExpoConfig(env: Record<string, string | undefined>) {
  const nextEnv: NodeJS.ProcessEnv = { ...process.env };
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) {
      delete nextEnv[key];
    } else {
      nextEnv[key] = value;
    }
  }
  return spawnSync(process.execPath, [EXPO_CLI, 'config', '--json'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: nextEnv,
    shell: false,
  });
}

function readResolvedConfig(env: Record<string, string | undefined>) {
  const result = runExpoConfig(env);
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout) as {
    extra?: {
      appVariant?: string;
      storeId?: string;
      optionalAdsEnabled?: boolean;
      optionalAnalyticsEnabled?: boolean;
      adsUseDemo?: boolean;
      qaApplicationId?: string;
    };
  };
}

describe('real Expo config store/variant matrix', () => {
  jest.setTimeout(60000);

  it('resolves explicit development and production profiles', () => {
    const development = readResolvedConfig({
      APP_VARIANT: 'development',
      APP_STORE: 'rustore',
      NODE_ENV: 'development',
    });
    expect(development.extra?.appVariant).toBe('development');
    expect(development.extra?.storeId).toBe('rustore');
    expect(development.extra?.optionalAnalyticsEnabled).toBe(true);

    const rustore = readResolvedConfig({
      APP_VARIANT: 'production',
      APP_STORE: 'rustore',
      NODE_ENV: 'production',
    });
    expect(rustore.extra?.appVariant).toBe('production');
    expect(rustore.extra?.storeId).toBe('rustore');
    expect(rustore.extra?.optionalAnalyticsEnabled).toBe(true);
    expect(rustore.extra?.qaApplicationId).toBeUndefined();

    const play = readResolvedConfig({
      APP_VARIANT: 'production',
      APP_STORE: 'googleplay',
      NODE_ENV: 'production',
    });
    expect(play.extra?.storeId).toBe('googleplay');
    expect(play.extra?.optionalAdsEnabled).toBe(false);
    expect(play.extra?.optionalAnalyticsEnabled).toBe(false);
  });

  it('resolves QA profiles with demo IDs and analytics off', () => {
    for (const storeId of ['rustore', 'googleplay'] as const) {
      const qa = readResolvedConfig({
        APP_VARIANT: 'qa',
        APP_STORE: storeId,
        NODE_ENV: 'production',
      });
      expect(qa.extra?.appVariant).toBe('qa');
      expect(qa.extra?.storeId).toBe(storeId);
      expect(qa.extra?.adsUseDemo).toBe(true);
      expect(qa.extra?.qaApplicationId).toBe(
        'com.calculatorplatform.knitcounter.qa'
      );
      expect(qa.extra?.optionalAnalyticsEnabled).toBe(false);
    }
  });

  it('rejects an unknown APP_VARIANT typo instead of falling back to development', () => {
    const result = runExpoConfig({
      APP_VARIANT: 'prodution',
      APP_STORE: 'rustore',
      NODE_ENV: 'development',
    });
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/Invalid APP_VARIANT/);
  });

  it('rejects NODE_ENV=production without APP_VARIANT and APP_STORE', () => {
    const result = runExpoConfig({
      NODE_ENV: 'production',
      APP_VARIANT: undefined,
      APP_STORE: undefined,
    });
    expect(result.status).not.toBe(0);
    expect(`${result.stderr}${result.stdout}`).toMatch(/APP_VARIANT must be/);
  });

  it('rejects production and QA configs that omit APP_STORE', () => {
    const production = runExpoConfig({
      APP_VARIANT: 'production',
      APP_STORE: undefined,
      NODE_ENV: 'production',
    });
    expect(production.status).not.toBe(0);
    expect(`${production.stderr}${production.stdout}`).toMatch(/APP_STORE must be/);

    const qa = runExpoConfig({
      APP_VARIANT: 'qa',
      APP_STORE: undefined,
      NODE_ENV: 'production',
    });
    expect(qa.status).not.toBe(0);
    expect(`${qa.stderr}${qa.stdout}`).toMatch(/APP_STORE must be/);
  });
});

/**
 * Source-level release metadata. Generated android/ checks fail closed
 * when a native validation is requested against a missing tree.
 */

import fs from 'fs';
import path from 'path';

import appJson from '../../../app.json';
import { ANDROID_PACKAGE_ID } from '@/config/store';
import { releaseIdentity } from '@/config/release';

const REPO_ROOT = path.join(__dirname, '..', '..', '..');
const GRADLE_PATH = path.join(REPO_ROOT, 'android', 'app', 'build.gradle');

export function readNativeAndroidVersion(gradleSource: string): {
  versionCode: number;
  versionName: string;
} {
  const versionCodeMatch = gradleSource.match(/versionCode\s+(\d+)/);
  const versionNameMatch = gradleSource.match(/versionName\s+"([^"]+)"/);
  if (!versionCodeMatch) {
    throw new Error('android/app/build.gradle is missing versionCode');
  }
  if (!versionNameMatch) {
    throw new Error('android/app/build.gradle is missing versionName');
  }
  return {
    versionCode: Number(versionCodeMatch[1]),
    versionName: versionNameMatch[1],
  };
}

export function assertGeneratedNativeReleaseMetadata(
  gradlePath: string = GRADLE_PATH
): void {
  if (!fs.existsSync(gradlePath)) {
    throw new Error(
      `Generated native metadata missing: ${gradlePath}`
    );
  }
  const gradle = fs.readFileSync(gradlePath, 'utf8');
  const native = readNativeAndroidVersion(gradle);
  expect(native.versionCode).toBe(releaseIdentity.versionCode);
  expect(native.versionName).toBe(releaseIdentity.versionName);
  expect(gradle).toMatch(
    new RegExp(`applicationId ['"]${ANDROID_PACKAGE_ID}['"]`)
  );
}

describe('release metadata', () => {
  it('keeps Expo source identity on the published package', () => {
    expect(appJson.expo.name).toBe('Вязальня');
    expect(appJson.expo.android.package).toBe(ANDROID_PACKAGE_ID);
    expect(appJson.expo.version).toBe('1.1.0');
    expect(appJson.expo.android.versionCode).toBe(2);
  });

  it('fails closed when generated Gradle metadata is missing', () => {
    expect(() =>
      assertGeneratedNativeReleaseMetadata(
        path.join(REPO_ROOT, 'android-missing', 'app', 'build.gradle')
      )
    ).toThrow(/Generated native metadata missing/);
  });

  it('matches generated Gradle identity when android/ is present', () => {
    if (!fs.existsSync(GRADLE_PATH)) {
      throw new Error(
        'android/app/build.gradle is required for this local generated-native check'
      );
    }
    assertGeneratedNativeReleaseMetadata(GRADLE_PATH);
  });
});

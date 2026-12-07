/**
 * Pure ZIP pack/unpack helpers using fflate (no native modules).
 */

import { uiT } from '@/i18n/runtime';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

import {
  DATA_ENTRY,
  MANIFEST_ENTRY,
  MAX_ARCHIVE_BYTES,
  MAX_SINGLE_ENTRY_BYTES,
  MAX_UNCOMPRESSED_BYTES,
  MAX_ZIP_ENTRIES,
} from './constants';
import {
  assertSafeZipEntries,
  isAllowedBackupEntryPath,
  sanitizeZipEntryPath,
} from './zipPathSafety';
import type { BackupDataPayload, BackupManifest } from './types';

export type ZipFileMap = Record<string, Uint8Array>;

/** Packs a map of relative paths → bytes into a ZIP buffer. */
export function packZip(files: ZipFileMap): Uint8Array {
  const paths = Object.keys(files);
  if (paths.length > MAX_ZIP_ENTRIES) {
    throw new Error(uiT('m0658'));
  }
  assertSafeZipEntries(paths);

  let uncompressed = 0;
  for (const bytes of Object.values(files)) {
    if (bytes.byteLength > MAX_SINGLE_ENTRY_BYTES) {
      throw new Error(uiT('m0768'));
    }
    uncompressed += bytes.byteLength;
  }
  if (uncompressed > MAX_UNCOMPRESSED_BYTES) {
    throw new Error(uiT('m0609'));
  }

  const zipped = zipSync(files, { level: 6 });
  if (zipped.byteLength > MAX_ARCHIVE_BYTES) {
    throw new Error(uiT('m0650'));
  }
  return zipped;
}

/** Unpacks a ZIP buffer into a sanitized path → bytes map. */
export function unpackZip(archiveBytes: Uint8Array): ZipFileMap {
  if (archiveBytes.byteLength > MAX_ARCHIVE_BYTES) {
    throw new Error(uiT('m0772'));
  }

  let unzipped: ZipFileMap;
  const seen = new Set<string>();
  let entryCount = 0;
  let declaredUncompressed = 0;
  try {
    unzipped = unzipSync(archiveBytes, {
      filter: (file) => {
        // Skip directory markers
        if (file.name.endsWith('/')) {
          return false;
        }
        const safe = sanitizeZipEntryPath(file.name);
        if (!safe || !isAllowedBackupEntryPath(safe)) {
          throw new Error(uiT('m0384', { p0: file.name }));
        }
        if (seen.has(safe)) {
          throw new Error(uiT('m0197', { p0: safe }));
        }
        seen.add(safe);
        entryCount += 1;
        if (entryCount > MAX_ZIP_ENTRIES) {
          throw new Error(uiT('m0657'));
        }
        if (file.originalSize > MAX_SINGLE_ENTRY_BYTES) {
          throw new Error(uiT('m0774', { p0: safe }));
        }
        declaredUncompressed += file.originalSize;
        if (declaredUncompressed > MAX_UNCOMPRESSED_BYTES) {
          throw new Error(uiT('m0595'));
        }
        return true;
      },
    });
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? uiT('m0372', { p0: err.message })
        : uiT('m0371')
    );
  }

  const result: ZipFileMap = {};
  let uncompressed = 0;
  const entries = Object.entries(unzipped);

  if (entries.length > MAX_ZIP_ENTRIES) {
    throw new Error(uiT('m0657'));
  }

  for (const [rawName, bytes] of entries) {
    const safe = sanitizeZipEntryPath(rawName);
    if (!safe || !isAllowedBackupEntryPath(safe)) {
      throw new Error(uiT('m0386', { p0: rawName }));
    }
    if (bytes.byteLength > MAX_SINGLE_ENTRY_BYTES) {
      throw new Error(uiT('m0774', { p0: safe }));
    }
    uncompressed += bytes.byteLength;
    if (uncompressed > MAX_UNCOMPRESSED_BYTES) {
      throw new Error(uiT('m0595'));
    }
    result[safe] = bytes;
  }

  return result;
}

/** Reads and parses UTF-8 JSON from a ZIP entry. */
export function readJsonEntry<T>(files: ZipFileMap, name: string): T {
  const bytes = files[name];
  if (!bytes) {
    throw new Error(uiT('m0080', { p0: name }));
  }
  try {
    return JSON.parse(strFromU8(bytes)) as T;
  } catch {
    throw new Error(uiT('m0520', { p0: name }));
  }
}

/** Encodes an object as UTF-8 JSON bytes. */
export function jsonToBytes(value: unknown): Uint8Array {
  return strToU8(JSON.stringify(value));
}

/** Extracts manifest + data from an unpacked ZIP. */
export function readManifestAndData(files: ZipFileMap): {
  manifest: BackupManifest;
  data: BackupDataPayload;
} {
  const manifest = readJsonEntry<BackupManifest>(files, MANIFEST_ENTRY);
  const data = readJsonEntry<BackupDataPayload>(files, DATA_ENTRY);
  return { manifest, data };
}

/**
 * Validates backup manifest and data.json before any live DB mutation.
 */

import { uiT } from '@/i18n/runtime';
import {
  BACKUP_FORMAT_VERSION,
  BACKUP_TABLE_ORDER,
  SUPPORTED_SCHEMA_VERSION,
  type BackupTableName,
} from './constants';
import type {
  BackupDataPayload,
  BackupDocumentRecord,
  BackupManifest,
  BackupPreview,
} from './types';
import {
  COUNTER_EVENT_TYPES,
  COUNTER_LINK_TYPES,
  CRAFT_TYPES,
  DIARY_ENTRY_TYPES,
  PROJECT_DOCUMENT_TYPES,
  PROJECT_STATUSES,
  ROW_RULE_TYPES,
} from '@/domain/codes';
import { assertIsoTimestamp } from '@/utils/timestamps';
import { isAllowedBackupEntryPath } from './zipPathSafety';

const ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;

function isSafeInteger(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    Number.isSafeInteger(value)
  );
}

function assertId(value: unknown, field: string): string {
  if (typeof value !== 'string' || !ID_REGEX.test(value)) {
    throw new Error(uiT('m0400', { p0: field }));
  }
  return value;
}

function assertEnum(
  value: unknown,
  allowed: readonly string[],
  field: string
): string {
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new Error(uiT('m0389', { p0: String(value), p1: field }));
  }
  return value;
}

function assertIso(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new Error(uiT('m0451', { p0: field }));
  }
  try {
    assertIsoTimestamp(value);
  } catch {
    throw new Error(uiT('m0394', { p0: field, p1: value }));
  }
  return value;
}

function assertNonNegInt(value: unknown, field: string): number {
  if (!isSafeInteger(value) || value < 0) {
    throw new Error(uiT('m0398', { p0: field }));
  }
  return value;
}

function assertNullableNonNegInt(
  value: unknown,
  field: string
): number | null {
  if (value == null) return null;
  return assertNonNegInt(value, field);
}

function assertBool01(value: unknown, field: string): number {
  if (value !== 0 && value !== 1) {
    throw new Error(uiT('m0452', { p0: field }));
  }
  return value;
}

/** Validates manifest shape and supported versions. */
export function validateManifest(raw: unknown): BackupManifest {
  if (!raw || typeof raw !== 'object') {
    throw new Error(uiT('m0481'));
  }
  const m = raw as Record<string, unknown>;

  if (m.backup_format_version !== BACKUP_FORMAT_VERSION) {
    if (
      typeof m.backup_format_version === 'number' &&
      m.backup_format_version > BACKUP_FORMAT_VERSION
    ) {
      throw new Error(
        uiT('m0816')
      );
    }
    throw new Error(
      uiT('m0406', { p0: String(m.backup_format_version) })
    );
  }

  if (m.schema_version !== SUPPORTED_SCHEMA_VERSION) {
    throw new Error(
      uiT('m0411', { p0: String(m.schema_version), p1: SUPPORTED_SCHEMA_VERSION })
    );
  }

  const createdAt = assertIso(m.created_at, 'created_at');
  const appVersion =
    typeof m.app_version === 'string' && m.app_version.trim()
      ? m.app_version
      : '1.0.0';

  if (!m.tables || typeof m.tables !== 'object') {
    throw new Error(uiT('m0086'));
  }

  return {
    backup_format_version: BACKUP_FORMAT_VERSION,
    schema_version: SUPPORTED_SCHEMA_VERSION,
    created_at: createdAt,
    app_version: appVersion,
    tables: m.tables as Record<string, number>,
    files: assertNonNegInt(m.files ?? 0, 'files'),
    files_missing: assertNonNegInt(m.files_missing ?? 0, 'files_missing'),
    warnings: Array.isArray(m.warnings)
      ? m.warnings.filter((w): w is string => typeof w === 'string')
      : [],
  };
}

function requireTable(
  tables: Record<string, unknown>,
  name: BackupTableName
): Record<string, unknown>[] {
  const rows = tables[name];
  if (!Array.isArray(rows)) {
    throw new Error(uiT('m0092', { p0: name }));
  }
  return rows as Record<string, unknown>[];
}

function uniqueIds(
  rows: Record<string, unknown>[],
  idField: string,
  label: string
): Set<string> {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = assertId(row[idField], `${label}.${idField}`);
    if (ids.has(id)) {
      throw new Error(uiT('m0195', { p0: label, p1: id }));
    }
    ids.add(id);
  }
  return ids;
}

/** Full structural + FK validation of data.json. */
export function validateBackupData(raw: unknown): BackupDataPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error(uiT('m0480'));
  }
  const payload = raw as Record<string, unknown>;
  if (!payload.tables || typeof payload.tables !== 'object') {
    throw new Error(uiT('m0094'));
  }
  if (!Array.isArray(payload.documents)) {
    throw new Error(uiT('m0093'));
  }

  const tablesObj = payload.tables as Record<string, unknown>;
  const tables = {} as BackupDataPayload['tables'];
  for (const name of BACKUP_TABLE_ORDER) {
    tables[name] = requireTable(tablesObj, name);
  }

  const projectIds = uniqueIds(tables.knitting_projects, 'id', 'knitting_projects');
  const partIds = uniqueIds(tables.project_parts, 'id', 'project_parts');
  const counterIds = uniqueIds(tables.counters, 'id', 'counters');
  const ruleIds = uniqueIds(tables.row_rules, 'id', 'row_rules');
  uniqueIds(tables.row_rule_rows, 'id', 'row_rule_rows');
  uniqueIds(tables.knitting_sessions, 'id', 'knitting_sessions');
  const yarnIds = uniqueIds(tables.yarns, 'id', 'yarns');
  uniqueIds(tables.project_yarns, 'id', 'project_yarns');
  const documentIds = uniqueIds(
    tables.project_documents,
    'id',
    'project_documents'
  );
  uniqueIds(tables.project_diary_entries, 'id', 'project_diary_entries');
  uniqueIds(tables.counter_events, 'id', 'counter_events');

  for (const row of tables.app_settings) {
    if (typeof row.key !== 'string' || row.key.trim().length === 0) {
      throw new Error(uiT('m0401'));
    }
    if (typeof row.value !== 'string') {
      throw new Error(uiT('m0395'));
    }
    assertIso(row.updated_at, 'app_settings.updated_at');
  }

  for (const row of tables.knitting_projects) {
    assertEnum(row.craft_type, CRAFT_TYPES, 'craft_type');
    assertEnum(row.status, PROJECT_STATUSES, 'status');
    if (typeof row.name !== 'string' || !row.name.trim()) {
      throw new Error(uiT('m0578'));
    }
    assertIso(row.created_at, 'project.created_at');
    assertIso(row.updated_at, 'project.updated_at');
    if (row.started_at != null) assertIso(row.started_at, 'project.started_at');
    if (row.completed_at != null) {
      assertIso(row.completed_at, 'project.completed_at');
    }
  }

  for (const row of tables.project_parts) {
    const projectId = assertId(row.project_id, 'part.project_id');
    if (!projectIds.has(projectId)) {
      throw new Error(uiT('m0795', { p0: projectId }));
    }
    assertNonNegInt(row.position, 'part.position');
    assertIso(row.created_at, 'part.created_at');
    assertIso(row.updated_at, 'part.updated_at');
  }

  for (const row of tables.counters) {
    const projectId = assertId(row.project_id, 'counter.project_id');
    if (!projectIds.has(projectId)) {
      throw new Error(uiT('m0701', { p0: projectId }));
    }
    if (row.project_part_id != null) {
      const partId = assertId(row.project_part_id, 'counter.project_part_id');
      if (!partIds.has(partId)) {
        throw new Error(uiT('m0700', { p0: partId }));
      }
    }
    if (row.parent_counter_id != null) {
      const parentId = assertId(row.parent_counter_id, 'parent_counter_id');
      if (!counterIds.has(parentId)) {
        throw new Error(uiT('m0634'));
      }
    }
    if (row.link_type != null) {
      assertEnum(row.link_type, COUNTER_LINK_TYPES, 'link_type');
    }
    assertNonNegInt(row.current_value, 'current_value');
    assertNonNegInt(row.start_value, 'start_value');
    assertNullableNonNegInt(row.target_value, 'target_value');
    assertNullableNonNegInt(row.repeat_length, 'repeat_length');
    assertBool01(row.is_primary, 'is_primary');
    assertNonNegInt(row.position, 'counter.position');
  }

  for (const row of tables.row_rules) {
    const projectId = assertId(row.project_id, 'rule.project_id');
    if (!projectIds.has(projectId)) {
      throw new Error(uiT('m0539'));
    }
    const counterId = assertId(row.counter_id, 'rule.counter_id');
    if (!counterIds.has(counterId)) {
      throw new Error(uiT('m0540'));
    }
    assertEnum(row.rule_type, ROW_RULE_TYPES, 'rule_type');
    assertBool01(row.is_active, 'rule.is_active');
  }

  for (const row of tables.row_rule_rows) {
    const ruleId = assertId(row.rule_id, 'rule_row.rule_id');
    if (!ruleIds.has(ruleId)) {
      throw new Error(uiT('m0691'));
    }
    assertNonNegInt(row.row_number, 'row_number');
  }

  for (const row of tables.knitting_sessions) {
    const projectId = assertId(row.project_id, 'session.project_id');
    if (!projectIds.has(projectId)) {
      throw new Error(uiT('m0649'));
    }
    const startedAt = assertIso(row.started_at, 'session.started_at');
    if (row.ended_at == null) {
      throw new Error(uiT('m0208'));
    }
    const endedAt = assertIso(row.ended_at, 'session.ended_at');
    const duration = assertNullableNonNegInt(row.duration_seconds, 'duration_seconds');
    const elapsed = Math.floor((Date.parse(endedAt) - Date.parse(startedAt)) / 1000);
    if (elapsed < 0 || duration == null || duration !== elapsed) {
      throw new Error(uiT('m0567'));
    }
    assertBool01(row.is_active, 'session.is_active');
    if (row.is_active === 1) {
      throw new Error(
        uiT('m0091')
      );
    }
  }

  for (const row of tables.yarns) {
    if (typeof row.name !== 'string' || !row.name.trim()) {
      throw new Error(uiT('m0579'));
    }
    assertNonNegInt(row.quantity_milliskeins, 'quantity_milliskeins');
    assertIso(row.created_at, 'yarn.created_at');
    assertIso(row.updated_at, 'yarn.updated_at');
  }

  for (const row of tables.project_yarns) {
    const projectId = assertId(row.project_id, 'project_yarn.project_id');
    const yarnId = assertId(row.yarn_id, 'project_yarn.yarn_id');
    if (!projectIds.has(projectId) || !yarnIds.has(yarnId)) {
      throw new Error(uiT('m0638'));
    }
    assertNullableNonNegInt(
      row.planned_quantity_milliskeins,
      'planned_quantity_milliskeins'
    );
    assertNonNegInt(row.used_quantity_milliskeins, 'used_quantity_milliskeins');
  }

  for (const row of tables.project_documents) {
    const projectId = assertId(row.project_id, 'document.project_id');
    if (!projectIds.has(projectId)) {
      throw new Error(uiT('m0188'));
    }
    assertEnum(row.type, PROJECT_DOCUMENT_TYPES, 'document.type');
    if (typeof row.title !== 'string' || !row.title.trim()) {
      throw new Error(uiT('m0580'));
    }
    assertNonNegInt(row.sort_order, 'sort_order');
  }

  for (const row of tables.project_diary_entries) {
    const projectId = assertId(row.project_id, 'diary.project_id');
    if (!projectIds.has(projectId)) {
      throw new Error(uiT('m0231'));
    }
    assertEnum(row.type, DIARY_ENTRY_TYPES, 'diary.type');
    if (typeof row.text !== 'string' || !row.text.trim()) {
      throw new Error(uiT('m0581'));
    }
    assertIso(row.occurred_at, 'diary.occurred_at');
    if (row.document_id != null) {
      const docId = assertId(row.document_id, 'diary.document_id');
      if (!documentIds.has(docId)) {
        throw new Error(uiT('m0230'));
      }
    }
  }

  for (const row of tables.counter_events) {
    const counterId = assertId(row.counter_id, 'event.counter_id');
    if (!counterIds.has(counterId)) {
      throw new Error(uiT('m0661'));
    }
    assertEnum(row.event_type, COUNTER_EVENT_TYPES, 'event_type');
    assertNonNegInt(row.previous_value, 'previous_value');
    assertNonNegInt(row.new_value, 'new_value');
    assertIso(row.created_at, 'event.created_at');
  }

  const documents: BackupDocumentRecord[] = [];
  const metadataIds = new Set<string>();
  for (const rawDoc of payload.documents as unknown[]) {
    if (!rawDoc || typeof rawDoc !== 'object') {
      throw new Error(uiT('m0393'));
    }
    const d = rawDoc as Record<string, unknown>;
    const id = assertId(d.id, 'documents.id');
    if (metadataIds.has(id)) {
      throw new Error(uiT('m0196', { p0: id }));
    }
    metadataIds.add(id);
    if (!documentIds.has(id)) {
      throw new Error(uiT('m0822', { p0: id }));
    }
    const projectId = assertId(d.project_id, 'documents.project_id');
    if (!projectIds.has(projectId)) {
      throw new Error(uiT('m0824'));
    }
    assertEnum(d.type, PROJECT_DOCUMENT_TYPES, 'documents.type');
    if (typeof d.title !== 'string' || !d.title.trim()) {
      throw new Error(uiT('m0827'));
    }
    const fileMissing = d.file_missing === true;
    let archivePath: string | null = null;
    if (!fileMissing) {
      if (typeof d.archive_path !== 'string') {
        throw new Error(uiT('m0826'));
      }
      if (!isAllowedBackupEntryPath(d.archive_path)) {
        throw new Error(uiT('m0825', { p0: d.archive_path }));
      }
      if (!d.archive_path.startsWith(`files/projects/${projectId}/documents/`)) {
        throw new Error(uiT('m0828'));
      }
      const extension = d.archive_path.slice(d.archive_path.lastIndexOf('.') + 1).toLowerCase();
      const allowed = d.type === 'pdf' ? ['pdf'] : ['jpg', 'jpeg', 'png', 'webp'];
      if (!allowed.includes(extension)) {
        throw new Error(uiT('m0823', { p0: extension }));
      }
      archivePath = d.archive_path;
    }
    documents.push({
      ...d,
      id,
      project_id: projectId,
      type: String(d.type),
      title: String(d.title),
      archive_path: archivePath,
      file_missing: fileMissing,
    });
  }

  if (metadataIds.size !== documentIds.size) {
    throw new Error(uiT('m0821'));
  }

  return { tables, documents };
}

/** Builds a user-facing preview from validated manifest + data. */
export function buildPreview(
  manifest: BackupManifest,
  data: BackupDataPayload
): BackupPreview {
  return {
    createdAt: manifest.created_at,
    schemaVersion: manifest.schema_version,
    formatVersion: manifest.backup_format_version,
    projectCount: data.tables.knitting_projects.length,
    yarnCount: data.tables.yarns.length,
    diaryCount: data.tables.project_diary_entries.length,
    documentCount: data.tables.project_documents.length,
    sessionCount: data.tables.knitting_sessions.length,
    filesPresent: data.documents.filter((d) => !d.file_missing).length,
    filesMissing: data.documents.filter((d) => d.file_missing).length,
    warnings: manifest.warnings,
  };
}

/** Cross-checks manifest counts and archive document entries deterministically. */
export function validateBackupConsistency(
  manifest: BackupManifest,
  data: BackupDataPayload,
  archivePaths: string[]
): void {
  for (const name of BACKUP_TABLE_ORDER) {
    if (!Number.isSafeInteger(manifest.tables[name]) || manifest.tables[name] !== data.tables[name].length) {
      throw new Error(uiT('m0273', { p0: name }));
    }
  }
  const expected = new Set(
    data.documents.flatMap((doc) => doc.file_missing || !doc.archive_path ? [] : [doc.archive_path])
  );
  const actual = archivePaths.filter((path) => path.startsWith('files/'));
  if (manifest.files !== expected.size || actual.length !== expected.size || actual.some((path) => !expected.has(path))) {
    throw new Error(uiT('m0679'));
  }
  const missing = data.documents.filter((doc) => doc.file_missing).length;
  if (manifest.files_missing !== missing) {
    throw new Error(uiT('m0276'));
  }
}

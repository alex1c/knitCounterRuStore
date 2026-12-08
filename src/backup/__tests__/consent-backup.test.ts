/**
 * Consent keys must leave export and be stripped on restore (G2.5.4).
 */

import { buildBackupPayload } from '../buildBackupPayload';
import { sanitizeSettingsAfterRestore } from '../applyBackup';
import { BACKUP_TABLE_ORDER } from '../constants';
import { PRIVACY_CONSENT_SETTING_KEY } from '@/privacy/consent-persistence';
import type { SqlDatabase } from '@/db/types';

function fakeDb(settingsRows: Record<string, unknown>[]): SqlDatabase {
	return {
		getAll(sql: string) {
			if (sql.includes('FROM app_settings')) {
				return settingsRows;
			}
			return [];
		},
		getFirst() {
			return null;
		},
		run() {
			return undefined;
		},
		withTransaction(fn: () => void) {
			fn();
		},
	} as unknown as SqlDatabase;
}

describe('consent backup export/restore (G2.5.4)', () => {
	it('excludes privacy.consent.* from backup export payload', () => {
		const db = fakeDb([
			{ key: 'ui.locale', value: 'en', updated_at: '2026-01-01T00:00:00.000Z' },
			{
				key: PRIVACY_CONSENT_SETTING_KEY,
				value: '{"ads":"granted"}',
				updated_at: '2026-01-01T00:00:00.000Z',
			},
			{
				key: 'monetization.app_session_count',
				value: '3',
				updated_at: '2026-01-01T00:00:00.000Z',
			},
		]);

		const payload = buildBackupPayload(db, {
			createdAt: '2026-01-01T00:00:00.000Z',
			appVersion: '1.1.0',
			fileReader: {
				readManagedFile: () => null,
				extensionForDocument: () => 'pdf',
			},
		});

		const keys = payload.data.tables.app_settings.map((row) =>
			String(row.key)
		);
		expect(keys).toContain('ui.locale');
		expect(keys).toContain('monetization.app_session_count');
		expect(keys).not.toContain(PRIVACY_CONSENT_SETTING_KEY);
		expect(BACKUP_TABLE_ORDER).toContain('app_settings');
	});

	it('strips privacy.consent.* on restore sanitize', () => {
		const deleted: string[] = [];
		const db = {
			getAll() {
				return [
					{ key: PRIVACY_CONSENT_SETTING_KEY, value: '{}' },
					{ key: 'ui.locale', value: 'ru' },
					{ key: 'monetization.app_session_count', value: '1' },
				];
			},
			getFirst() {
				return null;
			},
			run(_sql: string, params?: unknown[]) {
				if (Array.isArray(params) && typeof params[0] === 'string') {
					deleted.push(params[0]);
				}
			},
			withTransaction(fn: () => void) {
				fn();
			},
		} as unknown as SqlDatabase;

		sanitizeSettingsAfterRestore(db);
		expect(deleted).toContain(PRIVACY_CONSENT_SETTING_KEY);
		expect(deleted).toContain('monetization.app_session_count');
		expect(deleted).not.toContain('ui.locale');
	});
});

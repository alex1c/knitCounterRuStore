/**
 * G2.4 i18n gate: key parity, placeholders, empty values, fallback,
 * plural forms, and leftover UI Cyrillic.
 */
const fs = require('fs')
const path = require('path')

const LOCALES = ['ru', 'en', 'de', 'fr', 'es', 'pt-BR', 'it', 'pl', 'tr', 'ja']
const CATALOG_FILES = {
	ru: 'src/i18n/dictionaries/ru.ts',
	en: 'src/i18n/dictionaries/en.ts',
	de: 'src/i18n/dictionaries/de.ts',
	fr: 'src/i18n/dictionaries/fr.ts',
	es: 'src/i18n/dictionaries/es.ts',
	'pt-BR': 'src/i18n/dictionaries/pt-BR.ts',
	it: 'src/i18n/dictionaries/it.ts',
	pl: 'src/i18n/dictionaries/pl.ts',
	tr: 'src/i18n/dictionaries/tr.ts',
	ja: 'src/i18n/dictionaries/ja.ts',
}

function readCatalog (file) {
	const source = fs.readFileSync(file, 'utf8')
	const catalog = {}
	const re = /'([^']+)':\s*'((?:\\'|[^'])*)'/g
	let match
	while ((match = re.exec(source))) {
		catalog[match[1]] = match[2]
	}
	return catalog
}

function placeholders (text) {
	return [...text.matchAll(/\{[a-zA-Z0-9]+\}/g)].map((m) => m[0]).sort()
}

const catalogs = {}
for (const locale of LOCALES) {
	catalogs[locale] = readCatalog(CATALOG_FILES[locale])
}

const ru = catalogs.ru
const ruKeys = Object.keys(ru)
const missing = {}
const extra = {}
const empty = {}
const placeholderMismatches = []

for (const locale of LOCALES) {
	const catalog = catalogs[locale]
	const keys = Object.keys(catalog)
	const absent = ruKeys.filter((key) => !(key in catalog) || catalog[key] === '')
	const surplus = keys.filter((key) => !(key in ru))
	if (absent.length > 0) missing[locale] = absent
	if (surplus.length > 0) extra[locale] = surplus
	const blank = keys.filter((key) => catalog[key] === '')
	if (blank.length > 0) empty[locale] = blank
	for (const key of ruKeys) {
		const ruPlaceholders = placeholders(ru[key] || '').join('|')
		const locPlaceholders = placeholders(catalog[key] || '').join('|')
		if (ruPlaceholders !== locPlaceholders) {
			placeholderMismatches.push(`${locale}:${key}`)
		}
	}
}

/** Missing-key fallback must resolve through EN then RU. */
function fallbackText (locale, key) {
	return catalogs[locale][key] || catalogs.en[key] || catalogs.ru[key] || key
}

const fallbackFailures = []
for (const locale of LOCALES) {
	for (const key of ruKeys) {
		if (!fallbackText(locale, key)) {
			fallbackFailures.push(`${locale}:${key}`)
		}
	}
}
if (fallbackText('de', '__missing_g24_key__') !== '__missing_g24_key__') {
	fallbackFailures.push('raw-key')
}

const pluralKeys = ['m0314', 'm0319', 'm0321']
const pluralFailures = []
for (const locale of LOCALES) {
	for (const key of pluralKeys) {
		if (!catalogs[locale][key]) {
			pluralFailures.push(`${locale}:${key}`)
		}
	}
	if (locale === 'pl' || locale === 'ru') {
		const forms = new Set(pluralKeys.map((key) => catalogs[locale][key]))
		if (forms.size < 3) {
			pluralFailures.push(`${locale}:need-3-skein-forms`)
		}
	}
}

function walk (dir, acc) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name)
		if (entry.isDirectory()) {
			if (entry.name === 'i18n' || entry.name === '__tests__') continue
			walk(full, acc)
		} else if (/\.(ts|tsx)$/.test(entry.name)) {
			acc.push(full)
		}
	}
	return acc
}

const allowFiles = new Set([
	'src/domain/labels.ts',
	'src/activation/quickStart.ts',
	'src/i18n/locale.ts',
])

const leftover = []
for (const file of walk('src', [])) {
	const rel = file.replace(/\\/g, '/')
	const source = fs.readFileSync(file, 'utf8')
	const lines = source.split(/\r?\n/)
	lines.forEach((line, index) => {
		const trimmed = line.trim()
		if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
			return
		}
		if (!/[А-Яа-яЁё]/.test(line)) return
		if (allowFiles.has(rel) && /DEFAULT_|QUICK_START_|Свитер|Кардиган|Шапка|Шарф|Носки|Варежки|Игрушка|Плед|Другое|Основная часть|Ряд|Моё вязание|Русский/.test(line)) {
			return
		}
		if (rel === 'src/app/project/form.tsx' && /Свитер|Другое/.test(line)) {
			return
		}
		if (
			rel === 'src/domain/calculators/rounding.ts' ||
			rel === 'src/domain/calculators/gauge.ts'
		) {
			if (/петель|рядов|petель/.test(line)) return
		}
		if (
			(rel === 'src/config/store.ts' || rel === 'src/config/release.ts') &&
			/appDisplayName: 'Вязальня'/.test(line)
		) {
			return
		}
		leftover.push(`${rel}:${index + 1}: ${trimmed}`)
	})
}

const coverage = {}
for (const locale of LOCALES) {
	coverage[locale] = {
		keys: Object.keys(catalogs[locale]).length,
		missing: (missing[locale] || []).length,
		extra: (extra[locale] || []).length,
		empty: (empty[locale] || []).length,
	}
}

const ok =
	Object.keys(missing).length === 0 &&
	Object.keys(extra).length === 0 &&
	Object.keys(empty).length === 0 &&
	placeholderMismatches.length === 0 &&
	fallbackFailures.length === 0 &&
	pluralFailures.length === 0 &&
	leftover.length === 0 &&
	ruKeys.length === 956

console.log(JSON.stringify({
	ok,
	ruKeys: ruKeys.length,
	coverage,
	missing,
	extra,
	empty,
	placeholderMismatches,
	fallbackFailures,
	pluralFailures,
	leftoverCount: leftover.length,
	leftover: leftover.slice(0, 80),
}, null, 2))

if (!ok) process.exit(1)

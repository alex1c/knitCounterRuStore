/**
 * G2.2 i18n gate: key parity, placeholders, empty values, leftover UI Cyrillic.
 */
const fs = require('fs')
const path = require('path')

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

const ru = readCatalog('src/i18n/dictionaries/ru.ts')
const en = readCatalog('src/i18n/dictionaries/en.ts')
const ruKeys = Object.keys(ru)
const enKeys = Object.keys(en)
const missingEn = ruKeys.filter((key) => !(key in en) || !en[key])
const extraEn = enKeys.filter((key) => !(key in ru))
const placeholderMismatches = ruKeys.filter((key) => {
	return placeholders(ru[key] || '').join('|') !== placeholders(en[key] || '').join('|')
})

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

const ok =
	missingEn.length === 0 &&
	extraEn.length === 0 &&
	placeholderMismatches.length === 0 &&
	leftover.length === 0

console.log(JSON.stringify({
	ok,
	ruKeys: ruKeys.length,
	enKeys: enKeys.length,
	missingEn,
	extraEn,
	placeholderMismatches,
	leftoverCount: leftover.length,
	leftover: leftover.slice(0, 80),
}, null, 2))

if (!ok) process.exit(1)

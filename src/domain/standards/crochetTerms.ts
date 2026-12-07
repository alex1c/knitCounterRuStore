/**
 * US / UK crochet terminology from Craft Yarn Council.
 * https://www.craftyarncouncil.com/standards/crochet-abbreviations
 *
 * Stored craft codes stay `knitting` / `crochet`. These rows are
 * display standards only.
 */

export type CrochetTermRow = {
	us: string
	uk: string
}

export const CROCHET_TERM_SOURCE_CYC =
	'https://www.craftyarncouncil.com/standards/crochet-abbreviations'

export const US_UK_CROCHET_TERMS: readonly CrochetTermRow[] = [
	{ us: 'slip stitch (sl st)', uk: 'slip stitch (ss)' },
	{ us: 'single crochet (sc)', uk: 'double crochet (dc)' },
	{ us: 'half double crochet (hdc)', uk: 'half treble (htr)' },
	{ us: 'double crochet (dc)', uk: 'treble (tr)' },
	{ us: 'treble (tr)', uk: 'double treble (dtr)' },
	{ us: 'double treble (dtr)', uk: 'triple treble (trtr)' },
] as const

export const US_UK_GENERAL_TERMS: readonly CrochetTermRow[] = [
	{ us: 'gauge', uk: 'tension' },
	{ us: 'yarn over (yo)', uk: 'yarn over hook (yoh)' },
] as const

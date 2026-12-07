/**
 * Knitting needle sizes.
 *
 * Metric millimetres and US numbers come from Craft Yarn Council
 * https://www.craftyarncouncil.com/standards/hooks-and-needles
 *
 * UK numbers are filled only when KnitPro
 * https://www.knitpro.eu/en/blog/knitting-needle-sizes
 * publishes an explicit UK value. Missing or conflicting UK rows stay null.
 * KnitPro lists 9 mm and 10 mm as UK 0, while its own prose says 10 mm = UK 000.
 * Those two UK cells are therefore left empty.
 */

export type NeedleSizeRow = {
	mm: number
	us: string | null
	uk: string | null
}

export const NEEDLE_SIZE_SOURCE_CYC =
	'https://www.craftyarncouncil.com/standards/hooks-and-needles'
export const NEEDLE_SIZE_SOURCE_UK =
	'https://www.knitpro.eu/en/blog/knitting-needle-sizes'

export const KNITTING_NEEDLE_SIZES: readonly NeedleSizeRow[] = [
	{ mm: 1.5, us: '000', uk: null },
	{ mm: 1.75, us: '00', uk: null },
	{ mm: 2, us: '0', uk: '14' },
	{ mm: 2.25, us: '1', uk: '13' },
	{ mm: 2.5, us: null, uk: null },
	{ mm: 2.75, us: '2', uk: '12' },
	{ mm: 3, us: null, uk: '11' },
	{ mm: 3.125, us: '3', uk: null },
	{ mm: 3.25, us: '3', uk: '10' },
	{ mm: 3.5, us: '4', uk: null },
	{ mm: 3.75, us: '5', uk: '9' },
	{ mm: 4, us: '6', uk: '8' },
	{ mm: 4.25, us: '6', uk: null },
	{ mm: 4.5, us: '7', uk: '7' },
	{ mm: 5, us: '8', uk: '6' },
	{ mm: 5.25, us: '9', uk: null },
	{ mm: 5.5, us: '9', uk: '5' },
	{ mm: 5.75, us: '10', uk: null },
	{ mm: 6, us: '10', uk: '4' },
	{ mm: 6.5, us: '10 1/2', uk: '3' },
	{ mm: 7, us: null, uk: '2' },
	{ mm: 7.5, us: null, uk: '1' },
	{ mm: 8, us: '11', uk: '0' },
	{ mm: 9, us: '13', uk: null },
	{ mm: 10, us: '15', uk: null },
	{ mm: 12.5, us: '17', uk: null },
	{ mm: 12.75, us: '17', uk: null },
	{ mm: 15, us: '19', uk: null },
	{ mm: 19, us: '35', uk: null },
	{ mm: 25, us: '50', uk: null },
	{ mm: 35, us: '70', uk: null },
] as const

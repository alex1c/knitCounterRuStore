/**
 * Crochet hook sizes from Craft Yarn Council.
 * https://www.craftyarncouncil.com/standards/hooks-and-needles
 * https://www.craftyarncouncil.com/standards/steel-crochet-hook-crochet-thread-sizes
 *
 * CYC does not publish UK hook letters. The UK column stays empty
 * instead of inventing correspondences.
 */

export type HookSizeRow = {
	mm: number
	us: string | null
	uk: string | null
}

export const HOOK_SIZE_SOURCE_CYC =
	'https://www.craftyarncouncil.com/standards/hooks-and-needles'
export const STEEL_HOOK_SIZE_SOURCE_CYC =
	'https://www.craftyarncouncil.com/standards/steel-crochet-hook-crochet-thread-sizes'

export const CROCHET_HOOK_SIZES: readonly HookSizeRow[] = [
	{ mm: 2.25, us: 'B-1', uk: null },
	{ mm: 2.5, us: null, uk: null },
	{ mm: 2.75, us: 'C-2', uk: null },
	{ mm: 3.125, us: 'D', uk: null },
	{ mm: 3.25, us: 'D-3', uk: null },
	{ mm: 3.5, us: 'E-4', uk: null },
	{ mm: 3.75, us: 'F-5', uk: null },
	{ mm: 4, us: 'G-6', uk: null },
	{ mm: 4.25, us: 'G', uk: null },
	{ mm: 4.5, us: '7', uk: null },
	{ mm: 5, us: 'H-8', uk: null },
	{ mm: 5.25, us: 'I', uk: null },
	{ mm: 5.5, us: 'I-9', uk: null },
	{ mm: 5.75, us: 'J', uk: null },
	{ mm: 6, us: 'J-10', uk: null },
	{ mm: 6.5, us: 'K-10 1/2', uk: null },
	{ mm: 7, us: null, uk: null },
	{ mm: 8, us: 'L-11', uk: null },
	{ mm: 9, us: 'M/N-13', uk: null },
	{ mm: 10, us: 'N/P-15', uk: null },
	{ mm: 11.5, us: 'P-16', uk: null },
	{ mm: 12, us: null, uk: null },
	{ mm: 15, us: 'P/Q', uk: null },
	{ mm: 15.75, us: 'Q', uk: null },
	{ mm: 16, us: 'Q', uk: null },
	{ mm: 19, us: 'S', uk: null },
	{ mm: 25, us: 'T/U/X', uk: null },
	{ mm: 30, us: 'T/X', uk: null },
] as const

/**
 * Steel hook rows copied from the CYC steel-hook table.
 * Duplicate millimetre rows keep every published US number.
 */
export const STEEL_HOOK_SIZES: readonly { mm: number; us: string }[] = [
	{ mm: 3.5, us: '00' },
	{ mm: 3.25, us: '0' },
	{ mm: 2.75, us: '1' },
	{ mm: 2.7, us: '00' },
	{ mm: 2.55, us: '0' },
	{ mm: 2.35, us: '1' },
	{ mm: 2.25, us: '2' },
	{ mm: 2.2, us: '2' },
	{ mm: 2.1, us: '3' },
	{ mm: 2, us: '4' },
	{ mm: 1.9, us: '5' },
	{ mm: 1.8, us: '6' },
	{ mm: 1.75, us: '4/0' },
	{ mm: 1.7, us: '5' },
	{ mm: 1.65, us: '7' },
	{ mm: 1.6, us: '6' },
	{ mm: 1.5, us: '8/7/2' },
	{ mm: 1.4, us: '9/8' },
	{ mm: 1.3, us: '10' },
	{ mm: 1.25, us: '9/4' },
	{ mm: 1.15, us: '10' },
	{ mm: 1.1, us: '11' },
	{ mm: 1.05, us: '11' },
	{ mm: 1, us: '12/6' },
	{ mm: 0.95, us: '13' },
	{ mm: 0.9, us: '14/8' },
	{ mm: 0.85, us: '13' },
	{ mm: 0.75, us: '14/10' },
	{ mm: 0.6, us: '12' },
] as const

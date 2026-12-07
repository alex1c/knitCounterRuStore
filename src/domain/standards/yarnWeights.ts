/**
 * CYC Standard Yarn Weight System, categories 0–7.
 * https://www.craftyarncouncil.com/standards/yarn-weight-system
 *
 * Gauge windows are guidelines for 4 in. Lace crochet gauge is published
 * as double crochet, not single crochet.
 */

export type YarnWeightCategory = {
	id: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7
	nameKey:
		| 'yarnWeight.0'
		| 'yarnWeight.1'
		| 'yarnWeight.2'
		| 'yarnWeight.3'
		| 'yarnWeight.4'
		| 'yarnWeight.5'
		| 'yarnWeight.6'
		| 'yarnWeight.7'
	examplesKey:
		| 'yarnWeight.0.examples'
		| 'yarnWeight.1.examples'
		| 'yarnWeight.2.examples'
		| 'yarnWeight.3.examples'
		| 'yarnWeight.4.examples'
		| 'yarnWeight.5.examples'
		| 'yarnWeight.6.examples'
		| 'yarnWeight.7.examples'
	knitGaugePer4In: string
	needleMm: string
	needleUs: string
	crochetGaugePer4In: string
	hookMm: string
	hookUs: string
}

export const YARN_WEIGHT_SOURCE_CYC =
	'https://www.craftyarncouncil.com/standards/yarn-weight-system'

export const YARN_WEIGHT_CATEGORIES: readonly YarnWeightCategory[] = [
	{
		id: 0,
		nameKey: 'yarnWeight.0',
		examplesKey: 'yarnWeight.0.examples',
		knitGaugePer4In: '33–40',
		needleMm: '1.5–2.25',
		needleUs: '000–1',
		crochetGaugePer4In: '32–42 dc',
		hookMm: 'steel 1.6–1.4; regular 2.25',
		hookUs: 'steel 6, 7, 8; regular B-1',
	},
	{
		id: 1,
		nameKey: 'yarnWeight.1',
		examplesKey: 'yarnWeight.1.examples',
		knitGaugePer4In: '27–32',
		needleMm: '2.25–3.25',
		needleUs: '1–3',
		crochetGaugePer4In: '21–32 sc',
		hookMm: '2.25–3.5',
		hookUs: 'B-1 to E-4',
	},
	{
		id: 2,
		nameKey: 'yarnWeight.2',
		examplesKey: 'yarnWeight.2.examples',
		knitGaugePer4In: '23–26',
		needleMm: '3.25–3.75',
		needleUs: '3–5',
		crochetGaugePer4In: '16–20 sc',
		hookMm: '3.5–4.5',
		hookUs: 'E-4 to 7',
	},
	{
		id: 3,
		nameKey: 'yarnWeight.3',
		examplesKey: 'yarnWeight.3.examples',
		knitGaugePer4In: '21–24',
		needleMm: '3.75–4.5',
		needleUs: '5–7',
		crochetGaugePer4In: '12–17 sc',
		hookMm: '4.5–5.5',
		hookUs: '7 to I-9',
	},
	{
		id: 4,
		nameKey: 'yarnWeight.4',
		examplesKey: 'yarnWeight.4.examples',
		knitGaugePer4In: '16–20',
		needleMm: '4.5–5.5',
		needleUs: '7–9',
		crochetGaugePer4In: '11–14 sc',
		hookMm: '5.5–6.5',
		hookUs: 'I-9 to K-10 1/2',
	},
	{
		id: 5,
		nameKey: 'yarnWeight.5',
		examplesKey: 'yarnWeight.5.examples',
		knitGaugePer4In: '12–15',
		needleMm: '5.5–8',
		needleUs: '9–11',
		crochetGaugePer4In: '8–11 sc',
		hookMm: '6.5–9',
		hookUs: 'K-10 1/2 to M-13',
	},
	{
		id: 6,
		nameKey: 'yarnWeight.6',
		examplesKey: 'yarnWeight.6.examples',
		knitGaugePer4In: '7–11',
		needleMm: '8–12.75',
		needleUs: '11–17',
		crochetGaugePer4In: '7–9 sc',
		hookMm: '9–15',
		hookUs: 'M-13 to Q',
	},
	{
		id: 7,
		nameKey: 'yarnWeight.7',
		examplesKey: 'yarnWeight.7.examples',
		knitGaugePer4In: '6 and fewer',
		needleMm: '12.75+',
		needleUs: '17+',
		crochetGaugePer4In: '6 and fewer',
		hookMm: '15+',
		hookUs: 'Q+',
	},
] as const

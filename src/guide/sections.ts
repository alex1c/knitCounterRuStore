/**
 * Offline user-guide section registry.
 * Describes REAL production behavior of Вязальня — keep in sync with UI labels.
 */

import { uiT } from '@/i18n/runtime';
import type { GuideSection, GuideSectionId } from './types'

/** Ordered guide sections shown on the index and used for navigation. */
/** Builds guide sections in the active UI locale. Call during render. */
export function getGuideSections (): GuideSection[] {
	return [
	{
		id: 'quick-start',
		title: uiT('m0078'),
		teaser: uiT('m0307'),
		heading: uiT('m0078'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0806'),
			},
			{ type: 'heading', text: uiT('m0061') },
			{
				type: 'steps',
				items: [
					uiT('m0468'),
					uiT('m0338'),
					uiT('m0289'),
					uiT('m0536'),
				],
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0681'),
			},
			{ type: 'heading', text: uiT('m0062') },
			{
				type: 'steps',
				items: [
					uiT('m0325'),
					uiT('m0240'),
				],
			},
			{ type: 'heading', text: uiT('m0066') },
			{
				type: 'paragraph',
				text: uiT('m0534'),
			},
			{
				type: 'example',
				title: uiT('m0202'),
				body: uiT('m0009'),
			},
			{ type: 'heading', text: uiT('m0067') },
			{
				type: 'bullets',
				items: [
					uiT('m0162'),
					uiT('m0706'),
					uiT('m0570'),
					uiT('m0694'),
				],
			},
		],
	},
	{
		id: 'projects',
		title: uiT('m0562'),
		teaser: uiT('m0668'),
		heading: uiT('m0562'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0557'),
			},
			{ type: 'heading', text: uiT('m0667') },
			{
				type: 'paragraph',
				text: uiT('m0015'),
			},
			{
				type: 'bullets',
				items: [
					uiT('m0343'),
					uiT('m0801'),
					uiT('m0717'),
					uiT('m0687'),
					uiT('m0217'),
				],
			},
			{ type: 'heading', text: uiT('m0793') },
			{
				type: 'paragraph',
				text: uiT('m0792'),
			},
			{
				type: 'example',
				title: uiT('m0549'),
				body: uiT('m0492'),
			},
			{ type: 'heading', text: uiT('m0409') },
			{
				type: 'paragraph',
				text: uiT('m0084'),
			},
			{ type: 'heading', text: uiT('m0640') },
			{
				type: 'paragraph',
				text: uiT('m0326'),
			},
			{ type: 'heading', text: uiT('m0727') },
			{
				type: 'callout',
				tone: 'warning',
				text: uiT('m0018'),
			},
		],
	},
	{
		id: 'counter',
		title: uiT('m0699'),
		teaser: uiT('m0020'),
		heading: uiT('m0699'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0813'),
			},
			{ type: 'heading', text: uiT('m0802') },
			{
				type: 'paragraph',
				text: uiT('m0235'),
			},
			{ type: 'heading', text: '+1' },
			{
				type: 'paragraph',
				text: uiT('m0076'),
			},
			{ type: 'heading', text: '−1' },
			{
				type: 'paragraph',
				text: uiT('m0761'),
			},
			{ type: 'heading', text: uiT('m0477') },
			{
				type: 'paragraph',
				text: uiT('m0268'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0205'),
			},
			{ type: 'heading', text: uiT('m0409') },
			{
				type: 'paragraph',
				text: uiT('m0199'),
			},
			{ type: 'heading', text: uiT('m0673') },
			{
				type: 'paragraph',
				text: uiT('m0234'),
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0200'),
			},
		],
	},
	{
		id: 'row-actions',
		title: uiT('m0161'),
		teaser: uiT('m0347'),
		heading: uiT('m0161'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0163'),
			},
			{ type: 'heading', text: uiT('m0270') },
			{
				type: 'bullets',
				items: [
					uiT('m0330'),
					uiT('m0256'),
					uiT('m0258'),
					uiT('m0328'),
				],
			},
			{
				type: 'paragraph',
				text: uiT('m0090'),
			},
			{ type: 'heading', text: uiT('m0552') },
			{
				type: 'example',
				title: uiT('m0324'),
				body: uiT('m0213'),
			},
			{
				type: 'example',
				title: uiT('m0254'),
				body: uiT('m0723'),
			},
			{
				type: 'example',
				title: uiT('m0353'),
				body: uiT('m0639'),
			},
			{
				type: 'example',
				title: uiT('m0331'),
				body: uiT('m0659'),
			},
			{ type: 'heading', text: uiT('m0333') },
			{
				type: 'bullets',
				items: [
					uiT('m0269'),
					uiT('m0233'),
				],
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0465'),
			},
			{
				type: 'paragraph',
				text: uiT('m0160'),
			},
		],
	},
	{
		id: 'linked-counters',
		title: uiT('m0631'),
		teaser: uiT('m0743'),
		heading: uiT('m0631'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0590'),
			},
			{ type: 'heading', text: uiT('m0522') },
			{
				type: 'paragraph',
				text: uiT('m0720'),
			},
			{ type: 'heading', text: uiT('m0633') },
			{
				type: 'paragraph',
				text: uiT('m0309'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0457'),
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0632'),
			},
			{
				type: 'paragraph',
				text: uiT('m0637'),
			},
		],
	},
	{
		id: 'timer',
		title: uiT('m0705'),
		teaser: uiT('m0765'),
		heading: uiT('m0705'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0334'),
			},
			{
				type: 'bullets',
				items: [
					uiT('m0449'),
					uiT('m0122'),
					uiT('m0313'),
					uiT('m0471'),
				],
			},
			{
				type: 'paragraph',
				text: uiT('m0209'),
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0010'),
			},
		],
	},
	{
		id: 'yarn',
		title: uiT('m0569'),
		teaser: uiT('m0652'),
		heading: uiT('m0569'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0106'),
			},
			{ type: 'heading', text: uiT('m0267') },
			{
				type: 'bullets',
				items: [
					uiT('m0344'),
					uiT('m0077'),
					uiT('m0783'),
					uiT('m0488'),
					uiT('m0672'),
					uiT('m0104'),
					uiT('m0299'),
					uiT('m0280'),
					uiT('m0787'),
					uiT('m0216'),
				],
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0317'),
			},
			{
				type: 'paragraph',
				text: uiT('m0526'),
			},
			{ type: 'heading', text: uiT('m0571') },
			{
				type: 'steps',
				items: [
					uiT('m0469'),
					uiT('m0128'),
					uiT('m0016'),
					uiT('m0013'),
					uiT('m0014'),
					uiT('m0019'),
					uiT('m0017'),
				],
			},
			{
				type: 'callout',
				tone: 'warning',
				text: uiT('m0204'),
			},
		],
	},
	{
		id: 'calculators',
		title: uiT('m0601'),
		teaser: uiT('m0112'),
		heading: uiT('m0601'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0107'),
			},
			{ type: 'heading', text: uiT('m0504') },
			{
				type: 'paragraph',
				text: uiT('m0515'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0063'),
			},
			{ type: 'heading', text: uiT('m0626') },
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0065'),
			},
			{ type: 'heading', text: uiT('m0587') },
			{
				type: 'paragraph',
				text: uiT('m0447'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0070'),
			},
			{ type: 'heading', text: uiT('m0509') },
			{
				type: 'paragraph',
				text: uiT('m0514'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0064'),
			},
			{ type: 'heading', text: uiT('m0654') },
			{
				type: 'paragraph',
				text: uiT('m0158'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0432'),
			},
			{ type: 'heading', text: uiT('m0215') },
			{
				type: 'paragraph',
				text: uiT('m0523'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0517'),
			},
			{
				type: 'callout',
				tone: 'warning',
				text: uiT('m0448'),
			},
			{ type: 'heading', text: uiT('m0544') },
			{
				type: 'paragraph',
				text: uiT('m0759'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0069'),
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0201'),
			},
			{ type: 'heading', text: uiT('m0779') },
			{
				type: 'paragraph',
				text: uiT('m0131'),
			},
			{
				type: 'example',
				title: uiT('m0547'),
				body: uiT('m0089'),
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0817'),
			},
		],
	},
	{
		id: 'documents',
		title: uiT('m0693'),
		teaser: uiT('m0829'),
		heading: uiT('m0693'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0085'),
			},
			{
				type: 'bullets',
				items: [
					uiT('m0770'),
					uiT('m0470'),
					uiT('m0335'),
					uiT('m0472'),
				],
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0206'),
			},
		],
	},
	{
		id: 'diary-stats',
		title: uiT('m0172'),
		teaser: uiT('m0219'),
		heading: uiT('m0172'),
		blocks: [
			{ type: 'heading', text: uiT('m0174') },
			{
				type: 'paragraph',
				text: uiT('m0083'),
			},
			{
				type: 'bullets',
				items: [
					uiT('m0011'),
					uiT('m0220'),
					uiT('m0072'),
				],
			},
			{
				type: 'example',
				title: uiT('m0548'),
				body: uiT('m0550'),
			},
			{
				type: 'paragraph',
				text: uiT('m0777'),
			},
			{ type: 'heading', text: uiT('m0684') },
			{
				type: 'paragraph',
				text: uiT('m0814'),
			},
			{
				type: 'bullets',
				items: [
					uiT('m0125'),
					uiT('m0644'),
					uiT('m0798'),
					uiT('m0683'),
					uiT('m0715'),
					uiT('m0292'),
					uiT('m0111'),
					uiT('m0598'),
					uiT('m0152'),
				],
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0529'),
			},
		],
	},
	{
		id: 'backup',
		title: uiT('m0608'),
		teaser: uiT('m0665'),
		heading: uiT('m0608'),
		blocks: [
			{
				type: 'paragraph',
				text: uiT('m0612'),
			},
			{ type: 'heading', text: uiT('m0799') },
			{
				type: 'bullets',
				items: [
					uiT('m0562'),
					uiT('m0703'),
					uiT('m0161'),
					uiT('m0648'),
					uiT('m0573'),
					uiT('m0171'),
					uiT('m0290'),
					uiT('m0630'),
				],
			},
			{ type: 'heading', text: uiT('m0669') },
			{
				type: 'steps',
				items: [
					uiT('m0467'),
					uiT('m0127'),
					uiT('m0339'),
					uiT('m0797'),
				],
			},
			{
				type: 'example',
				title: uiT('m0242'),
				body: uiT('m0831'),
			},
			{ type: 'heading', text: uiT('m0114') },
			{
				type: 'steps',
				items: [
					uiT('m0012'),
					uiT('m0134'),
					uiT('m0566'),
				],
			},
			{
				type: 'callout',
				tone: 'warning',
				text: uiT('m0119'),
			},
			{
				type: 'paragraph',
				text: uiT('m0358'),
			},
			{
				type: 'callout',
				tone: 'info',
				text: uiT('m0614'),
			},
		],
	},
	{
		id: 'tips',
		title: uiT('m0533'),
		teaser: uiT('m0482'),
		heading: uiT('m0533'),
		blocks: [
			{ type: 'heading', text: uiT('m0804') },
			{
				type: 'bullets',
				items: [
					uiT('m0563'),
					uiT('m0164'),
					uiT('m0574'),
					uiT('m0172'),
					uiT('m0742'),
					uiT('m0666'),
				],
			},
			{
				type: 'paragraph',
				text: uiT('m0458'),
			},
			{ type: 'heading', text: uiT('m0545') },
			{
				type: 'bullets',
				items: [
					uiT('m0166'),
					uiT('m0227'),
					uiT('m0182'),
					uiT('m0170'),
					uiT('m0203'),
				],
			},
		],
	},
	{
		id: 'faq',
		title: uiT('m0794'),
		teaser: uiT('m0285'),
		heading: uiT('m0794'),
		blocks: [
			{
				type: 'heading',
				text: uiT('m0818'),
			},
			{
				type: 'paragraph',
				text: uiT('m0249'),
			},
			{
				type: 'heading',
				text: uiT('m0537'),
			},
			{
				type: 'paragraph',
				text: uiT('m0454'),
			},
			{
				type: 'heading',
				text: uiT('m0310'),
			},
			{
				type: 'paragraph',
				text: uiT('m0154'),
			},
			{
				type: 'heading',
				text: uiT('m0538'),
			},
			{
				type: 'paragraph',
				text: uiT('m0274'),
			},
			{
				type: 'heading',
				text: uiT('m0583'),
			},
			{
				type: 'paragraph',
				text: uiT('m0153'),
			},
			{
				type: 'heading',
				text: uiT('m0803'),
			},
			{
				type: 'paragraph',
				text: uiT('m0710'),
			},
		],
	},
	]
}

/** Compatibility alias — evaluated lazily through getGuideSections(). */
export const GUIDE_SECTIONS: GuideSection[] = new Proxy([] as GuideSection[], {
	get (_target, prop, receiver) {
		const sections = getGuideSections()
		const value = Reflect.get(sections, prop, receiver)
		return typeof value === 'function' ? value.bind(sections) : value
	},
})

/** Stable ordered list of section ids (for tests and search helpers). */
export const GUIDE_SECTION_IDS: GuideSectionId[] = [
	'quick-start',
	'projects',
	'counter',
	'row-actions',
	'linked-counters',
	'timer',
	'yarn',
	'calculators',
	'documents',
	'diary-stats',
	'backup',
	'tips',
	'faq',
]

/** Look up a guide section by stable id. */
export function getGuideSection(
	id: string
): GuideSection | undefined {
	return getGuideSections().find((section) => section.id === id)
}

/**
 * Subscribes to the consent controller and hosts the first-run modal.
 * Mounted under DatabaseGate after monetization bootstrap can bind settings.
 */

import React, { useEffect, useState } from 'react';

import { ConsentModal } from '@/privacy/ConsentModal';
import {
	getConsentSnapshot,
	subscribeConsent,
	type ConsentSnapshot,
} from '@/privacy/consent-controller';

/** Renders ConsentModal when the regional first-run prompt is pending. */
export function ConsentHost() {
	const [consent, setConsent] = useState<ConsentSnapshot | null>(
		getConsentSnapshot()
	);

	useEffect(() => subscribeConsent(setConsent), []);

	if (!consent) {
		return null;
	}
	return <ConsentModal consent={consent} />;
}

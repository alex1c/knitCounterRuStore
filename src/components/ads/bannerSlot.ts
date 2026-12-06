/**
 * Reserved banner geometry for dense work surfaces.
 * Keep the slot height stable while the ad is loading, missing, or the SDK is not ready.
 */

export type ReservedBannerSlotInput = {
  reserveSlot: boolean;
  failed: boolean;
  sdkReady: boolean;
  keyboardOpen: boolean;
};

/**
 * Reserved screens keep the footer even when the creative cannot render.
 * Collapse-on-error remains the default for ordinary list screens.
 */
export function shouldKeepReservedBannerSlot(
  input: ReservedBannerSlotInput
): boolean {
  return input.reserveSlot;
}

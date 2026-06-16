import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { createStripeCheckout } from '../services/api';
import { loadToken } from '../services/authStorage';

/** Current web origin + /subscription — keeps Stripe return on the same host as the app. */
export function getSubscriptionReturnUrl(): string | undefined {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/subscription`;
  }
  return undefined;
}

/**
 * Opens Stripe Checkout. On web, navigates the current tab (required for redirect return).
 * Returns whether the page is navigating away (caller should skip post-checkout UI).
 */
export async function startStripeCheckout(): Promise<{ navigatedAway: boolean }> {
  await loadToken();
  const returnBase = getSubscriptionReturnUrl();
  const { url } = await createStripeCheckout({
    successUrl: returnBase,
    cancelUrl: returnBase,
  });

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.location.assign(url);
    return { navigatedAway: true };
  }

  await WebBrowser.openBrowserAsync(url);
  return { navigatedAway: false };
}

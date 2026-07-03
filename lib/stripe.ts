import Stripe from "stripe";

let _stripe: Stripe | null = null;

// Lazily construct the client so `next build` (page-data collection) doesn't
// need STRIPE_SECRET_KEY present. Instantiated on first request instead.
export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-02-24.acacia",
      typescript: true,
    });
  }
  return _stripe;
}

export const PRICES = {
  proMonthly: process.env.STRIPE_PRICE_PRO_MONTHLY!,
  proYearly: process.env.STRIPE_PRICE_PRO_YEARLY!,
  schoolYearly: process.env.STRIPE_PRICE_SCHOOL_YEARLY!,
} as const;

export type PlanKey = keyof typeof PRICES;

export function planFromPriceId(priceId: string): "pro" | "school" | null {
  if (priceId === PRICES.proMonthly || priceId === PRICES.proYearly) return "pro";
  if (priceId === PRICES.schoolYearly) return "school";
  return null;
}

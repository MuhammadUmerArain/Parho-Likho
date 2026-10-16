export type PlanId = "monthly" | "yearly";

export const PLANS: Record<PlanId, { id: PlanId; name: string; price: number; originalPrice?: number; discountPct?: number; period: string; note: string; months: number }> = {
  monthly: { id: "monthly", name: "Pro Monthly", price: 299, originalPrice: 499, discountPct: 40, period: "per month", note: "40% off — 2 months free", months: 1 },
  yearly: { id: "yearly", name: "Pro Yearly", price: 3000, period: "per year", note: "2 months free", months: 12 },
};

export const PRO_FEATURES = [
  "Unlimited AI mock tests",
  "Full AI performance analysis on every attempt",
  "Personalized AI study plans",
  "AI lecture recommendations for your weak topics",
  "Priority doubt solving",
];

/** Free users can generate this many AI mock tests before upgrading. */
export const FREE_MOCK_TEST_LIMIT = 3;

/** Wallet accounts students send money to. Update these with your real numbers. */
export const PAYMENT_ACCOUNTS = [
  { method: "Easypaisa", accountName: "Parho Likho", accountNumber: "0334-9833043" },
];

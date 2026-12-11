import type Stripe from 'stripe';
import { getStripeClient } from './stripe.js';
import { WORLDWIDE_DESTINATIONS } from '../src/data/mockData.js';
import type { CartItem, ProductCategory, TaxBreakdownItem } from '../src/types/index.js';

export interface StripeTaxCalculationInput {
  items: CartItem[];
  shippingFeeUsd?: number;
  destinationCountry?: string;
  destinationCity?: string;
  destinationState?: string;
  shippingAddress?: string;
  postalCode?: string;
  ipAddress?: string;
}

export interface StripeTaxCalculationResult {
  subtotalUsd: number;
  shippingFeeUsd: number;
  taxAmount: number;
  taxAmountUsd: number;
  taxRatePercent: number;
  totalUsd: number;
  countryCode: string;
  taxCalculationId?: string;
  taxBreakdown: TaxBreakdownItem[];
  source: 'stripe_tax' | 'estimated';
  notice?: string;
}

// Official Stripe Tax product tax codes by EcoSphere category
const CATEGORY_TAX_CODES: Record<ProductCategory, string> = {
  'Apparel & Footwear': 'txcd_30011000', // General Clothing
  'Home & Kitchen': 'txcd_99999999', // General Tangible Goods
  'Personal Care & Wellness': 'txcd_99999999',
  'Zero Waste Essentials': 'txcd_99999999',
  'Eco Cleaning': 'txcd_99999999',
  'Outdoor & Everyday': 'txcd_99999999',
};

export function resolveCountryIsoCode(destinationCountry?: string): string {
  const raw = (destinationCountry || '').trim();
  if (!raw) return 'US';
  if (/^[A-Za-z]{2}$/.test(raw)) {
    return raw.toUpperCase();
  }
  const exact = WORLDWIDE_DESTINATIONS.find(
    (d) =>
      d.name.toLowerCase() === raw.toLowerCase() ||
      d.code.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact.code.toUpperCase();

  const partial = WORLDWIDE_DESTINATIONS.find(
    (d) =>
      raw.toLowerCase().includes(d.name.toLowerCase().split(' (')[0]) ||
      d.name.toLowerCase().includes(raw.toLowerCase())
  );
  if (partial) return partial.code.toUpperCase();

  return 'US';
}

function formatTaxTypeLabel(rawType?: string | null): string {
  if (!rawType) return 'Tax';
  const normalized = rawType.toLowerCase();
  if (normalized === 'vat') return 'VAT';
  if (normalized === 'gst') return 'GST';
  if (normalized === 'hst') return 'HST';
  if (normalized === 'pst') return 'PST';
  if (normalized === 'qst') return 'QST';
  if (normalized === 'jct') return 'JCT';
  if (normalized === 'sales_tax') return 'Sales Tax';
  return normalized
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function buildFallbackTaxEstimate(
  subtotalUsd: number,
  shippingFeeUsd: number,
  countryCode: string,
  notice?: string
): StripeTaxCalculationResult {
  const cleanSubtotalUsd = Number(subtotalUsd.toFixed(2));
  const cleanShippingUsd = Number(shippingFeeUsd.toFixed(2));
  const totalUsd = Number((cleanSubtotalUsd + cleanShippingUsd).toFixed(2));

  return {
    subtotalUsd: cleanSubtotalUsd,
    shippingFeeUsd: cleanShippingUsd,
    taxAmount: 0,
    taxAmountUsd: 0,
    taxRatePercent: 0,
    totalUsd,
    countryCode,
    taxBreakdown: [],
    source: 'estimated',
    notice,
  };
}

/**
 * Calculates order tax using Stripe Tax Calculations API (`stripe.tax.calculations.create`).
 * Returns $0.00 tax when Stripe Tax is not yet activated or returns an error.
 */
export async function calculateStripeTax(
  input: StripeTaxCalculationInput
): Promise<StripeTaxCalculationResult> {
  const {
    items,
    shippingFeeUsd = 0,
    destinationCountry,
    destinationCity,
    destinationState,
    shippingAddress,
    postalCode,
  } = input;

  const subtotalUsd = Number(
    items.reduce((sum, item) => sum + Number(item.product?.price || 0) * Number(item.quantity || 1), 0).toFixed(2)
  );
  const cleanShippingUsd = Number(Math.max(0, shippingFeeUsd).toFixed(2));
  const countryCode = resolveCountryIsoCode(destinationCountry);

  if (subtotalUsd <= 0 || items.length === 0) {
    return {
      subtotalUsd: 0,
      shippingFeeUsd: 0,
      taxAmount: 0,
      taxAmountUsd: 0,
      taxRatePercent: 0,
      totalUsd: 0,
      countryCode,
      taxBreakdown: [],
      source: 'stripe_tax',
    };
  }

  let stripe: Stripe;
  try {
    stripe = getStripeClient();
  } catch (err: any) {
    return buildFallbackTaxEstimate(
      subtotalUsd,
      cleanShippingUsd,
      countryCode,
      err?.message || 'Stripe secret key is not configured; $0.00 tax applied until Stripe Tax is active.'
    );
  }

  const lineItems: Stripe.Tax.CalculationCreateParams.LineItem[] = items.map((item, idx) => {
    const qty = Math.max(1, Math.round(Number(item.quantity || 1)));
    const amountCents = Math.max(1, Math.round(Number(item.product?.price || 0) * qty * 100));
    const category = item.product?.category as ProductCategory | undefined;
    const taxCode = (category && CATEGORY_TAX_CODES[category]) || 'txcd_99999999';

    return {
      amount: amountCents,
      quantity: qty,
      reference: `${item.product?.id || `item_${idx + 1}`}_${idx + 1}`,
      tax_code: taxCode,
      tax_behavior: 'exclusive',
    };
  });

  const address: Stripe.Tax.CalculationCreateParams.CustomerDetails.Address = {
    country: countryCode,
  };
  if (shippingAddress && shippingAddress.trim()) {
    address.line1 = shippingAddress.trim().slice(0, 200);
  }
  if (destinationCity && destinationCity.trim()) {
    address.city = destinationCity.trim().slice(0, 100);
  }
  if (destinationState && destinationState.trim()) {
    address.state = destinationState.trim().slice(0, 100);
  }
  if (postalCode && postalCode.trim()) {
    address.postal_code = postalCode.trim().slice(0, 32);
  }

  const calcParams: Stripe.Tax.CalculationCreateParams = {
    currency: 'usd',
    line_items: lineItems,
    customer_details: {
      address,
      address_source: 'shipping',
    },
    ship_from_details: {
      address: {
        country: 'US',
        state: 'OR',
        city: 'Portland',
        postal_code: '97205',
      },
    },
    expand: ['line_items'],
  };

  if (cleanShippingUsd > 0) {
    calcParams.shipping_cost = {
      amount: Math.round(cleanShippingUsd * 100),
      tax_behavior: 'exclusive',
    };
  }

  try {
    const calculation = await stripe.tax.calculations.create(calcParams);

    const taxAmountUsd = Number(((calculation.tax_amount_exclusive || 0) / 100).toFixed(2));
    const totalUsd = Number(((calculation.amount_total || 0) / 100).toFixed(2));
    const taxableBase = subtotalUsd + cleanShippingUsd;

    const taxBreakdown: TaxBreakdownItem[] = (calculation.tax_breakdown || [])
      .filter((entry) => entry.amount > 0)
      .map((entry) => {
        const rateStr = entry.tax_rate_details?.percentage_decimal;
        const ratePercent = rateStr ? Number(parseFloat(rateStr).toFixed(2)) : 0;
        const country = entry.tax_rate_details?.country || countryCode;
        const state = entry.tax_rate_details?.state;
        const jurisdiction = state ? `${state}, ${country}` : country;

        return {
          amountUsd: Number((entry.amount / 100).toFixed(2)),
          ratePercent,
          taxType: formatTaxTypeLabel(entry.tax_rate_details?.tax_type),
          jurisdiction,
          taxabilityReason: entry.taxability_reason,
        };
      });

    const computedRatePercent =
      taxBreakdown.length > 0
        ? Number(taxBreakdown.reduce((sum, item) => sum + item.ratePercent, 0).toFixed(2))
        : taxableBase > 0 && taxAmountUsd > 0
        ? Number(((taxAmountUsd / taxableBase) * 100).toFixed(2))
        : 0;

    return {
      subtotalUsd,
      shippingFeeUsd: cleanShippingUsd,
      taxAmount: taxAmountUsd,
      taxAmountUsd,
      taxRatePercent: computedRatePercent,
      totalUsd: totalUsd > 0 ? totalUsd : Number((subtotalUsd + cleanShippingUsd + taxAmountUsd).toFixed(2)),
      countryCode,
      taxCalculationId: calculation.id || undefined,
      taxBreakdown,
      source: 'stripe_tax',
    };
  } catch (err: any) {
    console.warn(
      `[Stripe Tax] Calculation API returned an error (${err?.code || 'ERROR'}): ${err?.message}. Applying $0.00 tax fallback.`
    );
    return buildFallbackTaxEstimate(
      subtotalUsd,
      cleanShippingUsd,
      countryCode,
      err?.message || 'Stripe Tax is not active for this region yet; $0.00 tax applied.'
    );
  }
}

/**
 * Commits a Stripe Tax Calculation as a recorded Stripe Tax Transaction once payment succeeds.
 */
export async function commitStripeTaxTransaction(
  taxCalculationId: string,
  reference: string
): Promise<string | undefined> {
  if (!taxCalculationId || !taxCalculationId.startsWith('taxcalc_')) {
    return undefined;
  }

  try {
    const stripe = getStripeClient();
    const transaction = await stripe.tax.transactions.createFromCalculation({
      calculation: taxCalculationId,
      reference,
    });
    console.log(`[Stripe Tax] ✅ Committed tax transaction ${transaction.id} for reference ${reference}.`);
    return transaction.id;
  } catch (err: any) {
    console.warn(`[Stripe Tax] Could not commit tax transaction for ${taxCalculationId}:`, err?.message);
    return undefined;
  }
}

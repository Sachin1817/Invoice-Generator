import type { Invoice } from '../store/useAppStore';

/**
 * Rounds a number to the nearest integer using Banker's Rounding (Round Half to Even)
 * to avoid systematic rounding drift.
 */
export function roundHalfToEven(value: number): number {
  const decimal = value - Math.floor(value);
  if (Math.abs(decimal - 0.5) < 1e-9) {
    const floor = Math.floor(value);
    return floor % 2 === 0 ? floor : Math.ceil(value);
  }
  return Math.round(value);
}

export interface InvoiceTotals {
  subtotal: number;             // Sum of quantity * unitPrice (in cents) before discount
  lineDiscountTotal: number;    // Sum of line item discounts (in cents)
  invoiceDiscountAmount: number;// Invoice-level discount (in cents)
  taxableAmount: number;        // Sum of line totals after discount for taxable items (in cents)
  taxAmount: number;            // Computed tax (in cents)
  shippingFee: number;          // Shipping fee (in cents)
  total: number;                // Final total (in cents)
  amountDue: number;            // Total due (in cents)
}

/**
 * Calculates totals for an invoice. All input and output money values are in cents.
 */
export function calculateInvoiceTotals(invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'>): InvoiceTotals {
  let subtotal = 0;
  let lineDiscountTotal = 0;
  let taxableAmount = 0;

  const lineItems = invoice.lineItems || [];

  for (const item of lineItems) {
    const qty = item.quantity || 0;
    const price = item.unitPrice || 0;
    
    // Line total before discount: round quantity * price to nearest cent
    const itemSubtotal = Math.round(qty * price);
    subtotal += itemSubtotal;

    // Line discount
    let itemDiscount = 0;
    if (item.discountPercent && item.discountPercent > 0) {
      itemDiscount = Math.round(itemSubtotal * (item.discountPercent / 100));
    }
    lineDiscountTotal += itemDiscount;

    const itemTotalAfterDiscount = itemSubtotal - itemDiscount;

    if (item.taxable) {
      taxableAmount += itemTotalAfterDiscount;
    }
  }

  // Invoice-level discount applied to post-line-discount subtotal
  const postLineDiscountSubtotal = subtotal - lineDiscountTotal;
  let invoiceDiscountAmount = 0;
  if (invoice.discountPercent && invoice.discountPercent > 0) {
    invoiceDiscountAmount = Math.round(postLineDiscountSubtotal * (invoice.discountPercent / 100));
  }

  // Tax amount (applied to taxableAmount, rounded using banker's rounding)
  const taxRate = invoice.taxRate || 0;
  const taxAmount = roundHalfToEven(taxableAmount * (taxRate / 100));

  // Shipping fee
  const shippingFee = invoice.shippingFee || 0;

  // Grand Total = Subtotal - Line Discounts - Invoice Discount + Tax + Shipping
  const total = postLineDiscountSubtotal - invoiceDiscountAmount + taxAmount + shippingFee;

  // Amount due is 0 if paid, else equals total
  const amountDue = invoice.status === 'paid' ? 0 : total;

  return {
    subtotal,
    lineDiscountTotal,
    invoiceDiscountAmount,
    taxableAmount,
    taxAmount,
    shippingFee,
    total,
    amountDue
  };
}

import { describe, it, expect } from 'vitest';
import { calculateInvoiceTotals, roundHalfToEven } from '../src/utils/calculateInvoiceTotals';
import { Invoice, LineItem } from '../src/store/useAppStore';

describe("Banker's Rounding (Round Half to Even) Helper", () => {
  it("should round half-way values to the nearest even integer", () => {
    // Exactly halfway (.5)
    expect(roundHalfToEven(2.5)).toBe(2);
    expect(roundHalfToEven(3.5)).toBe(4);
    expect(roundHalfToEven(0.5)).toBe(0);
    expect(roundHalfToEven(1.5)).toBe(2);
    expect(roundHalfToEven(12.5)).toBe(12);
    expect(roundHalfToEven(13.5)).toBe(14);
  });

  it("should round standard values normally", () => {
    expect(roundHalfToEven(2.4)).toBe(2);
    expect(roundHalfToEven(2.6)).toBe(3);
    expect(roundHalfToEven(3.1)).toBe(3);
    expect(roundHalfToEven(3.9)).toBe(4);
  });
});

describe("calculateInvoiceTotals", () => {
  // Scenario 1: No tax
  it("should calculate correct totals with 0% tax rate", () => {
    const lineItems: LineItem[] = [
      { id: '1', description: 'Item A', quantity: 2, unitPrice: 1000, taxable: true }, // 2000 cents
      { id: '2', description: 'Item B', quantity: 1, unitPrice: 1550, taxable: true }  // 1550 cents
    ];
    
    const invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'draft',
      taxRate: 0,
      discountPercent: 0,
      shippingFee: 0,
      lineItems
    };

    const totals = calculateInvoiceTotals(invoice);

    expect(totals.subtotal).toBe(3550); // $35.50
    expect(totals.lineDiscountTotal).toBe(0);
    expect(totals.invoiceDiscountAmount).toBe(0);
    expect(totals.taxableAmount).toBe(3550);
    expect(totals.taxAmount).toBe(0);
    expect(totals.shippingFee).toBe(0);
    expect(totals.total).toBe(3550);
    expect(totals.amountDue).toBe(3550);
  });

  // Scenario 2: Mixed taxable/non-taxable lines
  it("should calculate tax only on items marked as taxable", () => {
    const lineItems: LineItem[] = [
      { id: '1', description: 'Taxable Service', quantity: 1, unitPrice: 5000, taxable: true },  // 5000 cents
      { id: '2', description: 'Exempt Expense', quantity: 1, unitPrice: 2500, taxable: false }   // 2500 cents
    ];

    const invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'sent',
      taxRate: 10, // 10%
      discountPercent: 0,
      shippingFee: 0,
      lineItems
    };

    const totals = calculateInvoiceTotals(invoice);

    expect(totals.subtotal).toBe(7500); // $75.00
    expect(totals.taxableAmount).toBe(5000); // $50.00
    expect(totals.taxAmount).toBe(500); // $5.00 (10% of $50)
    expect(totals.total).toBe(8000); // $80.00 (7500 + 500)
    expect(totals.amountDue).toBe(8000);
  });

  // Scenario 3: Per-line discounts
  it("should apply line-level discounts and calculate taxable amounts correctly", () => {
    const lineItems: LineItem[] = [
      // 2 * $100 = $200. 10% discount = $20. Total = $180 (taxable)
      { id: '1', description: 'Consulting', quantity: 2, unitPrice: 10000, taxable: true, discountPercent: 10 },
      // 1 * $50 = $50. No discount = $50 (exempt)
      { id: '2', description: 'Books', quantity: 1, unitPrice: 5000, taxable: false }
    ];

    const invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'draft',
      taxRate: 5, // 5%
      discountPercent: 0,
      shippingFee: 0,
      lineItems
    };

    const totals = calculateInvoiceTotals(invoice);

    expect(totals.subtotal).toBe(25000); // $250.00
    expect(totals.lineDiscountTotal).toBe(2000); // $20.00
    expect(totals.taxableAmount).toBe(18000); // $180.00 (post line discount)
    expect(totals.taxAmount).toBe(900); // $9.00 (5% of $180)
    expect(totals.total).toBe(23900); // $239.00 (25000 - 2000 + 900)
    expect(totals.amountDue).toBe(23900);
  });

  // Scenario 4: Invoice-level discount
  it("should apply invoice-level discount after line-level discounts", () => {
    const lineItems: LineItem[] = [
      // 2 * $50 = $100. 10% line discount = $10. Total = $90
      { id: '1', description: 'Item 1', quantity: 2, unitPrice: 5000, taxable: true, discountPercent: 10 },
      // 1 * $100 = $100. Total = $100
      { id: '2', description: 'Item 2', quantity: 1, unitPrice: 10000, taxable: true }
    ];

    const invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'draft',
      taxRate: 10,
      discountPercent: 20, // 20% invoice-level discount
      shippingFee: 0,
      lineItems
    };

    // Subtotal = 20000
    // Line discounts = 1000
    // Post-line-discount subtotal = 19000
    // Invoice discount = 20% of 19000 = 3800
    // Taxable amount = 19000 (taxable lines post line-discount)
    // Tax amount = 10% of 19000 = 1900
    // Total = 19000 - 3800 + 1900 = 17100
    const totals = calculateInvoiceTotals(invoice);

    expect(totals.subtotal).toBe(20000);
    expect(totals.lineDiscountTotal).toBe(1000);
    expect(totals.invoiceDiscountAmount).toBe(3800);
    expect(totals.taxableAmount).toBe(19000);
    expect(totals.taxAmount).toBe(1900);
    expect(totals.total).toBe(17100);
  });

  // Scenario 5: Shipping fee
  it("should add shipping fee to the grand total", () => {
    const lineItems: LineItem[] = [
      { id: '1', description: 'Product', quantity: 1, unitPrice: 10000, taxable: true }
    ];

    const invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'draft',
      taxRate: 10,
      discountPercent: 0,
      shippingFee: 1500, // $15.00 shipping
      lineItems
    };

    // Subtotal = 10000
    // Tax = 1000
    // Shipping = 1500
    // Total = 10000 + 1000 + 1500 = 12500
    const totals = calculateInvoiceTotals(invoice);

    expect(totals.shippingFee).toBe(1500);
    expect(totals.total).toBe(12500);
  });

  // Scenario 6: Zero-quantity edge case
  it("should handle zero or negative quantities without breaking", () => {
    const lineItems: LineItem[] = [
      { id: '1', description: 'Zero Service', quantity: 0, unitPrice: 15000, taxable: true },
      { id: '2', description: 'Negative Service', quantity: -1, unitPrice: 5000, taxable: true }
    ];

    const invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'draft',
      taxRate: 10,
      discountPercent: 0,
      shippingFee: 0,
      lineItems
    };

    // Subtotal = 0 + (-5000) = -5000
    // Tax = -500
    // Total = -5500
    const totals = calculateInvoiceTotals(invoice);

    expect(totals.subtotal).toBe(-5000);
    expect(totals.taxAmount).toBe(-500);
    expect(totals.total).toBe(-5500);
  });

  // Scenario 7: Single-cent rounding (banker's rounding)
  it("should round fractional cents correctly using banker's rounding", () => {
    // Case A: 10.5 cents tax -> even is 10
    const invA: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'draft',
      taxRate: 10, // 10% of 105 is 10.5
      discountPercent: 0,
      shippingFee: 0,
      lineItems: [{ id: '1', description: 'Item', quantity: 1, unitPrice: 105, taxable: true }]
    };
    expect(calculateInvoiceTotals(invA).taxAmount).toBe(10); // 10.5 rounds to 10 (even)

    // Case B: 11.5 cents tax -> even is 12
    const invB: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'draft',
      taxRate: 10, // 10% of 115 is 11.5
      discountPercent: 0,
      shippingFee: 0,
      lineItems: [{ id: '1', description: 'Item', quantity: 1, unitPrice: 115, taxable: true }]
    };
    expect(calculateInvoiceTotals(invB).taxAmount).toBe(12); // 11.5 rounds to 12 (even)
  });

  // Scenario 8: Fully paid invoice
  it("should set amountDue to 0 if the status is paid", () => {
    const lineItems: LineItem[] = [
      { id: '1', description: 'Service', quantity: 2, unitPrice: 10000, taxable: true }
    ];

    const invoice: Pick<Invoice, 'lineItems' | 'taxRate' | 'discountPercent' | 'shippingFee' | 'status'> = {
      status: 'paid', // Status is paid!
      taxRate: 10,
      discountPercent: 0,
      shippingFee: 1000,
      lineItems
    };

    // Subtotal = 20000
    // Tax = 2000
    // Shipping = 1000
    // Total = 23000
    // Amount Due = 0 (since paid)
    const totals = calculateInvoiceTotals(invoice);

    expect(totals.total).toBe(23000);
    expect(totals.amountDue).toBe(0);
  });
});

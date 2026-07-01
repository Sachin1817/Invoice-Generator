import { useMemo } from 'react';

import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { calculateInvoiceTotals } from '../utils/calculateInvoiceTotals';
import { StatusStamp } from '../components/StatusStamp';
import { PDFDownloadButton } from '../components/InvoicePDF';
import { ArrowLeft, Edit, Copy, Printer, CheckCircle, Ban, Trash2, ArrowUpRight } from 'lucide-react';
import { toast } from '../store/useToastStore';

const formatCurrency = (cents: number, currency: string = 'USD') => {
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : `${currency} `;
  const amount = (cents / 100).toFixed(2);
  const parts = amount.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${symbol}${parts.join('.')}`;
};

export const InvoiceDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { invoices, businessProfile, updateInvoice, duplicateInvoice, deleteInvoice, markAsPaid } = useAppStore();

  const invoice = useMemo(() => {
    return invoices.find((inv) => inv.id === id) || null;
  }, [invoices, id]);

  const isOverdue = useMemo(() => {
    if (!invoice || invoice.status !== 'sent') return false;
    const due = new Date(invoice.dueDate);
    const today = new Date();
    due.setHours(0,0,0,0);
    today.setHours(0,0,0,0);
    return due < today;
  }, [invoice]);

  const totals = useMemo(() => {
    if (!invoice) return null;
    return calculateInvoiceTotals(invoice);
  }, [invoice]);

  if (!invoice || !totals) {
    return (
      <div className="p-8 text-center animate-fade-in flex flex-col items-center justify-center h-full">
        <h3 className="font-serif text-lg font-bold text-ledger-ink">Invoice Not Found</h3>
        <p className="text-xs text-ledger-ink/50 mt-1">This invoice does not exist in the ledger system.</p>
        <Link to="/invoices" className="mt-4 text-xs text-ledger-teal hover:underline flex items-center">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Return to Ledger Index
        </Link>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const handleDuplicate = () => {
    duplicateInvoice(invoice.id);
    toast.success(`Invoice ${invoice.invoiceNumber} duplicated`);
    navigate('/invoices');
  };

  const handleDelete = () => {
    const confirmDelete = window.confirm(`Are you sure you want to delete invoice ${invoice.invoiceNumber}? This action is irreversible.`);
    if (confirmDelete) {
      deleteInvoice(invoice.id);
      toast.success(`Invoice deleted`);
      navigate('/invoices');
    }
  };

  const handleVoid = () => {
    const confirmVoid = window.confirm(`Are you sure you want to void invoice ${invoice.invoiceNumber}? This is a legal cancellation of the claim.`);
    if (confirmVoid) {
      updateInvoice(invoice.id, { status: 'void' });
      toast.warning(`Invoice ${invoice.invoiceNumber} marked as VOID`);
    }
  };

  const handleMarkPaid = () => {
    markAsPaid(invoice.id);
    toast.success(`Invoice ${invoice.invoiceNumber} marked as PAID`);
  };

  const handleMarkSent = () => {
    updateInvoice(invoice.id, { status: 'sent' });
    toast.success(`Invoice ${invoice.invoiceNumber} marked as SENT`);
  };

  const customer = invoice.customerSnapshot || {
    name: 'Unknown Customer',
    company: '',
    email: '',
    phone: '',
    billingAddress: '',
    shippingAddress: '',
    taxId: ''
  };

  const displayStatus = isOverdue ? 'overdue' as const : invoice.status;

  return (
    <div className="p-8 max-w-4xl w-full mx-auto space-y-8 animate-fade-in">
      {/* Back button & Operations panel */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 border-b border-ledger-line pb-6 no-print">
        <Link to="/invoices" className="text-xs text-ledger-teal hover:underline inline-flex items-center font-semibold">
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Invoice Ledger
        </Link>

        <div className="flex flex-wrap gap-2 justify-end">
          {/* Transition buttons depending on status */}
          {invoice.status === 'draft' && (
            <button
              onClick={handleMarkSent}
              className="px-3 py-1.5 bg-ledger-teal text-ledger-paper hover:bg-ledger-teal/90 rounded text-xs flex items-center space-x-1 transition-colors"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Mark as Sent</span>
            </button>
          )}

          {invoice.status === 'sent' && !isOverdue && (
            <button
              onClick={handleMarkPaid}
              className="px-3 py-1.5 bg-ledger-brass text-ledger-paper hover:bg-ledger-brass/90 rounded text-xs flex items-center space-x-1 transition-colors"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Mark as Paid</span>
            </button>
          )}

          {isOverdue && (
            <button
              onClick={handleMarkPaid}
              className="px-3 py-1.5 bg-ledger-brass text-ledger-paper hover:bg-ledger-brass/90 rounded text-xs flex items-center space-x-1 transition-colors"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>Mark as Paid</span>
            </button>
          )}

          {invoice.status !== 'void' && invoice.status !== 'paid' && (
            <button
              onClick={handleVoid}
              className="px-3 py-1.5 border border-ledger-line text-ledger-ink/60 hover:text-ledger-ink hover:bg-ledger-paper/60 rounded text-xs flex items-center space-x-1 transition-colors"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Void Invoice</span>
            </button>
          )}

          {/* Edit is only available for drafts */}
          {invoice.status === 'draft' && (
            <Link
              to={`/invoices/${invoice.id}/edit`}
              className="px-3 py-1.5 border border-ledger-line text-ledger-ink/70 hover:text-ledger-ink hover:bg-ledger-paper/60 rounded text-xs flex items-center space-x-1 transition-colors"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Invoice</span>
            </Link>
          )}

          <button
            onClick={handleDuplicate}
            className="px-3 py-1.5 border border-ledger-line text-ledger-ink/70 hover:text-ledger-ink hover:bg-ledger-paper/60 rounded text-xs flex items-center space-x-1 transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3 py-1.5 border border-ledger-line text-ledger-ink/70 hover:text-ledger-ink hover:bg-ledger-paper/60 rounded text-xs flex items-center space-x-1 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Layout</span>
          </button>

          <PDFDownloadButton invoice={invoice} profile={businessProfile} />

          <button
            onClick={handleDelete}
            className="px-3 py-1.5 border border-ledger-red/35 text-ledger-red hover:bg-ledger-red/10 rounded text-xs flex items-center space-x-1 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* PAPER SHEET INTERFACE (Printable) */}
      <div 
        className="print-container bg-ledger-paper border border-ledger-line p-10 md:p-14 shadow-sm relative rounded overflow-hidden"
        id="invoice-print-area"
      >
        {/* Vintage Stamp Placement */}
        <div className="absolute top-12 right-12 md:right-16 z-0">
          <StatusStamp status={displayStatus} size="lg" />
        </div>

        {/* Head Block */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-b border-ledger-line pb-8 mb-8 z-10 relative">
          <div className="space-y-3">
            {businessProfile.logoUrl && (
              <img
                src={businessProfile.logoUrl}
                alt={`${businessProfile.name} logo`}
                className="h-16 w-auto object-contain mb-3"
              />
            )}
            {businessProfile.name ? (
              <h1 className="font-serif text-2xl font-bold tracking-wide text-ledger-teal leading-tight">
                {businessProfile.name}
              </h1>
            ) : (
              <span className="font-serif text-sm italic text-ledger-ink/40">Provide Business Profile Name in Settings</span>
            )}
            
            <div className="text-[11px] text-ledger-ink/80 leading-relaxed font-sans space-y-0.5">
              {businessProfile.address && <p className="whitespace-pre-line">{businessProfile.address}</p>}
              {businessProfile.email && <p>Email: {businessProfile.email}</p>}
              {businessProfile.phone && <p>Phone: {businessProfile.phone}</p>}
              {businessProfile.taxId && <p>Tax ID: <span className="font-mono">{businessProfile.taxId}</span></p>}
            </div>
          </div>

          <div className="md:text-right space-y-1.5">
            <h2 className="font-serif text-3xl font-bold tracking-widest text-ledger-brass">INVOICE</h2>
            <div className="font-mono text-sm font-bold text-ledger-ink">
              No. {invoice.invoiceNumber}
            </div>
            
            <div className="text-[11px] text-ledger-ink/75 font-sans space-y-0.5 md:flex md:flex-col md:items-end">
              <p><span>Issue Date:</span> <span className="font-mono">{invoice.issueDate}</span></p>
              <p><span>Due Date:</span> <span className="font-mono">{invoice.dueDate}</span></p>
              {invoice.status === 'paid' && invoice.paidAt && (
                <p className="text-ledger-brass font-bold">
                  <span>Cleared Date:</span> <span className="font-mono">{invoice.paidAt.split('T')[0]}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Billing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 text-[11px]">
          <div>
            <h3 className="font-serif font-bold text-ledger-teal border-b border-ledger-line pb-1 mb-2 uppercase tracking-wider text-[9px]">
              Bill To:
            </h3>
            <p className="font-serif font-bold text-sm text-ledger-ink">{customer.name}</p>
            {customer.company && <p className="text-ledger-brass font-semibold font-sans mt-0.5">{customer.company}</p>}
            <p className="whitespace-pre-line text-ledger-ink/80 mt-1.5 leading-relaxed">{customer.billingAddress}</p>
            {customer.email && <p className="mt-1">Email: {customer.email}</p>}
            {customer.phone && <p>Phone: {customer.phone}</p>}
            {customer.taxId && <p className="mt-0.5">Tax ID: <span className="font-mono">{customer.taxId}</span></p>}
          </div>

          <div>
            {invoice.customerSnapshot?.shippingAddress && (
              <>
                <h3 className="font-serif font-bold text-ledger-teal border-b border-ledger-line pb-1 mb-2 uppercase tracking-wider text-[9px]">
                  Ship To:
                </h3>
                <p className="whitespace-pre-line text-ledger-ink/80 leading-relaxed">
                  {invoice.customerSnapshot.shippingAddress}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="border border-ledger-line rounded overflow-hidden mb-8">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-ledger-paper border-b border-ledger-line font-serif font-bold text-ledger-ink">
                <th className="p-3">Description</th>
                <th className="p-3 text-center w-16">Quantity</th>
                <th className="p-3 text-right w-28">Unit Price</th>
                <th className="p-3 text-center w-16">Taxable</th>
                <th className="p-3 text-right w-32">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ledger-line/45 font-mono">
              {invoice.lineItems.map((item) => {
                const sub = Math.round((item.quantity || 0) * (item.unitPrice || 0));
                const disc = item.discountPercent ? Math.round(sub * (item.discountPercent / 100)) : 0;
                const tot = sub - disc;

                return (
                  <tr key={item.id} className="hover:bg-ledger-paper/40 align-top">
                    <td className="p-3 font-sans text-ledger-ink">
                      <p className="font-medium">{item.description}</p>
                      {item.discountPercent ? (
                        <span className="text-[9px] text-ledger-brass italic block mt-0.5">
                          ({item.discountPercent}% line discount applied)
                        </span>
                      ) : null}
                    </td>
                    <td className="p-3 text-center text-ledger-ink/80">{item.quantity}</td>
                    <td className="p-3 text-right text-ledger-ink/80">{formatCurrency(item.unitPrice, invoice.currency)}</td>
                    <td className="p-3 text-center font-sans text-[10px] text-ledger-ink/70">{item.taxable ? 'Yes' : 'No'}</td>
                    <td className="p-3 text-right font-bold text-ledger-ink">{formatCurrency(tot, invoice.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Note / Terms and Summary totals */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Notes */}
          <div className="md:col-span-7 space-y-4 text-[10px] leading-relaxed">
            {invoice.notes && (
              <div>
                <h4 className="font-serif font-bold text-ledger-teal border-b border-ledger-line pb-1 mb-1.5 uppercase tracking-wider text-[8px]">
                  Notes & Explanations
                </h4>
                <p className="text-ledger-ink/80 whitespace-pre-wrap">{invoice.notes}</p>
              </div>
            )}

            {invoice.terms && (
              <div>
                <h4 className="font-serif font-bold text-ledger-teal border-b border-ledger-line pb-1 mb-1.5 uppercase tracking-wider text-[8px]">
                  Terms of Payment
                </h4>
                <p className="text-ledger-ink/80 whitespace-pre-wrap">{invoice.terms}</p>
              </div>
            )}

            {invoice.paymentInstructions && (
              <div>
                <h4 className="font-serif font-bold text-ledger-teal border-b border-ledger-line pb-1 mb-1.5 uppercase tracking-wider text-[8px]">
                  Payment Remittance Details
                </h4>
                <p className="font-mono text-ledger-ink/80 whitespace-pre-line leading-relaxed">
                  {invoice.paymentInstructions}
                </p>
              </div>
            )}
          </div>

          {/* Totals Summary */}
          <div className="md:col-span-5 text-xs font-mono space-y-2">
            <div className="flex justify-between items-center py-1 ledger-single-border">
              <span className="font-sans text-ledger-ink/65">Subtotal</span>
              <span className="text-ledger-ink">{formatCurrency(totals.subtotal, invoice.currency)}</span>
            </div>

            {totals.lineDiscountTotal > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Line Discounts</span>
                <span className="text-ledger-brass">-{formatCurrency(totals.lineDiscountTotal, invoice.currency)}</span>
              </div>
            )}

            {totals.invoiceDiscountAmount > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Invoice Discount ({invoice.discountPercent}%)</span>
                <span className="text-ledger-brass">-{formatCurrency(totals.invoiceDiscountAmount, invoice.currency)}</span>
              </div>
            )}

            {totals.taxAmount > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Tax ({invoice.taxRate}%)</span>
                <span className="text-ledger-ink">{formatCurrency(totals.taxAmount, invoice.currency)}</span>
              </div>
            )}

            {totals.shippingFee > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Shipping & Handling</span>
                <span className="text-ledger-ink">{formatCurrency(totals.shippingFee, invoice.currency)}</span>
              </div>
            )}

            <div className="flex justify-between items-center py-1.5 ledger-double-border text-ledger-brass font-bold text-sm">
              <span className="font-serif">Total Folio Sum</span>
              <span>{formatCurrency(totals.total, invoice.currency)}</span>
            </div>

            <div className="flex justify-between items-center py-1 font-bold">
              <span className="font-sans text-ledger-ink">Amount Due</span>
              <span className="text-ledger-ink text-sm">{formatCurrency(totals.amountDue, invoice.currency)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import { useState, useEffect, useMemo } from 'react';
import type { FormEvent } from 'react';

import { useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { LineItem } from '../store/useAppStore';
import { calculateInvoiceTotals } from '../utils/calculateInvoiceTotals';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, FileText, UserPlus, Calculator } from 'lucide-react';
import { toast } from '../store/useToastStore';

const formatDecimal = (cents: number) => {
  return (cents / 100).toFixed(2);
};

export const InvoiceForm = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { 
    invoices, 
    customers, 
    businessProfile, 
    addInvoice, 
    updateInvoice, 
    addCustomer 
  } = useAppStore();

  const isEditMode = !!id;

  // Retrieve existing invoice if editing
  const existingInvoice = useMemo(() => {
    if (!isEditMode) return null;
    return invoices.find((inv) => inv.id === id) || null;
  }, [invoices, id, isEditMode]);

  // Form Fields State
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [taxRateInput, setTaxRateInput] = useState('8.5');
  const [discountPercentInput, setDiscountPercentInput] = useState('0');
  const [shippingFeeInput, setShippingFeeInput] = useState('0.00');
  
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');

  // Line items state
  interface LineItemState {
    id: string;
    description: string;
    quantity: string;
    unitPrice: string; // decimal string
    taxable: boolean;
    discountPercent: string;
  }

  const [lineItems, setLineItems] = useState<LineItemState[]>([]);

  // Form Validation Errors
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Quick Add Client modal state
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [quickAddName, setQuickAddName] = useState('');
  const [quickAddCompany, setQuickAddCompany] = useState('');
  const [quickAddEmail, setQuickAddEmail] = useState('');
  const [quickAddBilling, setQuickAddBilling] = useState('');
  const [quickAddErrors, setQuickAddErrors] = useState<Record<string, string>>({});

  // Pre-fill form if editing or new
  useEffect(() => {
    if (isEditMode && existingInvoice) {
      setInvoiceNumber(existingInvoice.invoiceNumber);
      setCustomerId(existingInvoice.customerId);
      setIssueDate(existingInvoice.issueDate);
      setDueDate(existingInvoice.dueDate);
      setCurrency(existingInvoice.currency);
      setTaxRateInput(String(existingInvoice.taxRate));
      setDiscountPercentInput(String(existingInvoice.discountPercent || 0));
      setShippingFeeInput(formatDecimal(existingInvoice.shippingFee || 0));
      setNotes(existingInvoice.notes || '');
      setTerms(existingInvoice.terms || '');
      setPaymentInstructions(existingInvoice.paymentInstructions || '');
      
      setLineItems(
        existingInvoice.lineItems.map((li) => ({
          id: li.id,
          description: li.description,
          quantity: String(li.quantity),
          unitPrice: formatDecimal(li.unitPrice),
          taxable: li.taxable,
          discountPercent: String(li.discountPercent || 0)
        }))
      );
    } else {
      // Create Mode - load defaults from profile
      const todayStr = new Date().toISOString().split('T')[0];
      const due = new Date();
      due.setDate(due.getDate() + 30);
      const dueStr = due.toISOString().split('T')[0];
      
      const nextNum = `${businessProfile.invoiceNumberPrefix}${String(businessProfile.nextInvoiceNumber).padStart(4, '0')}`;
      
      setInvoiceNumber(nextNum);
      setIssueDate(todayStr);
      setDueDate(dueStr);
      setCurrency(businessProfile.defaultCurrency || 'USD');
      setTaxRateInput(String(businessProfile.defaultTaxRate));
      setDiscountPercentInput('0');
      setShippingFeeInput('0.00');
      setNotes(businessProfile.invoiceNotesDefault || '');
      setTerms('Net 30 days');
      setPaymentInstructions(businessProfile.bankDetails || '');
      
      // Seed one empty line
      setLineItems([
        {
          id: Math.random().toString(36).substring(2, 9),
          description: '',
          quantity: '1',
          unitPrice: '0.00',
          taxable: true,
          discountPercent: '0'
        }
      ]);
    }
  }, [existingInvoice, isEditMode, businessProfile]);

  // Convert current form states to a structured mock invoice for total calculation
  const currentInvoiceData = useMemo(() => {
    const formattedLines: LineItem[] = lineItems.map((li) => {
      const quantity = parseFloat(li.quantity) || 0;
      const unitPrice = Math.round(parseFloat(li.unitPrice) * 100) || 0;
      const discountPercent = parseFloat(li.discountPercent) || 0;
      
      return {
        id: li.id,
        description: li.description,
        quantity,
        unitPrice,
        taxable: li.taxable,
        discountPercent
      };
    });

    const taxRate = parseFloat(taxRateInput) || 0;
    const discountPercent = parseFloat(discountPercentInput) || 0;
    const shippingFee = Math.round(parseFloat(shippingFeeInput) * 100) || 0;

    return {
      status: 'draft' as const, // temporary status for calculation
      lineItems: formattedLines,
      taxRate,
      discountPercent,
      shippingFee
    };
  }, [lineItems, taxRateInput, discountPercentInput, shippingFeeInput]);

  const liveTotals = useMemo(() => {
    return calculateInvoiceTotals(currentInvoiceData);
  }, [currentInvoiceData]);

  // Line Item Handlers
  const handleAddLine = () => {
    setLineItems([
      ...lineItems,
      {
        id: Math.random().toString(36).substring(2, 9),
        description: '',
        quantity: '1',
        unitPrice: '0.00',
        taxable: true,
        discountPercent: '0'
      }
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (lineItems.length === 1) {
      toast.warning('Invoice must contain at least one line item');
      return;
    }
    setLineItems(lineItems.filter((_, idx) => idx !== index));
  };

  const handleUpdateLine = (index: number, fields: Partial<LineItemState>) => {
    setLineItems(
      lineItems.map((li, idx) => (idx === index ? { ...li, ...fields } : li))
    );
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const updated = [...lineItems];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setLineItems(updated);
  };

  const handleMoveDown = (index: number) => {
    if (index === lineItems.length - 1) return;
    const updated = [...lineItems];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setLineItems(updated);
  };

  // Quick Add Client Submit
  const handleQuickAddClient = (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!quickAddName.trim()) errors.name = 'Client name is required';
    if (!quickAddBilling.trim()) errors.billing = 'Billing address is required';
    
    if (quickAddEmail.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(quickAddEmail)) errors.email = 'Valid email is required';
    }

    if (Object.keys(errors).length > 0) {
      setQuickAddErrors(errors);
      return;
    }

    const newCust = addCustomer({
      name: quickAddName,
      company: quickAddCompany,
      email: quickAddEmail,
      billingAddress: quickAddBilling
    });

    setCustomerId(newCust.id);
    setIsQuickAddOpen(false);
    toast.success('Customer added and selected');
    
    // clear fields
    setQuickAddName('');
    setQuickAddCompany('');
    setQuickAddEmail('');
    setQuickAddBilling('');
    setQuickAddErrors({});
  };

  // Form Validations
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!invoiceNumber.trim()) errors.invoiceNumber = 'Invoice number is required';
    if (!customerId) errors.customerId = 'Please select a customer';
    if (!issueDate) errors.issueDate = 'Issue date is required';
    if (!dueDate) errors.dueDate = 'Due date is required';

    if (issueDate && dueDate) {
      const issue = new Date(issueDate);
      const due = new Date(dueDate);
      if (due < issue) {
        errors.dueDate = 'Due date cannot be prior to issue date';
      }
    }

    // Line validation
    lineItems.forEach((li, idx) => {
      if (!li.description.trim()) {
        errors[`line-${idx}-desc`] = 'Description required';
      }
      const qty = parseFloat(li.quantity);
      if (isNaN(qty) || qty <= 0) {
        errors[`line-${idx}-qty`] = 'Must be > 0';
      }
      const price = parseFloat(li.unitPrice);
      if (isNaN(price) || price < 0) {
        errors[`line-${idx}-price`] = 'Must be >= 0';
      }
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Save submit
  const handleSaveInvoice = (status: 'draft' | 'sent') => {
    if (!validateForm()) {
      toast.error('Please resolve the errors highlighted in the form');
      return;
    }

    // Compile LineItems into cents
    const formattedLines: LineItem[] = lineItems.map((li) => ({
      id: li.id,
      description: li.description,
      quantity: parseFloat(li.quantity),
      unitPrice: Math.round(parseFloat(li.unitPrice) * 100),
      taxable: li.taxable,
      discountPercent: parseFloat(li.discountPercent) || undefined
    }));

    const finalInvoiceData = {
      invoiceNumber,
      customerId,
      issueDate,
      dueDate,
      status,
      lineItems: formattedLines,
      taxRate: parseFloat(taxRateInput) || 0,
      discountPercent: parseFloat(discountPercentInput) || undefined,
      shippingFee: Math.round(parseFloat(shippingFeeInput) * 100) || undefined,
      currency,
      notes: notes.trim() || undefined,
      terms: terms.trim() || undefined,
      paymentInstructions: paymentInstructions.trim() || undefined
    };

    if (isEditMode && existingInvoice) {
      updateInvoice(existingInvoice.id, finalInvoiceData);
      toast.success('Invoice updated successfully');
      navigate(`/invoices/${existingInvoice.id}`);
    } else {
      const created = addInvoice(finalInvoiceData);
      toast.success(`Invoice ${created.invoiceNumber} recorded`);
      navigate(`/invoices/${created.id}`);
    }
  };

  return (
    <div className="p-8 max-w-6xl w-full mx-auto space-y-8 animate-fade-in no-print">
      {/* Header */}
      <div className="border-b border-ledger-line pb-6">
        <h2 className="font-serif text-3xl font-bold text-ledger-ink">
          {isEditMode ? `Edit Invoice Folio ${invoiceNumber}` : 'Record New Invoice Claim'}
        </h2>
        <p className="text-xs text-ledger-ink/60 mt-1 font-sans">
          Meticulously catalog items, taxes, discounts, and payment terms.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* FORM CONTAINER - 8 Columns */}
        <div className="lg:col-span-8 bg-ledger-paper border border-ledger-line p-6 rounded space-y-6">
          {/* Metadata Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Invoice Number */}
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Invoice Number
              </label>
              <input
                type="text"
                className={`w-full p-2 border ${formErrors.invoiceNumber ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded font-mono font-bold`}
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
              />
              {formErrors.invoiceNumber && (
                <span className="text-[10px] text-ledger-red mt-0.5 block">{formErrors.invoiceNumber}</span>
              )}
            </div>

            {/* Currency selection */}
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Invoice Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>

            {/* Customer Picker */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60">
                  Select Customer *
                </label>
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(true)}
                  className="text-[9px] text-ledger-teal hover:underline flex items-center"
                >
                  <UserPlus className="w-2.5 h-2.5 mr-0.5" /> Quick Add
                </button>
              </div>

              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className={`w-full p-2 border ${formErrors.customerId ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
              >
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.company ? `(${c.company})` : ''}
                  </option>
                ))}
              </select>
              {formErrors.customerId && (
                <span className="text-[10px] text-ledger-red mt-0.5 block">{formErrors.customerId}</span>
              )}
            </div>
          </div>

          {/* Dates Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border-t border-ledger-line/50 pt-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Issue Date *
              </label>
              <input
                type="date"
                className={`w-full p-2 border ${formErrors.issueDate ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded font-mono`}
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
              />
              {formErrors.issueDate && (
                <span className="text-[10px] text-ledger-red mt-0.5 block">{formErrors.issueDate}</span>
              )}
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Due Date *
              </label>
              <input
                type="date"
                className={`w-full p-2 border ${formErrors.dueDate ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded font-mono`}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
              {formErrors.dueDate && (
                <span className="text-[10px] text-ledger-red mt-0.5 block">{formErrors.dueDate}</span>
              )}
            </div>
          </div>

          {/* Line Items Section */}
          <div className="border-t border-ledger-line/50 pt-4 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-serif text-sm font-bold text-ledger-ink">Invoice Line Items</h3>
              <button
                type="button"
                onClick={handleAddLine}
                className="py-1 px-3 border border-ledger-teal text-ledger-teal hover:bg-ledger-teal hover:text-ledger-paper text-[10px] font-serif rounded flex items-center space-x-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Line Item</span>
              </button>
            </div>

            <div className="space-y-3">
              {lineItems.map((item, index) => (
                <div 
                  key={item.id}
                  className="p-4 border border-ledger-line/60 rounded bg-ledger-paper/40 text-xs space-y-3 relative group"
                >
                  {/* First row: Description & Actions */}
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="Item or service description..."
                        className={`w-full p-2 border ${formErrors[`line-${index}-desc`] ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
                        value={item.description}
                        onChange={(e) => handleUpdateLine(index, { description: e.target.value })}
                      />
                      {formErrors[`line-${index}-desc`] && (
                        <span className="text-[9px] text-ledger-red mt-0.5 block">{formErrors[`line-${index}-desc`]}</span>
                      )}
                    </div>

                    {/* Ordering and Delete buttons */}
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        className="p-1 border border-ledger-line hover:bg-ledger-paper text-ledger-ink/60 hover:text-ledger-ink rounded disabled:opacity-30 disabled:hover:bg-transparent"
                        title="Move Up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveDown(index)}
                        disabled={index === lineItems.length - 1}
                        className="p-1 border border-ledger-line hover:bg-ledger-paper text-ledger-ink/60 hover:text-ledger-ink rounded disabled:opacity-30 disabled:hover:bg-transparent"
                        title="Move Down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(index)}
                        className="p-1 border border-ledger-red/35 hover:bg-ledger-red/10 text-ledger-red rounded"
                        title="Remove Line"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Second row: Qty, Unit Price, Taxable, Line Discount */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                    {/* Qty */}
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-ledger-ink/50 mb-0.5">Qty</label>
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        className={`w-full p-2 border ${formErrors[`line-${index}-qty`] ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded font-mono`}
                        value={item.quantity}
                        onChange={(e) => handleUpdateLine(index, { quantity: e.target.value })}
                      />
                    </div>

                    {/* Unit Price */}
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-ledger-ink/50 mb-0.5">Unit Price</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        className={`w-full p-2 border ${formErrors[`line-${index}-price`] ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded font-mono`}
                        value={item.unitPrice}
                        onChange={(e) => handleUpdateLine(index, { unitPrice: e.target.value })}
                      />
                    </div>

                    {/* Line Discount */}
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-ledger-ink/50 mb-0.5">Line Disc %</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="0"
                        className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                        value={item.discountPercent}
                        onChange={(e) => handleUpdateLine(index, { discountPercent: e.target.value })}
                      />
                    </div>

                    {/* Taxable checkbox */}
                    <div className="flex items-center space-x-2 pt-3 h-full">
                      <input
                        type="checkbox"
                        id={`taxable-${item.id}`}
                        className="w-4 h-4 rounded border-ledger-line bg-ledger-paper text-ledger-teal focus:ring-ledger-teal"
                        checked={item.taxable}
                        onChange={(e) => handleUpdateLine(index, { taxable: e.target.checked })}
                      />
                      <label htmlFor={`taxable-${item.id}`} className="text-[10px] font-bold text-ledger-ink/60 uppercase">
                        Taxable
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Adjustments Section: Tax rate, Invoice Discount, Shipping */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-ledger-line/50 pt-4 text-xs">
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Invoice Tax Rate %
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                value={taxRateInput}
                onChange={(e) => setTaxRateInput(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Invoice Discount %
              </label>
              <input
                type="number"
                min="0"
                max="100"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                value={discountPercentInput}
                onChange={(e) => setDiscountPercentInput(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Shipping & Handling fee
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                value={shippingFeeInput}
                onChange={(e) => setShippingFeeInput(e.target.value)}
              />
            </div>
          </div>

          {/* Terms & Notes Section */}
          <div className="border-t border-ledger-line/50 pt-4 space-y-4 text-xs">
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Notes & Terms (shown on invoice)
              </label>
              <textarea
                rows={2}
                placeholder="Special notes or default terms..."
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Terms of Payment (e.g. Net 30, Due on Receipt)
              </label>
              <input
                type="text"
                placeholder="e.g. Net 30 days"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Bank Remittance Details / Instructions
              </label>
              <textarea
                rows={3}
                placeholder="Bank Name, Routing Number, Account Number..."
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-6 border-t border-ledger-line flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/invoices')}
              className="px-4 py-2 border border-ledger-line rounded text-ledger-ink/75 hover:bg-ledger-paper/60 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSaveInvoice('draft')}
              className="px-4 py-2 border border-ledger-teal text-ledger-teal hover:bg-ledger-teal/10 rounded font-serif font-semibold text-xs flex items-center space-x-1"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Save as Draft</span>
            </button>
            <button
              type="button"
              onClick={() => handleSaveInvoice('sent')}
              className="px-4 py-2 bg-ledger-teal text-ledger-paper hover:bg-ledger-teal/90 rounded font-serif font-bold text-xs flex items-center space-x-1"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save & Mark Sent</span>
            </button>
          </div>
        </div>

        {/* STICKY TOTALS PANEL - 4 Columns */}
        <div className="lg:col-span-4 bg-ledger-paper border border-ledger-line p-5 rounded space-y-4 sticky top-6">
          <div className="flex items-center space-x-2 border-b border-ledger-line pb-2">
            <Calculator className="w-4 h-4 text-ledger-brass" />
            <h3 className="font-serif text-sm font-bold text-ledger-ink">Ruled Balance Sheet</h3>
          </div>

          <div className="space-y-2.5 font-mono text-xs">
            <div className="flex justify-between items-center py-1 ledger-single-border">
              <span className="font-sans text-ledger-ink/65">Subtotal Sum</span>
              <span>{formatDecimal(liveTotals.subtotal)}</span>
            </div>

            {liveTotals.lineDiscountTotal > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Line Discounts</span>
                <span className="text-ledger-brass">-{formatDecimal(liveTotals.lineDiscountTotal)}</span>
              </div>
            )}

            {liveTotals.invoiceDiscountAmount > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Invoice Discount ({discountPercentInput || 0}%)</span>
                <span className="text-ledger-brass">-{formatDecimal(liveTotals.invoiceDiscountAmount)}</span>
              </div>
            )}

            <div className="flex justify-between items-center py-1 ledger-single-border">
              <span className="font-sans text-ledger-ink/65">Taxable Base</span>
              <span>{formatDecimal(liveTotals.taxableAmount)}</span>
            </div>

            {liveTotals.taxAmount > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Tax Amount ({taxRateInput || 0}%)</span>
                <span>{formatDecimal(liveTotals.taxAmount)}</span>
              </div>
            )}

            {parseFloat(shippingFeeInput) > 0 && (
              <div className="flex justify-between items-center py-1 ledger-single-border">
                <span className="font-sans text-ledger-ink/65">Shipping Fee</span>
                <span>{parseFloat(shippingFeeInput || '0').toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between items-center py-2 ledger-double-border text-ledger-brass font-bold text-sm">
              <span className="font-serif">Grand Total</span>
              <span>{formatDecimal(liveTotals.total)}</span>
            </div>
          </div>

          <div className="bg-ledger-paper/60 p-3 border border-dashed border-ledger-line text-[10px] text-ledger-ink/60 rounded font-sans leading-relaxed">
            All arithmetic is rounded using Banker&apos;s Rounding (to even cents) at final clearance to prevent precision drift.
          </div>
        </div>
      </div>

      {/* QUICK ADD CUSTOMER DIALOG MODAL */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 bg-ledger-spine/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-ledger-paper border border-ledger-line rounded shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-ledger-line flex justify-between items-center bg-ledger-paper">
              <h4 className="font-serif text-sm font-bold text-ledger-ink">Quick-Add Client Registry</h4>
              <button
                type="button"
                onClick={() => setIsQuickAddOpen(false)}
                className="text-ledger-ink/40 hover:text-ledger-ink text-xs font-sans"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleQuickAddClient} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-0.5">
                  Client Name *
                </label>
                <input
                  type="text"
                  className={`w-full p-2 border ${quickAddErrors.name ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
                  value={quickAddName}
                  onChange={(e) => setQuickAddName(e.target.value)}
                />
                {quickAddErrors.name && (
                  <span className="text-[10px] text-ledger-red mt-0.5 block">{quickAddErrors.name}</span>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-0.5">
                  Company Name
                </label>
                <input
                  type="text"
                  className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                  value={quickAddCompany}
                  onChange={(e) => setQuickAddCompany(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-0.5">
                  Email Address
                </label>
                <input
                  type="email"
                  className={`w-full p-2 border ${quickAddErrors.email ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
                  value={quickAddEmail}
                  onChange={(e) => setQuickAddEmail(e.target.value)}
                />
                {quickAddErrors.email && (
                  <span className="text-[10px] text-ledger-red mt-0.5 block">{quickAddErrors.email}</span>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-0.5">
                  Billing Address *
                </label>
                <textarea
                  rows={2}
                  className={`w-full p-2 border ${quickAddErrors.billing ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
                  value={quickAddBilling}
                  onChange={(e) => setQuickAddBilling(e.target.value)}
                />
                {quickAddErrors.billing && (
                  <span className="text-[10px] text-ledger-red mt-0.5 block">{quickAddErrors.billing}</span>
                )}
              </div>

              <div className="pt-3 border-t border-ledger-line flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="px-3 py-1.5 border border-ledger-line rounded text-ledger-ink/75 hover:bg-ledger-paper/60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-ledger-teal text-ledger-paper rounded font-serif font-bold"
                >
                  Add and Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

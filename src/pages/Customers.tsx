import { useState, useMemo, useEffect } from 'react';
import type { FormEvent } from 'react';

import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { Customer } from '../store/useAppStore';
import { calculateInvoiceTotals } from '../utils/calculateInvoiceTotals';
import { Search, Plus, Mail, Phone, MapPin, Building, Trash2, Edit, FileText } from 'lucide-react';
import { toast } from '../store/useToastStore';

const formatCurrency = (cents: number, currency: string = 'USD') => {
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : `${currency} `;
  return `${symbol}${(cents / 100).toFixed(2)}`;
};

export const Customers = () => {
  const { customers, invoices, addCustomer, updateCustomer, deleteCustomer } = useAppStore();
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    billingAddress: '',
    shippingAddress: '',
    taxId: '',
    notes: ''
  });

  // Filtered customer list
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const q = searchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [customers, searchQuery]);

  // Select first customer by default if available and none selected
  useEffect(() => {
    if (!selectedCustomerId && filteredCustomers.length > 0) {
      setSelectedCustomerId(filteredCustomers[0].id);
    }
  }, [filteredCustomers, selectedCustomerId]);

  const selectedCustomer = useMemo(() => {
    return customers.find((c) => c.id === selectedCustomerId) || null;
  }, [customers, selectedCustomerId]);

  // Calculations for selected customer's billing history
  const customerStats = useMemo(() => {
    if (!selectedCustomerId) return { invoiced: 0, paid: 0, outstanding: 0, list: [] };
    
    let invoiced = 0;
    let paid = 0;
    let outstanding = 0;

    const list = invoices
      .filter((inv) => inv.customerId === selectedCustomerId)
      .map((inv) => {
        const totals = calculateInvoiceTotals(inv);
        invoiced += totals.total;
        
        if (inv.status === 'paid') {
          paid += totals.total;
        } else if (inv.status === 'sent' || inv.status === 'overdue') {
          outstanding += totals.amountDue;
        }

        return {
          ...inv,
          total: totals.total
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      invoiced,
      paid,
      outstanding,
      list
    };
  }, [invoices, selectedCustomerId]);

  // Form Validation
  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) errors.name = 'Name is required';
    if (!formData.billingAddress.trim()) errors.billingAddress = 'Billing address is required';
    
    if (formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        errors.email = 'Please provide a valid email';
      }
    } else {
      errors.email = 'Email is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenCreate = () => {
    setFormData({
      name: '',
      company: '',
      email: '',
      phone: '',
      billingAddress: '',
      shippingAddress: '',
      taxId: '',
      notes: ''
    });
    setFormErrors({});
    setModalMode('create');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: Customer) => {
    setFormData({
      name: c.name,
      company: c.company || '',
      email: c.email,
      phone: c.phone || '',
      billingAddress: c.billingAddress,
      shippingAddress: c.shippingAddress || '',
      taxId: c.taxId || '',
      notes: c.notes || ''
    });
    setFormErrors({});
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (modalMode === 'create') {
      const created = addCustomer(formData);
      setSelectedCustomerId(created.id);
      toast.success('Customer added to directory');
    } else if (modalMode === 'edit' && selectedCustomerId) {
      updateCustomer(selectedCustomerId, formData);
      toast.success('Customer profile updated');
    }

    setIsModalOpen(false);
  };

  const handleDelete = () => {
    if (!selectedCustomerId || !selectedCustomer) return;

    // Check if customer has invoices
    const hasInvoices = invoices.some((inv) => inv.customerId === selectedCustomerId);

    if (hasInvoices) {
      const confirmDelete = window.confirm(
        `Warning: ${selectedCustomer.name} has existing invoices. Deleting this customer will remove them from the directory, but their invoices will be preserved with a historical snapshot of their details. Do you wish to proceed?`
      );
      if (!confirmDelete) return;
    } else {
      const confirmDelete = window.confirm(
        `Are you sure you want to delete ${selectedCustomer.name} from the directory?`
      );
      if (!confirmDelete) return;
    }

    deleteCustomer(selectedCustomerId);
    toast.success('Customer deleted from directory');
    setSelectedCustomerId(null);
  };

  return (
    <div className="flex h-[calc(100vh-2px)] overflow-hidden w-full animate-fade-in">
      {/* LEFT COLUMN: Search & Directory List */}
      <div className="w-80 border-r border-ledger-line flex flex-col bg-ledger-paper/60">
        <div className="p-4 border-b border-ledger-line flex flex-col space-y-3 bg-ledger-paper">
          <h2 className="font-serif text-xl font-bold text-ledger-ink">Customer Directory</h2>
          
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-ledger-ink/40" />
            <input
              type="text"
              placeholder="Search by name, company..."
              className="w-full text-xs pl-9 pr-4 py-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded focus:ring-1 focus:ring-ledger-teal focus:border-ledger-teal"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <button
            onClick={handleOpenCreate}
            className="w-full py-2 bg-ledger-teal text-ledger-paper text-xs font-serif font-bold rounded flex items-center justify-center space-x-1.5 hover:bg-ledger-teal/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer Entry</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-ledger-line/40">
          {filteredCustomers.length === 0 ? (
            <div className="text-center py-12 px-4 text-ledger-ink/50 text-xs italic font-serif">
              No entries found in the ledger.
            </div>
          ) : (
            filteredCustomers.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCustomerId(c.id)}
                className={`w-full text-left p-4 transition-colors ${
                  selectedCustomerId === c.id
                    ? 'bg-ledger-paper font-semibold border-l-4 border-l-ledger-brass'
                    : 'hover:bg-ledger-paper/30'
                }`}
              >
                <div className="font-serif text-sm text-ledger-ink truncate">{c.name}</div>
                {c.company && (
                  <div className="text-[10px] text-ledger-ink/60 font-sans flex items-center mt-1">
                    <Building className="w-3 h-3 mr-1 flex-shrink-0" />
                    <span className="truncate">{c.company}</span>
                  </div>
                )}
                <div className="text-[10px] text-ledger-ink/65 font-sans mt-0.5 truncate">{c.email}</div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Detail Summary */}
      <div className="flex-1 overflow-y-auto bg-ledger-paper p-8 flex flex-col justify-between">
        {selectedCustomer ? (
          <div className="space-y-8 max-w-3xl">
            {/* Customer Details Header */}
            <div className="flex flex-col md:flex-row justify-between items-start border-b border-ledger-line pb-6">
              <div>
                <span className="text-[9px] uppercase tracking-widest text-ledger-ink/50 font-mono">
                  Registry Code: {selectedCustomer.id}
                </span>
                <h3 className="font-serif text-2xl font-bold text-ledger-ink mt-1">
                  {selectedCustomer.name}
                </h3>
                {selectedCustomer.company && (
                  <p className="text-xs text-ledger-brass font-sans mt-0.5 flex items-center font-semibold">
                    <Building className="w-3.5 h-3.5 mr-1" />
                    {selectedCustomer.company}
                  </p>
                )}
              </div>

              <div className="mt-4 md:mt-0 flex items-center space-x-2">
                <button
                  onClick={() => handleOpenEdit(selectedCustomer)}
                  className="px-3 py-1.5 border border-ledger-line text-ledger-ink/70 hover:text-ledger-ink hover:bg-ledger-paper/80 rounded text-xs flex items-center space-x-1 transition-colors"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
                <button
                  onClick={handleDelete}
                  className="px-3 py-1.5 border border-ledger-red/30 text-ledger-red hover:bg-ledger-red/10 rounded text-xs flex items-center space-x-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Entry</span>
                </button>
              </div>
            </div>

            {/* Metrics cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-ledger-line/70 p-4 bg-ledger-paper rounded flex flex-col justify-between">
                <span className="text-[10px] text-ledger-ink/50 uppercase tracking-wider font-semibold">Total Invoiced</span>
                <span className="font-mono text-base font-bold text-ledger-ink mt-2">
                  {formatCurrency(customerStats.invoiced)}
                </span>
              </div>
              <div className="border border-ledger-line/70 p-4 bg-ledger-paper rounded flex flex-col justify-between">
                <span className="text-[10px] text-ledger-ink/50 uppercase tracking-wider font-semibold">Total Cleared</span>
                <span className="font-mono text-base font-bold text-ledger-brass mt-2">
                  {formatCurrency(customerStats.paid)}
                </span>
              </div>
              <div className="border border-ledger-line/70 p-4 bg-ledger-paper rounded flex flex-col justify-between">
                <span className="text-[10px] text-ledger-ink/50 uppercase tracking-wider font-semibold">Outstanding Due</span>
                <span className="font-mono text-base font-bold text-ledger-red mt-2">
                  {formatCurrency(customerStats.outstanding)}
                </span>
              </div>
            </div>

            {/* Contact Information & Notes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-b border-ledger-line pb-6">
              <div className="space-y-4">
                <h4 className="font-serif text-sm font-bold text-ledger-ink border-b border-ledger-line pb-1.5">
                  Contact Information
                </h4>
                
                <div className="space-y-2 text-xs text-ledger-ink/80">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-ledger-ink/40 flex-shrink-0" />
                    <span className="select-all">{selectedCustomer.email || 'No email provided'}</span>
                  </div>
                  {selectedCustomer.phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-ledger-ink/40 flex-shrink-0" />
                      <span className="select-all">{selectedCustomer.phone}</span>
                    </div>
                  )}
                  {selectedCustomer.taxId && (
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-ledger-ink/40 flex-shrink-0" />
                      <span>Tax ID: <span className="font-mono">{selectedCustomer.taxId}</span></span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-serif text-sm font-bold text-ledger-ink border-b border-ledger-line pb-1.5">
                  Address Details
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-ledger-ink/80">
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-ledger-ink/50 block mb-1">Billing Address</span>
                    <div className="flex items-start space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-ledger-ink/40 flex-shrink-0 mt-0.5" />
                      <p className="whitespace-pre-line leading-relaxed">{selectedCustomer.billingAddress}</p>
                    </div>
                  </div>

                  {selectedCustomer.shippingAddress && (
                    <div>
                      <span className="text-[9px] uppercase tracking-wider text-ledger-ink/50 block mb-1">Shipping Address</span>
                      <div className="flex items-start space-x-1.5">
                        <MapPin className="w-3.5 h-3.5 text-ledger-ink/40 flex-shrink-0 mt-0.5" />
                        <p className="whitespace-pre-line leading-relaxed">{selectedCustomer.shippingAddress}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Notes Section */}
            {selectedCustomer.notes && (
              <div className="bg-ledger-paper border border-ledger-line/75 p-4 rounded text-xs leading-relaxed">
                <h4 className="font-serif font-bold text-ledger-ink mb-1.5 uppercase tracking-wide text-[9px] text-ledger-ink/50">
                  Internal Ledger Notes
                </h4>
                <p className="italic text-ledger-ink/85">{selectedCustomer.notes}</p>
              </div>
            )}

            {/* Invoices History Table */}
            <div className="space-y-3">
              <h4 className="font-serif text-sm font-bold text-ledger-ink border-b border-ledger-line pb-1.5">
                Invoice Log
              </h4>

              {customerStats.list.length === 0 ? (
                <p className="text-xs text-ledger-ink/50 italic py-4">
                  No invoices are registered for this customer.
                </p>
              ) : (
                <div className="border border-ledger-line rounded overflow-hidden">
                  <table className="w-full text-xs text-left border-collapse bg-ledger-paper">
                    <thead>
                      <tr className="bg-ledger-paper border-b border-ledger-line font-serif font-bold text-ledger-ink">
                        <th className="p-3">Inv Number</th>
                        <th className="p-3">Issue Date</th>
                        <th className="p-3">Due Date</th>
                        <th className="p-3 text-right">Total</th>
                        <th className="p-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ledger-line/40">
                      {customerStats.list.map((inv) => {
                        const totals = calculateInvoiceTotals(inv);
                        return (
                          <tr key={inv.id} className="hover:bg-ledger-paper/40 font-mono">
                            <td className="p-3 font-semibold text-ledger-teal">
                              <Link to={`/invoices/${inv.id}`} className="hover:underline">
                                {inv.invoiceNumber}
                              </Link>
                            </td>
                            <td className="p-3 text-ledger-ink/85">{inv.issueDate}</td>
                            <td className="p-3 text-ledger-ink/85">{inv.dueDate}</td>
                            <td className="p-3 text-right font-bold text-ledger-ink">
                              {formatCurrency(totals.total, inv.currency)}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`text-[8px] font-sans px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                                inv.status === 'paid' ? 'bg-ledger-brass/10 border-ledger-brass/35 text-ledger-brass' :
                                inv.status === 'overdue' ? 'bg-ledger-red/10 border-ledger-red/35 text-ledger-red' :
                                inv.status === 'sent' ? 'bg-ledger-teal/10 border-ledger-teal/35 text-ledger-teal' :
                                'bg-ledger-ink/5 border-ledger-line text-ledger-ink/50'
                              }`}>
                                {inv.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <Building className="w-12 h-12 text-ledger-line mb-3" />
            <h3 className="font-serif text-lg font-bold text-ledger-ink">No Entry Selected</h3>
            <p className="text-xs text-ledger-ink/50 max-w-sm mt-1 leading-relaxed">
              Select an entry from the ledger index on the left, or create a new profile.
            </p>
          </div>
        )}
      </div>

      {/* CREATE / EDIT DIALOG MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-ledger-spine/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-ledger-paper border border-ledger-line rounded shadow-lg max-w-lg w-full max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-ledger-line flex justify-between items-center bg-ledger-paper">
              <h3 className="font-serif text-lg font-bold text-ledger-ink">
                {modalMode === 'create' ? 'Record New Customer Profile' : 'Edit Customer Profile'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-ledger-ink/40 hover:text-ledger-ink text-sm font-sans"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Row 1: Name & Company */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    className={`w-full p-2 border ${formErrors.name ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  {formErrors.name && (
                    <span className="text-[10px] text-ledger-red mt-0.5 block">{formErrors.name}</span>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                    Company Name
                  </label>
                  <input
                    type="text"
                    className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  />
                </div>
              </div>

              {/* Row 2: Email & Phone */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    className={`w-full p-2 border ${formErrors.email ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                  {formErrors.email && (
                    <span className="text-[10px] text-ledger-red mt-0.5 block">{formErrors.email}</span>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              {/* Row 3: Tax ID */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                  Tax Registration ID (VAT/GST/EIN)
                </label>
                <input
                  type="text"
                  placeholder="e.g. US-1234567"
                  className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                  value={formData.taxId}
                  onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                />
              </div>

              {/* Row 4: Billing Address */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                  Billing Address *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Street details, State, Country, Zip Code"
                  className={`w-full p-2 border ${formErrors.billingAddress ? 'border-ledger-red' : 'border-ledger-line'} bg-ledger-paper text-ledger-ink rounded`}
                  value={formData.billingAddress}
                  onChange={(e) => setFormData({ ...formData, billingAddress: e.target.value })}
                />
                {formErrors.billingAddress && (
                  <span className="text-[10px] text-ledger-red mt-0.5 block">{formErrors.billingAddress}</span>
                )}
              </div>

              {/* Row 5: Shipping Address */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                  Shipping Address (Leave blank if same as billing)
                </label>
                <textarea
                  rows={2}
                  className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                  value={formData.shippingAddress}
                  onChange={(e) => setFormData({ ...formData, shippingAddress: e.target.value })}
                />
              </div>

              {/* Row 6: Notes */}
              <div>
                <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                  Internal Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Special payment instructions, preferences, context..."
                  className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              <div className="pt-4 border-t border-ledger-line flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-ledger-line rounded text-ledger-ink/80 hover:bg-ledger-paper/60"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-ledger-teal text-ledger-paper rounded font-serif font-bold"
                >
                  Save Entry Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

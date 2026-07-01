import { useState, useMemo } from 'react';

import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { Invoice } from '../store/useAppStore';
import { calculateInvoiceTotals } from '../utils/calculateInvoiceTotals';
import { Search, Plus, Eye, Copy, Trash2, FileSpreadsheet } from 'lucide-react';
import { toast } from '../store/useToastStore';

const formatCurrency = (cents: number, currency: string = 'USD') => {
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : `${currency} `;
  return `${symbol}${(cents / 100).toFixed(2)}`;
};

export const InvoiceList = () => {
  const { invoices, customers, duplicateInvoice, deleteInvoice } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const isOverdue = (invoice: Invoice) => {
    if (invoice.status !== 'sent') return false;
    const due = new Date(invoice.dueDate);
    const today = new Date();
    due.setHours(0,0,0,0);
    today.setHours(0,0,0,0);
    return due < today;
  };

  // Filtered and sorted invoices list
  const filteredInvoices = useMemo(() => {
    return invoices
      .map((inv) => {
        // Auto overdue flag in UI
        const overdue = isOverdue(inv);
        return {
          ...inv,
          computedStatus: overdue ? 'overdue' as const : inv.status
        };
      })
      .filter((inv) => {
        const custName = inv.customerSnapshot?.name || customers.find(c => c.id === inv.customerId)?.name || '';
        const matchesSearch =
          inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          custName.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesStatus =
          statusFilter === 'all' ||
          inv.computedStatus === statusFilter;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [invoices, customers, searchQuery, statusFilter]);

  const handleDuplicate = (id: string, num: string) => {
    duplicateInvoice(id);
    toast.success(`Invoice ${num} duplicated successfully`);
  };

  const handleDelete = (id: string, num: string) => {
    const confirmDelete = window.confirm(`Are you sure you want to delete invoice ${num}? This action is irreversible.`);
    if (confirmDelete) {
      deleteInvoice(id);
      toast.success(`Invoice ${num} deleted`);
    }
  };

  return (
    <div className="p-8 max-w-5xl w-full mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-ledger-line pb-6">
        <div>
          <h2 className="font-serif text-3xl font-bold tracking-tight text-ledger-ink">Invoice Ledger</h2>
          <p className="text-xs text-ledger-ink/60 mt-1 font-sans">
            Directory of claims, draft bills, and clearing receipts.
          </p>
        </div>

        <Link
          to="/invoices/new"
          className="mt-4 md:mt-0 py-2.5 px-4 bg-ledger-teal text-ledger-paper font-serif font-bold text-sm rounded flex items-center space-x-2 hover:bg-ledger-teal/90 transition-colors"
        >
          <Plus className="w-4.5 h-4.5" />
          <span>Write New Invoice</span>
        </Link>
      </div>

      {/* Filter panel */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center bg-ledger-paper p-4 border border-ledger-line rounded">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-ledger-ink/40" />
          <input
            type="text"
            placeholder="Search by invoice number or customer name..."
            className="w-full text-xs pl-9 pr-4 py-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center space-x-2">
          <span className="text-[10px] uppercase font-bold text-ledger-ink/50 font-sans">Filter by status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-ledger-line bg-ledger-paper text-ledger-ink px-3 py-1.5 rounded"
          >
            <option value="all">All Invoices</option>
            <option value="draft">Drafts</option>
            <option value="sent">Sent</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="void">Void</option>
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      {filteredInvoices.length === 0 ? (
        <div className="bg-ledger-paper border border-ledger-line p-12 text-center rounded flex flex-col items-center justify-center">
          <FileSpreadsheet className="w-12 h-12 text-ledger-line mb-3" />
          <h3 className="font-serif text-lg font-bold text-ledger-ink">No Invoices Found</h3>
          <p className="text-xs text-ledger-ink/50 max-w-sm mt-1 leading-relaxed">
            Record a new invoice or adjust your search filter settings to view logs.
          </p>
        </div>
      ) : (
        <div className="bg-ledger-paper border border-ledger-line rounded overflow-hidden">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-ledger-paper border-b border-ledger-line font-serif font-bold text-ledger-ink">
                <th className="p-4">Inv Number</th>
                <th className="p-4">Customer Name</th>
                <th className="p-4">Issue Date</th>
                <th className="p-4">Due Date</th>
                <th className="p-4 text-right">Total Amount</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-center no-print">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ledger-line/45">
              {filteredInvoices.map((inv) => {
                const totals = calculateInvoiceTotals(inv);
                const custName = inv.customerSnapshot?.name || customers.find(c => c.id === inv.customerId)?.name || 'Unknown Client';
                const status = inv.computedStatus;

                return (
                  <tr key={inv.id} className="hover:bg-ledger-paper/40 font-mono">
                    <td className="p-4 font-semibold text-ledger-teal">
                      <Link to={`/invoices/${inv.id}`} className="hover:underline">
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="p-4 font-sans text-ledger-ink font-medium max-w-[200px] truncate">
                      {custName}
                    </td>
                    <td className="p-4 text-ledger-ink/75">{inv.issueDate}</td>
                    <td className="p-4 text-ledger-ink/75">{inv.dueDate}</td>
                    <td className="p-4 text-right font-bold text-ledger-ink">
                      {formatCurrency(totals.total, inv.currency)}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`text-[8px] font-sans px-2 py-0.5 rounded border uppercase tracking-wider font-semibold ${
                        status === 'paid' ? 'bg-ledger-brass/10 border-ledger-brass/35 text-ledger-brass' :
                        status === 'overdue' ? 'bg-ledger-red/10 border-ledger-red/35 text-ledger-red' :
                        status === 'sent' ? 'bg-ledger-teal/10 border-ledger-teal/35 text-ledger-teal' :
                        status === 'void' ? 'bg-gray-100 border-gray-300 text-gray-400' :
                        'bg-ledger-ink/5 border-ledger-line text-ledger-ink/50'
                      }`}>
                        {status}
                      </span>
                    </td>
                    <td className="p-4 text-center space-x-3 no-print font-sans">
                      <Link
                        to={`/invoices/${inv.id}`}
                        className="text-ledger-teal hover:text-ledger-teal/80 inline-flex items-center"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDuplicate(inv.id, inv.invoiceNumber)}
                        className="text-ledger-brass hover:text-ledger-brass/80 inline-flex items-center"
                        title="Duplicate invoice"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(inv.id, inv.invoiceNumber)}
                        className="text-ledger-red hover:text-ledger-red/80 inline-flex items-center"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

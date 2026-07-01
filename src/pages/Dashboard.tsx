import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { Invoice } from '../store/useAppStore';
import { calculateInvoiceTotals } from '../utils/calculateInvoiceTotals';
import { format, subMonths, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';
import { Landmark, AlertCircle, FileText, CheckCircle2, TrendingUp, ArrowUpRight, FolderOpen } from 'lucide-react';

// Format currency helper
const formatCurrency = (cents: number, currency: string = 'USD') => {
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : `${currency} `;
  return `${symbol}${(cents / 100).toFixed(2)}`;
};

export const Dashboard = () => {
  const { invoices, customers, loadDemoData } = useAppStore();

  const isOverdue = (invoice: Invoice) => {
    if (invoice.status !== 'sent') return false;
    const due = new Date(invoice.dueDate);
    const today = new Date();
    // Strip hours
    due.setHours(0,0,0,0);
    today.setHours(0,0,0,0);
    return due < today;
  };

  // 1. Calculations for metrics
  const metrics = useMemo(() => {
    let totalOutstanding = 0;
    let totalOverdue = 0;
    let totalPaidThisMonth = 0;
    let draftCount = 0;

    const today = new Date();
    const startOfCurrentMonth = startOfMonth(today);
    const endOfCurrentMonth = endOfMonth(today);

    invoices.forEach((inv) => {
      const totals = calculateInvoiceTotals(inv);
      
      // Drafts
      if (inv.status === 'draft') {
        draftCount++;
      }

      // Outstanding (sent or overdue)
      if (inv.status === 'sent' || isOverdue(inv)) {
        totalOutstanding += totals.amountDue;
      }

      // Overdue
      if (isOverdue(inv) || inv.status === 'overdue') {
        totalOverdue += totals.amountDue;
      }

      // Paid this month
      if (inv.status === 'paid' && inv.paidAt) {
        const paidDate = parseISO(inv.paidAt);
        if (isWithinInterval(paidDate, { start: startOfCurrentMonth, end: endOfCurrentMonth })) {
          totalPaidThisMonth += totals.total;
        }
      }
    });

    return {
      totalOutstanding,
      totalOverdue,
      totalPaidThisMonth,
      draftCount
    };
  }, [invoices]);

  // 2. Recent Invoices (limit to 5)
  const recentInvoices = useMemo(() => {
    return [...invoices]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [invoices]);

  // 3. Last 6 Months Revenue data
  const revenueChartData = useMemo(() => {
    const today = new Date();
    const months = Array.from({ length: 6 }).map((_, i) => {
      const date = subMonths(today, i);
      return {
        key: format(date, 'yyyy-MM'),
        label: format(date, 'MMM yy'),
        start: startOfMonth(date),
        end: endOfMonth(date),
        revenue: 0
      };
    }).reverse();

    invoices.forEach((inv) => {
      if (inv.status === 'paid' && inv.paidAt) {
        const paidDate = parseISO(inv.paidAt);
        const totals = calculateInvoiceTotals(inv);
        
        months.forEach((m) => {
          if (isWithinInterval(paidDate, { start: m.start, end: m.end })) {
            m.revenue += totals.total;
          }
        });
      }
    });

    const maxRevenue = Math.max(...months.map(m => m.revenue), 1); // avoid division by 0

    return months.map(m => ({
      ...m,
      heightPercent: Math.round((m.revenue / maxRevenue) * 100)
    }));
  }, [invoices]);

  return (
    <div className="p-8 max-w-5xl w-full mx-auto space-y-8 animate-fade-in">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-ledger-line pb-6">
        <div>
          <h2 className="font-serif text-3xl font-bold tracking-tight text-ledger-ink">
            Accounts Ledger
          </h2>
          <p className="text-xs text-ledger-ink/60 mt-1 font-sans">
            Overview of outstanding claims and revenue receipts.
          </p>
        </div>
        
        {invoices.length === 0 && (
          <button
            onClick={loadDemoData}
            className="mt-4 md:mt-0 inline-flex items-center px-4 py-2 border-2 border-ledger-brass text-ledger-brass hover:bg-ledger-brass hover:text-ledger-paper transition-all rounded font-serif text-sm font-semibold"
          >
            <FolderOpen className="w-4 h-4 mr-2" />
            Load Sample Demo Data
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-ledger-paper border border-ledger-line p-5 rounded relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-ledger-ink/60 mb-3">
              <span className="text-[10px] tracking-wider uppercase font-semibold">Total Outstanding</span>
              <Landmark className="w-4 h-4 text-ledger-teal" />
            </div>
            <p className="font-mono text-xl font-bold text-ledger-ink leading-tight">
              {formatCurrency(metrics.totalOutstanding)}
            </p>
          </div>
          <div className="border-t border-ledger-line/50 mt-4 pt-2">
            <span className="text-[10px] text-ledger-teal font-medium">Collectible balances</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-ledger-paper border border-ledger-line p-5 rounded relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-ledger-ink/60 mb-3">
              <span className="text-[10px] tracking-wider uppercase font-semibold">Total Overdue</span>
              <AlertCircle className="w-4 h-4 text-ledger-red" />
            </div>
            <p className="font-mono text-xl font-bold text-ledger-red leading-tight">
              {formatCurrency(metrics.totalOverdue)}
            </p>
          </div>
          <div className="border-t border-ledger-line/50 mt-4 pt-2">
            <span className="text-[10px] text-ledger-red font-medium">Action required</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-ledger-paper border border-ledger-line p-5 rounded relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-ledger-ink/60 mb-3">
              <span className="text-[10px] tracking-wider uppercase font-semibold">Paid This Month</span>
              <CheckCircle2 className="w-4 h-4 text-ledger-brass" />
            </div>
            <p className="font-mono text-xl font-bold text-ledger-brass leading-tight">
              {formatCurrency(metrics.totalPaidThisMonth)}
            </p>
          </div>
          <div className="border-t border-ledger-line/50 mt-4 pt-2">
            <span className="text-[10px] text-ledger-brass font-medium">Revenues cleared</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-ledger-paper border border-ledger-line p-5 rounded relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center text-ledger-ink/60 mb-3">
              <span className="text-[10px] tracking-wider uppercase font-semibold">Draft Invoices</span>
              <FileText className="w-4 h-4 text-ledger-ink/50" />
            </div>
            <p className="font-mono text-xl font-bold text-ledger-ink leading-tight">
              {metrics.draftCount}
            </p>
          </div>
          <div className="border-t border-ledger-line/50 mt-4 pt-2">
            <span className="text-[10px] text-ledger-ink/60 font-medium">Pending issue</span>
          </div>
        </div>
      </div>

      {/* Revenue Graph & Invoice List grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Revenue graph - 6 months */}
        <div className="bg-ledger-paper border border-ledger-line p-6 rounded lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 border-b border-ledger-line pb-3 mb-6">
              <TrendingUp className="w-4 h-4 text-ledger-brass" />
              <h3 className="font-serif text-lg font-bold text-ledger-ink">Revenue Clearance</h3>
              <span className="text-[10px] text-ledger-ink/40 uppercase tracking-widest">(Last 6 Months)</span>
            </div>

            {/* Custom SVG/HTML Chart */}
            <div className="h-48 flex items-end justify-between px-4 pb-2 border-b border-ledger-line relative">
              {revenueChartData.map((d) => (
                <div key={d.key} className="flex flex-col items-center group w-1/6">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-2 bg-ledger-spine text-ledger-paper text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none font-mono">
                    {formatCurrency(d.revenue)}
                  </div>
                  {/* Bar */}
                  <div 
                    className="w-8 bg-ledger-brass/80 hover:bg-ledger-brass transition-all duration-300 rounded-t"
                    style={{ height: `${Math.max(d.heightPercent, 3)}%` }}
                  />
                  {/* Label */}
                  <span className="text-[9px] text-ledger-ink/60 mt-2 font-mono uppercase tracking-wider">
                    {d.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[9px] text-ledger-ink/40 font-mono mt-2 px-4">
              <span>Past performance</span>
              <span>Clearing value in USD</span>
            </div>
          </div>
        </div>

        {/* Recent Invoices Ledger */}
        <div className="bg-ledger-paper border border-ledger-line p-6 rounded lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-ledger-line pb-3 mb-4">
              <h3 className="font-serif text-lg font-bold text-ledger-ink">Recent Registry</h3>
              <Link to="/invoices" className="text-[10px] text-ledger-teal hover:underline flex items-center font-semibold">
                View Ledger <ArrowUpRight className="w-3.5 h-3.5 ml-0.5" />
              </Link>
            </div>

            {recentInvoices.length === 0 ? (
              <div className="text-center py-8 text-ledger-ink/45 text-xs font-serif italic">
                No invoices found. Load sample data or create a new invoice in the Invoices tab.
              </div>
            ) : (
              <div className="space-y-3">
                {recentInvoices.map((inv) => {
                  const totals = calculateInvoiceTotals(inv);
                  const cust = inv.customerSnapshot || customers.find(c => c.id === inv.customerId);
                  const isOver = isOverdue(inv);

                  return (
                    <div key={inv.id} className="flex justify-between items-center py-2 border-b border-ledger-line/40 last:border-b-0">
                      <div>
                        <div className="flex items-center space-x-2">
                          <Link to={`/invoices/${inv.id}`} className="font-mono text-xs font-semibold text-ledger-ink hover:text-ledger-teal hover:underline">
                            {inv.invoiceNumber}
                          </Link>
                          <span className={`text-[8px] font-sans px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                            inv.status === 'paid' ? 'bg-ledger-brass/10 border-ledger-brass/35 text-ledger-brass' :
                            isOver || inv.status === 'overdue' ? 'bg-ledger-red/10 border-ledger-red/35 text-ledger-red' :
                            inv.status === 'sent' ? 'bg-ledger-teal/10 border-ledger-teal/35 text-ledger-teal' :
                            'bg-ledger-ink/5 border-ledger-line text-ledger-ink/50'
                          }`}>
                            {isOver ? 'overdue' : inv.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-ledger-ink/65 font-sans mt-0.5">
                          {cust?.name || 'Unknown Client'}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-ledger-ink">
                        {formatCurrency(totals.total, inv.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

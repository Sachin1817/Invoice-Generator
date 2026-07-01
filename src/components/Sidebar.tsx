
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FileSpreadsheet, Users, Settings as SettingsIcon, BookOpen } from 'lucide-react';

export const Sidebar = () => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center space-x-3 px-4 py-3 rounded transition-all duration-150 group font-sans text-sm ${
      isActive
        ? 'bg-ledger-brass text-ledger-paper font-semibold'
        : 'text-ledger-paper/70 hover:text-ledger-paper hover:bg-ledger-paper/10'
    }`;

  return (
    <aside className="w-64 bg-ledger-spine text-ledger-paper flex flex-col justify-between h-screen sticky top-0 border-r border-ledger-line/10 z-10 no-print">
      <div>
        {/* Spine Header */}
        <div className="p-6 border-b border-ledger-line/10 flex items-center space-x-3">
          <BookOpen className="w-6 h-6 text-ledger-brass" />
          <div>
            <h1 className="font-serif text-lg font-bold tracking-wide text-ledger-paper">
              Ledger Book
            </h1>
            <p className="text-[10px] text-ledger-paper/50 tracking-widest uppercase">
              Invoice Registry
            </p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1">
          <NavLink to="/" className={linkClass}>
            <LayoutDashboard className="w-4 h-4 group-hover:scale-105 transition-transform" />
            <span>Dashboard</span>
          </NavLink>
          
          <NavLink to="/invoices" className={linkClass}>
            <FileSpreadsheet className="w-4 h-4 group-hover:scale-105 transition-transform" />
            <span>Invoice Ledger</span>
          </NavLink>
          
          <NavLink to="/customers" className={linkClass}>
            <Users className="w-4 h-4 group-hover:scale-105 transition-transform" />
            <span>Customer Directory</span>
          </NavLink>
          
          <NavLink to="/settings" className={linkClass}>
            <SettingsIcon className="w-4 h-4 group-hover:scale-105 transition-transform" />
            <span>Profile & Settings</span>
          </NavLink>
        </nav>
      </div>

      {/* Spine Footer */}
      <div className="p-6 border-t border-ledger-line/10 text-center">
        <p className="text-[10px] text-ledger-paper/40 tracking-wider">
          Meticulously Kept
        </p>
        <p className="text-[9px] text-ledger-paper/30 mt-1 uppercase font-mono">
          v1.0.0 • Offline First
        </p>
      </div>
    </aside>
  );
};

import type { InvoiceStatus } from '../store/useAppStore';

interface StatusStampProps {
  status: InvoiceStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const StatusStamp = ({ status, size = 'md', className = '' }: StatusStampProps) => {
  const statusConfig = {
    draft: {
      color: 'border-ledger-ink/30 text-ledger-ink/40',
      rotation: 'rotate-[-6deg]',
      label: 'Draft Copy'
    },
    sent: {
      color: 'border-ledger-teal/70 text-ledger-teal/80',
      rotation: 'rotate-[8deg]',
      label: 'Sent Registry'
    },
    paid: {
      color: 'border-ledger-brass/80 text-ledger-brass/90',
      rotation: 'rotate-[-12deg]',
      label: 'Received Paid'
    },
    overdue: {
      color: 'border-ledger-red/80 text-ledger-red/90',
      rotation: 'rotate-[14deg]',
      label: 'Overdue Folio'
    },
    void: {
      color: 'border-ledger-ink/20 text-ledger-ink/30 line-through',
      rotation: 'rotate-[4deg]',
      label: 'Void Null'
    }
  };

  const sizeClasses = {
    sm: 'w-16 h-16 text-[8px] border-2 border-double',
    md: 'w-24 h-24 text-[10px] border-4 border-double',
    lg: 'w-32 h-32 text-xs border-4 border-double'
  };

  const current = statusConfig[status];

  return (
    <div
      className={`status-stamp rounded-full flex flex-col items-center justify-center font-bold tracking-wider transform select-none uppercase shadow-sm ${current.color} ${current.rotation} ${sizeClasses[size]} ${className}`}
      style={{
        backgroundImage: 'radial-gradient(circle, transparent 70%, rgba(218, 211, 191, 0.05) 100%)',
        boxShadow: 'inset 0 0 1px rgba(0,0,0,0.05)'
      }}
    >
      <span className="text-[7px] font-sans opacity-60 tracking-widest leading-none mb-1">Folio</span>
      <span className="font-serif font-black tracking-widest leading-none text-center block px-1 text-sm">
        {status === 'draft' ? 'DRAFT' : status === 'sent' ? 'SENT' : status === 'paid' ? 'PAID' : status === 'overdue' ? 'OVERDUE' : 'VOID'}
      </span>
      <span className="text-[6px] font-sans opacity-50 tracking-normal mt-1 leading-none">
        {current.label}
      </span>
    </div>
  );
};

import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useToastStore } from '../store/useToastStore';
import type { ToastMessage } from '../store/useToastStore';

export const ToastContainer = () => {
  const toasts = useToastStore((state) => state.toasts);

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 max-w-sm w-full no-print">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
};

const ToastItem = ({ toast }: { toast: ToastMessage }) => {
  const removeToast = useToastStore((state) => state.removeToast);

  useEffect(() => {
    const timer = setTimeout(() => {
      removeToast(toast.id);
    }, toast.duration || 3000);
    return () => clearTimeout(timer);
  }, [toast, removeToast]);

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-ledger-teal" />,
    warning: <AlertTriangle className="w-5 h-5 text-ledger-brass" />,
    error: <XCircle className="w-5 h-5 text-ledger-red" />,
    info: <Info className="w-5 h-5 text-ledger-ink" />
  };

  const bgColors = {
    success: 'bg-ledger-paper border-ledger-teal/30',
    warning: 'bg-ledger-paper border-ledger-brass/30',
    error: 'bg-ledger-paper border-ledger-red/30',
    info: 'bg-ledger-paper border-ledger-line'
  };

  return (
    <div
      role="alert"
      className={`flex items-start space-x-3 p-4 rounded border shadow-sm transition-all duration-300 transform translate-y-0 animate-fade-in-up ${bgColors[toast.type]}`}
    >
      <div className="flex-shrink-0 mt-0.5">{icons[toast.type]}</div>
      <div className="flex-1 font-sans text-xs font-medium text-ledger-ink leading-relaxed">
        {toast.message}
      </div>
      <button
        onClick={() => removeToast(toast.id)}
        className="flex-shrink-0 text-ledger-ink/40 hover:text-ledger-ink/80 transition-colors"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

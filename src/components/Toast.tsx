import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type?: ToastType;
  onClose: () => void;
  duration?: number;
}

export default function Toast({ message, type = 'success', onClose, duration = 4000 }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const icons = {
    success: <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />,
    error: <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />,
    info: <Info className="h-5 w-5 text-amber-600 shrink-0" />
  };

  const bgStyles = {
    success: 'bg-emerald-50 border-emerald-200/50 text-emerald-950',
    error: 'bg-rose-50 border-rose-200/50 text-rose-950',
    info: 'bg-amber-50 border-amber-200/50 text-amber-950'
  };

  return (
    <div 
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 border rounded-xl shadow-lg animate-fade-in backdrop-blur-md max-w-sm ${bgStyles[type]}`}
      id="global-toast-container" 
    >
      <div className="flex gap-2.5 items-center w-full">
        {icons[type]}
        <p className="text-sm font-medium pr-2 leading-relaxed">{message}</p>
        <button
          onClick={onClose}
          type="button"
          id="toast-close-btn"
          className="ml-auto text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

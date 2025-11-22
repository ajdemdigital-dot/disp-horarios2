
import React, { useEffect } from 'react';
import { IconBell, IconCheck, IconX } from './Icons';

export interface ToastProps {
  message: string;
  type?: 'INFO' | 'SUCCESS' | 'ERROR';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'INFO', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4000); // Auto close after 4 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  const getStyles = () => {
      switch(type) {
          case 'SUCCESS': return 'bg-green-600 text-white border-green-700';
          case 'ERROR': return 'bg-red-600 text-white border-red-700';
          default: return 'bg-slate-800 text-white border-slate-900';
      }
  };

  const getIcon = () => {
      switch(type) {
          case 'SUCCESS': return <IconCheck className="w-5 h-5" />;
          case 'ERROR': return <IconX className="w-5 h-5" />;
          default: return <IconBell className="w-5 h-5" />;
      }
  };

  return (
    <div className={`fixed bottom-4 right-4 z-[10000] flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border border-b-4 animate-fade-in max-w-sm ${getStyles()}`}>
        <div className="shrink-0">
            {getIcon()}
        </div>
        <p className="text-sm font-medium">{message}</p>
        <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
            <IconX className="w-4 h-4" />
        </button>
    </div>
  );
};

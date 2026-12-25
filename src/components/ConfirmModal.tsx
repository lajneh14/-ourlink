import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ConfirmModalProps {
  title: string;
  message: string;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({ title, message, isBusy = false, onConfirm, onCancel }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#FFFCF6] rounded-3xl max-w-sm w-full p-6 shadow-2xl border-4 border-[#FFA800] text-center">
        
        <div className="w-14 h-14 bg-[#5E000B] text-[#FFA800] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow">
          <AlertCircle className="w-8 h-8" />
        </div>

        <h3 className="text-lg font-black text-[#5E000B] mb-2">{title}</h3>
        <p className="text-xs text-gray-600 mb-6 leading-relaxed">{message}</p>

        <div className="flex gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={onCancel}
            className="flex-1 py-2.5 bg-gray-200 hover:bg-gray-300 disabled:opacity-60 text-gray-800 font-bold rounded-xl text-xs transition"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className="flex-1 py-2.5 bg-[#960112] hover:bg-[#B31224] disabled:opacity-60 text-white font-bold rounded-xl text-xs shadow transition"
          >
            {isBusy ? 'جاري التنفيذ...' : 'تأكيد'}
          </button>
        </div>

      </div>
    </div>
  );
};

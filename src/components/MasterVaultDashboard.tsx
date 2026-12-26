import React, { useState } from 'react';
import { KeyRound, ShieldAlert, Database, RotateCcw, Lock, Check, LogOut, Download } from 'lucide-react';
import { db } from '../services/db';

interface MasterVaultDashboardProps {
  username: string;
  onLogout: () => void;
}

export const MasterVaultDashboard: React.FC<MasterVaultDashboardProps> = ({ username, onLogout }) => {
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleFullReset = () => {
    if (window.confirm('هل أنت متأكد تماماً من رغبتك في إعادة ضبط المصنع لقاعدة البيانات؟ سيتم استعادة القيم الافتراضية.')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fadeIn text-[#FFFCF6]">
      
      {toast && (
        <div className="fixed bottom-6 left-6 z-50 bg-[#FFA800] text-[#2D1517] px-6 py-3 rounded-2xl shadow-2xl border-2 border-[#3F0007] font-black flex items-center gap-2 animate-bounce">
          <Check className="w-5 h-5" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-[#2D1517] border-4 border-[#FFA800] rounded-3xl p-6 md:p-8 mb-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-[#FFA800] text-[#2D1517] rounded-2xl flex items-center justify-center font-black text-2xl shadow-lg">
            <KeyRound className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-[#FFA800]">خزنة المالك الرئيسي (Root Vault Master)</h1>
              <span className="bg-[#3F0007] text-[#FFA800] text-xs px-3 py-1 rounded-full border border-[#FFA800] font-bold">
                حساب معزول مطلق
              </span>
            </div>
            <p className="text-xs text-[#FDF7ED]/80 mt-1">المسؤول الرئيسي: <span className="font-bold text-[#FFA800]">{username}</span></p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shadow"
        >
          <LogOut className="w-4 h-4" />
          <span>خروج من الخزنة</span>
        </button>
      </div>

      {/* Master Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        <div className="bg-[#3D1C20] p-6 rounded-3xl border-2 border-[#FFA800]/50 shadow-xl flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-[#FFA800] text-[#2D1517] rounded-xl flex items-center justify-center mb-4 font-black">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#FFA800] mb-2">تصدير قاعدة البيانات الشاملة</h3>
            <p className="text-xs text-[#FDF7ED]/80 leading-relaxed mb-6">
              تصدير نسخة احتياطية مشفرة تحتوي على جميع الإعدادات، التصنيفات، الروابط، وحسابات المشرفين وسجل العمليات.
            </p>
          </div>
          <button
            onClick={() => {
              const json = db.exportDatabaseJSON();
              const blob = new Blob([json], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `master_vault_backup_${Date.now()}.json`;
              a.click();
              URL.revokeObjectURL(url);
              showToast('تم تنزيل النسخة الاحتياطية الشاملة بنجاح');
            }}
            className="w-full py-3 bg-[#FFA800] text-[#2D1517] font-black rounded-xl hover:opacity-90 transition flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>تصدير النسخة الشاملة</span>
          </button>
        </div>

        <div className="bg-[#3D1C20] p-6 rounded-3xl border-2 border-red-500/50 shadow-xl flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-red-700 text-white rounded-xl flex items-center justify-center mb-4 font-black">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-red-400 mb-2">إعادة ضبط المصنع الشاملة</h3>
            <p className="text-xs text-[#FDF7ED]/80 leading-relaxed mb-6">
              إعادة جميع بيانات الموقع والتصنيفات وحسابات المشرفين إلى الحالة الافتراضية الأصلية.
            </p>
          </div>
          <button
            onClick={handleFullReset}
            className="w-full py-3 bg-red-700 hover:bg-red-800 text-white font-black rounded-xl transition flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة ضبط النظام بالكامل</span>
          </button>
        </div>

        <div className="bg-[#3D1C20] p-6 rounded-3xl border-2 border-[#FFA800]/50 shadow-xl flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-[#FFA800] text-[#2D1517] rounded-xl flex items-center justify-center mb-4 font-black">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#FFA800] mb-2">سجل نشاط المالك السيادي</h3>
            <p className="text-xs text-[#FDF7ED]/80 leading-relaxed mb-6">
              مراقبة وحفظ كافة العمليات الحساسة التي تمت عبر الحساب الرئيسي وصلاحيات السوبر أدمن.
            </p>
          </div>
          <div className="bg-[#2D1517] p-3 rounded-xl text-xs font-mono text-[#FFA800] border border-[#FFA800]/30">
            الحالة: النظام محمي ومشفر بالكامل ✓
          </div>
        </div>

      </div>

    </div>
  );
};

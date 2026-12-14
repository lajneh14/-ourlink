import React, { useState } from 'react';
import { X, KeyRound, Eye, EyeOff, Lock, User } from 'lucide-react';
import { db } from '../services/db';

interface MasterLoginModalProps {
  onClose: () => void;
  onLoginSuccess: (role: 'master_owner', username: string) => void;
}

export const MasterLoginModal: React.FC<MasterLoginModalProps> = ({ onClose, onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const users = db.getUsers();
    const user = users.find(u => u.username === username && u.passwordHash === password && u.role === 'master_owner');

    if (user) {
      db.logAction(username, 'تسجيل دخول المالك', 'تم الدخول بنجاح إلى بوابة المالك الرئيسي (Root Vault)');
      onLoginSuccess('master_owner', user.username);
    } else {
      setError('بيانات اعتماد المالك الرئيسي غير صحيحة');
      db.logAction(username || 'master_attempt', 'فشل دخول المالك', 'محاولة فاشلة للدخول لبوابة المالك');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#2D1517] text-[#FFF9EF] rounded-3xl max-w-md w-full p-8 shadow-2xl border-4 border-[#FFA800] relative">
        
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#5E000B] hover:bg-[#FFA800] hover:text-[#5E000B] text-[#FFA800] rounded-full transition shadow"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#FFA800] text-[#5E000B] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border-2 border-white">
            <KeyRound className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-[#FFA800]">بوابة المالك الرئيسي (Root Vault)</h2>
          <p className="text-xs text-[#FBF2E3]/80 mt-1">نطاق معزول بالكامل بصلاحيات مطلقة للمالك</p>
        </div>

        {error && (
          <div className="bg-red-900/80 border border-red-500 text-red-200 px-4 py-3 rounded-xl text-xs mb-4 font-bold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#FFA800] mb-1">اسم مستخدم المالك</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <User className="w-4 h-4 text-[#FFA800]" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم مستخدم المالك (مثل: master)"
                className="w-full pr-10 pl-4 py-3 bg-[#480007] text-white rounded-xl text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#FFA800] mb-1">كلمة مرور المالك (مرئية لتسهيل الإدارة)</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <Lock className="w-4 h-4 text-[#FFA800]" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة مرور المالك"
                className="w-full pr-10 pl-12 py-3 bg-[#480007] text-white rounded-xl text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800] font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#FFA800] hover:text-white"
                title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="text-[11px] text-[#FFA800]/80 mt-1">
              حساب المالك الافتراضي: master / rootVault#99!
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-gradient-to-r from-[#FFA800] to-[#F6A361] text-[#5E000B] font-black rounded-xl shadow-lg transition flex items-center justify-center gap-2 mt-6"
          >
            <KeyRound className="w-5 h-5" />
            <span>الدخول إلى خزنة المالك</span>
          </button>
        </form>

      </div>
    </div>
  );
};

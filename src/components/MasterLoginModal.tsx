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
    setError('');
    const cleanUser = username.trim().toLowerCase();
    const users = db.getUsers();
    const user = users.find(
      u => u.role === 'master_owner' && u.username.trim().toLowerCase() === cleanUser && u.passwordHash === password
    );

    if (user) {
      db.trackLoginAttempt(true);
      db.logAction(user.username, 'تسجيل دخول المالك', 'تم الدخول بنجاح لبوابة الأدمن المخفي');
      onLoginSuccess('master_owner', user.username);
    } else {
      db.trackLoginAttempt(false);
      setError('اسم المستخدم أو كلمة المرور غير صحيحة');
      db.logAction(username.trim() || 'unknown', 'فشل دخول المالك', 'محاولة فاشلة للدخول لبوابة الأدمن المخفي');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#2D1517] text-[#FFF9EF] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border-4 border-[#FFA800] relative">
        
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#5E000B] hover:bg-[#FFA800] hover:text-[#5E000B] text-[#FFA800] rounded-full transition shadow"
          title="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#FFA800] text-[#5E000B] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border-2 border-white">
            <KeyRound className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-[#FFA800]">بوابة الأدمن المخفي (المالك)</h2>
          <p className="text-xs text-[#FBF2E3]/80 mt-1">
            صلاحيات كاملة شاملة للتحكم بكافة تفاصيل الموقع والمسؤولين
          </p>
        </div>

        {error && (
          <div className="bg-red-900/90 border border-red-500 text-red-200 px-4 py-3 rounded-xl text-xs mb-4 font-bold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#FFA800] mb-1">اسم المستخدم</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                autoComplete="username"
                className="w-full pr-10 pl-4 py-2.5 bg-[#480007] text-white rounded-xl text-xs sm:text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#FFA800] mb-1">كلمة المرور</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                autoComplete="current-password"
                className="w-full pr-10 pl-12 py-2.5 bg-[#480007] text-white rounded-xl text-xs sm:text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 flex items-center pl-3 text-[#FFA800] hover:text-white"
                title={showPassword ? 'إخفاء' : 'إظهار'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-[#5E000B] hover:bg-[#74000E] text-[#FFF9EF] font-bold rounded-xl text-xs transition"
            >
              العودة للحاسبة
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-[#FFA800] hover:bg-[#e69800] text-[#5E000B] font-black rounded-xl shadow-lg transition flex items-center justify-center gap-1.5 text-xs active:scale-95"
            >
              <KeyRound className="w-4 h-4" />
              <span>دخول</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

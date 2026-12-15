import React, { useState } from 'react';
import { X, Shield, Eye, EyeOff, Lock, User } from 'lucide-react';
import { db } from '../services/db';

interface AdminLoginModalProps {
  onClose: () => void;
  onLoginSuccess: (role: 'admin' | 'super_admin' | 'master_owner', username: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ onClose, onLoginSuccess }) => {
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
      u => u.username.trim().toLowerCase() === cleanUser && u.passwordHash === password
    );

    if (user) {
      if (user.role === 'master_owner') {
        setError('اسم المستخدم أو كلمة المرور غير صحيحة');
        db.trackLoginAttempt(false);
        db.logAction(username.trim(), 'محاولة دخول خاطئة', 'محاولة الدخول بحساب المالك من البوابة العادية');
        return;
      }
      db.trackLoginAttempt(true);
      db.logAction(user.username, 'تسجيل دخول ناجح', `تم تسجيل الدخول بنجاح بصلاحية: ${user.role}`);
      onLoginSuccess(user.role, user.username);
    } else {
      setError('اسم المستخدم أو كلمة المرور غير صحيحة');
      db.trackLoginAttempt(false);
      db.logAction(username.trim() || 'unknown', 'محاولة دخول فاشلة', 'كلمة مرور أو اسم مستخدم خطأ');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#FFF9EF] rounded-3xl max-w-md w-full p-8 shadow-2xl border-4 border-[#FFA800] relative">
        
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#FBF2E3] hover:bg-[#FFA800] text-[#5E000B] rounded-full transition shadow"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#5E000B] text-[#FFA800] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border-2 border-[#FFA800]">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-[#5E000B]">بوابة الإدارة المركزية</h2>
          <p className="text-xs text-gray-600 mt-1">تسجيل الدخول المخصص لمسؤولي لجنة كلية الهندسة</p>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-xl text-xs mb-4 font-bold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">اسم المستخدم</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <User className="w-4 h-4 text-[#FFA800]" />
              </span>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                autoComplete="username"
                className="w-full pr-10 pl-4 py-3 bg-white text-[#2D1517] rounded-xl text-sm border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA800]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5E000B] mb-1">كلمة المرور</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <Lock className="w-4 h-4 text-[#FFA800]" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                autoComplete="current-password"
                className="w-full pr-10 pl-12 py-3 bg-white text-[#2D1517] rounded-xl text-sm border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA800]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 hover:text-[#5E000B]"
                title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl text-xs transition"
            >
              العودة للحاسبة
            </button>
            <button
              type="submit"
              className="flex-1 py-3 bg-[#960112] hover:bg-[#74000E] text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-1.5 text-xs active:scale-95"
            >
              <Shield className="w-4 h-4 text-[#FFA800]" />
              <span>دخول</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

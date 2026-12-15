import React, { useState } from 'react';
import { X, KeyRound, Eye, EyeOff, Lock, User, ArrowRight, ShieldCheck, Check } from 'lucide-react';
import { db } from '../services/db';

interface MasterLoginModalProps {
  onClose: () => void;
  onLoginSuccess: (role: 'master_owner', username: string) => void;
}

export const MasterLoginModal: React.FC<MasterLoginModalProps> = ({ onClose, onLoginSuccess }) => {
  const isInitiallyConfigured = db.isMasterConfigured();
  const [isSetupMode, setIsSetupMode] = useState(!isInitiallyConfigured);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Handle Login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const users = db.getUsers();
    const user = users.find(u => u.username === username.trim() && u.passwordHash === password && u.role === 'master_owner');

    if (user) {
      db.logAction(username, 'تسجيل دخول المالك', 'تم الدخول بنجاح لبوابة المالك الرئيسي');
      onLoginSuccess('master_owner', user.username);
    } else {
      setError('بيانات اعتماد الأدمن المخفي غير صحيحة. يمكنك استخدام خيار "إنشاء / تعيين بيانات المالك" أدناه.');
      db.logAction(username || 'unknown', 'فشل دخول المالك', 'محاولة فاشلة للدخول لبوابة الأدمن المخفي');
    }
  };

  // Handle Initial or Reset Setup
  const handleSetup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('يرجى إدخال اسم مستخدم للأدمن المخفي');
      return;
    }
    if (password.length < 4) {
      setError('كلمة المرور يجب أن لا تقل عن 4 خانات');
      return;
    }
    if (password !== confirmPassword) {
      setError('كلمة المرور وتأكيدها غير متطابقين');
      return;
    }

    db.setupMasterAccount(username.trim(), password);
    setSuccessMsg('تم إنشاء واعتماد حساب الأدمن المخفي بنجاح! جاري الدخول...');
    setTimeout(() => {
      onLoginSuccess('master_owner', username.trim());
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#2D1517] text-[#FFF9EF] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border-4 border-[#FFA800] relative">
        
        {/* Close */}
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
          <h2 className="text-2xl font-black text-[#FFA800]">
            {isSetupMode ? 'إنشاء حساب الأدمن المخفي' : 'بوابة الأدمن المخفي (المالك)'}
          </h2>
          <p className="text-xs text-[#FBF2E3]/80 mt-1">
            {isSetupMode 
              ? 'قم بإنشاء اسم المستخدم وكلمة المرور الخاصة بك لتكون المالك الرئيسي' 
              : 'صلاحيات كاملة شاملة ودقيقة للتحكم بكافة تفاصيل الموقع'}
          </p>
        </div>

        {error && (
          <div className="bg-red-900/90 border border-red-500 text-red-200 px-4 py-3 rounded-xl text-xs mb-4 font-bold text-center">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-900/90 border border-emerald-500 text-emerald-200 px-4 py-3 rounded-xl text-xs mb-4 font-bold text-center flex items-center justify-center gap-2">
            <Check className="w-4 h-4 text-emerald-300" />
            <span>{successMsg}</span>
          </div>
        )}

        {isSetupMode ? (
          /* SETUP FORM */
          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#FFA800] mb-1">اسم مستخدم الأدمن المخفي</label>
              <div className="relative">
                <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="اختر اسم مستخدم خاص بك"
                  className="w-full pr-10 pl-4 py-2.5 bg-[#480007] text-white rounded-xl text-xs sm:text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#FFA800] mb-1">كلمة المرور الجديدة</label>
              <div className="relative">
                <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="اختر كلمة مرور قوية"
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

            <div>
              <label className="block text-xs font-bold text-[#FFA800] mb-1">تأكيد كلمة المرور</label>
              <div className="relative">
                <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد كتابة كلمة المرور"
                  className="w-full pr-10 pl-4 py-2.5 bg-[#480007] text-white rounded-xl text-xs sm:text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800]"
                />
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
                <ShieldCheck className="w-4 h-4" />
                <span>حفظ وبدء التحكم</span>
              </button>
            </div>

            {isInitiallyConfigured && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setIsSetupMode(false)}
                  className="text-[11px] text-[#FFA800]/90 underline hover:text-[#FFA800]"
                >
                  التبديل إلى تسجيل الدخول العادي
                </button>
              </div>
            )}
          </form>
        ) : (
          /* LOGIN FORM */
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

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setIsSetupMode(true)}
                className="text-[11px] text-[#FFA800]/80 underline hover:text-[#FFA800]"
              >
                إنشاء أو إعادة تعيين بيانات المالك
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};

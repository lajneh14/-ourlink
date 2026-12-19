import React, { useState, useEffect } from 'react';
import { X, KeyRound, Eye, EyeOff, Lock, User, Check, Chrome } from 'lucide-react';
import { db } from '../services/db';
import {
  getAuthLockoutRemainingSeconds,
  recordFailedAuthAttempt,
  resetAuthAttempts,
} from '../services/securityGuard';

interface MasterLoginModalProps {
  onClose: () => void;
  onLoginSuccess: (role: 'admin' | 'super_admin' | 'master_owner', username: string) => void;
}

const MASTER_SCOPE = 'master_portal';

export const MasterLoginModal: React.FC<MasterLoginModalProps> = ({ onClose, onLoginSuccess }) => {
  const [isConfigured, setIsConfigured] = useState<boolean>(db.isMasterConfigured());

  useEffect(() => {
    void db.fetchLatestUsersFromCloud();
    const syncState = () => setIsConfigured(db.isMasterConfigured());
    window.addEventListener('eng_db_updated', syncState);
    return () => window.removeEventListener('eng_db_updated', syncState);
  }, []);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(() => getAuthLockoutRemainingSeconds(MASTER_SCOPE));
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const rem = getAuthLockoutRemainingSeconds(MASTER_SCOPE);
      setLockSeconds(rem);
      if (rem <= 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const rem = getAuthLockoutRemainingSeconds(MASTER_SCOPE);
    if (rem > 0) {
      setLockSeconds(rem);
      setError(`تم تجاوز الحد المسموح للمحاولات. يرجى الانتظار ${rem} ثانية`);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const user = await db.authenticateAdmin(username, password, true);
      if (user) {
        resetAuthAttempts(MASTER_SCOPE);
        db.trackLoginAttempt(true);
        db.logAction(user.username, 'تسجيل دخول', `تم الدخول بنجاح (${user.role})`);
        onLoginSuccess(user.role, user.username);
      } else {
        const lockedFor = recordFailedAuthAttempt(MASTER_SCOPE);
        if (lockedFor > 0) {
          setLockSeconds(lockedFor);
          setError(`تم قفل المحاولات مؤقتاً لمدة ${lockedFor} ثانية للحماية`);
        } else {
          setError('اسم المستخدم أو كلمة المرور غير صحيحة');
        }
        db.trackLoginAttempt(false);
        db.logAction(username.trim() || 'unknown', 'محاولة دخول فاشلة', 'بيانات غير صحيحة');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    const cleanUser = username.trim();
    if (cleanUser.length < 3) {
      setError('اسم المستخدم يجب أن لا يقل عن 3 أحرف');
      return;
    }
    if (password.length < 8) {
      setError('كلمة المرور يجب أن لا تقل عن 8 خانات للأمان');
      return;
    }
    if (password !== confirmPassword) {
      setError('كلمة المرور وتأكيدها غير متطابقين');
      return;
    }

    setIsSubmitting(true);
    try {
      await db.setupMasterAccount(cleanUser, password);
      resetAuthAttempts(MASTER_SCOPE);
      setSuccessMsg('تم التشفير والاعتماد بنجاح');
      setTimeout(() => {
        onLoginSuccess('master_owner', cleanUser);
      }, 450);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isGoogleLoading || isSubmitting) return;
    setError('');
    setIsGoogleLoading(true);
    try {
      const res = await db.signInWithGoogleAdmin();
      if (res.ok) {
        resetAuthAttempts(MASTER_SCOPE);
        db.trackLoginAttempt(true);
        db.logAction(res.username, 'دخول سحابي موثق (Google)', `تم الدخول بصلاحية: ${res.role}`);
        onLoginSuccess(res.role, res.username);
      } else {
        setError('error' in res ? res.error : 'تعذر تسجيل الدخول عبر Google');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#2D1517] text-[#FFF9EF] rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border-4 border-[#FFA800] relative">
        
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#5E000B] hover:bg-[#FFA800] hover:text-[#5E000B] text-[#FFA800] rounded-full transition shadow"
          title="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-[#FFA800] text-[#5E000B] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border-2 border-white">
            <KeyRound className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-[#FFA800]">
            {isConfigured ? 'تسجيل الدخول' : 'إنشاء بيانات الدخول المشفرة'}
          </h2>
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

        <form onSubmit={isConfigured ? handleLogin : handleSetup} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#FFA800] mb-1">اسم المستخدم</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                dir="ltr"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                autoComplete="username"
                className="w-full pr-10 pl-4 py-2.5 bg-[#480007] text-white rounded-xl text-xs sm:text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800] text-left placeholder:text-right font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#FFA800] mb-1">كلمة المرور {!isConfigured && '(8 خانات فأكثر)'}</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                autoComplete={isConfigured ? 'current-password' : 'new-password'}
                className="w-full pr-10 pl-12 py-2.5 bg-[#480007] text-white rounded-xl text-xs sm:text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800] text-left placeholder:text-right font-mono"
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

          {!isConfigured && (
            <div>
              <label className="block text-xs font-bold text-[#FFA800] mb-1">تأكيد كلمة المرور</label>
              <div className="relative">
                <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#FFA800]">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد إدخال كلمة المرور"
                  autoComplete="new-password"
                  className="w-full pr-10 pl-4 py-2.5 bg-[#480007] text-white rounded-xl text-xs sm:text-sm border border-[#FFA800]/40 focus:outline-none focus:ring-2 focus:ring-[#FFA800] text-left placeholder:text-right font-mono"
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-[#5E000B] hover:bg-[#74000E] text-[#FFF9EF] font-bold rounded-xl text-xs transition"
            >
              العودة للبوابة
            </button>
            <button
              type="submit"
              disabled={isSubmitting || lockSeconds > 0}
              className="flex-1 py-3 bg-[#FFA800] hover:bg-[#e69800] disabled:opacity-60 text-[#5E000B] font-black rounded-xl shadow-lg transition flex items-center justify-center gap-1.5 text-xs active:scale-95"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {lockSeconds > 0
                  ? `انتظر (${lockSeconds}ث)`
                  : isSubmitting
                  ? 'جاري التحقق...'
                  : isConfigured
                  ? 'دخول'
                  : 'اعتماد ودخول'}
              </span>
            </button>
          </div>
        </form>

        <div className="mt-5 pt-4 border-t border-[#FFA800]/25">
          <button
            type="button"
            disabled={isGoogleLoading}
            onClick={handleGoogleLogin}
            className="w-full py-2.5 px-4 bg-[#480007] hover:bg-[#5E000B] disabled:opacity-60 text-[#FFA800] border border-[#FFA800]/40 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2"
          >
            <Chrome className="w-4 h-4" />
            <span>{isGoogleLoading ? 'جاري التحقق السحابي...' : 'الدخول الموثق بحساب المالك عبر Google'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};

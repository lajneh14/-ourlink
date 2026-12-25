import React, { useState, useEffect, useRef } from 'react';
import { X, Shield, Eye, EyeOff, Lock, User } from 'lucide-react';
import { db } from '../services/db';
import {
  getAuthLockoutRemainingSeconds,
  recordFailedAuthAttempt,
  resetAuthAttempts,
} from '../services/securityGuard';

interface AdminLoginModalProps {
  onClose: () => void;
  onLoginSuccess: (role: 'admin' | 'super_admin' | 'master_owner', username: string) => void;
}

const LOGIN_SCOPE = 'admin_portal';

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({ onClose, onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(() => getAuthLockoutRemainingSeconds(LOGIN_SCOPE));
  const [error, setError] = useState('');

  const syncPromiseRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    const initModal = async () => {
      try {
        await db.ensureReady();
        await Promise.race([
          db.fetchLatestUsersFromCloud(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 3500)),
        ]);
      } catch {
        // ignore and use decrypted local cache
      }
    };
    syncPromiseRef.current = initModal();
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const rem = getAuthLockoutRemainingSeconds(LOGIN_SCOPE);
      setLockSeconds(rem);
      if (rem <= 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const rem = getAuthLockoutRemainingSeconds(LOGIN_SCOPE);
    if (rem > 0) {
      setLockSeconds(rem);
      setError(`تم تجاوز الحد المسموح للمحاولات. يرجى الانتظار ${rem} ثانية`);
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await db.ensureReady();
      if (syncPromiseRef.current) {
        await Promise.race([
          syncPromiseRef.current,
          new Promise<void>((resolve) => window.setTimeout(resolve, 3000)),
        ]);
      }
      const user = await db.authenticateAdmin(username.trim(), password, true);
      if (user) {
        resetAuthAttempts(LOGIN_SCOPE);
        db.trackLoginAttempt(true);
        db.logAction(user.username, 'تسجيل دخول ناجح', `تم تسجيل الدخول بنجاح بصلاحية: ${user.role}`);
        onLoginSuccess(user.role, user.username);
      } else {
        const lockedFor = recordFailedAuthAttempt(LOGIN_SCOPE);
        if (lockedFor > 0) {
          setLockSeconds(lockedFor);
          setError(`تم قفل المحاولات مؤقتاً لمدة ${lockedFor} ثانية للحماية`);
        } else {
          setError('اسم المستخدم أو كلمة المرور غير صحيحة');
        }
        db.trackLoginAttempt(false);
        db.logAction('auth', 'محاولة دخول فاشلة', 'بيانات دخول غير صحيحة');
      }
    } catch {
      setError('حدث خطأ أثناء التحقق من البيانات المشفرة؛ يرجى إعادة المحاولة');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-[#FFF9EF] rounded-3xl max-w-md w-full max-h-[92dvh] overflow-y-auto my-auto p-6 sm:p-8 shadow-2xl border-4 border-[#FFA800] relative">

        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 left-5 p-2 bg-[#FBF2E3] hover:bg-[#FFA800] text-[#5E000B] rounded-full transition shadow"
          aria-label="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-[#5E000B] text-[#FFA800] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border-2 border-[#FFA800]">
            <Shield className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-[#5E000B]">تسجيل الدخول</h2>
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
                dir="ltr"
                required
                maxLength={100}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="أدخل اسم المستخدم"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="w-full min-h-[44px] pr-10 pl-4 py-2.5 bg-white text-[#2D1517] rounded-xl text-sm border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA800] text-left placeholder:text-right font-mono"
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
                dir="ltr"
                required
                maxLength={256}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="أدخل كلمة المرور"
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="w-full min-h-[44px] pr-10 pl-12 py-2.5 bg-white text-[#2D1517] rounded-xl text-sm border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#FFA800] text-left placeholder:text-right font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 hover:text-[#5E000B]"
                title={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl text-xs transition"
            >
              العودة للبوابة
            </button>
            <button
              type="submit"
              disabled={isSubmitting || lockSeconds > 0}
              className="flex-1 min-h-[44px] py-3 bg-[#960112] hover:bg-[#74000E] disabled:opacity-60 text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-1.5 text-xs active:scale-95"
            >
              <Shield className="w-4 h-4 text-[#FFA800]" />
              <span>
                {lockSeconds > 0
                  ? `انتظر (${lockSeconds}ث)`
                  : isSubmitting
                  ? 'جاري التحقق...'
                  : 'دخول'}
              </span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

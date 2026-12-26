import React, { useState } from 'react';
import { Calculator, Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  onOpenOfflineGpa: () => void;
}

/**
 * شريط التثبيت التلقائي لتطبيق الويب التقدمي (PWA):
 * - يظهر عند دعم التثبيت (beforeinstallprompt) أو على Safari/iOS مع تعليمات مبسطة.
 * - يختفي تلقائياً إذا كانت البوابة تعمل كتطبيق مثبّت (standalone).
 * - يعرض تنبيهاً لطيفاً عند انقطاع الإنترنت مع زر لفتح حاسبة المعدل بدون إنترنت.
 */
export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({ onOpenOfflineGpa }) => {
  const { isInstallable, isInstalled, isIOS, isDismissed, install, dismissBanner } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showIOSModal, setShowIOSModal] = useState(false);

  const showInstallPrompt = !isInstalled && !isDismissed && (isInstallable || isIOS);

  return (
    <>
      <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-6 z-40 flex flex-col gap-2.5 sm:max-w-md pointer-events-none">
        {/* مؤشر العمل بدون إنترنت */}
        {!isOnline && (
          <div
            role="status"
            className="pointer-events-auto rounded-2xl bg-[#1F0A0C] text-[#FFFCF6] border border-[#6A000C] shadow-xl px-4 py-3 flex items-center justify-between gap-3 animate-fadeIn"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <WifiOff strokeWidth={1.75} className="w-4 h-4 text-[#FFA800] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">وضع عدم الاتصال مفعّل</p>
                <p className="text-[11px] text-[#FFFCF6]/75 truncate">
                  يتم تشغيل البوابة من النسخة المخزنة محلياً
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenOfflineGpa}
              className="shrink-0 min-h-[36px] px-3 rounded-xl bg-[#FFA800] hover:bg-[#F6A361] text-[#1F0A0C] text-[11px] font-black inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calculator strokeWidth={1.8} className="w-3.5 h-3.5" />
              <span>حاسبة المعدل</span>
            </button>
          </div>
        )}

        {/* إشعار تثبيت البوابة كتطبيق على الشاشة الرئيسية */}
        {showInstallPrompt && (
          <div
            role="region"
            aria-label="تثبيت البوابة كتطبيق"
            className="pointer-events-auto rounded-2xl bg-white text-[#1F0A0C] border border-[#6A000C]/16 shadow-[0_18px_42px_-12px_rgba(31,10,12,0.2)] p-3.5 sm:p-4 flex items-center justify-between gap-3 animate-fadeIn"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt=""
                className="w-11 h-11 rounded-xl border border-[#6A000C]/12 object-contain bg-[#FFFCF6] shrink-0"
              />
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-xs sm:text-[13px] font-black text-[#1F0A0C] truncate">
                  تثبيت البوابة كتطبيق على الشاشة الرئيسية
                </h3>
                <p className="text-[11px] text-[#5C5253] leading-snug line-clamp-1">
                  وصول أسرع وعمل بدون إنترنت من جوالك
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isInstallable) {
                    void install();
                  } else if (isIOS) {
                    setShowIOSModal(true);
                  }
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#6A000C] hover:bg-[#480008] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download strokeWidth={1.8} className="w-3.5 h-3.5 text-[#FFA800]" />
                <span>تثبيت</span>
              </button>

              <button
                type="button"
                onClick={dismissBanner}
                aria-label="إخفاء إشعار التثبيت"
                className="w-9 h-9 rounded-xl text-[#5C5253] hover:text-[#6A000C] hover:bg-[#FFFCF6] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X strokeWidth={1.75} className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* نافذة إرشادات التثبيت لمستخدمي iPhone / iPad Safari */}
      {showIOSModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1F0A0C]/50 flex items-center justify-center p-4 animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSModal(false);
          }}
        >
          <div className="bg-white text-[#1F0A0C] max-w-sm w-full rounded-2xl border border-[#6A000C]/14 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#6A000C] text-[#FFA800] flex items-center justify-center">
                  <Smartphone strokeWidth={1.75} className="w-5 h-5" />
                </span>
                <h3 className="text-base font-black text-[#1F0A0C]">التثبيت على iPhone / iPad</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-xl hover:bg-[#FFFCF6] text-[#5C5253] flex items-center justify-center cursor-pointer"
              >
                <X strokeWidth={1.75} className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-xs sm:text-sm text-[#5C5253] leading-relaxed">
              <li className="flex items-center gap-2.5 bg-[#FFFCF6] p-3 rounded-xl border border-[#6A000C]/10">
                <Share strokeWidth={1.75} className="w-4 h-4 text-[#6A000C] shrink-0" />
                <span>
                  اضغط على زر <strong className="text-[#1F0A0C]">المشاركة (Share)</strong> أسفل متصفح Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5 bg-[#FFFCF6] p-3 rounded-xl border border-[#6A000C]/10">
                <PlusSquare strokeWidth={1.75} className="w-4 h-4 text-[#6A000C] shrink-0" />
                <span>
                  اختر <strong className="text-[#1F0A0C]">إضافة إلى الشاشة الرئيسية</strong> ثم اضغط «إضافة».
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="btn-burgundy w-full min-h-[44px] text-sm font-bold cursor-pointer"
            >
              حسناً، فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};

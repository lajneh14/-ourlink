import React from 'react';
import { SiteConfig, SocialLink } from '../types';
import { Heart, Instagram, Send, MessageCircle, Facebook, Youtube, Globe, ExternalLink } from 'lucide-react';

interface FooterProps {
  config: SiteConfig;
  socialLinks: SocialLink[];
  onNoticeTripleClick: () => void;
  onOpenMasterLogin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ config, socialLinks, onNoticeTripleClick, onOpenMasterLogin }) => {
  const getSocialIcon = (iconName: string) => {
    switch (iconName.toLowerCase()) {
      case 'instagram': return <Instagram className="w-5 h-5" />;
      case 'send':
      case 'telegram': return <Send className="w-5 h-5" />;
      case 'messagecircle':
      case 'whatsapp': return <MessageCircle className="w-5 h-5" />;
      case 'facebook': return <Facebook className="w-5 h-5" />;
      case 'youtube': return <Youtube className="w-5 h-5" />;
      default: return <Globe className="w-5 h-5" />;
    }
  };

  return (
    <footer className="w-full bg-[#5E000B] text-white pt-12 pb-8 border-t-4 border-[#FFA800] mt-16">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        
        {/* Col 1: About */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-[#FFA800] rounded-xl flex items-center justify-center text-[#5E000B] font-black text-xl">
              هـ
            </div>
            <h3 className="text-lg font-bold text-white">{config.siteTitle}</h3>
          </div>
          <p className="text-sm text-[#FBF2E3]/80 leading-relaxed mb-4">
            البوابة الرقمية الموحدة لطلبة كلية الهندسة. نجمع لكم الروابط، الخطط، والخدمات لتسهيل مسيرتكم الأكاديمية.
          </p>
          <div 
            onClick={onNoticeTripleClick}
            className="text-xs text-[#FFA800] cursor-pointer hover:underline font-medium inline-block"
            title="انقر 3 مرات لفتح بوابة المالك الرئيسي"
          >
            تنويه: هذا موقع غير رسمي يتبع لجهود اللجنة الطلابية التطوعية.
          </div>
        </div>

        {/* Col 2: Quick Links */}
        <div>
          <h4 className="text-md font-bold text-[#FFA800] mb-4 border-b border-[#960112] pb-2">روابط سريعة</h4>
          <ul className="space-y-2 text-sm text-[#FBF2E3]/90">
            <li><a href="#" className="hover:text-[#FFA800] transition flex items-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" /> الرئيسية والخدمات</a></li>
            <li><a href="#" className="hover:text-[#FFA800] transition flex items-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" /> الخطط الدراسية والاسترشادية</a></li>
            <li><a href="#" className="hover:text-[#FFA800] transition flex items-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" /> القبول والتسجيل</a></li>
            <li><a href="#" className="hover:text-[#FFA800] transition flex items-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" /> دليل السنافر والمكارم</a></li>
          </ul>
        </div>

        {/* Col 3: Social & Connect */}
        <div>
          <h4 className="text-md font-bold text-[#FFA800] mb-4 border-b border-[#960112] pb-2">تابعنا على المنصات</h4>
          <p className="text-sm text-[#FBF2E3]/80 mb-4">تابع حساباتنا الرسمية للحصول على أحدث الإعلانات والتحديثات الفورية:</p>
          <div className="flex flex-wrap gap-3">
            {socialLinks.map((soc) => (
              <a
                key={soc.id}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-[#960112] hover:bg-[#FFA800] hover:text-[#5E000B] text-white rounded-xl flex items-center justify-center transition shadow border border-[#FFA800]/30"
                title={soc.title}
              >
                {getSocialIcon(soc.icon)}
              </a>
            ))}
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto px-4 pt-6 border-t border-[#960112] flex flex-col sm:flex-row items-center justify-between text-xs text-[#FBF2E3]/75">
        <p>{config.footerText}</p>
        <p className="flex items-center gap-1 mt-2 sm:mt-0">
          صُمم بكل <Heart className="w-3.5 h-3.5 text-[#FFA800] fill-[#FFA800]" /> لخدمة طلبة كلية الهندسة
        </p>
      </div>
    </footer>
  );
};

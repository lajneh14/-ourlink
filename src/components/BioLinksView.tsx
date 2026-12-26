import React from 'react';
import { SiteConfig, SocialLink, Category } from '../types';
import { 
  Instagram, Send, MessageCircle, Facebook, Youtube, 
  ExternalLink, ArrowRight, BookOpen, GraduationCap, FileText, 
  Smile, Sparkles, Heart 
} from 'lucide-react';

interface BioLinksViewProps {
  config: SiteConfig;
  socialLinks: SocialLink[];
  categories: Category[];
  onBackToPortal: () => void;
  onSelectCategory: (cat: Category) => void;
}

export const BioLinksView: React.FC<BioLinksViewProps> = ({
  config,
  socialLinks,
  categories,
  onBackToPortal,
  onSelectCategory
}) => {
  const getSocialIcon = (iconName: string) => {
    switch (iconName.toLowerCase()) {
      case 'instagram': return <Instagram className="w-5 h-5 text-[#FFA800]" />;
      case 'send':
      case 'telegram': return <Send className="w-5 h-5 text-[#FFA800]" />;
      case 'messagecircle':
      case 'whatsapp': return <MessageCircle className="w-5 h-5 text-[#FFA800]" />;
      case 'facebook': return <Facebook className="w-5 h-5 text-[#FFA800]" />;
      case 'youtube': return <Youtube className="w-5 h-5 text-[#FFA800]" />;
      default: return <ExternalLink className="w-5 h-5 text-[#FFA800]" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#3F0007] text-white py-12 px-4 flex flex-col items-center justify-center animate-fadeIn">
      
      {/* Back to Full Portal Button */}
      <div className="w-full max-w-md mb-6 flex justify-between items-center">
        <button
          onClick={onBackToPortal}
          className="px-4 py-2 bg-[#6A000C] hover:bg-[#B31224] text-white rounded-xl text-xs font-bold flex items-center gap-2 border border-[#FFA800]/40 transition shadow"
        >
          <ArrowRight className="w-4 h-4 text-[#FFA800]" />
          <span>الذهاب للبوابة الكاملة</span>
        </button>
        <span className="text-xs text-[#FFA800] font-bold">رابط البايو الرسمي 🔗</span>
      </div>

      {/* Bio Container */}
      <div className="w-full max-w-md bg-[#FFFCF6] text-[#2D1517] rounded-3xl p-6 md:p-8 shadow-2xl border-4 border-[#FFA800] flex flex-col items-center text-center relative overflow-hidden">
        
        {/* Background glow */}
        <div className="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-[#3F0007] via-[#FFA800] to-[#3F0007]" />

        {/* Logo Avatar */}
        <div className="w-20 h-20 bg-[#3F0007] text-[#FFA800] rounded-2xl flex items-center justify-center text-3xl font-black shadow-xl mb-4 border-2 border-[#FFA800] transform hover:scale-105 transition">
          هـ
        </div>

        {/* Title */}
        <h1 className="text-2xl font-black text-[#3F0007] mb-1">{config.siteTitle}</h1>
        <p className="text-xs font-bold text-gray-600 mb-6 px-2">{config.siteSubtitle}</p>

        {/* Official Social Links Stack */}
        <div className="w-full space-y-3 mb-6">
          <div className="text-[11px] font-black text-[#6A000C] text-right mb-1">📌 حساباتنا ومنصات التواصل الرسمية:</div>
          {socialLinks.map((soc) => (
            <a
              key={soc.id}
              href={soc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 bg-[#3F0007] hover:bg-[#6A000C] text-white rounded-2xl font-bold text-sm flex items-center justify-between shadow-md hover:shadow-lg transition transform hover:-translate-y-0.5 border border-[#FFA800]/40 group"
            >
              <span className="group-hover:text-[#FFA800] transition">{soc.title}</span>
              <div className="w-9 h-9 bg-[#6A000C] rounded-xl flex items-center justify-center border border-[#FFA800]/30">
                {getSocialIcon(soc.icon)}
              </div>
            </a>
          ))}
        </div>

        {/* Quick Access Categories Stack */}
        <div className="w-full space-y-3">
          <div className="text-[11px] font-black text-[#6A000C] text-right mb-1">🚀 أقسام الخدمات والأدلة الأكثر طلباً:</div>
          {categories.slice(0, 5).map((cat) => (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat)}
              className="w-full py-3.5 px-4 bg-white hover:bg-[#FDF7ED] text-[#3F0007] rounded-2xl font-bold text-sm flex items-center justify-between shadow-sm border border-gray-200 hover:border-[#FFA800] transition transform hover:-translate-y-0.5 group"
            >
              <span className="group-hover:text-[#6A000C] transition">{cat.name}</span>
              <div className="w-8 h-8 bg-[#FFFCF6] text-[#6A000C] rounded-xl flex items-center justify-center border border-[#FFA800]/40">
                <ExternalLink className="w-4 h-4" />
              </div>
            </button>
          ))}
        </div>

        {/* Footer note */}
        <div className="mt-8 pt-4 border-t border-gray-200 w-full text-center text-xs text-gray-500 font-medium flex items-center justify-center gap-1">
          <span>صُمم لخدمة طلبة كلية الهندسة</span>
          <Sparkles className="w-3.5 h-3.5 text-[#FFA800]" />
        </div>

      </div>

    </div>
  );
};

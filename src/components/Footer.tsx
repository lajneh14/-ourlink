import React from 'react';
import { SiteConfig } from '../types';

interface FooterProps {
  config: SiteConfig;
  onLogoSecretClick: () => void;
  onTasharukSecretClick: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  config,
  onLogoSecretClick,
  onTasharukSecretClick
}) => {
  const primaryColor = config.primaryColor || '#5E000B';
  const accentColor = config.accentColor || '#FFA800';

  return (
    <footer 
      className="w-full text-white py-10 mt-16 shadow-inner transition-colors duration-300"
      style={{ backgroundColor: primaryColor }}
    >
      <div className="max-w-4xl mx-auto px-4 text-center flex flex-col items-center justify-center">
        
        {/* Two Logos Side by Side: Committee Logo & Tasharuk Logo */}
        <div className="flex items-center justify-center gap-6 mb-4">
          <div 
            onClick={onLogoSecretClick}
            className="cursor-pointer transform hover:scale-105 active:scale-95 transition select-none"
            title="شعار لجنة كلية الهندسة"
          >
            <img 
              src={config.logoUrl || '/assets/committee_logo.jpeg'} 
              alt="شعار لجنة كلية الهندسة" 
              className="w-16 h-16 rounded-2xl object-contain bg-white p-1 shadow-md border"
              style={{ borderColor: `${accentColor}66` }}
            />
          </div>

          <div 
            onClick={onTasharukSecretClick}
            className="cursor-pointer transform hover:scale-105 active:scale-95 transition select-none"
            title="شعار تشارك"
          >
            <img 
              src="/assets/tasharuk_logo.png" 
              alt="شعار تشارك" 
              className="w-16 h-16 rounded-2xl object-contain bg-white p-1 shadow-md border"
              style={{ borderColor: `${accentColor}66` }}
            />
          </div>
        </div>

        {/* Text under logos */}
        <p className="text-sm md:text-base text-[#FFF9EF]/95 font-medium max-w-2xl leading-relaxed">
          {config.footerText || 'البوابة الرقمية للجنة كلية الهندسة، منصة طلابية موحدة تهدف إلى خدمة طلبة الكلية وتسهيل مسيرتهم الأكاديمية، من خلال جمع أهم الروابط الرسمية، والخطط الدراسية والاسترشادية، والأدلة الإرشادية، والحاسبات الأكاديمية، ومختلف المصادر والخدمات الطلابية في مكان واحد منظم وسهل الوصول.'}
        </p>

      </div>
    </footer>
  );
};

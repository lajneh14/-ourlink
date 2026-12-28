import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Category, FooterLinkItem, SiteConfig } from '../types';
import { PORTAL_CONFIG } from '../data/portalConfig';
import { sanitizeExternalUrl, sanitizeImageUrl } from '../utils/sanitizeUrl';
import { renderSocialIcon } from '../utils/socialIcons';
import { db } from '../services/db';

export const DEFAULT_FOOTER_BROWSE_LINKS: FooterLinkItem[] = [
  { id: 'f-compass', label: 'البوصلة', target: '#departments', isActive: true },
  { id: 'f-our-links', label: 'روابطنا', target: '#official-links', isActive: true },
];

export const safeHexColor = (value: string | undefined, fallback: string): string => {
  const trimmed = (value || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
};

interface FooterSocialItem {
  id: string;
  title: string;
  url: string;
  icon: string;
  order?: number;
  isActive?: boolean;
}

interface FooterProps {
  config: SiteConfig;
  categories?: Category[];
  socialLinks?: FooterSocialItem[];
  onLogoSecretClick: () => void;
  onTasharukSecretClick: () => void;
  onNoticeClick?: () => void;
  onNoticeLongPress?: () => void;
  onNavigateHome?: () => void;
  onOpenSpecializations?: () => void;
  onOpenFavourites?: () => void;
  onOpenGpaCalculator?: () => void;
  onOpenLoansCalculator?: () => void;
  onSelectCategory?: (category: Category) => void;
  onJumpToSection?: (sectionId: string) => void;
}

export const renderFooterBrandIcon = (iconName: string, title = '') => {
  const key = `${iconName} ${title}`.toLowerCase();

  if (key.includes('facebook') || key.includes('فيسب')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="currentColor" aria-hidden="true">
        <path d="M13.5 21v-7.8h2.6l.4-3h-3V8.3c0-.9.3-1.5 1.5-1.5h1.6V4.1c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.1H7.5v3h2.7V21h3.3z" />
      </svg>
    );
  }

  if (key.includes('instagram') || key.includes('انست') || key.includes('إنست')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (key.includes('twitter') || key === 'x' || key.includes('منصة x') || key.includes('share2')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[17px] h-[17px]" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  if (key.includes('telegram') || key.includes('تيليجرام') || key.includes('تليجرام') || key.includes('send')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="currentColor" aria-hidden="true">
        <path d="M21.8 4.6c.2-.9-.6-1.6-1.5-1.3L2.8 10.1c-.9.3-.9 1.6 0 1.9l4.5 1.4 1.7 5.3c.3.8 1.3 1 1.9.4l2.6-2.5 4.9 3.6c.8.6 1.9.1 2.1-.8l1.3-14.8zm-4.1 3.7-7.7 6.8-.3 3.1-1.2-3.9 9.2-6z" />
      </svg>
    );
  }

  if (key.includes('youtube') || key.includes('يوتيوب')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="currentColor" aria-hidden="true">
        <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5A2.7 2.7 0 0 0 2.4 7.2C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.1V8.9l5.2 3.1-5.2 3.1z" />
      </svg>
    );
  }

  return renderSocialIcon(iconName, 'w-[18px] h-[18px]', 1.75);
};

interface ResolvedFooterNavItem {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
}

export const isGroupSocialLink = (soc: { title?: string; url?: string; icon?: string }): boolean => {
  const title = (soc.title || '').toLowerCase();
  const icon = (soc.icon || '').toLowerCase();
  const url = (soc.url || '').toLowerCase();
  return (
    url.includes('/groups/') ||
    url.includes('chat.whatsapp.com') ||
    title.includes('مجموعة') ||
    title.includes('مجموعه') ||
    title.includes('جروب') ||
    title.includes('قروب') ||
    title.includes('المستجدين') ||
    title.includes('عامة') ||
    icon === 'users' ||
    icon === 'messagesquare' ||
    icon === 'messagecircle'
  );
};

export const resolveFooterLogos = (config: SiteConfig) => {
  const mode = config.footerLogoMode || 'colored_full';
  const showBadge = config.footerLogoBadge === true;

  const toTransparentCommittee = (src: string) =>
    src === '/assets/committee_logo.jpeg' ? '/assets/committee-full.png' : src;

  let committeeSrc: string = '/assets/committee-full.png';
  let tasharukSrc: string = PORTAL_CONFIG.tasharukLogoUrl;

  if (mode === 'white') {
    committeeSrc = sanitizeImageUrl(config.transitionLogoUrl, PORTAL_CONFIG.transitionLogoUrl);
    tasharukSrc = sanitizeImageUrl(config.footerTasharukLogoUrl, PORTAL_CONFIG.tasharukLogoUrl);
  } else if (mode === 'colored_icon') {
    committeeSrc = sanitizeImageUrl(config.footerCommitteeLogoUrl, PORTAL_CONFIG.committeeIconUrl);
    tasharukSrc = sanitizeImageUrl(config.footerTasharukLogoUrl, PORTAL_CONFIG.tasharukIconUrl);
  } else if (mode === 'custom') {
    committeeSrc = toTransparentCommittee(
      sanitizeImageUrl(config.footerCommitteeLogoUrl, '/assets/committee-full.png')
    );
    tasharukSrc = sanitizeImageUrl(config.footerTasharukLogoUrl, PORTAL_CONFIG.tasharukLogoUrl);
  } else {
    // colored_full (الافتراضي: الشعاران الطبيعيان الأصليان شفافان بإطار أبيض حول التفاصيل)
    committeeSrc = toTransparentCommittee(
      sanitizeImageUrl(config.logoUrl, '/assets/committee-full.png')
    );
    tasharukSrc = sanitizeImageUrl(config.tasharukLogoUrl, PORTAL_CONFIG.tasharukLogoUrl);
  }

  return { mode, showBadge, committeeSrc, tasharukSrc };
};

/**
 * فوتر عنابي داكن بثلاثة أعمدة قابل للتحكم الكامل من لوحة السوبر أدمن والأدمن المخفي:
 * الشعارات الملونة بدون نص، روابط «تصفّح»، أيقونات «تابعنا»، الألوان، حقوق النشر والنطاق والتنويه.
 */
export const Footer: React.FC<FooterProps> = ({
  config,
  categories = [],
  socialLinks = [],
  onLogoSecretClick,
  onTasharukSecretClick,
  onNoticeClick,
  onNoticeLongPress,
  onNavigateHome,
  onOpenSpecializations,
  onOpenFavourites,
  onOpenGpaCalculator,
  onOpenLoansCalculator,
  onSelectCategory,
  onJumpToSection,
}) => {
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const logosRowRef = useRef<HTMLDivElement | null>(null);
  const wasFooterIntersectingRef = useRef<boolean>(false);
  const mergeTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleNoticePointerDown = () => {
    if (!onNoticeLongPress) return;
    longPressTriggeredRef.current = false;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      longPressTimerRef.current = null;
      onNoticeLongPress();
    }, 1100);
  };

  const handleNoticeClick = () => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    onNoticeClick?.();
  };

  const rawBgColor = safeHexColor(config.footerBgColor, '#450007');
  const isDefaultBurgundyBg =
    !config.footerBgColor ||
    ['#3A0309', '#62000C', '#5C000B', '#420007', '#3F0007', '#450007'].includes(rawBgColor.toUpperCase());
  const bgStyle = isDefaultBurgundyBg
    ? 'linear-gradient(90deg, #450007 0%, #490008 50%, #450007 100%)'
    : `linear-gradient(135deg, ${rawBgColor} 0%, ${rawBgColor} 100%)`;

  const rawNoticeBg = safeHexColor(config.footerNoticeBgColor, '#2E0005');
  const noticeBgColor =
    !config.footerNoticeBgColor ||
    ['#2B0207', '#440008', '#2E0005'].includes(rawNoticeBg.toUpperCase())
      ? '#2E0005'
      : rawNoticeBg;
  const accentColor = safeHexColor(config.footerAccentColor, '#FFA800');

  const { mode, showBadge, committeeSrc, tasharukSrc } = resolveFooterLogos(config);
  const showCommitteeLogo = config.footerShowCommitteeLogo !== false;
  const showTasharukLogo = config.footerShowTasharukLogo !== false;

  const [isUnionUnited, setIsUnionUnited] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  });

  useEffect(() => {
    if (!showCommitteeLogo && !showTasharukLogo) return;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setIsUnionUnited(true);
      return;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setIsUnionUnited(true);
      return;
    }

    const target = logosRowRef.current;
    if (!target || wasFooterIntersectingRef.current) return;

    let observer: IntersectionObserver | null = null;
    const cleanup = () => {
      observer?.disconnect();
      window.removeEventListener('scroll', checkVisible);
      document.removeEventListener('visibilitychange', checkVisible);
      if (mergeTimerRef.current) window.clearTimeout(mergeTimerRef.current);
    };

    const triggerUnion = () => {
      if (wasFooterIntersectingRef.current || document.hidden) return;
      wasFooterIntersectingRef.current = true;
      cleanup();
      requestAnimationFrame(() => {
        setIsUnionUnited(true);
      });
    };

    const checkVisible = () => {
      if (wasFooterIntersectingRef.current || document.hidden) return;
      const rect = target.getBoundingClientRect();
      if (rect.top < window.innerHeight - 24 && rect.bottom > 16) {
        triggerUnion();
      }
    };

    observer = new IntersectionObserver(
      (entries) => {
        if (document.hidden) return;
        if (entries.some((e) => e.isIntersecting)) {
          triggerUnion();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(target);
    window.addEventListener('scroll', checkVisible, { passive: true });
    document.addEventListener('visibilitychange', checkVisible);
    return cleanup;
  }, [showCommitteeLogo, showTasharukLogo]);

  const rawBrowseTitle = (config.footerBrowseTitle || '').trim();
  const browseHeading =
    !rawBrowseTitle ||
    rawBrowseTitle === 'تصفّح' ||
    rawBrowseTitle === 'تصفح' ||
    rawBrowseTitle === 'روابط البوابة'
      ? 'في موقعنا'
      : rawBrowseTitle;
  const socialHeading = (config.footerSocialTitle || '').trim() || 'تابعنا';
  const socialStyle = config.footerSocialStyle || 'circle';

  const showBrowseSection = config.footerShowBrowse !== false && !config.maintenanceMode;
  const showSocialsSection = config.footerShowSocials !== false;
  const showCopyright = config.footerShowCopyright !== false;
  const showDomain = config.footerShowDomain !== false;
  const showNotice = config.showAnnouncement !== false && !noticeDismissed;

  const currentYear = String(new Date().getFullYear());
  const copyrightText = ((config.footerCopyrightText || '').trim() || '© {year} لجنة كلية الهندسة - تشارك')
    .replace(/\{year\}/g, currentYear);

  const displayDomain = useMemo(() => {
    const customDomain = (config.footerDomainText || '').trim();
    if (customDomain) return customDomain;
    if (typeof window === 'undefined') return 'lajneheng.com';
    const host = window.location.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.startsWith('127.') ||
      host.includes('ais-') ||
      host.includes('.run.app')
    ) {
      return 'lajneheng.com';
    }
    return host.replace(/^www\./, '');
  }, [config.footerDomainText]);

  const browseItems = useMemo<ResolvedFooterNavItem[]>(() => {
    if (!showBrowseSection) return [];

    const hasNavContext = Boolean(
      onNavigateHome ||
      onOpenSpecializations ||
      onOpenFavourites ||
      onOpenGpaCalculator ||
      onOpenLoansCalculator ||
      onSelectCategory ||
      onJumpToSection
    );

    const sourceLinks =
      Array.isArray(config.footerBrowseLinks)
        ? config.footerBrowseLinks
        : hasNavContext
        ? DEFAULT_FOOTER_BROWSE_LINKS
        : [];

    const items: ResolvedFooterNavItem[] = [];

    for (const link of sourceLinks) {
      if (link.isActive === false) continue;
      const label = (link.label || '').trim();
      const target = (link.target || '').trim();
      if (!label || !target) continue;

      if (target === 'home') {
        if (onNavigateHome) items.push({ id: link.id, label, onClick: onNavigateHome });
      } else if (target === 'specializations') {
        if (config.showDepartments !== false && onOpenSpecializations) {
          items.push({ id: link.id, label, onClick: onOpenSpecializations });
        }
      } else if (target === 'favourites') {
        if (onOpenFavourites) items.push({ id: link.id, label, onClick: onOpenFavourites });
      } else if (target === 'gpa') {
        if (config.showGpaCalculator !== false && onOpenGpaCalculator) {
          items.push({ id: link.id, label, onClick: onOpenGpaCalculator });
        }
      } else if (target === 'loans') {
        if (config.showLoansCalculator !== false && onOpenLoansCalculator) {
          items.push({ id: link.id, label, onClick: onOpenLoansCalculator });
        }
      } else if (
        target === '#departments' ||
        target === '#calculators' ||
        target === '#sections' ||
        target === '#official-links'
      ) {
        if (target === '#departments' && config.showDepartments === false) continue;
        if (target === '#official-links' && config.showOfficialLinks === false) continue;
        if (onJumpToSection) {
          const sectionId = target.slice(1);
          items.push({ id: link.id, label, onClick: () => onJumpToSection(sectionId) });
        }
      } else if (target.startsWith('cat:')) {
        const catId = target.slice(4);
        const found = categories.find((c) => c.id === catId && c.isActive !== false);
        if (found && onSelectCategory) {
          items.push({ id: link.id, label, onClick: () => onSelectCategory(found) });
        }
      } else {
        const safeHref = sanitizeExternalUrl(target);
        if (safeHref) {
          items.push({ id: link.id, label, href: safeHref });
        }
      }
    }

    const hasExplicitOurLinks = sourceLinks.some(
      (l) => l.target?.trim() === '#official-links' || (l.label || '').trim() === 'روابطنا'
    );
    if (!hasExplicitOurLinks && config.showOfficialLinks !== false && onJumpToSection) {
      items.push({
        id: 'f-our-links-auto',
        label: 'روابطنا',
        onClick: () => onJumpToSection('official-links'),
      });
    }

    const showCats = config.footerShowCategories !== false;
    const catLimit =
      typeof config.footerCategoriesLimit === 'number' && Number.isFinite(config.footerCategoriesLimit)
        ? Math.max(0, Math.min(50, Math.floor(config.footerCategoriesLimit)))
        : 50;

    if (showCats && catLimit > 0 && onSelectCategory && categories.length > 0) {
      const existingCatIds = new Set(
        sourceLinks
          .filter((l) => l.target?.startsWith('cat:'))
          .map((l) => l.target.slice(4))
      );
      const extraCats = [...categories]
        .filter(
          (cat) =>
            cat.isActive !== false &&
            cat.id !== 'specializations' &&
            !cat.name.includes('التخصصات') &&
            !existingCatIds.has(cat.id)
        )
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .slice(0, catLimit);

      extraCats.forEach((cat) => {
        items.push({
          id: `cat-${cat.id}`,
          label: cat.name,
          onClick: () => onSelectCategory(cat),
        });
      });
    }

    return items;
  }, [
    categories,
    config.footerBrowseLinks,
    config.footerCategoriesLimit,
    config.footerShowCategories,
    config.showDepartments,
    config.showGpaCalculator,
    config.showLoansCalculator,
    config.showOfficialLinks,
    onJumpToSection,
    onNavigateHome,
    onOpenFavourites,
    onOpenGpaCalculator,
    onOpenLoansCalculator,
    onOpenSpecializations,
    onSelectCategory,
    showBrowseSection,
  ]);

  const activeSocials = useMemo(
    () =>
      showSocialsSection
        ? [...socialLinks]
            .filter(
              (s) =>
                s.isActive !== false &&
                !isGroupSocialLink(s) &&
                Boolean(sanitizeExternalUrl(s.url))
            )
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        : [],
    [showSocialsSection, socialLinks]
  );

  const hasBrowse = browseItems.length > 0;
  const hasSocials = activeSocials.length > 0;
  const hasAnyLogo = showCommitteeLogo || showTasharukLogo;

  const getSocialShapeClasses = () => {
    if (socialStyle === 'rounded') return 'rounded-xl';
    if (socialStyle === 'solid') return 'rounded-full border-transparent bg-white/15';
    return 'rounded-full';
  };

  return (
    <footer
      className="relative z-10 w-full mt-0 text-[#FCFBF7] border-t border-[#2E0005]/80"
      style={{ background: bgStyle }}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-12 sm:pt-14 pb-7 sm:pb-8">
        {/* الشبكة الرئيسية ذات الثلاثة أعمدة */}
        <div
          className={`grid grid-cols-1 gap-10 md:gap-8 items-start ${
            hasBrowse && hasSocials
              ? 'md:grid-cols-12'
              : hasBrowse || hasSocials
              ? 'md:grid-cols-2'
              : 'md:grid-cols-1'
          }`}
        >
          {/* العمود الأيمن: الشعاران كل شعار داخل حلقة متداخلة توحي بالاتحاد */}
          <div
            className={`flex flex-col items-center justify-center md:justify-start ${
              hasBrowse || hasSocials ? 'md:items-start md:text-right' : 'items-center text-center'
            } ${hasBrowse && hasSocials ? 'md:col-span-4' : ''}`}
          >
            {hasAnyLogo && showCommitteeLogo && showTasharukLogo ? (
              <div
                ref={logosRowRef}
                dir="ltr"
                className={`footer-union-stage relative shrink-0 select-none ${
                  isUnionUnited ? 'is-united' : ''
                }`}
              >
                {/* الحلقتان المتشابكتان: تبدآن كرقم 8 عمودياً ثم تنقلبان 90 درجة وتصغران على قد الشعارين */}
                <svg
                  viewBox="-90 -54 180 108"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
                >
                  <defs>
                    <mask id="footer-union-mask-top">
                      <rect x="-120" y="-120" width="240" height="240" fill="white" />
                      <g clipPath="url(#footer-union-clip-right)">
                        <circle cx="0" cy="34" r="40" stroke="black" strokeWidth="10.5" fill="none" />
                      </g>
                    </mask>
                    <mask id="footer-union-mask-bottom">
                      <rect x="-120" y="-120" width="240" height="240" fill="white" />
                      <g clipPath="url(#footer-union-clip-left)">
                        <circle cx="0" cy="-34" r="40" stroke="black" strokeWidth="10.5" fill="none" />
                      </g>
                    </mask>
                    <clipPath id="footer-union-clip-left">
                      <rect x="-120" y="-120" width="120" height="240" />
                    </clipPath>
                    <clipPath id="footer-union-clip-right">
                      <rect x="0" y="-120" width="120" height="240" />
                    </clipPath>
                  </defs>

                  <g className="footer-union-pair">
                    <circle
                      cx="0"
                      cy="-34"
                      r="40"
                      stroke={accentColor}
                      strokeWidth="5.6"
                      mask="url(#footer-union-mask-top)"
                    />
                    <circle
                      cx="0"
                      cy="34"
                      r="40"
                      stroke={accentColor}
                      strokeWidth="5.6"
                      mask="url(#footer-union-mask-bottom)"
                    />
                  </g>
                </svg>

                {/* شعار تشارك داخل الحلقة اليسرى على قدّها */}
                <div
                  className="absolute flex items-center justify-center"
                  style={{ left: '31.11%', top: '50%', transform: 'translate(-50%, -50%)' }}
                >
                  <div className="footer-union-logo flex items-center justify-center">
                    <button
                      type="button"
                      onClick={onTasharukSecretClick}
                      title="شعار تشارك"
                      aria-label="شعار تشارك"
                      className={`transition-transform duration-200 hover:scale-[1.06] active:scale-95 cursor-pointer touch-manipulation select-none [-webkit-tap-highlight-color:transparent] flex items-center justify-center ${
                        showBadge
                          ? 'w-[38px] h-[38px] sm:w-[44px] sm:h-[44px] rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                          : 'w-[40px] h-[40px] sm:w-[46px] sm:h-[46px] p-0.5 overflow-visible'
                      }`}
                    >
                      <img
                        src={tasharukSrc}
                        alt="شعار تشارك"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`pointer-events-none select-none object-contain w-full h-full ${
                          showBadge ? '' : 'logo-white-outline-sm'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* شعار لجنة كلية الهندسة داخل الحلقة اليمنى على قدّها */}
                <div
                  className="absolute flex items-center justify-center"
                  style={{ left: '68.89%', top: '50%', transform: 'translate(-50%, -50%)' }}
                >
                  <div className="footer-union-logo flex items-center justify-center">
                    <button
                      type="button"
                      onClick={onLogoSecretClick}
                      title="شعار لجنة كلية الهندسة"
                      aria-label="شعار لجنة كلية الهندسة"
                      className={`transition-transform duration-200 hover:scale-[1.06] active:scale-95 cursor-pointer touch-manipulation select-none [-webkit-tap-highlight-color:transparent] flex items-center justify-center ${
                        showBadge
                          ? 'w-[38px] h-[38px] sm:w-[44px] sm:h-[44px] rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                          : 'w-[40px] h-[40px] sm:w-[46px] sm:h-[46px] p-0.5 overflow-visible'
                      }`}
                    >
                      <img
                        src={committeeSrc}
                        alt="شعار لجنة كلية الهندسة"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className={`pointer-events-none select-none object-contain w-full h-full ${
                          !showBadge && mode !== 'white' ? 'logo-white-outline-sm' : ''
                        } ${showBadge && mode === 'colored_full' ? 'rounded-full' : ''}`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            ) : hasAnyLogo ? (
              <div
                ref={logosRowRef}
                className={`footer-union-single relative w-24 h-24 sm:w-[104px] sm:h-[104px] flex items-center justify-center select-none ${
                  isUnionUnited ? 'is-united' : ''
                }`}
              >
                <svg
                  viewBox="0 0 124 124"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                >
                  <circle cx="62" cy="62" r="52" stroke={accentColor} strokeWidth="7.5" />
                </svg>
                {showCommitteeLogo ? (
                  <button
                    type="button"
                    onClick={onLogoSecretClick}
                    title="شعار لجنة كلية الهندسة"
                    aria-label="شعار لجنة كلية الهندسة"
                    className={`relative transition-transform duration-200 hover:scale-[1.06] active:scale-95 cursor-pointer flex items-center justify-center ${
                      showBadge
                        ? 'w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                        : 'w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] p-1'
                    }`}
                  >
                    <img
                      src={committeeSrc}
                      alt="شعار لجنة كلية الهندسة"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className={`pointer-events-none select-none object-contain w-full h-full ${
                        !showBadge && mode !== 'white' ? 'logo-white-outline-sm' : ''
                      }`}
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onTasharukSecretClick}
                    title="شعار تشارك"
                    aria-label="شعار تشارك"
                    className={`relative transition-transform duration-200 hover:scale-[1.06] active:scale-95 cursor-pointer flex items-center justify-center ${
                      showBadge
                        ? 'w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full bg-[#FCFBF7] p-1.5 shadow-md'
                        : 'w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] p-1'
                    }`}
                  >
                    <img
                      src={tasharukSrc}
                      alt="شعار تشارك"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className={`pointer-events-none select-none object-contain w-full h-full ${
                        showBadge ? '' : 'logo-white-outline-sm'
                      }`}
                    />
                  </button>
                )}
              </div>
            ) : null}
          </div>

          {/* العمود الأوسط: روابط التصفّح */}
          {hasBrowse && (
            <div className={hasSocials ? 'md:col-span-5' : ''}>
              <h3 className="text-sm font-black text-[#FFFCF6] mb-4 sm:mb-5 text-center md:text-right">
                {browseHeading}
              </h3>
              <nav aria-label={browseHeading}>
                <ul className="grid grid-cols-2 gap-x-6 sm:gap-x-10 gap-y-2.5 sm:gap-y-3 text-[13px] sm:text-sm justify-items-center md:justify-items-start">
                  {browseItems.map((item) => {
                    const isHovered = hoveredId === `nav-${item.id}`;
                    const itemStyle = isHovered ? { color: accentColor } : undefined;
                    return (
                      <li key={item.id} className="max-w-full">
                        {item.href ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onMouseEnter={() => setHoveredId(`nav-${item.id}`)}
                            onMouseLeave={() => setHoveredId(null)}
                            style={itemStyle}
                            className="inline-block text-[#FCFBF7]/75 transition-colors font-medium truncate max-w-full"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={item.onClick}
                            onMouseEnter={() => setHoveredId(`nav-${item.id}`)}
                            onMouseLeave={() => setHoveredId(null)}
                            style={itemStyle}
                            className="inline-block text-[#FCFBF7]/75 transition-colors font-medium cursor-pointer truncate max-w-full text-center md:text-right"
                          >
                            {item.label}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          )}

          {/* العمود الأيسر: تابعنا */}
          {hasSocials && (
            <div className={hasBrowse ? 'md:col-span-3' : ''}>
              <h3 className="text-sm font-black text-[#FFFCF6] mb-4 sm:mb-5 text-center md:text-right">
                {socialHeading}
              </h3>
              <div className="flex flex-wrap justify-center md:justify-start gap-2.5 sm:gap-3 max-w-[272px] mx-auto md:mx-0">
                {activeSocials.map((soc) => {
                  const safeUrl = sanitizeExternalUrl(soc.url);
                  if (!safeUrl) return null;
                  const isHovered = hoveredId === `soc-${soc.id}`;
                  return (
                    <a
                      key={soc.id}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => db.trackSocialClick(soc.id, soc.title)}
                      onMouseEnter={() => setHoveredId(`soc-${soc.id}`)}
                      onMouseLeave={() => setHoveredId(null)}
                      title={soc.title}
                      aria-label={soc.title}
                      style={
                        isHovered
                          ? { borderColor: accentColor, color: accentColor, backgroundColor: `${accentColor}24` }
                          : undefined
                      }
                      className={`w-10 h-10 sm:w-11 sm:h-11 border border-white/20 bg-white/[0.04] text-[#FCFBF7]/90 transition-all duration-200 flex items-center justify-center active:scale-95 ${getSocialShapeClasses()}`}
                    >
                      {renderFooterBrandIcon(soc.icon, soc.title)}
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* خط الفاصل السفلي وشريط الحقوق والنطاق */}
        {(showCopyright || showDomain) && (
          <div className="border-t border-white/15 mt-10 sm:mt-12 pt-5 flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 text-xs text-[#FCFBF7]/75">
            {showCopyright ? (
              <p className="font-medium text-center sm:text-right">{copyrightText}</p>
            ) : (
              <span />
            )}
            {showDomain && (
              <span dir="ltr" className="font-mono text-[#FCFBF7]/75 tracking-wide">
                {displayDomain}
              </span>
            )}
          </div>
        )}
      </div>

      {/* شريط التنويه في أسفل الذيل (يحافظ على آلية الدخول المخفي للإدارة) */}
      {showNotice && (
        <div
          className="w-full text-[#FFFCF6] border-t border-white/10"
          style={{ backgroundColor: noticeBgColor }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-10 flex items-center justify-between gap-4 min-h-[42px] py-1">
            <button
              type="button"
              onClick={handleNoticeClick}
              onPointerDown={handleNoticePointerDown}
              onPointerUp={clearLongPress}
              onPointerCancel={clearLongPress}
              onPointerLeave={clearLongPress}
              onContextMenu={(e) => {
                if (onNoticeLongPress) e.preventDefault();
              }}
              className="flex-1 min-h-[38px] text-center sm:text-right text-xs font-medium text-[#FFFCF6]/80 py-1.5 px-1 transition-colors cursor-pointer touch-manipulation select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]"
              title="تنويه"
            >
              {config.announcementText || PORTAL_CONFIG.announcementText}
            </button>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label="إغلاق التنويه"
              className="shrink-0 min-w-[34px] min-h-[34px] flex items-center justify-center text-[#FFFCF6]/65 hover:text-white transition-colors cursor-pointer touch-manipulation text-xs font-bold"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </footer>
  );
};

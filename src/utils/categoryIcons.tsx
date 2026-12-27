import React from 'react';
import {
  type LucideIcon,
  Atom,
  Award,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cog,
  Compass,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  Globe,
  GraduationCap,
  Heart,
  HelpCircle,
  Landmark,
  Laptop,
  Layers,
  Library,
  LifeBuoy,
  Lightbulb,
  Link2,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Microscope,
  Newspaper,
  PenTool,
  Phone,
  Share2,
  Shield,
  Smile,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Video,
  Wrench,
  Zap,
} from 'lucide-react';
import { CustomCategoryIcon } from '../types';
import { sanitizeImageUrl } from './sanitizeUrl';

export interface BuiltInCategoryIconOption {
  key: string;
  label: string;
  keywords: string;
  Component: LucideIcon;
}

export const CATEGORY_ICON_OPTIONS: BuiltInCategoryIconOption[] = [
  { key: 'GraduationCap', label: 'خدمات أكاديمية', keywords: 'اكاديمي جامعة تخرج دراسة', Component: GraduationCap },
  { key: 'Calendar', label: 'تقويم ومواعيد', keywords: 'تقويم موعد امتحان جدول', Component: Calendar },
  { key: 'BookOpen', label: 'خطط دراسية', keywords: 'خطط كتب منهاج دراسة شجرية', Component: BookOpen },
  { key: 'Cpu', label: 'أقسام هندسية', keywords: 'هندسة تخصصات تقنية حاسوب', Component: Cpu },
  { key: 'TrendingUp', label: 'معدلات القبول', keywords: 'معدل قبول احصائيات ارتفاع', Component: TrendingUp },
  { key: 'ClipboardList', label: 'قبول وتسجيل', keywords: 'تسجيل سحب اضافة استمارة', Component: ClipboardList },
  { key: 'FileText', label: 'ملفات ومستندات', keywords: 'ملف pdf وثيقة نموذج', Component: FileText },
  { key: 'Smile', label: 'مستجدون وسنافر', keywords: 'سنافر مستجد ترحيب دعم', Component: Smile },
  { key: 'Sparkles', label: 'مكارم ومنح', keywords: 'مكرمة منحة مميز جديد', Component: Sparkles },
  { key: 'Compass', label: 'أدلة وإرشاد', keywords: 'دليل ارشاد توجيه بوصلة', Component: Compass },
  { key: 'MapPin', label: 'خريطة ومرافق', keywords: 'خريطة موقع مصلى قاعة مبنى', Component: MapPin },
  { key: 'Bell', label: 'إعلانات وتنبيهات', keywords: 'اشعار تنبيه اعلان خبر', Component: Bell },
  { key: 'Megaphone', label: 'أخبار وفعاليات', keywords: 'خبر فعالية نشاط اعلان', Component: Megaphone },
  { key: 'Newspaper', label: 'نشرة إخبارية', keywords: 'اخبار نشرة مقال', Component: Newspaper },
  { key: 'FolderOpen', label: 'مصادر وملفات', keywords: 'مصدر مجلد دوسيات ملفات', Component: FolderOpen },
  { key: 'Folder', label: 'مجلد عام', keywords: 'مجلد ارشيف ملفات', Component: Folder },
  { key: 'Share2', label: 'تواصل اجتماعي', keywords: 'تواصل روابط مشاركة', Component: Share2 },
  { key: 'Users', label: 'جروبات ومجموعات', keywords: 'مجموعة جروب طلاب لجنة', Component: Users },
  { key: 'MessageCircle', label: 'استفسارات ودردشة', keywords: 'سؤال دعم تواصل رسالة', Component: MessageCircle },
  { key: 'Calculator', label: 'حاسبات أكاديمية', keywords: 'حاسبة معدل نقاط قروض', Component: Calculator },
  { key: 'Award', label: 'منح وتفوق', keywords: 'منحة شهادة تفوق جائزة', Component: Award },
  { key: 'Trophy', label: 'مسابقات وإنجازات', keywords: 'مسابقة انجاز فوز', Component: Trophy },
  { key: 'Wrench', label: 'مشاغل وصيانة', keywords: 'مشغل ورشة صيانة هندسة', Component: Wrench },
  { key: 'Cog', label: 'ميكانيك وآلات', keywords: 'ميكانيك ترس صناعة الة', Component: Cog },
  { key: 'Zap', label: 'كهرباء وطاقة', keywords: 'كهرباء طاقة الكترونيات', Component: Zap },
  { key: 'FlaskConical', label: 'مختبرات وكيمياء', keywords: 'مختبر كيمياء تجربة', Component: FlaskConical },
  { key: 'Microscope', label: 'طب حيوي وبحث', keywords: 'مختبر طبي بحث علمي', Component: Microscope },
  { key: 'Atom', label: 'نووي وفيزياء', keywords: 'نووي فيزياء علوم ذرة', Component: Atom },
  { key: 'Building2', label: 'مباني ومدني', keywords: 'مبنى مدني عمارة انشاءات', Component: Building2 },
  { key: 'Landmark', label: 'أنظمة وقوانين', keywords: 'قانون نظام تعليمات كلية', Component: Landmark },
  { key: 'Library', label: 'مكتبة ومراجع', keywords: 'مكتبة كتب مراجع ملخصات', Component: Library },
  { key: 'PenTool', label: 'رسم وتصميم', keywords: 'رسم تصميم هندسي اوتوكاد', Component: PenTool },
  { key: 'Laptop', label: 'برامج وتقنية', keywords: 'برنامج كمبيوتر تطبيق كود', Component: Laptop },
  { key: 'Video', label: 'فيديوهات وشروحات', keywords: 'فيديو شرح محاضرة تسجيل', Component: Video },
  { key: 'Camera', label: 'صور ومعرض', keywords: 'صورة معرض تصوير', Component: Camera },
  { key: 'Download', label: 'تحميلات', keywords: 'تحميل تنزيل ملفات', Component: Download },
  { key: 'Link2', label: 'روابط مهمة', keywords: 'رابط سريع خارجي', Component: Link2 },
  { key: 'ExternalLink', label: 'بوابة خارجية', keywords: 'بوابة موقع خارجي', Component: ExternalLink },
  { key: 'Globe', label: 'موقع إلكتروني', keywords: 'انترنت موقع ويب', Component: Globe },
  { key: 'HelpCircle', label: 'أسئلة شائعة', keywords: 'سؤال مساعدة شرح', Component: HelpCircle },
  { key: 'LifeBuoy', label: 'دعم وإرشاد', keywords: 'دعم مساعدة ارشاد', Component: LifeBuoy },
  { key: 'Lightbulb', label: 'نصائح وأفكار', keywords: 'نصيحة فكرة ارشادات', Component: Lightbulb },
  { key: 'Briefcase', label: 'تدريب ووظائف', keywords: 'تدريب عمل وظيفة ميداني', Component: Briefcase },
  { key: 'CheckCircle2', label: 'إنجاز ومهام', keywords: 'مهمة متطلبات تخرج', Component: CheckCircle2 },
  { key: 'Shield', label: 'سياسات وضمان', keywords: 'امان سياسة تعليمات', Component: Shield },
  { key: 'Clock', label: 'أوقات ودوام', keywords: 'وقت دوام ساعات', Component: Clock },
  { key: 'Bookmark', label: 'مختارات مهمة', keywords: 'مهم مفضل حفظ', Component: Bookmark },
  { key: 'Star', label: 'مميز', keywords: 'مميز نجمة افضل', Component: Star },
  { key: 'Heart', label: 'مبادرات وتطوع', keywords: 'تطوع مبادرة خير', Component: Heart },
  { key: 'Mail', label: 'بريد وتواصل', keywords: 'ايميل بريد رسالة', Component: Mail },
  { key: 'Phone', label: 'أرقام مهمة', keywords: 'هاتف رقم تواصل', Component: Phone },
  { key: 'Layers', label: 'قسم عام', keywords: 'عام طبقات خدمة', Component: Layers },
];

const BUILT_IN_ICON_MAP = new Map<string, BuiltInCategoryIconOption>(
  CATEGORY_ICON_OPTIONS.map((opt) => [opt.key.toLowerCase(), opt])
);

const DEFAULT_ICON_BY_CAT_ID: Record<string, string> = {
  academic: 'GraduationCap',
  'university-calendar': 'Calendar',
  'study-plans': 'BookOpen',
  specializations: 'Cpu',
  'admission-rates': 'TrendingUp',
  registration: 'ClipboardList',
  freshers: 'Smile',
  guides: 'MapPin',
  news: 'Bell',
  resources: 'FolderOpen',
  social: 'Share2',
};

export const resolveCategoryIconKey = (catId?: string, iconName?: string): string => {
  const trimmed = (iconName || '').trim();
  if (trimmed.startsWith('custom:')) return trimmed;
  if (trimmed && trimmed.toLowerCase() !== 'layers' && BUILT_IN_ICON_MAP.has(trimmed.toLowerCase())) {
    return trimmed;
  }
  const byId = catId ? DEFAULT_ICON_BY_CAT_ID[catId.toLowerCase()] : undefined;
  if (byId) return byId;
  return trimmed || 'Layers';
};

export const isSafeCustomIconUrl = (rawUrl?: string): string => {
  const url = (rawUrl || '').trim();
  if (!url) return '';
  if (
    url.startsWith('data:image/png;base64,') ||
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/webp;base64,') ||
    url.startsWith('data:image/svg+xml;')
  ) {
    return url;
  }
  return sanitizeImageUrl(url);
};

export const getCategoryIconLabel = (
  iconName: string,
  customIcons?: CustomCategoryIcon[],
  catId?: string
): string => {
  const key = resolveCategoryIconKey(catId, iconName);
  if (key.startsWith('custom:')) {
    const targetId = key.slice('custom:'.length);
    const found = (customIcons || []).find((i) => i.id === targetId);
    return found ? found.label : 'أيقونة مخصصة';
  }
  const builtIn = BUILT_IN_ICON_MAP.get(key.toLowerCase());
  return builtIn ? builtIn.label : 'أيقونة افتراضية';
};

/**
 * Renders a transparent-background icon (burgundy via currentColor/className by default).
 * Built-in Lucide icons render directly; custom uploaded/URL icons render safely via CSS mask or <img>.
 */
export const renderCategoryIcon = (
  iconName: string,
  className = 'w-6 h-6 text-[#6A000C]',
  options?: {
    catId?: string;
    customIcons?: CustomCategoryIcon[];
    strokeWidth?: number;
  }
): React.ReactNode => {
  const strokeWidth = options?.strokeWidth ?? 1.75;
  const key = resolveCategoryIconKey(options?.catId, iconName);

  if (key.startsWith('custom:')) {
    const targetId = key.slice('custom:'.length);
    const custom = (options?.customIcons || []).find((i) => i.id === targetId);
    const safeUrl = custom ? isSafeCustomIconUrl(custom.dataUrl) : '';
    if (custom && safeUrl) {
      if (custom.tintable !== false) {
        const quotedUrl = `url("${safeUrl.replace(/"/g, '%22')}")`;
        return (
          <span
            aria-hidden="true"
            className={`inline-block shrink-0 bg-current ${className}`}
            style={{
              WebkitMaskImage: quotedUrl,
              maskImage: quotedUrl,
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
            }}
          />
        );
      }
      return (
        <img
          src={safeUrl}
          alt=""
          aria-hidden="true"
          className={`inline-block shrink-0 object-contain select-none ${className}`}
          draggable={false}
        />
      );
    }
  }

  const found = BUILT_IN_ICON_MAP.get(key.toLowerCase());
  const IconComp = found ? found.Component : Layers;
  return <IconComp className={className} strokeWidth={strokeWidth} aria-hidden />;
};

/**
 * Safely sanitizes an uploaded SVG string by stripping scripts, event handlers, foreignObject, and unsafe URIs.
 */
const sanitizeSvgMarkupToDataUrl = (svgText: string): string => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('ملف SVG غير صالح');
  }
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== 'svg') {
    throw new Error('الملف لا يحتوي على رسم SVG صحيح');
  }

  const forbiddenTags = ['script', 'foreignobject', 'iframe', 'object', 'embed', 'style', 'link'];
  forbiddenTags.forEach((tag) => {
    doc.querySelectorAll(tag).forEach((el) => el.remove());
  });

  doc.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
      } else if ((name === 'href' || name === 'xlink:href' || name === 'src') && !val.startsWith('#')) {
        el.removeAttribute(attr.name);
      }
    });
  });

  if (!svg.getAttribute('xmlns')) {
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const serialized = new XMLSerializer().serializeToString(svg);
  const encoded = encodeURIComponent(serialized)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  return `data:image/svg+xml;utf8,${encoded}`;
};

/**
 * Processes an uploaded icon file (SVG / PNG / WebP / JPEG) into a lightweight, safe data URL.
 */
export const processUploadedCategoryIcon = (
  file: File
): Promise<{ dataUrl: string; tintable: boolean; suggestedLabel: string }> =>
  new Promise((resolve, reject) => {
    const rawName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
    const suggestedLabel = rawName.slice(0, 28) || 'أيقونة جديدة';
    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');

    if (isSvg) {
      if (file.size > 40 * 1024) {
        reject(new Error('حجم ملف SVG كبير جداً (الحد الأقصى 40 كيلوبايت)'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const text = String(reader.result || '');
          const dataUrl = sanitizeSvgMarkupToDataUrl(text);
          resolve({ dataUrl, tintable: true, suggestedLabel });
        } catch (err) {
          reject(err instanceof Error ? err : new Error('تعذر قراءة ملف SVG'));
        }
      };
      reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
      reader.readAsText(file, 'utf-8');
      return;
    }

    if (!file.type.startsWith('image/')) {
      reject(new Error('يُرجى اختيار صورة بصيغة SVG أو PNG أو WebP أو JPEG'));
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      reject(new Error('حجم الصورة كبير جداً (الحد الأقصى 3 ميجابايت)'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 128;
        const scale = Math.min(1, MAX_DIM / Math.max(img.width || MAX_DIM, img.height || MAX_DIM));
        const targetW = Math.max(1, Math.round((img.width || MAX_DIM) * scale));
        const targetH = Math.max(1, Math.round((img.height || MAX_DIM) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة في المتصفح'));
          return;
        }
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/png');
        resolve({ dataUrl, tintable: false, suggestedLabel });
      };
      img.onerror = () => reject(new Error('تعذر تحميل الصورة المختارة'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.readAsDataURL(file);
  });

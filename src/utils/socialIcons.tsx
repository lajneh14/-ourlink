import React from 'react';
import { SocialLink } from '../types';
import {
  Instagram,
  Send,
  MessageCircle,
  Facebook,
  Youtube,
  Globe,
  Share2,
  Video,
  Users,
  Mail,
  Phone,
  Link2,
  BookOpen,
  MapPin,
  AtSign,
  Megaphone,
} from 'lucide-react';

export interface SocialIconOption {
  key: string;
  label: string;
  platform: SocialLink['platform'];
}

export const SOCIAL_ICON_OPTIONS: SocialIconOption[] = [
  { key: 'Facebook', label: 'فيسبوك', platform: 'facebook' },
  { key: 'Instagram', label: 'إنستغرام', platform: 'instagram' },
  { key: 'Send', label: 'تيليجرام', platform: 'telegram' },
  { key: 'MessageCircle', label: 'واتساب', platform: 'whatsapp' },
  { key: 'Youtube', label: 'يوتيوب', platform: 'youtube' },
  { key: 'Video', label: 'تيك توك / فيديو', platform: 'other' },
  { key: 'Share2', label: 'منصة X', platform: 'other' },
  { key: 'Users', label: 'جروب طلابي', platform: 'other' },
  { key: 'Globe', label: 'موقع إلكتروني', platform: 'website' },
  { key: 'Mail', label: 'بريد إلكتروني', platform: 'other' },
  { key: 'Phone', label: 'هاتف / تواصل', platform: 'other' },
  { key: 'Link2', label: 'رابط مباشر', platform: 'other' },
  { key: 'BookOpen', label: 'منصة تعليمية', platform: 'other' },
  { key: 'MapPin', label: 'خريطة / موقع', platform: 'other' },
  { key: 'AtSign', label: 'حساب رسمي', platform: 'other' },
  { key: 'Megaphone', label: 'قناة أخبار', platform: 'other' },
];

export const renderSocialIcon = (
  iconName: string,
  className = 'w-4 h-4 text-white',
  strokeWidth = 1.6
): React.ReactNode => {
  const iconProps = { className, strokeWidth };
  switch ((iconName || '').toLowerCase()) {
    case 'instagram':
      return <Instagram {...iconProps} />;
    case 'send':
    case 'telegram':
      return <Send {...iconProps} />;
    case 'messagecircle':
    case 'messagesquare':
    case 'whatsapp':
      return <MessageCircle {...iconProps} />;
    case 'facebook':
      return <Facebook {...iconProps} />;
    case 'youtube':
      return <Youtube {...iconProps} />;
    case 'video':
    case 'tiktok':
      return <Video {...iconProps} />;
    case 'share2':
    case 'x':
    case 'twitter':
      return <Share2 {...iconProps} />;
    case 'users':
    case 'group':
      return <Users {...iconProps} />;
    case 'mail':
    case 'email':
      return <Mail {...iconProps} />;
    case 'phone':
      return <Phone {...iconProps} />;
    case 'link2':
    case 'link':
      return <Link2 {...iconProps} />;
    case 'bookopen':
    case 'lms':
      return <BookOpen {...iconProps} />;
    case 'mappin':
    case 'location':
      return <MapPin {...iconProps} />;
    case 'atsign':
    case 'social':
      return <AtSign {...iconProps} />;
    case 'megaphone':
    case 'channel':
      return <Megaphone {...iconProps} />;
    case 'globe':
    case 'website':
    default:
      return <Globe {...iconProps} />;
  }
};

export const getSocialIconLabel = (iconName: string): string => {
  const lower = (iconName || '').toLowerCase();
  const found = SOCIAL_ICON_OPTIONS.find(
    (opt) => opt.key.toLowerCase() === lower || opt.platform.toLowerCase() === lower
  );
  return found ? found.label : 'موقع إلكتروني';
};

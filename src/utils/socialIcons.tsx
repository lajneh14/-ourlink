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

export const renderSocialIcon = (iconName: string, className = 'w-4 h-4 text-white'): React.ReactNode => {
  switch ((iconName || '').toLowerCase()) {
    case 'instagram':
      return <Instagram className={className} />;
    case 'send':
    case 'telegram':
      return <Send className={className} />;
    case 'messagecircle':
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'facebook':
      return <Facebook className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'video':
    case 'tiktok':
      return <Video className={className} />;
    case 'share2':
    case 'x':
    case 'twitter':
      return <Share2 className={className} />;
    case 'users':
    case 'group':
      return <Users className={className} />;
    case 'mail':
    case 'email':
      return <Mail className={className} />;
    case 'phone':
      return <Phone className={className} />;
    case 'link2':
    case 'link':
      return <Link2 className={className} />;
    case 'bookopen':
    case 'lms':
      return <BookOpen className={className} />;
    case 'mappin':
    case 'location':
      return <MapPin className={className} />;
    case 'atsign':
    case 'social':
      return <AtSign className={className} />;
    case 'megaphone':
    case 'channel':
      return <Megaphone className={className} />;
    case 'globe':
    case 'website':
    default:
      return <Globe className={className} />;
  }
};

export const getSocialIconLabel = (iconName: string): string => {
  const lower = (iconName || '').toLowerCase();
  const found = SOCIAL_ICON_OPTIONS.find(
    (opt) => opt.key.toLowerCase() === lower || opt.platform.toLowerCase() === lower
  );
  return found ? found.label : 'موقع إلكتروني';
};

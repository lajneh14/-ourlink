export type ResourceType =
  | 'link'
  | 'text'
  | 'pdf'
  | 'word'
  | 'excel'
  | 'docs'
  | 'drive'
  | 'form'
  | 'image'
  | 'video'
  | 'channel'
  | 'internal';

export interface ResourceAttachment {
  id: string;
  label: string;
  kind: ResourceType;
  url?: string;
  textContent?: string;
  fileDataUrl?: string;
  fileName?: string;
  fileSize?: string;
}

export type ContentDisplayMode =
  | 'cards'
  | 'inline_full'
  | 'list'
  | 'accordion'
  | 'all';

export type ContentFormatMode =
  | 'all'
  | 'text'
  | 'file'
  | 'link'
  | 'text_and_file'
  | 'text_and_link'
  | 'file_and_link';

export type ResourcePresentationStyle =
  | 'auto'
  | 'modal'
  | 'inline'
  | 'direct'
  | 'all';

export interface Resource {
  id: string;
  categoryId: string;
  title: string;
  description: string;
  type: ResourceType;
  url: string;
  textContent?: string;
  fileDataUrl?: string;
  fileName?: string;
  attachments?: ResourceAttachment[];
  displayStyle?: ResourcePresentationStyle;
  fileSize?: string;
  icon?: string;
  isAvailable: boolean;
  isFeatured?: boolean;
  specialization?: string;
  year?: string;
  updatedAt: string;
  downloadsCount?: number;
  viewsCount?: number;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  iconName: string;
  color: string;
  order: number;
  isActive: boolean;
  displayMode?: ContentDisplayMode;
  contentFormat?: ContentFormatMode;
  allowViewerModeSwitch?: boolean;
  introText?: string;
  attachments?: ResourceAttachment[];
}

export interface HeroStatConfig {
  id: string;
  label: string;
  value: number;
  suffix: string;
}

export interface SubSpecializationConfig {
  id: string;
  name: string;
  description: string;
  studies: string[];
  careers: string[];
  links: {
    studyPlan: string;
    resources: string;
    group: string;
  };
  displayMode?: 'cards' | 'inline_full' | 'accordion' | 'all';
  contentFormat?: ContentFormatMode;
  extraNotes?: string;
  attachments?: ResourceAttachment[];
  isActive?: boolean;
}

export interface DepartmentConfig {
  id: string;
  name: string;
  icon: 'electrical' | 'mechanical' | 'aero' | 'civil' | 'biomedical' | 'chemical' | 'industrial' | 'nuclear';
  description: string;
  studies: string[];
  careers: string[];
  links: {
    studyPlan: string;
    resources: string;
    group: string;
  };
  displayMode?: 'cards' | 'inline_full' | 'accordion' | 'all';
  contentFormat?: ContentFormatMode;
  extraNotes?: string;
  attachments?: ResourceAttachment[];
  subSpecializations?: SubSpecializationConfig[];
  isActive?: boolean;
}

export interface MenuTopicItem {
  id: string;
  label: string;
  target: string; // '#departments', '#calculators', '#sections', '#official-links', 'home', 'specializations', 'favourites', or external URL
  isActive?: boolean;
}

export interface MenuDirectoryItem {
  id: string;
  label: string;
  url: string;
  isActive?: boolean;
}

export interface SiteConfig {
  siteTitle: string;
  siteSubtitle: string;
  announcementText: string;
  showAnnouncement: boolean;
  logoUrl: string;
  transitionLogoUrl?: string;
  tasharukLogoUrl?: string;
  footerText: string;
  footerNote?: string;
  primaryColor: string;
  accentColor?: string;
  heroTitleBefore?: string;
  heroTitleHighlight?: string;
  heroSubtitle?: string;
  heroShowStats?: boolean;
  heroStats?: HeroStatConfig[];
  showDepartments?: boolean;
  departments?: DepartmentConfig[];
  deptHubTitle?: string;
  deptHubSubtitle?: string;
  deptStudiesHeading?: string;
  deptCareersHeading?: string;
  deptStudyPlanLabel?: string;
  deptResourcesLabel?: string;
  deptGroupLabel?: string;
  showMenuDrawer?: boolean;
  menuTitle?: string;
  menuSubtitle?: string;
  menuShowCalculators?: boolean;
  menuCalculatorsTitle?: string;
  menuTopicsTitle?: string;
  menuTopics?: MenuTopicItem[];
  menuShowTopics?: boolean;
  menuShowFavourites?: boolean;
  menuFavouritesLabel?: string;
  menuShowCustomItems?: boolean;
  menuCustomTitle?: string;
  menuCustomItems?: MenuDirectoryItem[];
  menuShowDepartments?: boolean;
  menuDepartmentsTitle?: string;
  menuShowCategories?: boolean;
  menuCategoriesTitle?: string;
  menuShowCategoryResources?: boolean;
  menuShowSocialLinks?: boolean;
  menuSocialTitle?: string;
  showGpaCalculator?: boolean;
  showLoansCalculator?: boolean;
  showSidebar?: boolean;
  showOfficialLinks?: boolean;
  calculatorsSectionTitle?: string;
  calculatorsSectionSubtitle?: string;
  gpaCalculatorTitle?: string;
  gpaCalculatorDesc?: string;
  gpaCalculatorCta?: string;
  gpaCalculatorUrl?: string;
  loansCalculatorTitle?: string;
  loansCalculatorDesc?: string;
  loansCalculatorCta?: string;
  loansCalculatorUrl?: string;
  sectionsTitle?: string;
  socialSectionTitle?: string;
  introText?: string;
}

export interface DatabaseSnapshot {
  id: string;
  timestamp: string;
  createdAt: number;
  label: string;
  isPermanent?: boolean; // اعتماد دائم
  data: {
    config: SiteConfig;
    categories: Category[];
    resources: Resource[];
    socialLinks: SocialLink[];
  };
}

export interface SocialLink {
  id: string;
  platform: 'facebook' | 'instagram' | 'telegram' | 'whatsapp' | 'youtube' | 'website' | 'other';
  title: string;
  url: string;
  icon: string;
  order: number;
  isActive?: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  username: string;
  action: string;
  details: string;
}

export interface AnalyticsData {
  totalVisits: number;
  deviceStats: { mobile: number; desktop: number; tablet: number };
  loginAttempts: { success: number; failed: number };
  downloadsCount: number;
  printsCount: number;
  calculatorUsage?: { gpa: number; loans: number };
  socialClicks?: { id: string; title: string; count: number }[];
  popularItems: { itemId: string; title: string; count: number }[];
  categoryVisits: { categoryId: string; count: number }[];
  recentLogs: AuditLog[];
}

export interface UserAccount {
  id?: string;
  username: string;
  passwordHash: string;
  role: 'admin' | 'super_admin' | 'master_owner';
  fullName: string;
  lastLogin?: string;
}

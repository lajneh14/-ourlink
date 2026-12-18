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
}

export interface HeroStatConfig {
  id: string;
  label: string;
  value: number;
  suffix: string;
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
  isActive?: boolean;
}

export interface SiteConfig {
  siteTitle: string;
  siteSubtitle: string;
  announcementText: string;
  showAnnouncement: boolean;
  logoUrl: string;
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
  deptStudiesHeading?: string;
  deptCareersHeading?: string;
  deptStudyPlanLabel?: string;
  deptResourcesLabel?: string;
  deptGroupLabel?: string;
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
  plainPassword?: string;
  role: 'admin' | 'super_admin' | 'master_owner';
  fullName: string;
  lastLogin?: string;
}

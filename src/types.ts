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

export type AcademicEventType = 'academic' | 'islamic' | 'holiday';

export interface AcademicEvent {
  id: string;
  title: string;
  targetDate: string;
  description?: string;
  isActive?: boolean;
  pinToTop?: boolean;
  eventType?: AcademicEventType;
  actionLabel?: string;
  actionUrl?: string;
  categoryId?: string;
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
  showAcademicCalendar?: boolean;
  introText?: string;
  attachments?: ResourceAttachment[];
}

export interface CustomCategoryIcon {
  id: string;
  label: string;
  dataUrl: string;
  tintable?: boolean;
}

export interface HeroStatConfig {
  id: string;
  label: string;
  value: number;
  suffix: string;
}

export type SubSpecDisplayMode =
  | 'cards'
  | 'two_column'
  | 'inline_full'
  | 'accordion'
  | 'tabs'
  | 'timeline'
  | 'all';

export type SubSpecFieldKind =
  | 'text'
  | 'list'
  | 'link'
  | 'file'
  | 'text_and_link'
  | 'text_and_file';

export type SubSpecFieldStyle = 'card' | 'highlight' | 'plain' | 'collapsed';

export interface SubSpecField {
  id: string;
  title: string;
  kind: SubSpecFieldKind;
  content?: string;
  url?: string;
  linkLabel?: string;
  fileDataUrl?: string;
  fileName?: string;
  layout?: 'full' | 'half';
  style?: SubSpecFieldStyle;
  isActive?: boolean;
}

export interface SubSpecSectionVisibility {
  description?: boolean;
  treePlan?: boolean;
  studies?: boolean;
  careers?: boolean;
  extraNotes?: boolean;
  attachments?: boolean;
  studyPlanLink?: boolean;
  resourcesLink?: boolean;
  groupLink?: boolean;
}

export interface SubSpecTreePlan {
  title?: string;
  url?: string;
  fileDataUrl?: string;
  fileName?: string;
  note?: string;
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
  displayMode?: SubSpecDisplayMode;
  contentFormat?: ContentFormatMode;
  extraNotes?: string;
  attachments?: ResourceAttachment[];
  treePlan?: SubSpecTreePlan;
  sectionVisibility?: SubSpecSectionVisibility;
  customFields?: SubSpecField[];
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

export interface FooterLinkItem {
  id: string;
  label: string;
  target: string; // 'home' | 'specializations' | 'favourites' | 'gpa' | 'loans' | '#calculators' | '#sections' | '#official-links' | 'cat:<id>' | external URL
  isActive?: boolean;
}

export interface SiteConfig {
  siteTitle: string;
  siteSubtitle: string;
  announcementText: string;
  showAnnouncement: boolean;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  logoUrl: string;
  transitionLogoUrl?: string;
  tasharukLogoUrl?: string;
  footerText: string;
  footerNote?: string;
  footerBgColor?: string;
  footerNoticeBgColor?: string;
  footerAccentColor?: string;
  footerLogoMode?: 'colored_icon' | 'colored_full' | 'white' | 'custom';
  footerLogoBadge?: boolean;
  footerShowCommitteeLogo?: boolean;
  footerShowTasharukLogo?: boolean;
  footerCommitteeLogoUrl?: string;
  footerTasharukLogoUrl?: string;
  footerShowBrowse?: boolean;
  footerBrowseTitle?: string;
  footerBrowseLinks?: FooterLinkItem[];
  footerShowCategories?: boolean;
  footerCategoriesLimit?: number;
  footerShowSocials?: boolean;
  footerSocialTitle?: string;
  footerSocialStyle?: 'circle' | 'rounded' | 'solid';
  footerShowCopyright?: boolean;
  footerCopyrightText?: string;
  footerShowDomain?: boolean;
  footerDomainText?: string;
  fxEnableIntro?: boolean;
  fxEnableBlueprintHero?: boolean;
  fxEnableMobileDock?: boolean;
  fxEnableSpotlight?: boolean;
  fxEnableTiltCards?: boolean;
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
  deptCompassTitle?: string;
  deptCompassSubtitle?: string;
  deptCompassAllLabel?: string;
  deptCompassDialTitle?: string;
  deptCompassDialHint?: string;
  deptSubsHeading?: string;
  deptNoSubsText?: string;
  deptSubCtaLabel?: string;
  showDeptDescription?: boolean;
  deptStudiesHeading?: string;
  deptCareersHeading?: string;
  deptDescriptionHeading?: string;
  deptTreePlanHeading?: string;
  deptStudyPlanLabel?: string;
  deptResourcesLabel?: string;
  deptGroupLabel?: string;
  deptNotesHeading?: string;
  deptAttachmentsHeading?: string;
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
  gpaCalculatorPage?: GpaCalculatorAdminConfig;
  loansCalculatorPage?: LoansCalculatorAdminConfig;
  sectionsTitle?: string;
  sectionsSubtitle?: string;
  sectionBrowseLabel?: string;
  sectionSoonLabel?: string;
  socialSectionTitle?: string;
  socialSectionSubtitle?: string;
  navDepartmentsLabel?: string;
  navCalculatorsLabel?: string;
  searchPlaceholder?: string;
  introText?: string;
  showAcademicCalendar?: boolean;
  showTopCalendarReminders?: boolean;
  academicEvents?: AcademicEvent[];
  calendarEyebrow?: string;
  calendarSectionTitle?: string;
  calendarSectionSubtitle?: string;
  calendarHideEnded?: boolean;
  calendarEndedBadgeText?: string;
  calendarEmptyText?: string;
  calendarCategoryInitialized?: boolean;
  defaultSubSpecsInitializedV1?: boolean;
  servicesRenamedV1?: boolean;
  homeSubtitlesClearedV2?: boolean;
  customCategoryIcons?: CustomCategoryIcon[];
}

export interface GpaCalculatorAdminConfig {
  siteName?: string;
  subtitle?: string;
  disclaimerTitle?: string;
  disclaimerText?: string;
  footerText?: string;
  heroTitle?: string;
  calculatorTitle?: string;
  calculatorSubtitle?: string;
  resultTitle?: string;
  eligibilityTitle?: string;
  eligibilityItems?: string[];
  questionOrder?: ('university' | 'mode' | 'previous' | 'courses')[];
  hiddenSections?: ('disclaimer' | 'calculator' | 'eligibility' | 'links')[];
  swapColumns?: boolean;
  desktopLayout?: 'two_columns' | 'stacked';
  desktopGridColumns?: '2' | '1';
  mobileUnifiedCard?: boolean;
  footerLogosLayout?: 'between' | 'inside';
  showWatermark?: boolean;
  showFooterLogos?: boolean;
  showHeaderLogos?: boolean;
  showHeaderBackButton?: boolean;
  showHeaderLoansButton?: boolean;
  showLoansLinkCard?: boolean;
  loansLinkTitle?: string;
  loansLinkSubtitle?: string;
  showProgressBar?: boolean;
  showRetakeOption?: boolean;
  showResultBreakdown?: boolean;
  showBreakdownButton?: boolean;
  showScoreMeter?: boolean;
  showPrintButtons?: boolean;
  showEligibilityTable?: boolean;
  retakeSemesterNote?: string;
  cumulativeOptionTitle?: string;
  cumulativeOptionNote?: string;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
}

export interface LoansCalculatorAdminConfig {
  siteTitle?: string;
  siteSubtitle?: string;
  disclaimerTitle?: string;
  disclaimerText?: string;
  footerLine?: string;
  formHeading?: string;
  formSubheading?: string;
  resultHeading?: string;
  schoolDistrictNote?: string;
  foreignDistrictNote?: string;
  foreignGpaEquivalencyNote?: string;
  multiBranchGeneralNote?: string;
  multiBranchSelectedNote?: string;
  siblingsNoteText?: string;
  humanitarianNoteText?: string;
  showSchoolDistrictNote?: boolean;
  showForeignDistrictNote?: boolean;
  showForeignGpaEquivalencyNote?: boolean;
  showMultiBranchGeneralNote?: boolean;
  showMultiBranchSelectedNote?: boolean;
  showSelectedDistrictMeta?: boolean;
  showInstitutionMeta?: boolean;
  showSiblingsNote?: boolean;
  showHumanitarianNote?: boolean;
  eligibilityTitle?: string;
  eligibilityConditions?: string[];
  showCalculatorLink?: boolean;
  calculatorLinkTitle?: string;
  calculatorLinkSubtitle?: string;
  showHeaderBackButton?: boolean;
  showHeaderGpaButton?: boolean;
  showBreakdownDetails?: boolean;
  showBreakdownButton?: boolean;
  showScoreMeter?: boolean;
  showPrintButtons?: boolean;
  desktopGridColumns?: '2' | '1';
  mobileUnifiedCard?: boolean;
  footerLogosLayout?: 'between' | 'inside';
  showWatermark?: boolean;
  showFooterLogos?: boolean;
  swapColumns?: boolean;
  hiddenSections?: ('disclaimer' | 'calculator' | 'eligibility')[];
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  scoring?: {
    academicMax?: number;
    academicMin?: number;
    siblingsPerBrother?: number;
    siblingsMax?: number;
    aidPoints?: number;
    geoSameDistrict?: number;
    geoSameGovernorate?: number;
    geoSameRegion?: number;
    geoDifferentRegion?: number;
    humanitarianPoints?: number;
  };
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
  departmentVisits?: { deptId: string; name: string; count: number }[];
  specializationVisits?: { subId: string; deptId: string; name: string; count: number }[];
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

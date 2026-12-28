import {
  LOANS_GRANTS_DATA,
  LoansBranchItem,
  LoansInstitutionItem,
} from '../data/loansGrantsData';
import { LoansCalculatorAdminConfig } from '../types';
import { formatDateArabic, parseFlexibleNumber, toArabicDigits } from '../utils/arabicNumbers';
import { BRAND_LOGOS } from '../data/defaultConfig';
import { sanitizeImageUrl } from '../utils/sanitizeUrl';

export type CertificateType = 'jordanian' | 'non_jordanian' | '';
export type InstitutionType = 'university' | 'college' | '';
export type StudentStatus = 'freshman' | 'continuing' | '';
export type MajorType = 'medicine_dentistry' | 'other' | '';
export type YesNo = 'yes' | 'no' | '';
export type SiblingsCount = '1' | '2' | '3plus' | '';
export type HumanitarianCaseId =
  | 'none'
  | 'residence_change'
  | 'both_parents_deceased'
  | 'divorce_or_widow'
  | 'breadwinner_disability';

export interface LoansFormState {
  certificateType: CertificateType;
  schoolDistrictKey: string; // "govId::districtName"
  institutionType: InstitutionType;
  institutionId: string;
  branchId: string;
  studentStatus: StudentStatus;
  majorType: MajorType;
  gpa: string;
  hasSiblings: YesNo;
  siblingsCount: SiblingsCount;
  hasAid: YesNo;
  humanitarianCase: HumanitarianCaseId;
}

export const INITIAL_LOANS_FORM_STATE: LoansFormState = {
  certificateType: '',
  schoolDistrictKey: '',
  institutionType: '',
  institutionId: '',
  branchId: '',
  studentStatus: '',
  majorType: '',
  gpa: '',
  hasSiblings: '',
  siblingsCount: '',
  hasAid: '',
  humanitarianCase: 'none',
};

export interface DistrictOption {
  key: string; // `${govId}::${district}`
  district: string;
  governorate: string;
  governorateId: string;
  region: string;
  regionId: string;
  label: string;
}

export const ALL_JORDAN_DISTRICTS: DistrictOption[] = LOANS_GRANTS_DATA.regions.flatMap((reg) =>
  reg.governorates.flatMap((gov) =>
    gov.districts.map((district) => ({
      key: `${gov.id}::${district}`,
      district,
      governorate: gov.name,
      governorateId: gov.id,
      region: reg.name,
      regionId: reg.id,
      label: `${district} — ${gov.name}`,
    }))
  )
);

export function getInstitutionsByType(type: InstitutionType): readonly LoansInstitutionItem[] {
  if (!type) return [];
  return LOANS_GRANTS_DATA.institutions.filter((inst) => inst.category === type);
}

export function resolveSelectedInstitution(institutionId: string): LoansInstitutionItem | null {
  return (
    (LOANS_GRANTS_DATA.institutions.find((inst) => inst.id === institutionId) as
      | LoansInstitutionItem
      | undefined) ?? null
  );
}

export function resolveSelectedBranch(
  institution: LoansInstitutionItem | null,
  branchId: string
): LoansBranchItem | null {
  if (!institution) return null;
  if (institution.branches.length === 1) return institution.branches[0];
  return institution.branches.find((b) => b.id === branchId) ?? null;
}

export function resolveGpaFormulaInfo(
  state: LoansFormState,
  branch: LoansBranchItem | null,
  overrides?: LoansCalculatorAdminConfig['scoring']
) {
  const formulas = LOANS_GRANTS_DATA.scoring.academic.formulas;
  const maxPts = overrides?.academicMax ?? LOANS_GRANTS_DATA.scoring.academic.maxPoints;
  const minPts = overrides?.academicMin ?? LOANS_GRANTS_DATA.scoring.academic.minPoints;

  if (!state.institutionType || !state.studentStatus) {
    return {
      ready: false as const,
      title: 'المعدل',
      hint: 'اختر نوع المؤسسة وحالة الطالب أولاً.',
      min: 0,
      max: 100,
      isTawjihi: false,
      formulaKey: null as keyof typeof formulas | null,
      maxPoints: maxPts,
      minPoints: minPts,
    };
  }

  if (state.studentStatus === 'freshman') {
    const key = state.institutionType === 'college' ? 'tawjihi_college' : 'tawjihi_university';
    const f = formulas[key];
    return {
      ready: true as const,
      title:
        state.certificateType === 'non_jordanian'
          ? 'معدل الثانوية العامة (بعد المعادلة)'
          : 'معدل الثانوية العامة',
      hint: f.rangeText,
      min: f.min,
      max: f.max,
      basePoints: minPts,
      factor: f.factor,
      isTawjihi: true,
      formulaKey: key,
      maxPoints: maxPts,
      minPoints: minPts,
    };
  }

  // continuing student — requires institution/branch to know exact scale (100, 4, or 4.2)
  if (!branch) {
    return {
      ready: false as const,
      title: state.majorType === 'medicine_dentistry' ? 'المعدل السنوي' : 'المعدل التراكمي',
      hint: 'اختر المؤسسة التعليمية والفرع لتحديد سلم المعدل.',
      min: 0,
      max: 100,
      isTawjihi: false,
      formulaKey: null as keyof typeof formulas | null,
      maxPoints: maxPts,
      minPoints: minPts,
    };
  }

  const gradingSystem = branch.gradingSystem;
  const f = formulas[gradingSystem];
  const gpaTitle = state.majorType === 'medicine_dentistry' ? 'المعدل السنوي' : 'المعدل التراكمي';
  return {
    ready: true as const,
    title: gpaTitle,
    hint: f.rangeText,
    min: f.min,
    max: f.max,
    basePoints: minPts,
    factor: f.factor,
    isTawjihi: false,
    formulaKey: gradingSystem,
    maxPoints: maxPts,
    minPoints: minPts,
  };
}

export interface LoansValidationErrors {
  certificateType?: string;
  schoolDistrictKey?: string;
  institutionType?: string;
  institutionId?: string;
  branchId?: string;
  studentStatus?: string;
  majorType?: string;
  gpa?: string;
  hasSiblings?: string;
  siblingsCount?: string;
  hasAid?: string;
}

export interface LoansCalculationBreakdownItem {
  key: 'academic' | 'siblings' | 'aid' | 'geographic' | 'humanitarian';
  title: string;
  detail: string;
  points: number;
  maxPoints: number;
}

export interface LoansCalculationResult {
  completedRequired: number;
  totalRequired: number;
  progressPercent: number;
  isFormValid: boolean;
  errors: LoansValidationErrors;
  errorMessages: string[];
  academicPoints: number;
  siblingsPoints: number;
  aidPoints: number;
  geoPoints: number;
  humanitarianPoints: number;
  baseTotalPoints: number;
  finalTotalPoints: number;
  maxScalePoints: number;
  hasHumanitarianBonus: boolean;
  breakdown: LoansCalculationBreakdownItem[];
  summaryLines: {
    certificateLabel: string;
    districtLabel: string;
    districtMetaLabel: string;
    institutionLabel: string;
    branchLabel: string;
    branchMetaLabel: string;
    statusLabel: string;
    geoRelationLabel: string;
  };
}

export function computeLoansFormProgress(
  state: LoansFormState,
  institution: LoansInstitutionItem | null
) {
  const needsBranch = Boolean(institution && institution.branches.length > 1);
  const needsMajor = state.studentStatus === 'continuing';
  const needsSiblingsCount = state.hasSiblings === 'yes';

  let totalRequired = 7; // certificateType, schoolDistrict, institutionType, institutionId, studentStatus, gpa, hasSiblings (+1 hasAid = 8? Wait let's check exact 7 base)
  // Live site exact count: certificateType (optional? no required!), schoolDistrict, institutionType, institutionId, studentStatus, gpa, hasSiblings, hasAid = 8 minus?
  // Wait let's match exact field counting:
  const checks: boolean[] = [
    Boolean(state.certificateType),
    Boolean(state.schoolDistrictKey),
    Boolean(state.institutionType),
    Boolean(state.institutionId),
    Boolean(state.studentStatus),
    parseFlexibleNumber(state.gpa) !== null,
    Boolean(state.hasSiblings),
    Boolean(state.hasAid),
  ];

  totalRequired = checks.length;
  let completedRequired = checks.filter(Boolean).length;

  if (needsBranch) {
    totalRequired += 1;
    if (state.branchId) completedRequired += 1;
  }
  if (needsMajor) {
    totalRequired += 1;
    if (state.majorType) completedRequired += 1;
  }
  if (needsSiblingsCount) {
    totalRequired += 1;
    if (state.siblingsCount) completedRequired += 1;
  }

  return {
    completedRequired,
    totalRequired,
    progressPercent: Math.round((completedRequired / totalRequired) * 100),
  };
}

export function calculateLoansPoints(
  state: LoansFormState,
  adminOverrides?: LoansCalculatorAdminConfig
): LoansCalculationResult {
  const scoringOverrides = adminOverrides?.scoring;
  const institution = resolveSelectedInstitution(state.institutionId);
  const branch = resolveSelectedBranch(institution, state.branchId);
  const districtObj =
    ALL_JORDAN_DISTRICTS.find((d) => d.key === state.schoolDistrictKey) ?? null;

  const progress = computeLoansFormProgress(state, institution);
  const errors: LoansValidationErrors = {};
  const errorMessages: string[] = [];

  if (!state.certificateType) {
    errors.certificateType = 'يرجى اختيار نوع شهادة الثانوية العامة.';
    errorMessages.push(errors.certificateType);
  }
  if (!state.schoolDistrictKey || !districtObj) {
    errors.schoolDistrictKey =
      state.certificateType === 'non_jordanian'
        ? 'يرجى اختيار لواء مكان الإقامة الرسمي للأسرة داخل الأردن.'
        : 'يرجى اختيار لواء مدرسة الثانوية.';
    errorMessages.push(errors.schoolDistrictKey);
  }
  if (!state.institutionType) {
    errors.institutionType = 'يرجى اختيار نوع المؤسسة التعليمية.';
    errorMessages.push(errors.institutionType);
  }
  if (!state.institutionId || !institution) {
    errors.institutionId = 'يرجى اختيار المؤسسة التعليمية.';
    errorMessages.push(errors.institutionId);
  }
  if (institution && institution.branches.length > 1 && !branch) {
    errors.branchId = 'يرجى اختيار فرع المؤسسة التعليمية.';
    errorMessages.push(errors.branchId);
  }
  if (!state.studentStatus) {
    errors.studentStatus = 'يرجى تحديد حالة الطالب (مستجد أو غير مستجد).';
    errorMessages.push(errors.studentStatus);
  }
  if (state.studentStatus === 'continuing' && !state.majorType) {
    errors.majorType = 'يرجى تحديد التخصص للطلبة غير المستجدين.';
    errorMessages.push(errors.majorType);
  }

  const gpaInfo = resolveGpaFormulaInfo(state, branch, scoringOverrides);
  const parsedGpa = parseFlexibleNumber(state.gpa);
  if (!gpaInfo.ready) {
    errors.gpa = 'يرجى استكمال اختيار المؤسسة التعليمية وحالة الطالب قبل إدخال المعدل.';
    errorMessages.push(errors.gpa);
  } else if (parsedGpa === null) {
    errors.gpa = 'يرجى إدخال المعدل بالأرقام العربية أو الإنجليزية.';
    errorMessages.push(errors.gpa);
  } else if (parsedGpa < gpaInfo.min || parsedGpa > gpaInfo.max) {
    if (parsedGpa < gpaInfo.min) {
      if (gpaInfo.formulaKey === 'scale_100') {
        errors.gpa = 'لا يُقبل المعدل أقل من 60% حسب شروط المنح والقروض (المسموح من 60 إلى 100).';
      } else if (gpaInfo.formulaKey === 'scale_4' || gpaInfo.formulaKey === 'scale_4_2') {
        errors.gpa = `لا يُقبل المعدل أقل من 2 حسب شروط المنح والقروض (المسموح من 2 إلى ${gpaInfo.max}).`;
      } else {
        errors.gpa = `المعدل أقل من الحد الأدنى المسموح (${gpaInfo.min}) لهذه المؤسسة.`;
      }
    } else {
      errors.gpa = `يجب ألا يتجاوز المعدل الحد الأعلى المسموح (${gpaInfo.max}) حسب نظام المؤسسة.`;
    }
    errorMessages.push(errors.gpa);
  }

  if (!state.hasSiblings) {
    errors.hasSiblings = 'يرجى تحديد ما إذا كان لديك إخوة على مقاعد الدراسة.';
    errorMessages.push(errors.hasSiblings);
  } else if (state.hasSiblings === 'yes' && !state.siblingsCount) {
    errors.siblingsCount = 'يرجى تحديد عدد الإخوة الدارسين.';
    errorMessages.push(errors.siblingsCount);
  }

  if (!state.hasAid) {
    errors.hasAid = 'يرجى تحديد حالة الاستفادة من المعونة الوطنية أو الدعم التكميلي.';
    errorMessages.push(errors.hasAid);
  }

  const isFormValid = errorMessages.length === 0;

  // Compute points live cleanly even while partially valid if needed, though official score requires valid submission
  const maxAcademic = scoringOverrides?.academicMax ?? LOANS_GRANTS_DATA.scoring.academic.maxPoints;
  const minAcademic = scoringOverrides?.academicMin ?? LOANS_GRANTS_DATA.scoring.academic.minPoints;
  let academicPoints = 0;
  let academicDetail = 'لم يُحتسب بعد';

  if (gpaInfo.ready && parsedGpa !== null && parsedGpa >= gpaInfo.min && parsedGpa <= gpaInfo.max) {
    // 4.2 scale is evaluated strictly inside 4.0 scale capped at maxAcademic
    const effectiveVal =
      gpaInfo.formulaKey === 'scale_4_2' ? Math.min(parsedGpa, 4) : parsedGpa;
    const raw = minAcademic + (effectiveVal - gpaInfo.min) * (gpaInfo.factor ?? 0);
    academicPoints = Math.max(minAcademic, Math.min(maxAcademic, Math.round(raw)));
    academicDetail =
      gpaInfo.formulaKey === 'scale_4_2'
        ? `معدل ${toArabicDigits(parsedGpa)} من ٤٫٢ (يُحتسب ضمن سلم ٤ بحد أقصى ${toArabicDigits(maxAcademic)})`
        : `معدل ${toArabicDigits(parsedGpa)} — ${gpaInfo.title}`;
  }

  const siblingsPerBrother =
    scoringOverrides?.siblingsPerBrother ?? LOANS_GRANTS_DATA.scoring.siblings.pointsPerSibling;
  const siblingsMax = scoringOverrides?.siblingsMax ?? LOANS_GRANTS_DATA.scoring.siblings.maxPoints;
  let siblingsPoints = 0;
  let siblingsDetail = 'لا يوجد إخوة على مقاعد الدراسة';
  if (state.hasSiblings === 'yes') {
    if (state.siblingsCount === '1') {
      siblingsPoints = Math.min(siblingsMax, siblingsPerBrother);
      siblingsDetail = `أخ واحد (${toArabicDigits(siblingsPoints)} نقطة — بواقع ${toArabicDigits(siblingsPerBrother)} للأخ الواحد)`;
    } else if (state.siblingsCount === '2' || state.siblingsCount === '3plus') {
      siblingsPoints = Math.min(siblingsMax, siblingsPerBrother * 2);
      siblingsDetail = `أكثر من أخ (${toArabicDigits(siblingsPoints)} نقطة — بحد أقصى أخوين)`;
    } else {
      siblingsDetail = 'يرجى تحديد عدد الإخوة';
    }
  }

  const aidMax = scoringOverrides?.aidPoints ?? LOANS_GRANTS_DATA.scoring.aid.maxPoints;
  const aidPoints = state.hasAid === 'yes' ? aidMax : 0;
  const aidDetail =
    state.hasAid === 'yes'
      ? 'مستفيد من المعونة الوطنية / الدعم التكميلي'
      : state.hasAid === 'no'
      ? 'غير مستفيد'
      : 'غير محدد';

  const geoSameDistrict =
    scoringOverrides?.geoSameDistrict ?? LOANS_GRANTS_DATA.scoring.geographic.rules.sameDistrict.points;
  const geoSameGov =
    scoringOverrides?.geoSameGovernorate ??
    LOANS_GRANTS_DATA.scoring.geographic.rules.sameGovernorate.points;
  const geoSameRegion =
    scoringOverrides?.geoSameRegion ?? LOANS_GRANTS_DATA.scoring.geographic.rules.sameRegion.points;
  const geoDifferentRegion =
    scoringOverrides?.geoDifferentRegion ??
    LOANS_GRANTS_DATA.scoring.geographic.rules.differentRegion.points;

  let geoPoints = 0;
  let geoDetail = 'اختر اللواء والجامعة للمقارنة الجغرافية';
  let geoRelationLabel = '—';

  if (districtObj && branch) {
    if (districtObj.district === branch.district && districtObj.governorate === branch.governorate) {
      geoPoints = geoSameDistrict;
      geoRelationLabel = LOANS_GRANTS_DATA.scoring.geographic.rules.sameDistrict.label;
      geoDetail = `${districtObj.district} هو نفسه لواء ${branch.name}`;
    } else if (districtObj.governorate === branch.governorate) {
      geoPoints = geoSameGov;
      geoRelationLabel = LOANS_GRANTS_DATA.scoring.geographic.rules.sameGovernorate.label;
      geoDetail = `محافظة ${districtObj.governorate} (${districtObj.district} ← ${branch.district})`;
    } else if (districtObj.region === branch.region) {
      geoPoints = geoSameRegion;
      geoRelationLabel = LOANS_GRANTS_DATA.scoring.geographic.rules.sameRegion.label;
      geoDetail = `${districtObj.region} (${districtObj.governorate} ← ${branch.governorate})`;
    } else {
      geoPoints = geoDifferentRegion;
      geoRelationLabel = LOANS_GRANTS_DATA.scoring.geographic.rules.differentRegion.label;
      geoDetail = `${districtObj.region} ← ${branch.region}`;
    }
  }

  const humanitarianMax =
    scoringOverrides?.humanitarianPoints ?? LOANS_GRANTS_DATA.scoring.humanitarian.pointsIfSelected;
  const selectedHum =
    LOANS_GRANTS_DATA.scoring.humanitarian.cases.find((c) => c.id === state.humanitarianCase) ??
    LOANS_GRANTS_DATA.scoring.humanitarian.cases[0];
  const hasHumanitarianBonus = state.humanitarianCase !== 'none';
  const humanitarianPoints = hasHumanitarianBonus ? humanitarianMax : 0;

  const baseTotalPoints = academicPoints + siblingsPoints + aidPoints + geoPoints;
  const finalTotalPoints = baseTotalPoints + humanitarianPoints;
  const baseScaleMax = maxAcademic + siblingsMax + aidMax + geoDifferentRegion;
  const maxScalePoints = hasHumanitarianBonus ? baseScaleMax + humanitarianMax : baseScaleMax;

  const breakdown: LoansCalculationBreakdownItem[] = [
    {
      key: 'academic',
      title: 'المعدل الأكاديمي',
      detail: academicDetail,
      points: academicPoints,
      maxPoints: maxAcademic,
    },
    {
      key: 'siblings',
      title: 'الإخوة على مقاعد الدراسة',
      detail: siblingsDetail,
      points: siblingsPoints,
      maxPoints: siblingsMax,
    },
    {
      key: 'aid',
      title: 'المعونة الوطنية / الدعم التكميلي',
      detail: aidDetail,
      points: aidPoints,
      maxPoints: aidMax,
    },
    {
      key: 'geographic',
      title: 'الموقع الجغرافي وبُعد اللواء',
      detail: geoDetail,
      points: geoPoints,
      maxPoints: geoDifferentRegion,
    },
  ];

  if (hasHumanitarianBonus) {
    breakdown.push({
      key: 'humanitarian',
      title: 'الحالة الإنسانية (نقاط إضافية)',
      detail: selectedHum.label,
      points: humanitarianPoints,
      maxPoints: humanitarianMax,
    });
  }

  return {
    ...progress,
    isFormValid,
    errors,
    errorMessages,
    academicPoints,
    siblingsPoints,
    aidPoints,
    geoPoints,
    humanitarianPoints,
    baseTotalPoints,
    finalTotalPoints,
    maxScalePoints,
    hasHumanitarianBonus,
    breakdown,
    summaryLines: {
      certificateLabel:
        state.certificateType === 'non_jordanian'
          ? 'غير أردنية'
          : state.certificateType === 'jordanian'
          ? 'أردنية'
          : '—',
      districtLabel: districtObj ? districtObj.district : '—',
      districtMetaLabel: districtObj
        ? `محافظة ${districtObj.governorate} • ${districtObj.region}`
        : '—',
      institutionLabel: institution?.name || '—',
      branchLabel: branch?.name || '—',
      branchMetaLabel: branch
        ? `اللواء: ${branch.district} • محافظة ${branch.governorate} • ${branch.gradingLabel}`
        : '—',
      statusLabel:
        state.studentStatus === 'freshman'
          ? 'مستجد'
          : state.studentStatus === 'continuing'
          ? `غير مستجد (${state.majorType === 'medicine_dentistry' ? 'طب / أسنان' : 'تخصص آخر'})`
          : '—',
      geoRelationLabel,
    },
  };
}

async function assetToDataUri(url: string): Promise<string> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : url);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function downloadLoansOfflineHtml(
  result: LoansCalculationResult,
  metaTitle: string,
  disclaimerTitle: string
): Promise<void> {
  const [rawEngLogo, rawTasharakLogo] = await Promise.all([
    assetToDataUri(BRAND_LOGOS.engineering),
    assetToDataUri(BRAND_LOGOS.tasharak),
  ]);
  const engLogoData = sanitizeImageUrl(rawEngLogo, '/assets/committee_logo.jpeg');
  const tasharakLogoData = sanitizeImageUrl(rawTasharakLogo, '/assets/tasharuk_logo.png');
  const generatedAt = formatDateArabic(new Date());

  const rowsHtml = result.breakdown
    .map(
      (item) => `
      <tr>
        <td><strong>${escapeHtml(item.title)}</strong></td>
        <td>${escapeHtml(item.detail)}</td>
        <td class="num">${toArabicDigits(item.points)} / ${toArabicDigits(item.maxPoints)}</td>
      </tr>`
    )
    .join('');

  const htmlDoc = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>تقرير نقاط المنح والقروض الداخلية</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 24px; font-family: 'Cairo', Tahoma, Arial, sans-serif; background: #fff9ef; color: #23080b; direction: rtl; }
  .sheet { max-width: 820px; margin: 0 auto; background: #fff; border: 2px solid rgba(94,0,11,.22); border-radius: 16px; padding: 28px; position: relative; overflow: hidden; }
  .watermark { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: .09; transform: rotate(-18deg); pointer-events: none; gap: 12px; }
  .watermark img { height: 84px; object-fit: contain; }
  .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #ffa800; padding-bottom: 16px; margin-bottom: 20px; position: relative; z-index: 1; }
  .logos { display: flex; gap: 10px; }
  .logos img { height: 54px; width: 54px; object-fit: contain; border-radius: 10px; background: #fff; padding: 4px; border: 1px solid rgba(94,0,11,.15); }
  .hero { background: linear-gradient(135deg, #5e000b, #960112); color: #fff; border-radius: 12px; padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; border-bottom: 4px solid #ffa800; margin-bottom: 18px; position: relative; z-index: 1; }
  .hero .val { font-size: 36px; font-weight: 800; color: #ffa800; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 18px; position: relative; z-index: 1; }
  th, td { border: 1px solid rgba(94,0,11,.16); padding: 10px 12px; text-align: right; font-size: 13px; }
  th { background: #5e000b; color: #fff; }
  .num { font-variant-numeric: tabular-nums; font-weight: 700; white-space: nowrap; }
  .meta-box { background: #fdf5e6; border: 1px solid rgba(94,0,11,.16); border-radius: 10px; padding: 12px 14px; font-size: 12.5px; line-height: 1.8; margin-bottom: 16px; position: relative; z-index: 1; }
  .actions { text-align: center; margin-bottom: 16px; }
  .btn-print { background: #960112; color: #fff; border: none; padding: 10px 24px; border-radius: 8px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; }
  .footer { border-top: 1px solid rgba(94,0,11,.16); padding-top: 12px; font-size: 12px; color: #5c3a3e; display: flex; justify-content: space-between; position: relative; z-index: 1; }
  @media print { body { background: #fff; padding: 0; } .actions { display: none; } }
</style>
</head>
<body>
  <div class="actions">
    <button class="btn-print" onclick="window.print()">طباعة النتيجة</button>
  </div>
  <div class="sheet">
    <div class="watermark">
      <div style="display:flex;gap:20px;"><img src="${engLogoData}" alt="" /><img src="${tasharakLogoData}" alt="" /></div>
      <span style="font-weight:700;color:#5e000b;">لجنة كلية الهندسة • التجمع الشبابي تشارك</span>
    </div>
    <div class="header">
      <div>
        <h1 style="margin:0 0 4px;font-size:20px;color:#5e000b;">شهادة تقدير نقاط المنح والقروض الداخلية</h1>
        <p style="margin:0;font-size:13px;color:#5c3a3e;">${escapeHtml(metaTitle)}</p>
      </div>
      <div class="logos">
        <img src="${engLogoData}" alt="لجنة كلية الهندسة" />
        <img src="${tasharakLogoData}" alt="التجمع الشبابي تشارك" />
      </div>
    </div>
    <div class="hero">
      <div>
        <div style="font-size:13px;opacity:.9;">المجموع الكلي التقديري</div>
        ${result.hasHumanitarianBonus ? `<div style="font-size:13px;margin-top:4px;">المجموع الأساسي بدون الحالة الإنسانية: ${toArabicDigits(result.baseTotalPoints)} من ${toArabicDigits(1000)}</div>` : ''}
      </div>
      <div class="val">${toArabicDigits(result.finalTotalPoints)} <span style="font-size:15px;color:#fff;">من ${toArabicDigits(result.maxScalePoints)}</span></div>
    </div>
    <table>
      <thead>
        <tr><th>المعيار</th><th>التفصيل</th><th>النقاط</th></tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="meta-box">
      <div><strong>نوع الشهادة:</strong> ${escapeHtml(result.summaryLines.certificateLabel)} &nbsp;|&nbsp; <strong>اللواء المعتمد:</strong> ${escapeHtml(result.summaryLines.districtLabel)}</div>
      <div><strong>المؤسسة والفرع:</strong> ${escapeHtml(result.summaryLines.institutionLabel)} — ${escapeHtml(result.summaryLines.branchLabel)}</div>
      <div><strong>حالة الطالب:</strong> ${escapeHtml(result.summaryLines.statusLabel)} &nbsp;|&nbsp; <strong>العلاقة الجغرافية:</strong> ${escapeHtml(result.summaryLines.geoRelationLabel)}</div>
    </div>
    <div class="footer">
      <span>تاريخ الإصدار: ${escapeHtml(generatedAt)}</span>
      <span>${escapeHtml(disclaimerTitle)}</span>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `loans-points-estimate-${Date.now()}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const COURSE_CATEGORIES = [
  'Engineering',
  'Medical',
  'Management',
  'Nursing',
  'Pharmacy',
  'Science',
  'Arts',
  'Commerce',
  'Computer Applications',
  'Diploma Courses',
  'Professional Courses',
] as const;

export const COLLEGE_TYPES = ['Government', 'Private', 'Autonomous'] as const;

export const COURSE_LEVELS = [
  'Undergraduate',
  'Postgraduate',
  'Diploma',
  'Professional',
] as const;

export const APPLICATION_STATUSES = [
  'pending',
  'under_review',
  'counselling',
  'approved',
  'rejected',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Pending Review',
  under_review: 'Under Review',
  counselling: 'Counselling Scheduled',
  approved: 'Admission Approved',
  rejected: 'Not Eligible / Closed',
};

export const STATUS_BADGE_CLASSES: Record<ApplicationStatus, string> = {
  pending: 'text-amber-700 bg-amber-50 border-amber-200',
  under_review: 'text-blue-700 bg-blue-50 border-blue-200',
  counselling: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  approved: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  rejected: 'text-red-700 bg-red-50 border-red-200',
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeMapsEmbedUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname === 'www.google.com' ||
      parsed.hostname === 'maps.google.com' ||
      parsed.hostname === 'google.com'
    );
  } catch {
    return false;
  }
}

export const GENERATED_IMAGES = {
  heroCampus: '/src/assets/images/hero_campus_1798466360326.jpg',
  engineering: '/src/assets/images/college_engineering_1798466360475.jpg',
  medical: '/src/assets/images/college_medical_1798466361268.jpg',
  management: '/src/assets/images/college_management_1798466362299.jpg',
  pharmacy: '/src/assets/images/college_pharmacy_1798466359218.jpg',
  counselling: '/src/assets/images/counselling_session_1798466364679.jpg',
} as const;

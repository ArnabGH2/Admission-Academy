export interface CourseDTO {
  id: number;
  collegeId: number;
  name: string;
  category: string;
  level: string;
  duration: string;
  annualTuitionFee: number;
  admissionFee: number;
  hostelFee: number;
  eligibility: string;
  intakeSeats: number;
  entranceExam: string;
  createdAt?: string;
}

export interface CollegeDTO {
  id: number;
  slug: string;
  name: string;
  shortCode: string;
  tagline: string;
  coverImage: string;
  galleryImages: string[];
  address: string;
  city: string;
  state: string;
  establishedYear: number;
  collegeType: string;
  affiliation: string;
  accreditation: string;
  website: string;
  contactPhone: string;
  contactEmail: string;
  about: string;
  facilities: string[];
  hostelAvailable: boolean;
  hostelDetails: string;
  labDetails: string;
  libraryDetails: string;
  placementAvailable: boolean;
  placementRate: string;
  avgPackage: string;
  highestPackage: string;
  topRecruiters: string[];
  isFeatured: boolean;
  courses?: CourseDTO[];
  startingFee?: number | null;
  categories?: string[];
  courseCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface TestimonialDTO {
  id: number;
  studentName: string;
  courseAndCollege: string;
  admissionYear: string;
  quote: string;
  outcome: string;
  displayOrder: number;
  isPublished: boolean;
}

export interface ApplicationDTO {
  id: number;
  referenceNo: string;
  studentName: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  qualification: string;
  boardOrUniversity: string;
  percentageOrScore: string;
  passingYear: string;
  preferredCollegeId: number | null;
  preferredCourseId: number | null;
  preferredCategory: string;
  hostelRequired: boolean;
  message: string;
  status: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
  collegeName?: string | null;
  courseName?: string | null;
}

export interface InquiryDTO {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface SiteSettingsMap {
  brandName: string;
  heroHeadline: string;
  heroSubheadline: string;
  aboutIntro: string;
  mission: string;
  vision: string;
  contactPhone: string;
  contactEmail: string;
  whatsappNumber: string;
  officeAddress: string;
  officeHours: string;
  mapsEmbedUrl: string;
  statsColleges: string;
  statsCourses: string;
  statsStudents: string;
  statsSuccessRate: string;
}

export interface AuthMeResponse {
  uid: string;
  email: string;
  name: string;
  role: string;
}

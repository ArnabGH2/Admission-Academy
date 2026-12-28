import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default(''),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const colleges = pgTable('colleges', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortCode: text('short_code').notNull(),
  tagline: text('tagline').notNull().default(''),
  coverImage: text('cover_image').notNull().default(''),
  galleryImages: jsonb('gallery_images').$type<string[]>().notNull().default([]),
  address: text('address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  establishedYear: integer('established_year').notNull(),
  collegeType: text('college_type').notNull(), // Government | Private | Autonomous
  affiliation: text('affiliation').notNull(),
  accreditation: text('accreditation').notNull(),
  website: text('website').notNull().default(''),
  contactPhone: text('contact_phone').notNull().default(''),
  contactEmail: text('contact_email').notNull().default(''),
  about: text('about').notNull(),
  facilities: jsonb('facilities').$type<string[]>().notNull().default([]),
  hostelAvailable: boolean('hostel_available').notNull().default(false),
  hostelDetails: text('hostel_details').notNull().default(''),
  labDetails: text('lab_details').notNull().default(''),
  libraryDetails: text('library_details').notNull().default(''),
  placementAvailable: boolean('placement_available').notNull().default(false),
  placementRate: text('placement_rate').notNull().default(''),
  avgPackage: text('avg_package').notNull().default(''),
  highestPackage: text('highest_package').notNull().default(''),
  topRecruiters: jsonb('top_recruiters').$type<string[]>().notNull().default([]),
  isFeatured: boolean('is_featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  collegeId: integer('college_id')
    .references(() => colleges.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  level: text('level').notNull(), // Undergraduate | Postgraduate | Diploma | Professional
  duration: text('duration').notNull(),
  annualTuitionFee: integer('annual_tuition_fee').notNull(),
  admissionFee: integer('admission_fee').notNull().default(0),
  hostelFee: integer('hostel_fee').notNull().default(0),
  eligibility: text('eligibility').notNull(),
  intakeSeats: integer('intake_seats').notNull().default(60),
  entranceExam: text('entrance_exam').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const applications = pgTable('applications', {
  id: serial('id').primaryKey(),
  referenceNo: text('reference_no').notNull().unique(),
  studentName: text('student_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  qualification: text('qualification').notNull(),
  boardOrUniversity: text('board_or_university').notNull().default(''),
  percentageOrScore: text('percentage_or_score').notNull(),
  passingYear: text('passing_year').notNull().default(''),
  preferredCollegeId: integer('preferred_college_id').references(() => colleges.id, {
    onDelete: 'set null',
  }),
  preferredCourseId: integer('preferred_course_id').references(() => courses.id, {
    onDelete: 'set null',
  }),
  preferredCategory: text('preferred_category').notNull().default(''),
  hostelRequired: boolean('hostel_required').notNull().default(false),
  message: text('message').notNull().default(''),
  status: text('status').notNull().default('pending'), // pending | under_review | counselling | approved | rejected
  adminNotes: text('admin_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  studentName: text('student_name').notNull(),
  courseAndCollege: text('course_and_college').notNull(),
  admissionYear: text('admission_year').notNull(),
  quote: text('quote').notNull(),
  outcome: text('outcome').notNull(),
  displayOrder: integer('display_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const inquiries = pgTable('inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  subject: text('subject').notNull().default('General Enquiry'),
  message: text('message').notNull(),
  status: text('status').notNull().default('open'), // open | resolved
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const collegesRelations = relations(colleges, ({ many }) => ({
  courses: many(courses),
  applications: many(applications),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  college: one(colleges, {
    fields: [courses.collegeId],
    references: [colleges.id],
  }),
  applications: many(applications),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  preferredCollege: one(colleges, {
    fields: [applications.preferredCollegeId],
    references: [colleges.id],
  }),
  preferredCourse: one(courses, {
    fields: [applications.preferredCourseId],
    references: [courses.id],
  }),
}));

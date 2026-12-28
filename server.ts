import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { asc, desc, eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import * as dotenv from 'dotenv';
import { db } from './src/db/index.ts';
import {
  applications,
  colleges,
  courses,
  inquiries,
  siteSettings,
  testimonials,
} from './src/db/schema.ts';
import {
  ensureSeeded,
  generateReferenceNumber,
  getAdminOverviewStats,
  getCollegeByIdOrSlug,
  getFilterMetadata,
  getSettingsMap,
  listCollegesWithFilters,
} from './src/db/queries.ts';
import {
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  APPLICATION_STATUSES,
  COLLEGE_TYPES,
  COURSE_CATEGORIES,
  COURSE_LEVELS,
  isSafeHttpUrl,
  isSafeMapsEmbedUrl,
} from './src/shared/constants.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers suitable for iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function parseIdParam(raw: string | string[]): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (!/^\d+$/.test(val)) return null;
  const num = Number(val);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

const optionalUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || isSafeHttpUrl(v), {
    message: 'URL must start with http://, https://, or /',
  })
  .default('');

const collegeSchema = z.object({
  name: z.string().trim().min(2).max(200),
  shortCode: z.string().trim().min(2).max(8),
  tagline: z.string().trim().max(240).default(''),
  coverImage: optionalUrlSchema,
  galleryImages: z
    .array(
      z.string().trim().refine((v) => isSafeHttpUrl(v), {
        message: 'Invalid image URL',
      }),
    )
    .max(12)
    .default([]),
  address: z.string().trim().min(3).max(300),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  establishedYear: z.coerce.number().int().min(1800).max(2030),
  collegeType: z.enum(COLLEGE_TYPES),
  affiliation: z.string().trim().min(2).max(200),
  accreditation: z.string().trim().min(2).max(200),
  website: optionalUrlSchema,
  contactPhone: z.string().trim().max(40).default(''),
  contactEmail: z.string().trim().email().or(z.literal('')).default(''),
  about: z.string().trim().min(10).max(3000),
  facilities: z.array(z.string().trim().min(1).max(100)).max(24).default([]),
  hostelAvailable: z.boolean().default(false),
  hostelDetails: z.string().trim().max(1000).default(''),
  labDetails: z.string().trim().max(1000).default(''),
  libraryDetails: z.string().trim().max(1000).default(''),
  placementAvailable: z.boolean().default(false),
  placementRate: z.string().trim().max(40).default(''),
  avgPackage: z.string().trim().max(40).default(''),
  highestPackage: z.string().trim().max(40).default(''),
  topRecruiters: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  isFeatured: z.boolean().default(false),
});

const courseSchema = z.object({
  collegeId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(200),
  category: z.enum(COURSE_CATEGORIES),
  level: z.enum(COURSE_LEVELS),
  duration: z.string().trim().min(2).max(60),
  annualTuitionFee: z.coerce.number().int().min(0).max(100000000),
  admissionFee: z.coerce.number().int().min(0).max(10000000).default(0),
  hostelFee: z.coerce.number().int().min(0).max(10000000).default(0),
  eligibility: z.string().trim().min(3).max(500),
  intakeSeats: z.coerce.number().int().min(1).max(5000).default(60),
  entranceExam: z.string().trim().max(120).default(''),
});

const applicationSchema = z.object({
  studentName: z.string().trim().min(2, 'Please enter your full name.').max(140),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s\-()]{7,20}$/, 'Please enter a valid phone number.'),
  city: z.string().trim().min(2, 'Please enter your city.').max(100),
  state: z.string().trim().min(2, 'Please enter your state.').max(100),
  qualification: z.string().trim().min(2, 'Please select your qualification.').max(120),
  boardOrUniversity: z.string().trim().max(160).default(''),
  percentageOrScore: z.string().trim().min(1, 'Please enter your score or percentage.').max(60),
  passingYear: z.string().trim().max(10).default(''),
  preferredCollegeId: z.coerce.number().int().positive().nullable().optional(),
  preferredCourseId: z.coerce.number().int().positive().nullable().optional(),
  preferredCategory: z.string().trim().max(80).default(''),
  hostelRequired: z.boolean().default(false),
  message: z.string().trim().max(1500).default(''),
});

const inquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z.string().trim().max(25).default(''),
  subject: z.string().trim().min(2).max(160).default('General Enquiry'),
  message: z.string().trim().min(5, 'Please share a brief message.').max(2000),
});

const testimonialSchema = z.object({
  studentName: z.string().trim().min(2).max(120),
  courseAndCollege: z.string().trim().min(3).max(200),
  admissionYear: z.string().trim().min(4).max(10),
  quote: z.string().trim().min(10).max(1000),
  outcome: z.string().trim().min(2).max(160),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
});

// ========================
// PUBLIC API ROUTES
// ========================

app.get('/api/bootstrap', async (_req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const [settings, featuredResult, pubTestimonials, filters] = await Promise.all([
      getSettingsMap(),
      listCollegesWithFilters({ featuredOnly: true, limit: 6, sort: 'recent' }),
      db
        .select()
        .from(testimonials)
        .where(eq(testimonials.isPublished, true))
        .orderBy(asc(testimonials.displayOrder), desc(testimonials.createdAt)),
      getFilterMetadata(),
    ]);

    res.json({
      settings,
      featuredColleges: featuredResult.items,
      testimonials: pubTestimonials,
      filters,
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load portal data. Please try again.' });
  }
});

app.get('/api/colleges', async (req: Request, res: Response) => {
  try {
    const parseNum = (v: unknown): number | undefined => {
      if (typeof v !== 'string' || v.trim() === '') return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };

    const rawSort = typeof req.query.sort === 'string' ? req.query.sort : 'recent';
    const sort =
      rawSort === 'lowest_fee' ||
      rawSort === 'highest_fee' ||
      rawSort === 'alpha' ||
      rawSort === 'recent'
        ? rawSort
        : 'recent';

    const result = await listCollegesWithFilters({
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      courseSearch: typeof req.query.course === 'string' ? req.query.course : undefined,
      city: typeof req.query.city === 'string' ? req.query.city : undefined,
      state: typeof req.query.state === 'string' ? req.query.state : undefined,
      collegeType: typeof req.query.type === 'string' ? req.query.type : undefined,
      affiliation: typeof req.query.affiliation === 'string' ? req.query.affiliation : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      accreditation:
        typeof req.query.accreditation === 'string' ? req.query.accreditation : undefined,
      minFee: parseNum(req.query.minFee),
      maxFee: parseNum(req.query.maxFee),
      hostel: req.query.hostel === 'true',
      placement: req.query.placement === 'true',
      featuredOnly: req.query.featured === 'true',
      sort,
      page: parseNum(req.query.page) ?? 1,
      limit: parseNum(req.query.limit) ?? 9,
    });

    res.json(result);
  } catch (error) {
    console.error('List colleges error:', error);
    res.status(500).json({ error: 'Unable to fetch colleges right now.' });
  }
});

app.get('/api/colleges/:idOrSlug', async (req: Request, res: Response) => {
  try {
    const idOrSlug = Array.isArray(req.params.idOrSlug)
      ? req.params.idOrSlug[0]
      : req.params.idOrSlug;
    const college = await getCollegeByIdOrSlug(idOrSlug);
    if (!college) {
      res.status(404).json({ error: 'College not found.' });
      return;
    }
    res.json(college);
  } catch (error) {
    console.error('Get college error:', error);
    res.status(500).json({ error: 'Unable to load college profile.' });
  }
});

app.post('/api/applications', async (req: Request, res: Response) => {
  const parsed = applicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Please check the highlighted form fields.',
    });
    return;
  }

  try {
    const data = parsed.data;
    if (data.preferredCollegeId) {
      const col = await db
        .select({ id: colleges.id })
        .from(colleges)
        .where(eq(colleges.id, data.preferredCollegeId))
        .limit(1);
      if (col.length === 0) {
        res.status(400).json({ error: 'Selected college was not found.' });
        return;
      }
    }

    if (data.preferredCourseId) {
      const crs = await db
        .select({ id: courses.id })
        .from(courses)
        .where(eq(courses.id, data.preferredCourseId))
        .limit(1);
      if (crs.length === 0) {
        res.status(400).json({ error: 'Selected course was not found.' });
        return;
      }
    }

    const referenceNo = await generateReferenceNumber();
    const [created] = await db
      .insert(applications)
      .values({
        referenceNo,
        studentName: data.studentName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        city: data.city,
        state: data.state,
        qualification: data.qualification,
        boardOrUniversity: data.boardOrUniversity,
        percentageOrScore: data.percentageOrScore,
        passingYear: data.passingYear,
        preferredCollegeId: data.preferredCollegeId ?? null,
        preferredCourseId: data.preferredCourseId ?? null,
        preferredCategory: data.preferredCategory,
        hostelRequired: data.hostelRequired,
        message: data.message,
        status: 'pending',
        adminNotes: '',
      })
      .returning({
        id: applications.id,
        referenceNo: applications.referenceNo,
        status: applications.status,
        createdAt: applications.createdAt,
      });

    res.status(201).json(created);
  } catch (error) {
    console.error('Create application error:', error);
    res.status(500).json({ error: 'Failed to submit application. Please try again.' });
  }
});

app.get('/api/applications/track', async (req: Request, res: Response) => {
  const ref = typeof req.query.ref === 'string' ? req.query.ref.trim().toUpperCase() : '';
  const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';

  if (!ref || !email) {
    res.status(400).json({ error: 'Please provide both your reference number and email address.' });
    return;
  }

  try {
    const rows = await db
      .select({
        referenceNo: applications.referenceNo,
        studentName: applications.studentName,
        status: applications.status,
        preferredCategory: applications.preferredCategory,
        preferredCollegeId: applications.preferredCollegeId,
        preferredCourseId: applications.preferredCourseId,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
      })
      .from(applications)
      .where(and(eq(applications.referenceNo, ref), eq(applications.email, email)))
      .limit(1);

    const record = rows[0];
    if (!record) {
      res.status(404).json({ error: 'No application matched that reference number and email.' });
      return;
    }

    let collegeName: string | null = null;
    let courseName: string | null = null;
    if (record.preferredCollegeId) {
      const col = await db
        .select({ name: colleges.name })
        .from(colleges)
        .where(eq(colleges.id, record.preferredCollegeId))
        .limit(1);
      collegeName = col[0]?.name ?? null;
    }
    if (record.preferredCourseId) {
      const crs = await db
        .select({ name: courses.name })
        .from(courses)
        .where(eq(courses.id, record.preferredCourseId))
        .limit(1);
      courseName = crs[0]?.name ?? null;
    }

    res.json({
      referenceNo: record.referenceNo,
      studentName: record.studentName,
      status: record.status,
      preferredCategory: record.preferredCategory,
      collegeName,
      courseName,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  } catch (error) {
    console.error('Track application error:', error);
    res.status(500).json({ error: 'Unable to look up application status.' });
  }
});

app.post('/api/inquiries', async (req: Request, res: Response) => {
  const parsed = inquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Please fill in all required fields.',
    });
    return;
  }

  try {
    const [created] = await db
      .insert(inquiries)
      .values({
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: 'open',
      })
      .returning({ id: inquiries.id, createdAt: inquiries.createdAt });

    res.status(201).json(created);
  } catch (error) {
    console.error('Create inquiry error:', error);
    res.status(500).json({ error: 'Unable to send your message right now.' });
  }
});

// ========================
// AUTH ROUTES
// ========================

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({
    uid: req.dbUser!.uid,
    email: req.dbUser!.email,
    name: req.dbUser!.name,
    role: req.dbUser!.role,
  });
});

// ========================
// PROTECTED ADMIN ROUTES
// ========================

app.get('/api/admin/overview', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const overview = await getAdminOverviewStats();
    res.json(overview);
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

// Admin Colleges CRUD
app.get('/api/admin/colleges', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const result = await listCollegesWithFilters({ limit: 100, page: 1, sort: 'recent' });
    res.json(result.items);
  } catch (error) {
    console.error('Admin list colleges error:', error);
    res.status(500).json({ error: 'Failed to load colleges.' });
  }
});

app.post('/api/admin/colleges', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = collegeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid college details.',
    });
    return;
  }

  try {
    const baseSlug = slugify(parsed.data.name) || 'college';
    const slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
    const [created] = await db
      .insert(colleges)
      .values({
        ...parsed.data,
        slug,
        shortCode: parsed.data.shortCode.toUpperCase(),
      })
      .returning();
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create college error:', error);
    res.status(500).json({ error: 'Failed to create college.' });
  }
});

app.put('/api/admin/colleges/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid college ID.' });
    return;
  }
  const parsed = collegeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid college details.',
    });
    return;
  }

  try {
    const [updated] = await db
      .update(colleges)
      .set({
        ...parsed.data,
        shortCode: parsed.data.shortCode.toUpperCase(),
        updatedAt: new Date(),
      })
      .where(eq(colleges.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'College not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    console.error('Admin update college error:', error);
    res.status(500).json({ error: 'Failed to update college.' });
  }
});

app.delete('/api/admin/colleges/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid college ID.' });
    return;
  }

  try {
    const [deleted] = await db
      .delete(colleges)
      .where(eq(colleges.id, id))
      .returning({ id: colleges.id });
    if (!deleted) {
      res.status(404).json({ error: 'College not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    console.error('Admin delete college error:', error);
    res.status(500).json({ error: 'Failed to delete college.' });
  }
});

// Admin Courses CRUD
app.get('/api/admin/courses', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const collegeIdFilter =
      typeof req.query.collegeId === 'string' && /^\d+$/.test(req.query.collegeId)
        ? Number(req.query.collegeId)
        : null;

    const rows = collegeIdFilter
      ? await db
          .select()
          .from(courses)
          .where(eq(courses.collegeId, collegeIdFilter))
          .orderBy(asc(courses.name))
      : await db.select().from(courses).orderBy(desc(courses.createdAt));

    res.json(rows);
  } catch (error) {
    console.error('Admin list courses error:', error);
    res.status(500).json({ error: 'Failed to load courses.' });
  }
});

app.post('/api/admin/courses', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid course details.',
    });
    return;
  }

  try {
    const col = await db
      .select({ id: colleges.id })
      .from(colleges)
      .where(eq(colleges.id, parsed.data.collegeId))
      .limit(1);
    if (col.length === 0) {
      res.status(400).json({ error: 'Selected college does not exist.' });
      return;
    }
    const [created] = await db.insert(courses).values(parsed.data).returning();
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create course error:', error);
    res.status(500).json({ error: 'Failed to create course.' });
  }
});

app.put('/api/admin/courses/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid course ID.' });
    return;
  }
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid course details.',
    });
    return;
  }

  try {
    const [updated] = await db
      .update(courses)
      .set(parsed.data)
      .where(eq(courses.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    console.error('Admin update course error:', error);
    res.status(500).json({ error: 'Failed to update course.' });
  }
});

app.delete('/api/admin/courses/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid course ID.' });
    return;
  }

  try {
    const [deleted] = await db
      .delete(courses)
      .where(eq(courses.id, id))
      .returning({ id: courses.id });
    if (!deleted) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    console.error('Admin delete course error:', error);
    res.status(500).json({ error: 'Failed to delete course.' });
  }
});

// Admin Applications Management
app.get('/api/admin/applications', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const [appRows, colRows, courseRows] = await Promise.all([
      db.select().from(applications).orderBy(desc(applications.createdAt)),
      db.select({ id: colleges.id, name: colleges.name }).from(colleges),
      db.select({ id: courses.id, name: courses.name }).from(courses),
    ]);
    const colMap = new Map(colRows.map((c) => [c.id, c.name]));
    const courseMap = new Map(courseRows.map((c) => [c.id, c.name]));

    res.json(
      appRows.map((a) => ({
        ...a,
        collegeName: a.preferredCollegeId ? colMap.get(a.preferredCollegeId) ?? null : null,
        courseName: a.preferredCourseId ? courseMap.get(a.preferredCourseId) ?? null : null,
      })),
    );
  } catch (error) {
    console.error('Admin list applications error:', error);
    res.status(500).json({ error: 'Failed to load student applications.' });
  }
});

const patchApplicationSchema = z.object({
  status: z.enum(APPLICATION_STATUSES).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
});

app.patch('/api/admin/applications/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid application ID.' });
    return;
  }
  const parsed = patchApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid application update.' });
    return;
  }

  try {
    const updatePayload: { status?: string; adminNotes?: string; updatedAt: Date } = {
      updatedAt: new Date(),
    };
    if (parsed.data.status !== undefined) updatePayload.status = parsed.data.status;
    if (parsed.data.adminNotes !== undefined) updatePayload.adminNotes = parsed.data.adminNotes;

    const [updated] = await db
      .update(applications)
      .set(updatePayload)
      .where(eq(applications.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    console.error('Admin update application error:', error);
    res.status(500).json({ error: 'Failed to update application.' });
  }
});

app.delete('/api/admin/applications/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid application ID.' });
    return;
  }

  try {
    const [deleted] = await db
      .delete(applications)
      .where(eq(applications.id, id))
      .returning({ id: applications.id });
    if (!deleted) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    console.error('Admin delete application error:', error);
    res.status(500).json({ error: 'Failed to delete application.' });
  }
});

// Admin Testimonials CRUD
app.get('/api/admin/testimonials', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(testimonials)
      .orderBy(asc(testimonials.displayOrder), desc(testimonials.createdAt));
    res.json(rows);
  } catch (error) {
    console.error('Admin list testimonials error:', error);
    res.status(500).json({ error: 'Failed to load testimonials.' });
  }
});

app.post('/api/admin/testimonials', requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = testimonialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid testimonial details.',
    });
    return;
  }
  try {
    const [created] = await db.insert(testimonials).values(parsed.data).returning();
    res.status(201).json(created);
  } catch (error) {
    console.error('Admin create testimonial error:', error);
    res.status(500).json({ error: 'Failed to create testimonial.' });
  }
});

app.put('/api/admin/testimonials/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid testimonial ID.' });
    return;
  }
  const parsed = testimonialSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid testimonial details.' });
    return;
  }
  try {
    const [updated] = await db
      .update(testimonials)
      .set(parsed.data)
      .where(eq(testimonials.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    console.error('Admin update testimonial error:', error);
    res.status(500).json({ error: 'Failed to update testimonial.' });
  }
});

app.delete('/api/admin/testimonials/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid testimonial ID.' });
    return;
  }
  try {
    const [deleted] = await db
      .delete(testimonials)
      .where(eq(testimonials.id, id))
      .returning({ id: testimonials.id });
    if (!deleted) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    console.error('Admin delete testimonial error:', error);
    res.status(500).json({ error: 'Failed to delete testimonial.' });
  }
});

// Admin Inquiries
app.get('/api/admin/inquiries', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(inquiries).orderBy(desc(inquiries.createdAt));
    res.json(rows);
  } catch (error) {
    console.error('Admin list inquiries error:', error);
    res.status(500).json({ error: 'Failed to load inquiries.' });
  }
});

app.patch('/api/admin/inquiries/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid inquiry ID.' });
    return;
  }
  const status = req.body?.status === 'resolved' ? 'resolved' : 'open';
  try {
    const [updated] = await db
      .update(inquiries)
      .set({ status })
      .where(eq(inquiries.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    console.error('Admin update inquiry error:', error);
    res.status(500).json({ error: 'Failed to update inquiry.' });
  }
});

app.delete('/api/admin/inquiries/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  const id = parseIdParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid inquiry ID.' });
    return;
  }
  try {
    const [deleted] = await db
      .delete(inquiries)
      .where(eq(inquiries.id, id))
      .returning({ id: inquiries.id });
    if (!deleted) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (error) {
    console.error('Admin delete inquiry error:', error);
    res.status(500).json({ error: 'Failed to delete inquiry.' });
  }
});

// Admin Site Settings
const ALLOWED_SETTINGS_KEYS = [
  'brandName',
  'heroHeadline',
  'heroSubheadline',
  'aboutIntro',
  'mission',
  'vision',
  'contactPhone',
  'contactEmail',
  'whatsappNumber',
  'officeAddress',
  'officeHours',
  'mapsEmbedUrl',
  'statsColleges',
  'statsCourses',
  'statsStudents',
  'statsSuccessRate',
] as const;

app.get('/api/admin/settings', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const settings = await getSettingsMap();
    res.json(settings);
  } catch (error) {
    console.error('Admin get settings error:', error);
    res.status(500).json({ error: 'Failed to load site settings.' });
  }
});

app.put('/api/admin/settings', requireAdmin, async (req: AuthRequest, res: Response) => {
  if (!req.body || typeof req.body !== 'object') {
    res.status(400).json({ error: 'Invalid settings payload.' });
    return;
  }
  try {
    for (const key of ALLOWED_SETTINGS_KEYS) {
      const rawVal = req.body[key];
      if (typeof rawVal !== 'string') continue;
      const trimmed = rawVal.trim().slice(0, 1500);
      if (key === 'mapsEmbedUrl' && trimmed !== '' && !isSafeMapsEmbedUrl(trimmed)) {
        res.status(400).json({
          error: 'Google Maps embed URL must be a valid https://www.google.com/maps/embed URL.',
        });
        return;
      }
      await db
        .insert(siteSettings)
        .values({ key, value: trimmed, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value: trimmed, updatedAt: new Date() },
        });
    }
    const updated = await getSettingsMap();
    res.json(updated);
  } catch (error) {
    console.error('Admin update settings error:', error);
    res.status(500).json({ error: 'Failed to save settings.' });
  }
});

// ========================
// VITE / STATIC SERVING
// ========================

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Meridian Admissions server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

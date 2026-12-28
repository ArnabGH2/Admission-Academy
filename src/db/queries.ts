import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  applications,
  colleges,
  courses,
  inquiries,
  siteSettings,
  testimonials,
} from './schema.ts';
import {
  DEFAULT_SITE_SETTINGS,
  SEED_COLLEGES,
  SEED_TESTIMONIALS,
} from './seedData.ts';
import type { SiteSettingsMap } from '../shared/types.ts';

let seedPromise: Promise<void> | null = null;

async function runSeedInternal(): Promise<void> {
  const existingColleges = await db.select({ id: colleges.id }).from(colleges).limit(1);
  if (existingColleges.length === 0) {
    for (const item of SEED_COLLEGES) {
      const { courses: seedCourses, ...collegeData } = item;
      const [inserted] = await db
        .insert(colleges)
        .values(collegeData)
        .onConflictDoNothing({ target: colleges.slug })
        .returning({ id: colleges.id });

      if (inserted && seedCourses.length > 0) {
        await db.insert(courses).values(
          seedCourses.map((c) => ({
            ...c,
            collegeId: inserted.id,
          })),
        );
      }
    }
  }

  const existingTestimonials = await db
    .select({ id: testimonials.id })
    .from(testimonials)
    .limit(1);
  if (existingTestimonials.length === 0) {
    await db.insert(testimonials).values(SEED_TESTIMONIALS);
  }

  const existingSettings = await db
    .select({ key: siteSettings.key })
    .from(siteSettings)
    .limit(1);
  if (existingSettings.length === 0) {
    const entries = Object.entries(DEFAULT_SITE_SETTINGS).map(([key, value]) => ({
      key,
      value,
    }));
    await db
      .insert(siteSettings)
      .values(entries)
      .onConflictDoNothing({ target: siteSettings.key });
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedInternal().catch((err) => {
      seedPromise = null;
      console.error('Database seed check failed:', err);
      throw new Error('Database initialization failed. Please try again later.', { cause: err });
    });
  }
  await seedPromise;
}

export async function getSettingsMap(): Promise<SiteSettingsMap> {
  try {
    const rows = await db.select().from(siteSettings);
    const merged: Record<string, string> = { ...DEFAULT_SITE_SETTINGS };
    for (const row of rows) {
      merged[row.key] = row.value;
    }
    return merged as unknown as SiteSettingsMap;
  } catch (error) {
    console.error('Failed to read site settings:', error);
    throw new Error('Failed to load site settings.', { cause: error });
  }
}

export interface CollegeFilterOptions {
  search?: string;
  courseSearch?: string;
  city?: string;
  state?: string;
  collegeType?: string;
  affiliation?: string;
  category?: string;
  accreditation?: string;
  minFee?: number;
  maxFee?: number;
  hostel?: boolean;
  placement?: boolean;
  featuredOnly?: boolean;
  sort?: 'lowest_fee' | 'highest_fee' | 'alpha' | 'recent';
  page?: number;
  limit?: number;
}

export async function listCollegesWithFilters(opts: CollegeFilterOptions) {
  try {
    await ensureSeeded();

    const allColleges = await db.select().from(colleges).orderBy(desc(colleges.createdAt));
    const allCourses = await db.select().from(courses).orderBy(asc(courses.annualTuitionFee));

    const coursesByCollege = new Map<number, typeof allCourses>();
    for (const c of allCourses) {
      const list = coursesByCollege.get(c.collegeId) ?? [];
      list.push(c);
      coursesByCollege.set(c.collegeId, list);
    }

    const searchQ = opts.search?.trim().toLowerCase() ?? '';
    const courseQ = opts.courseSearch?.trim().toLowerCase() ?? '';
    const cityQ = opts.city?.trim().toLowerCase() ?? '';
    const stateQ = opts.state?.trim().toLowerCase() ?? '';
    const typeQ = opts.collegeType?.trim().toLowerCase() ?? '';
    const affQ = opts.affiliation?.trim().toLowerCase() ?? '';
    const catQ = opts.category?.trim().toLowerCase() ?? '';
    const accQ = opts.accreditation?.trim().toLowerCase() ?? '';

    let enriched = allColleges.map((col) => {
      const colCourses = coursesByCollege.get(col.id) ?? [];
      const startingFee =
        colCourses.length > 0
          ? Math.min(...colCourses.map((c) => c.annualTuitionFee))
          : null;
      const categories = Array.from(new Set(colCourses.map((c) => c.category)));
      return {
        ...col,
        courses: colCourses,
        startingFee,
        categories,
        courseCount: colCourses.length,
      };
    });

    enriched = enriched.filter((col) => {
      if (opts.featuredOnly && !col.isFeatured) return false;
      if (cityQ && col.city.toLowerCase() !== cityQ) return false;
      if (stateQ && col.state.toLowerCase() !== stateQ) return false;
      if (typeQ && col.collegeType.toLowerCase() !== typeQ) return false;
      if (affQ && !col.affiliation.toLowerCase().includes(affQ)) return false;
      if (accQ && !col.accreditation.toLowerCase().includes(accQ)) return false;
      if (opts.hostel && !col.hostelAvailable) return false;
      if (opts.placement && !col.placementAvailable) return false;

      if (searchQ) {
        const matchCollege =
          col.name.toLowerCase().includes(searchQ) ||
          col.city.toLowerCase().includes(searchQ) ||
          col.state.toLowerCase().includes(searchQ) ||
          col.affiliation.toLowerCase().includes(searchQ) ||
          col.tagline.toLowerCase().includes(searchQ);
        const matchCourse = col.courses.some(
          (c) =>
            c.name.toLowerCase().includes(searchQ) ||
            c.category.toLowerCase().includes(searchQ),
        );
        if (!matchCollege && !matchCourse) return false;
      }

      if (courseQ) {
        const matchCourseName = col.courses.some(
          (c) =>
            c.name.toLowerCase().includes(courseQ) ||
            c.category.toLowerCase().includes(courseQ) ||
            c.level.toLowerCase().includes(courseQ),
        );
        if (!matchCourseName) return false;
      }

      if (catQ) {
        const matchCat = col.courses.some((c) => c.category.toLowerCase() === catQ);
        if (!matchCat) return false;
      }

      if (typeof opts.minFee === 'number' && !Number.isNaN(opts.minFee)) {
        const hasInMin = col.courses.some((c) => c.annualTuitionFee >= opts.minFee!);
        if (!hasInMin) return false;
      }

      if (typeof opts.maxFee === 'number' && !Number.isNaN(opts.maxFee)) {
        const hasInMax = col.courses.some((c) => c.annualTuitionFee <= opts.maxFee!);
        if (!hasInMax) return false;
      }

      return true;
    });

    const sortKey = opts.sort ?? 'recent';
    if (sortKey === 'lowest_fee') {
      enriched.sort((a, b) => (a.startingFee ?? Number.MAX_SAFE_INTEGER) - (b.startingFee ?? Number.MAX_SAFE_INTEGER));
    } else if (sortKey === 'highest_fee') {
      enriched.sort((a, b) => (b.startingFee ?? 0) - (a.startingFee ?? 0));
    } else if (sortKey === 'alpha') {
      enriched.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      enriched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    const total = enriched.length;
    const limit = Math.max(1, Math.min(opts.limit ?? 12, 100));
    const page = Math.max(1, opts.page ?? 1);
    const start = (page - 1) * limit;
    const items = enriched.slice(start, start + limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  } catch (error) {
    console.error('Database college query failed:', error);
    throw new Error('Failed to load colleges. Please try again later.', { cause: error });
  }
}

export async function getFilterMetadata() {
  try {
    await ensureSeeded();
    const allColleges = await db.select().from(colleges);
    const allCourses = await db.select().from(courses);

    const cities = Array.from(new Set(allColleges.map((c) => c.city))).sort();
    const states = Array.from(new Set(allColleges.map((c) => c.state))).sort();
    const affiliations = Array.from(new Set(allColleges.map((c) => c.affiliation))).sort();
    const accreditations = Array.from(
      new Set(
        allColleges.flatMap((c) =>
          c.accreditation
            .split('·')
            .map((part) => part.trim())
            .filter(Boolean),
        ),
      ),
    ).sort();

    const categoryCounts: Record<string, number> = {};
    for (const c of allCourses) {
      categoryCounts[c.category] = (categoryCounts[c.category] ?? 0) + 1;
    }

    return {
      cities,
      states,
      affiliations,
      accreditations,
      categoryCounts,
      totalColleges: allColleges.length,
      totalCourses: allCourses.length,
    };
  } catch (error) {
    console.error('Database filter metadata query failed:', error);
    throw new Error('Failed to load filter options.', { cause: error });
  }
}

export async function getCollegeByIdOrSlug(idOrSlug: string) {
  try {
    await ensureSeeded();
    const isNumeric = /^\d+$/.test(idOrSlug);
    const rows = isNumeric
      ? await db.select().from(colleges).where(eq(colleges.id, Number(idOrSlug))).limit(1)
      : await db.select().from(colleges).where(eq(colleges.slug, idOrSlug)).limit(1);

    const col = rows[0];
    if (!col) return null;

    const colCourses = await db
      .select()
      .from(courses)
      .where(eq(courses.collegeId, col.id))
      .orderBy(asc(courses.annualTuitionFee));

    return {
      ...col,
      courses: colCourses,
      startingFee:
        colCourses.length > 0
          ? Math.min(...colCourses.map((c) => c.annualTuitionFee))
          : null,
      categories: Array.from(new Set(colCourses.map((c) => c.category))),
      courseCount: colCourses.length,
    };
  } catch (error) {
    console.error('Database college detail query failed:', error);
    throw new Error('Failed to load college details.', { cause: error });
  }
}

export async function getAdminOverviewStats() {
  try {
    await ensureSeeded();
    const [collegeRows, courseRows, appRows, inquiryRows, testimonialRows] = await Promise.all([
      db.select({ id: colleges.id, isFeatured: colleges.isFeatured }).from(colleges),
      db.select({ id: courses.id, category: courses.category }).from(courses),
      db
        .select({
          id: applications.id,
          referenceNo: applications.referenceNo,
          studentName: applications.studentName,
          email: applications.email,
          status: applications.status,
          preferredCategory: applications.preferredCategory,
          preferredCollegeId: applications.preferredCollegeId,
          createdAt: applications.createdAt,
        })
        .from(applications)
        .orderBy(desc(applications.createdAt)),
      db.select({ id: inquiries.id, status: inquiries.status }).from(inquiries),
      db.select({ id: testimonials.id, isPublished: testimonials.isPublished }).from(testimonials),
    ]);

    const collegeIds = Array.from(
      new Set(
        appRows
          .map((a) => a.preferredCollegeId)
          .filter((id): id is number => id !== null),
      ),
    );
    const collegeMap = new Map<number, string>();
    if (collegeIds.length > 0) {
      const names = await db
        .select({ id: colleges.id, name: colleges.name })
        .from(colleges)
        .where(inArray(colleges.id, collegeIds));
      for (const n of names) {
        collegeMap.set(n.id, n.name);
      }
    }

    const statusCounts: Record<string, number> = {
      pending: 0,
      under_review: 0,
      counselling: 0,
      approved: 0,
      rejected: 0,
    };
    for (const a of appRows) {
      statusCounts[a.status] = (statusCounts[a.status] ?? 0) + 1;
    }

    const categoryBreakdown: Record<string, number> = {};
    for (const c of courseRows) {
      categoryBreakdown[c.category] = (categoryBreakdown[c.category] ?? 0) + 1;
    }

    return {
      totalColleges: collegeRows.length,
      featuredColleges: collegeRows.filter((c) => c.isFeatured).length,
      totalCourses: courseRows.length,
      totalApplications: appRows.length,
      pendingApplications: statusCounts.pending,
      approvedApplications: statusCounts.approved,
      openInquiries: inquiryRows.filter((i) => i.status === 'open').length,
      publishedTestimonials: testimonialRows.filter((t) => t.isPublished).length,
      statusCounts,
      categoryBreakdown,
      recentApplications: appRows.slice(0, 6).map((a) => ({
        ...a,
        collegeName: a.preferredCollegeId ? collegeMap.get(a.preferredCollegeId) ?? null : null,
      })),
    };
  } catch (error) {
    console.error('Failed to compute admin overview:', error);
    throw new Error('Failed to load dashboard summary.', { cause: error });
  }
}

export async function generateReferenceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(applications);
  const next = (countResult[0]?.count ?? 0) + 1;
  const suffix = String(next).padStart(4, '0');
  const randomTag = Math.floor(10 + Math.random() * 90);
  return `MA-${year}-${suffix}${randomTag}`;
}

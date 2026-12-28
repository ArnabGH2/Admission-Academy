import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { ApplicationModal } from './components/ApplicationModal.tsx';
import { CollegeDetailModal } from './components/CollegeDetailModal.tsx';
import {
  EMPTY_FILTERS,
  ExploreCollegesView,
  type ExploreFilters,
} from './components/ExploreCollegesView.tsx';
import { HomeView } from './components/HomeView.tsx';
import { LegalModal } from './components/LegalModal.tsx';
import { Navbar, type AppView } from './components/Navbar.tsx';
import { DEFAULT_SITE_SETTINGS } from './db/seedData.ts';
import type {
  CollegeDTO,
  CourseDTO,
  SiteSettingsMap,
  TestimonialDTO,
} from './shared/types.ts';

interface FilterMetadata {
  cities: string[];
  states: string[];
  affiliations: string[];
  accreditations: string[];
  categoryCounts: Record<string, number>;
  totalColleges: number;
  totalCourses: number;
}

const EMPTY_META: FilterMetadata = {
  cities: [],
  states: [],
  affiliations: [],
  accreditations: [],
  categoryCounts: {},
  totalColleges: 0,
  totalCourses: 0,
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [settings, setSettings] = useState<SiteSettingsMap>(
    DEFAULT_SITE_SETTINGS as unknown as SiteSettingsMap,
  );
  const [featuredColleges, setFeaturedColleges] = useState<CollegeDTO[]>([]);
  const [allCollegesForForms, setAllCollegesForForms] = useState<CollegeDTO[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialDTO[]>([]);
  const [filterMeta, setFilterMeta] = useState<FilterMetadata>(EMPTY_META);
  const [bootError, setBootError] = useState('');

  // Explore filter state passed from homepage
  const [exploreInitialFilters, setExploreInitialFilters] =
    useState<ExploreFilters>(EMPTY_FILTERS);

  // Modals
  const [detailCollege, setDetailCollege] = useState<CollegeDTO | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [applyInitialTab, setApplyInitialTab] = useState<'apply' | 'track'>('apply');
  const [applyCollegeId, setApplyCollegeId] = useState<number | null>(null);
  const [applyCourseId, setApplyCourseId] = useState<number | null>(null);
  const [applyCategory, setApplyCategory] = useState('');

  const [legalType, setLegalType] = useState<'privacy' | 'terms' | null>(null);

  const loadBootstrap = useCallback(async () => {
    setBootError('');
    try {
      const [bootRes, listRes] = await Promise.all([
        fetch('/api/bootstrap'),
        fetch('/api/colleges?limit=100'),
      ]);
      if (!bootRes.ok) throw new Error('Unable to connect to portal.');
      const bootData = await bootRes.json();
      setSettings(bootData.settings);
      setFeaturedColleges(bootData.featuredColleges ?? []);
      setTestimonials(bootData.testimonials ?? []);
      setFilterMeta(bootData.filters ?? EMPTY_META);

      if (listRes.ok) {
        const listData = await listRes.json();
        setAllCollegesForForms(listData.items ?? []);
      }
    } catch {
      setBootError('Some portal data could not be loaded. Please refresh the page.');
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const handleNavigate = (view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleHeroSearch = (collegeQuery: string, courseQuery: string, category?: string) => {
    setExploreInitialFilters({
      ...EMPTY_FILTERS,
      search: collegeQuery,
      course: courseQuery,
      category: category ?? '',
    });
    setActiveView('colleges');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewCollege = async (college: CollegeDTO) => {
    setDetailCollege(college);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/colleges/${college.id}`);
      if (res.ok) {
        setDetailCollege(await res.json());
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const handleOpenApply = (collegeId?: number, course?: CourseDTO) => {
    setDetailCollege(null);
    setApplyInitialTab('apply');
    setApplyCollegeId(collegeId ?? null);
    setApplyCourseId(course?.id ?? null);
    setApplyCategory(course?.category ?? '');
    setApplyOpen(true);
  };

  const handleOpenTrack = () => {
    setApplyInitialTab('track');
    setApplyCollegeId(null);
    setApplyCourseId(null);
    setApplyCategory('');
    setApplyOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar
        brandName={settings.brandName}
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenApply={() => handleOpenApply()}
      />

      {bootError && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs text-amber-800">
          {bootError}
        </div>
      )}

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            settings={settings}
            featuredColleges={featuredColleges}
            testimonials={testimonials}
            categoryCounts={filterMeta.categoryCounts}
            onSearchColleges={handleHeroSearch}
            onExploreAll={() => handleHeroSearch('', '')}
            onViewCollege={(c) => void handleViewCollege(c)}
            onApply={(collegeId) => handleOpenApply(collegeId)}
            onTrackStatus={handleOpenTrack}
            onOpenLegal={(type) => setLegalType(type)}
            onNavigateAdmin={() => handleNavigate('admin')}
          />
        )}

        {activeView === 'colleges' && (
          <ExploreCollegesView
            initialFilters={exploreInitialFilters}
            filterOptions={{
              cities: filterMeta.cities,
              states: filterMeta.states,
              affiliations: filterMeta.affiliations,
              accreditations: filterMeta.accreditations,
            }}
            onViewCollege={(c) => void handleViewCollege(c)}
            onApplyCollege={(id) => handleOpenApply(id)}
          />
        )}

        {activeView === 'admin' && (
          <AdminDashboard onDataChanged={() => void loadBootstrap()} />
        )}
      </main>

      <CollegeDetailModal
        college={detailCollege}
        loading={detailLoading}
        onClose={() => setDetailCollege(null)}
        onApply={(collegeId, course) => handleOpenApply(collegeId, course)}
      />

      <ApplicationModal
        open={applyOpen}
        initialTab={applyInitialTab}
        colleges={allCollegesForForms}
        preselectedCollegeId={applyCollegeId}
        preselectedCourseId={applyCourseId}
        preselectedCategory={applyCategory}
        onClose={() => setApplyOpen(false)}
      />

      <LegalModal
        type={legalType}
        brandName={settings.brandName}
        contactEmail={settings.contactEmail}
        onClose={() => setLegalType(null)}
      />
    </div>
  );
}

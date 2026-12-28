import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  COLLEGE_TYPES,
  COURSE_CATEGORIES,
  formatINR,
} from '../shared/constants.ts';
import type { CollegeDTO } from '../shared/types.ts';
import { SafeImage } from './SafeImage.tsx';

export interface ExploreFilters {
  search: string;
  course: string;
  city: string;
  state: string;
  type: string;
  affiliation: string;
  category: string;
  accreditation: string;
  minFee: string;
  maxFee: string;
  hostel: boolean;
  placement: boolean;
  sort: 'recent' | 'lowest_fee' | 'highest_fee' | 'alpha';
}

export const EMPTY_FILTERS: ExploreFilters = {
  search: '',
  course: '',
  city: '',
  state: '',
  type: '',
  affiliation: '',
  category: '',
  accreditation: '',
  minFee: '',
  maxFee: '',
  hostel: false,
  placement: false,
  sort: 'recent',
};

interface ExploreCollegesViewProps {
  initialFilters: ExploreFilters;
  filterOptions: {
    cities: string[];
    states: string[];
    affiliations: string[];
    accreditations: string[];
  };
  onViewCollege: (college: CollegeDTO) => void;
  onApplyCollege: (collegeId: number) => void;
}

export function ExploreCollegesView({
  initialFilters,
  filterOptions,
  onViewCollege,
  onApplyCollege,
}: ExploreCollegesViewProps) {
  const [filters, setFilters] = useState<ExploreFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [colleges, setColleges] = useState<CollegeDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Side-by-side comparison state
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    setFilters(initialFilters);
    setPage(1);
  }, [initialFilters]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (filters.search.trim()) params.set('search', filters.search.trim());
        if (filters.course.trim()) params.set('course', filters.course.trim());
        if (filters.city) params.set('city', filters.city);
        if (filters.state) params.set('state', filters.state);
        if (filters.type) params.set('type', filters.type);
        if (filters.affiliation) params.set('affiliation', filters.affiliation);
        if (filters.category) params.set('category', filters.category);
        if (filters.accreditation) params.set('accreditation', filters.accreditation);
        if (filters.minFee) params.set('minFee', filters.minFee);
        if (filters.maxFee) params.set('maxFee', filters.maxFee);
        if (filters.hostel) params.set('hostel', 'true');
        if (filters.placement) params.set('placement', 'true');
        params.set('sort', filters.sort);
        params.set('page', String(page));
        params.set('limit', '6');

        const res = await fetch(`/api/colleges?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error('Unable to load colleges.');
        const data = await res.json();
        setColleges(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError('Could not retrieve college listings. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, page]);

  const updateFilter = <K extends keyof ExploreFilters>(key: K, value: ExploreFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const toggleCompare = (id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const comparedColleges = colleges.filter((c) => compareIds.includes(c.id));

  const filterSidebarContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <h2 className="text-sm font-display font-bold text-[#0b1f3a]">Filter Colleges</h2>
        <button
          type="button"
          onClick={clearAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#1d4ed8] hover:underline cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear All
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">College Name</label>
        <input
          type="text"
          value={filters.search}
          onChange={(e) => updateFilter('search', e.target.value)}
          placeholder="Search college or city..."
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Course Name</label>
        <input
          type="text"
          value={filters.course}
          onChange={(e) => updateFilter('course', e.target.value)}
          placeholder="e.g. B.Tech, MBBS, MBA"
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          Course Category
        </label>
        <select
          value={filters.category}
          onChange={(e) => updateFilter('category', e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
        >
          <option value="">All Categories</option>
          {COURSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
          <select
            value={filters.city}
            onChange={(e) => updateFilter('city', e.target.value)}
            className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
          >
            <option value="">Any</option>
            {filterOptions.cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">State</label>
          <select
            value={filters.state}
            onChange={(e) => updateFilter('state', e.target.value)}
            className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
          >
            <option value="">Any</option>
            {filterOptions.states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">College Type</label>
        <select
          value={filters.type}
          onChange={(e) => updateFilter('type', e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
        >
          <option value="">All Types</option>
          {COLLEGE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          University Affiliation
        </label>
        <select
          value={filters.affiliation}
          onChange={(e) => updateFilter('affiliation', e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
        >
          <option value="">All Affiliations</option>
          {filterOptions.affiliations.map((aff) => (
            <option key={aff} value={aff}>
              {aff}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Accreditation</label>
        <select
          value={filters.accreditation}
          onChange={(e) => updateFilter('accreditation', e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
        >
          <option value="">Any Accreditation</option>
          {filterOptions.accreditations.map((acc) => (
            <option key={acc} value={acc}>
              {acc}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          Annual Tuition Fee Range (INR)
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min={0}
            step={10000}
            value={filters.minFee}
            onChange={(e) => updateFilter('minFee', e.target.value)}
            placeholder="Min ₹"
            className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            step={10000}
            value={filters.maxFee}
            onChange={(e) => updateFilter('maxFee', e.target.value)}
            placeholder="Max ₹"
            className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-slate-200">
        <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.hostel}
            onChange={(e) => updateFilter('hostel', e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-[#1d4ed8]"
          />
          Hostel available
        </label>
        <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.placement}
            onChange={(e) => updateFilter('placement', e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-[#1d4ed8]"
          />
          Placement cell active
        </label>
      </div>
    </div>
  );

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Page Banner */}
      <div className="bg-[#0b1f3a] text-white border-b border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight">
            Explore Accredited Colleges
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-2xl">
            Filter by course category, city, annual tuition fee range, affiliation, hostel
            availability, and placement outcomes to find your best match.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-72 shrink-0 bg-white border border-slate-200 rounded-lg p-5 sticky top-24">
            {filterSidebarContent}
          </aside>

          {/* Main Results Area */}
          <div className="flex-1 min-w-0 w-full space-y-5">
            {/* Toolbar */}
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                </button>
                <span className="text-sm text-slate-600 tabular-nums">
                  <strong className="text-[#0b1f3a]">{total}</strong>{' '}
                  {total === 1 ? 'college' : 'colleges'} found
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {compareIds.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setCompareOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#ea580c] rounded-md hover:bg-[#c2410c] cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Compare ({compareIds.length})
                  </button>
                )}
                <div className="flex items-center gap-2">
                  <label htmlFor="sort-select" className="text-xs font-medium text-slate-500">
                    Sort by
                  </label>
                  <select
                    id="sort-select"
                    value={filters.sort}
                    onChange={(e) =>
                      updateFilter('sort', e.target.value as ExploreFilters['sort'])
                    }
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
                  >
                    <option value="recent">Recently Added</option>
                    <option value="lowest_fee">Lowest Fees</option>
                    <option value="highest_fee">Highest Fees</option>
                    <option value="alpha">Alphabetical Order</option>
                  </select>
                </div>
              </div>
            </div>

            {error && (
              <div className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden animate-pulse"
                  >
                    <div className="h-44 bg-slate-200" />
                    <div className="p-5 space-y-3">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-3 bg-slate-200 rounded w-1/2" />
                      <div className="h-3 bg-slate-200 rounded w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : colleges.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-4">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 text-slate-500">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-display font-bold text-[#0b1f3a]">
                  No colleges match those filters
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Try widening your fee range, clearing the city filter, or searching a broader
                  course category.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {colleges.map((college) => {
                  const isCompared = compareIds.includes(college.id);
                  return (
                    <article
                      key={college.id}
                      className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col hover:border-[#1d4ed8]/40 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onViewCollege(college)}
                        className="relative block text-left overflow-hidden group cursor-pointer"
                      >
                        <SafeImage
                          src={college.coverImage}
                          alt={college.name}
                          fallbackLabel={college.name}
                          className="w-full h-48 object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      </button>

                      <div className="p-5 flex-1 flex flex-col">
                        <p className="text-xs text-slate-500 mb-1.5">
                          {college.city}, {college.state} · {college.collegeType} · Est.{' '}
                          {college.establishedYear}
                        </p>
                        <h3 className="text-lg font-display font-bold text-[#0b1f3a] leading-snug">
                          <button
                            type="button"
                            onClick={() => onViewCollege(college)}
                            className="text-left hover:text-[#1d4ed8] transition-colors cursor-pointer"
                          >
                            {college.name}
                          </button>
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">{college.accreditation}</p>
                        <p className="text-xs text-slate-500 mt-2.5 line-clamp-1">
                          Streams: {(college.categories ?? []).join(' · ') || 'Multiple Programs'}
                        </p>

                        <div className="mt-4 pt-4 border-t border-slate-100 flex items-baseline justify-between gap-4">
                          <div>
                            <span className="block text-[11px] text-slate-500">
                              Starting Tuition / yr
                            </span>
                            <span className="text-base font-mono font-semibold text-[#0b1f3a] tabular-nums">
                              {college.startingFee !== null && college.startingFee !== undefined
                                ? formatINR(college.startingFee)
                                : 'On enquiry'}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">
                            {college.hostelAvailable ? 'Hostel Available' : 'Day Campus'}
                          </span>
                        </div>

                        <div className="mt-4 pt-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onViewCollege(college)}
                              className="px-3.5 py-2 text-xs font-semibold text-[#0b1f3a] border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              View Details
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyCollege(college.id)}
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Apply Now
                            </button>
                          </div>
                          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={isCompared}
                              disabled={!isCompared && compareIds.length >= 3}
                              onChange={() => toggleCompare(college.id)}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-[#ea580c]"
                            />
                            Compare
                          </label>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <span className="text-xs text-slate-500 tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-md bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-md bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-80 max-w-[90vw] bg-white h-full overflow-y-auto p-5 shadow-xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-md"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterSidebarContent}
          </div>
        </div>
      )}

      {/* Side-by-side Comparison Modal */}
      {compareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-lg max-w-5xl w-full max-h-[88vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#0b1f3a] text-white flex items-center justify-between">
              <h2 className="text-lg font-display font-bold">College Comparison</h2>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-2 text-slate-300 hover:text-white rounded-md cursor-pointer"
                aria-label="Close comparison"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-auto p-6">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 pr-4 text-xs font-semibold text-slate-500 w-44">Criteria</th>
                    {comparedColleges.map((c) => (
                      <th key={c.id} className="py-3 px-4 font-display font-bold text-[#0b1f3a]">
                        {c.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Location</td>
                    {comparedColleges.map((c) => (
                      <td key={c.id} className="py-3 px-4 text-slate-800">
                        {c.city}, {c.state}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Type / Est.</td>
                    {comparedColleges.map((c) => (
                      <td key={c.id} className="py-3 px-4 text-slate-800 tabular-nums">
                        {c.collegeType} · {c.establishedYear}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Accreditation</td>
                    {comparedColleges.map((c) => (
                      <td key={c.id} className="py-3 px-4 text-slate-800">
                        {c.accreditation}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Starting Tuition</td>
                    {comparedColleges.map((c) => (
                      <td
                        key={c.id}
                        className="py-3 px-4 font-mono font-semibold text-[#0b1f3a] tabular-nums"
                      >
                        {c.startingFee !== null && c.startingFee !== undefined
                          ? `${formatINR(c.startingFee)} / yr`
                          : 'On enquiry'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Hostel</td>
                    {comparedColleges.map((c) => (
                      <td key={c.id} className="py-3 px-4 text-slate-800">
                        {c.hostelAvailable ? 'Yes (On-campus)' : 'Off-campus guidance'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Placement Rate</td>
                    {comparedColleges.map((c) => (
                      <td key={c.id} className="py-3 px-4 text-slate-800 tabular-nums">
                        {c.placementRate || '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Avg. / Highest Pkg</td>
                    {comparedColleges.map((c) => (
                      <td key={c.id} className="py-3 px-4 font-mono text-slate-800 tabular-nums">
                        {c.avgPackage || '—'} / {c.highestPackage || '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-500">Action</td>
                    {comparedColleges.map((c) => (
                      <td key={c.id} className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            onApplyCollege(c.id);
                          }}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
                        >
                          Apply Now
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

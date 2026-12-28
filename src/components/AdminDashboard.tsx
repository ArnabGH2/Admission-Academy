import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookOpen,
  Building2,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  Quote,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  STATUS_BADGE_CLASSES,
  formatINR,
  type ApplicationStatus,
} from '../shared/constants.ts';
import type {
  ApplicationDTO,
  AuthMeResponse,
  CollegeDTO,
  CourseDTO,
  InquiryDTO,
  SiteSettingsMap,
  TestimonialDTO,
} from '../shared/types.ts';
import { CollegeEditorModal } from './admin/CollegeEditorModal.tsx';
import { CourseEditorModal } from './admin/CourseEditorModal.tsx';

type AdminTab =
  | 'overview'
  | 'colleges'
  | 'courses'
  | 'applications'
  | 'testimonials'
  | 'inquiries'
  | 'settings';

interface OverviewData {
  totalColleges: number;
  featuredColleges: number;
  totalCourses: number;
  totalApplications: number;
  pendingApplications: number;
  approvedApplications: number;
  openInquiries: number;
  publishedTestimonials: number;
  statusCounts: Record<string, number>;
  categoryBreakdown: Record<string, number>;
  recentApplications: Array<{
    id: number;
    referenceNo: string;
    studentName: string;
    email: string;
    status: string;
    preferredCategory: string;
    collegeName: string | null;
    createdAt: string;
  }>;
}

interface AdminDashboardProps {
  onDataChanged: () => void;
}

export function AdminDashboard({ onDataChanged }: AdminDashboardProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authMe, setAuthMe] = useState<AuthMeResponse | null>(null);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Data state
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [colleges, setColleges] = useState<CollegeDTO[]>([]);
  const [courses, setCourses] = useState<CourseDTO[]>([]);
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialDTO[]>([]);
  const [inquiries, setInquiries] = useState<InquiryDTO[]>([]);
  const [settingsForm, setSettingsForm] = useState<SiteSettingsMap | null>(null);

  // Filters & modals
  const [courseCollegeFilter, setCourseCollegeFilter] = useState<string>('');
  const [appStatusFilter, setAppStatusFilter] = useState<string>('');
  const [appSearch, setAppSearch] = useState('');
  const [collegeModalOpen, setCollegeModalOpen] = useState(false);
  const [editingCollege, setEditingCollege] = useState<CollegeDTO | null>(null);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseDTO | null>(null);
  const [selectedApp, setSelectedApp] = useState<ApplicationDTO | null>(null);
  const [appNoteDraft, setAppNoteDraft] = useState('');
  const [appStatusDraft, setAppStatusDraft] = useState<ApplicationStatus>('pending');
  const [pendingDelete, setPendingDelete] = useState<{
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Testimonial quick editor
  const [testForm, setTestForm] = useState<{
    id?: number;
    studentName: string;
    courseAndCollege: string;
    admissionYear: string;
    quote: string;
    outcome: string;
    displayOrder: number;
    isPublished: boolean;
  } | null>(null);

  const flash = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => setBanner(null), 4000);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError('');
      if (!user) {
        setAuthMe(null);
        setAuthChecking(false);
        return;
      }
      try {
        const res = await authFetch('/api/auth/me');
        const data = await res.json();
        if (!res.ok) {
          setAuthMe(null);
          setAuthError(data.error ?? 'Unable to verify administrator account.');
        } else {
          setAuthMe(data);
        }
      } catch {
        setAuthMe(null);
        setAuthError('Authentication verification failed.');
      } finally {
        setAuthChecking(false);
      }
    });
    return () => unsub();
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (authMe?.role !== 'admin') return;
    setLoading(true);
    try {
      const [ovRes, colRes, crsRes, appRes, tstRes, inqRes, setRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/colleges'),
        authFetch('/api/admin/courses'),
        authFetch('/api/admin/applications'),
        authFetch('/api/admin/testimonials'),
        authFetch('/api/admin/inquiries'),
        authFetch('/api/admin/settings'),
      ]);

      if (ovRes.ok) setOverview(await ovRes.json());
      if (colRes.ok) setColleges(await colRes.json());
      if (crsRes.ok) setCourses(await crsRes.json());
      if (appRes.ok) setApplications(await appRes.json());
      if (tstRes.ok) setTestimonials(await tstRes.json());
      if (inqRes.ok) setInquiries(await inqRes.json());
      if (setRes.ok) setSettingsForm(await setRes.json());
    } catch {
      flash('error', 'Failed to refresh dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [authMe]);

  useEffect(() => {
    if (authMe?.role === 'admin') {
      void loadAllAdminData();
    }
  }, [authMe, loadAllAdminData]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  };

  const handleSaveCollege = async (payload: Record<string, unknown>, id?: number) => {
    const res = await authFetch(id ? `/api/admin/colleges/${id}` : '/api/admin/colleges', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Failed to save college.');
    flash('success', id ? 'College updated successfully.' : 'College added successfully.');
    await loadAllAdminData();
    onDataChanged();
  };

  const handleDeleteCollege = (id: number, name: string) => {
    setPendingDelete({
      label: `college "${name}" and all its associated courses`,
      onConfirm: async () => {
        const res = await authFetch(`/api/admin/colleges/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          flash('error', 'Failed to delete college.');
          return;
        }
        flash('success', 'College deleted.');
        await loadAllAdminData();
        onDataChanged();
      },
    });
  };

  const handleSaveCourse = async (payload: Record<string, unknown>, id?: number) => {
    const res = await authFetch(id ? `/api/admin/courses/${id}` : '/api/admin/courses', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Failed to save course.');
    flash('success', id ? 'Course updated.' : 'Course added.');
    await loadAllAdminData();
    onDataChanged();
  };

  const handleDeleteCourse = (id: number, name: string) => {
    setPendingDelete({
      label: `course "${name}"`,
      onConfirm: async () => {
        const res = await authFetch(`/api/admin/courses/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          flash('error', 'Failed to delete course.');
          return;
        }
        flash('success', 'Course removed.');
        await loadAllAdminData();
        onDataChanged();
      },
    });
  };

  const handleUpdateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    const res = await authFetch(`/api/admin/applications/${selectedApp.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: appStatusDraft,
        adminNotes: appNoteDraft,
      }),
    });
    if (!res.ok) {
      flash('error', 'Failed to update application.');
      return;
    }
    flash('success', `Updated application ${selectedApp.referenceNo}.`);
    setSelectedApp(null);
    await loadAllAdminData();
  };

  const handleDeleteApplication = (id: number) => {
    setPendingDelete({
      label: 'this student application record',
      onConfirm: async () => {
        const res = await authFetch(`/api/admin/applications/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          flash('error', 'Failed to delete application.');
          return;
        }
        flash('success', 'Application deleted.');
        setSelectedApp(null);
        await loadAllAdminData();
      },
    });
  };

  const handleExportCsv = () => {
    const header = [
      'Reference No',
      'Student Name',
      'Email',
      'Phone',
      'City',
      'State',
      'Qualification',
      'Score',
      'College',
      'Course',
      'Status',
      'Submitted Date',
    ];
    const escapeCell = (val: string) => {
      const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = applications.map((a) => [
      a.referenceNo,
      a.studentName,
      a.email,
      a.phone,
      a.city,
      a.state,
      a.qualification,
      a.percentageOrScore,
      a.collegeName ?? '',
      a.courseName ?? a.preferredCategory,
      a.status,
      new Date(a.createdAt).toLocaleDateString('en-IN'),
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => escapeCell(String(v))).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `student-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testForm) return;
    const { id, ...payload } = testForm;
    const res = await authFetch(id ? `/api/admin/testimonials/${id}` : '/api/admin/testimonials', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      flash('error', err.error ?? 'Failed to save testimonial.');
      return;
    }
    flash('success', id ? 'Testimonial updated.' : 'Testimonial published.');
    setTestForm(null);
    await loadAllAdminData();
    onDataChanged();
  };

  const handleDeleteTestimonial = (id: number) => {
    setPendingDelete({
      label: 'this student testimonial',
      onConfirm: async () => {
        const res = await authFetch(`/api/admin/testimonials/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          flash('error', 'Failed to delete testimonial.');
          return;
        }
        flash('success', 'Testimonial removed.');
        await loadAllAdminData();
        onDataChanged();
      },
    });
  };

  const handleToggleInquiry = async (inq: InquiryDTO) => {
    const next = inq.status === 'resolved' ? 'open' : 'resolved';
    const res = await authFetch(`/api/admin/inquiries/${inq.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    if (!res.ok) {
      flash('error', 'Failed to update inquiry.');
      return;
    }
    await loadAllAdminData();
  };

  const handleDeleteInquiry = (id: number) => {
    setPendingDelete({
      label: 'this contact inquiry',
      onConfirm: async () => {
        const res = await authFetch(`/api/admin/inquiries/${id}`, { method: 'DELETE' });
        if (!res.ok) {
          flash('error', 'Failed to delete inquiry.');
          return;
        }
        await loadAllAdminData();
      },
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsForm),
    });
    const data = await res.json();
    if (!res.ok) {
      flash('error', data.error ?? 'Failed to update settings.');
      return;
    }
    setSettingsForm(data);
    flash('success', 'Website settings saved and published.');
    onDataChanged();
  };

  // Sign-In Gate
  if (authChecking) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-600">Checking administrator session...</div>
      </div>
    );
  }

  if (!firebaseUser || authMe?.role !== 'admin') {
    return (
      <div className="min-h-[75vh] flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-8 text-center space-y-5 shadow-sm">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 text-[#1d4ed8]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-display font-bold text-[#0b1f3a]">
              Administrator Sign-In
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in with your authorized Google administrator account to manage colleges,
              courses, fee structures, student applications, testimonials, and website settings.
            </p>
          </div>

          {authError && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              {authError}
            </div>
          )}

          {firebaseUser && authMe?.role !== 'admin' ? (
            <div className="space-y-4">
              <div className="p-3.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md">
                Signed in as <strong>{firebaseUser.email}</strong>. This account does not have
                administrator privileges.
              </div>
              <button
                type="button"
                onClick={() => void logOut()}
                className="w-full py-2.5 px-4 text-sm font-semibold text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                Sign Out & Switch Account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full py-2.5 px-5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'colleges', label: 'Colleges', icon: Building2 },
    { id: 'courses', label: 'Courses & Fees', icon: BookOpen },
    { id: 'applications', label: 'Applications', icon: FileText },
    { id: 'testimonials', label: 'Testimonials', icon: Quote },
    { id: 'inquiries', label: 'Inquiries', icon: MessageSquare },
    { id: 'settings', label: 'Site Settings', icon: Settings },
  ];

  const collegeNameMap = new Map(colleges.map((c) => [c.id, c.name]));

  const filteredCourses = courses.filter(
    (c) => !courseCollegeFilter || String(c.collegeId) === courseCollegeFilter,
  );

  const filteredApps = applications.filter((a) => {
    if (appStatusFilter && a.status !== appStatusFilter) return false;
    if (appSearch.trim()) {
      const q = appSearch.trim().toLowerCase();
      return (
        a.studentName.toLowerCase().includes(q) ||
        a.referenceNo.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.collegeName ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#0b1f3a] text-slate-200 shrink-0 flex flex-col">
        <div className="px-5 py-5 border-b border-white/10">
          <div className="text-sm font-display font-bold text-white">Admin Console</div>
          <div className="text-xs text-slate-400 truncate mt-0.5">{authMe.email}</div>
        </div>
        <nav className="p-3 space-y-1 flex-1 overflow-x-auto flex lg:flex-col gap-1 lg:gap-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1d4ed8] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => void logOut()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white rounded-md cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 sm:p-8 space-y-6">
        {banner && (
          <div
            className={`px-4 py-3 text-sm rounded-md border ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-display font-bold text-[#0b1f3a]">
                Dashboard Overview
              </h1>
              {loading && <span className="text-xs text-slate-500">Refreshing...</span>}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <div className="text-xs text-slate-500">Total Colleges</div>
                <div className="text-2xl font-display font-bold text-[#0b1f3a] tabular-nums mt-1">
                  {overview?.totalColleges ?? 0}
                </div>
                <div className="text-xs text-slate-500 mt-1 tabular-nums">
                  {overview?.featuredColleges ?? 0} featured
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <div className="text-xs text-slate-500">Courses & Programs</div>
                <div className="text-2xl font-display font-bold text-[#0b1f3a] tabular-nums mt-1">
                  {overview?.totalCourses ?? 0}
                </div>
                <div className="text-xs text-slate-500 mt-1">Active fee listings</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <div className="text-xs text-slate-500">Student Applications</div>
                <div className="text-2xl font-display font-bold text-[#0b1f3a] tabular-nums mt-1">
                  {overview?.totalApplications ?? 0}
                </div>
                <div className="text-xs text-amber-700 mt-1 tabular-nums">
                  {overview?.pendingApplications ?? 0} pending review
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-5">
                <div className="text-xs text-slate-500">Open Inquiries</div>
                <div className="text-2xl font-display font-bold text-[#0b1f3a] tabular-nums mt-1">
                  {overview?.openInquiries ?? 0}
                </div>
                <div className="text-xs text-slate-500 mt-1 tabular-nums">
                  {overview?.publishedTestimonials ?? 0} published reviews
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-display font-bold text-[#0b1f3a]">
                  Recent Student Applications
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('applications')}
                  className="text-xs font-semibold text-[#1d4ed8] hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              {overview && overview.recentApplications.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Reference</th>
                        <th className="py-3 px-4">Student</th>
                        <th className="py-3 px-4">Preference</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {overview.recentApplications.map((app) => (
                        <tr key={app.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                            {app.referenceNo}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">
                            {app.studentName}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {app.collegeName ?? app.preferredCategory ?? 'Open'}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 text-xs font-medium border rounded ${
                                STATUS_BADGE_CLASSES[app.status as ApplicationStatus] ??
                                'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {APPLICATION_STATUS_LABELS[app.status as ApplicationStatus] ??
                                app.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right text-xs text-slate-500 tabular-nums">
                            {new Date(app.createdAt).toLocaleDateString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-sm text-slate-500 text-center">
                  No student applications submitted yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* COLLEGES CRUD */}
        {tab === 'colleges' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-2xl font-display font-bold text-[#0b1f3a]">Manage Colleges</h1>
              <button
                type="button"
                onClick={() => {
                  setEditingCollege(null);
                  setCollegeModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add College
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">College</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Courses</th>
                      <th className="py-3 px-4 text-right">Starting Fee</th>
                      <th className="py-3 px-4">Featured</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {colleges.map((col) => (
                      <tr key={col.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{col.name}</div>
                          <div className="text-xs text-slate-500">{col.accreditation}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                          {col.city}, {col.state}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{col.collegeType}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {col.courseCount ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0b1f3a]">
                          {col.startingFee !== null && col.startingFee !== undefined
                            ? formatINR(col.startingFee)
                            : '—'}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium">
                          {col.isFeatured ? (
                            <span className="text-emerald-700">Yes</span>
                          ) : (
                            <span className="text-slate-400">No</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCollege(col);
                              setCollegeModalOpen(true);
                            }}
                            className="p-1.5 text-slate-600 hover:text-[#1d4ed8] cursor-pointer"
                            aria-label={`Edit ${col.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCollege(col.id, col.name)}
                            className="p-1.5 text-slate-600 hover:text-red-600 cursor-pointer ml-1"
                            aria-label={`Delete ${col.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* COURSES & FEES CRUD */}
        {tab === 'courses' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-2xl font-display font-bold text-[#0b1f3a]">
                Courses & Fee Structures
              </h1>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={courseCollegeFilter}
                  onChange={(e) => setCourseCollegeFilter(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="">All Colleges</option>
                  {colleges.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCourse(null);
                    setCourseModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Course
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Course</th>
                      <th className="py-3 px-4">College</th>
                      <th className="py-3 px-4">Category / Level</th>
                      <th className="py-3 px-4 text-right">Tuition / yr</th>
                      <th className="py-3 px-4 text-right">Admission Fee</th>
                      <th className="py-3 px-4 text-right">Seats</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredCourses.map((crs) => (
                      <tr key={crs.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{crs.name}</div>
                          <div className="text-xs text-slate-500">{crs.duration}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700 text-xs">
                          {collegeNameMap.get(crs.collegeId) ?? '—'}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {crs.category} · {crs.level}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0b1f3a]">
                          {formatINR(crs.annualTuitionFee)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                          {formatINR(crs.admissionFee)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {crs.intakeSeats}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourse(crs);
                              setCourseModalOpen(true);
                            }}
                            className="p-1.5 text-slate-600 hover:text-[#1d4ed8] cursor-pointer"
                            aria-label={`Edit ${crs.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCourse(crs.id, crs.name)}
                            className="p-1.5 text-slate-600 hover:text-red-600 cursor-pointer ml-1"
                            aria-label={`Delete ${crs.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* APPLICATIONS MANAGER */}
        {tab === 'applications' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-2xl font-display font-bold text-[#0b1f3a]">
                Student Applications
              </h1>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={applications.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0b1f3a] bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Search student, reference, or college..."
                className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-md w-72"
              />
              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                <option value="">All Statuses</option>
                {APPLICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {APPLICATION_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Qualification</th>
                      <th className="py-3 px-4">College / Course</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredApps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                          No matching applications found.
                        </td>
                      </tr>
                    ) : (
                      filteredApps.map((app) => (
                        <tr key={app.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono text-xs tabular-nums">
                            {app.referenceNo}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{app.studentName}</div>
                            <div className="text-xs text-slate-500">
                              {app.email} · {app.phone}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">
                            <div>{app.qualification}</div>
                            <div className="text-slate-500">{app.percentageOrScore}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">
                            <div className="font-medium">
                              {app.collegeName ?? 'Open recommendation'}
                            </div>
                            <div className="text-slate-500">
                              {app.courseName ?? app.preferredCategory ?? '—'}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 text-xs font-medium border rounded whitespace-nowrap ${
                                STATUS_BADGE_CLASSES[app.status as ApplicationStatus] ??
                                'bg-slate-50 text-slate-700 border-slate-200'
                              }`}
                            >
                              {APPLICATION_STATUS_LABELS[app.status as ApplicationStatus] ??
                                app.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedApp(app);
                                setAppStatusDraft(
                                  (APPLICATION_STATUSES.includes(app.status as ApplicationStatus)
                                    ? app.status
                                    : 'pending') as ApplicationStatus,
                                );
                                setAppNoteDraft(app.adminNotes ?? '');
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-[#1d4ed8] border border-[#1d4ed8]/30 rounded hover:bg-[#1d4ed8] hover:text-white cursor-pointer"
                            >
                              Manage
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedApp && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
                <form
                  onSubmit={handleUpdateApplication}
                  className="bg-white rounded-lg max-w-lg w-full border border-slate-200 shadow-xl overflow-hidden"
                >
                  <div className="px-6 py-4 bg-[#0b1f3a] text-white">
                    <h3 className="text-base font-display font-bold">
                      Manage Application {selectedApp.referenceNo}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">{selectedApp.studentName}</p>
                  </div>
                  <div className="p-6 space-y-4 text-sm">
                    <div className="bg-slate-50 p-3.5 rounded-md border border-slate-200 text-xs text-slate-700 space-y-1">
                      <div>
                        <strong>Location:</strong> {selectedApp.city}, {selectedApp.state}
                      </div>
                      <div>
                        <strong>Academics:</strong> {selectedApp.qualification} ·{' '}
                        {selectedApp.boardOrUniversity} · {selectedApp.percentageOrScore} (
                        {selectedApp.passingYear})
                      </div>
                      <div>
                        <strong>Hostel Required:</strong> {selectedApp.hostelRequired ? 'Yes' : 'No'}
                      </div>
                      {selectedApp.message && (
                        <div>
                          <strong>Student Note:</strong> {selectedApp.message}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Application Status
                      </label>
                      <select
                        value={appStatusDraft}
                        onChange={(e) => setAppStatusDraft(e.target.value as ApplicationStatus)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                      >
                        {APPLICATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {APPLICATION_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Internal Counsellor Notes
                      </label>
                      <textarea
                        rows={3}
                        value={appNoteDraft}
                        onChange={(e) => setAppNoteDraft(e.target.value)}
                        placeholder="Document verification progress, counselling call notes..."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => void handleDeleteApplication(selectedApp.id)}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Delete Record
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(null)}
                        className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/70 rounded-md cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
                      >
                        Save Update
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TESTIMONIALS CRUD */}
        {tab === 'testimonials' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h1 className="text-2xl font-display font-bold text-[#0b1f3a]">
                Student Testimonials
              </h1>
              <button
                type="button"
                onClick={() =>
                  setTestForm({
                    studentName: '',
                    courseAndCollege: '',
                    admissionYear: String(new Date().getFullYear()),
                    quote: '',
                    outcome: '',
                    displayOrder: testimonials.length + 1,
                    isPublished: true,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Testimonial
              </button>
            </div>

            {testForm && (
              <form
                onSubmit={handleSaveTestimonial}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
              >
                <h2 className="text-base font-display font-bold text-[#0b1f3a]">
                  {testForm.id ? 'Edit Testimonial' : 'New Testimonial'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={testForm.studentName}
                      onChange={(e) => setTestForm({ ...testForm, studentName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Course & College *
                    </label>
                    <input
                      type="text"
                      required
                      value={testForm.courseAndCollege}
                      onChange={(e) =>
                        setTestForm({ ...testForm, courseAndCollege: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Admission Year *
                    </label>
                    <input
                      type="text"
                      required
                      value={testForm.admissionYear}
                      onChange={(e) => setTestForm({ ...testForm, admissionYear: e.target.value })}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Quote *</label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={testForm.quote}
                    onChange={(e) => setTestForm({ ...testForm, quote: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Outcome *
                    </label>
                    <input
                      type="text"
                      required
                      value={testForm.outcome}
                      onChange={(e) => setTestForm({ ...testForm, outcome: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 pb-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={testForm.isPublished}
                      onChange={(e) => setTestForm({ ...testForm, isPublished: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-300"
                    />
                    Published on Homepage
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setTestForm(null)}
                    className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
                  >
                    Save Testimonial
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="font-display font-bold text-[#0b1f3a]">{t.studentName}</div>
                        <div className="text-xs text-slate-500">
                          {t.courseAndCollege} · {t.admissionYear}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-slate-500">
                        {t.isPublished ? 'Published' : 'Hidden'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">“{t.quote}”</p>
                    <p className="text-xs font-medium text-[#1d4ed8] mt-2">{t.outcome}</p>
                  </div>
                  <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setTestForm({ ...t })}
                      className="text-xs font-semibold text-slate-700 hover:text-[#1d4ed8] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTestimonial(t.id)}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* INQUIRIES */}
        {tab === 'inquiries' && (
          <div className="space-y-5">
            <h1 className="text-2xl font-display font-bold text-[#0b1f3a]">Contact Inquiries</h1>
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {inquiries.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No contact inquiries received yet.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div key={inq.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{inq.name}</span>
                        <span className="text-xs text-slate-500">· {inq.subject}</span>
                        <span className="text-xs text-slate-400 tabular-nums">
                          · {new Date(inq.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        {inq.email}
                        {inq.phone ? ` · ${inq.phone}` : ''}
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">{inq.message}</p>
                    </div>
                    <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleInquiry(inq)}
                        className={`px-3 py-1 text-xs font-semibold rounded border cursor-pointer ${
                          inq.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {inq.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteInquiry(inq.id)}
                        className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SITE SETTINGS */}
        {tab === 'settings' && settingsForm && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-slate-200 rounded-lg p-6 space-y-6 max-w-4xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h1 className="text-xl font-display font-bold text-[#0b1f3a]">
                  Website Content & Settings
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update homepage messaging, contact information, and Google Maps location without
                  editing code.
                </p>
              </div>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
              >
                Save Settings
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={settingsForm.brandName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp Number (digits only)
                </label>
                <input
                  type="text"
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={settingsForm.heroHeadline}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, heroHeadline: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hero Subheadline
              </label>
              <textarea
                rows={2}
                value={settingsForm.heroSubheadline}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, heroSubheadline: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">About Intro</label>
              <textarea
                rows={2}
                value={settingsForm.aboutIntro}
                onChange={(e) => setSettingsForm({ ...settingsForm, aboutIntro: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mission</label>
                <textarea
                  rows={2}
                  value={settingsForm.mission}
                  onChange={(e) => setSettingsForm({ ...settingsForm, mission: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vision</label>
                <textarea
                  rows={2}
                  value={settingsForm.vision}
                  onChange={(e) => setSettingsForm({ ...settingsForm, vision: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={settingsForm.contactPhone}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, contactPhone: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={settingsForm.contactEmail}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, contactEmail: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Office Hours
                </label>
                <input
                  type="text"
                  value={settingsForm.officeHours}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, officeHours: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Office Address
              </label>
              <input
                type="text"
                value={settingsForm.officeAddress}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, officeAddress: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Maps Embed URL
              </label>
              <input
                type="text"
                value={settingsForm.mapsEmbedUrl}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, mapsEmbedUrl: e.target.value })
                }
                placeholder="https://www.google.com/maps/embed?..."
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-md"
              />
            </div>
          </form>
        )}
      </main>

      <CollegeEditorModal
        open={collegeModalOpen}
        college={editingCollege}
        onClose={() => setCollegeModalOpen(false)}
        onSave={handleSaveCollege}
      />

      <CourseEditorModal
        open={courseModalOpen}
        course={editingCourse}
        colleges={colleges}
        defaultCollegeId={courseCollegeFilter ? Number(courseCollegeFilter) : null}
        onClose={() => setCourseModalOpen(false)}
        onSave={handleSaveCourse}
      />

      {pendingDelete && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-lg max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-display font-bold text-[#0b1f3a]">Confirm Deletion</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to permanently delete {pendingDelete.label}? This action cannot
              be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingDelete.onConfirm;
                  setPendingDelete(null);
                  void action();
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

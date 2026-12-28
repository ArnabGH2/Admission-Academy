import { useEffect, useState } from 'react';
import { CheckCircle2, Search, X } from 'lucide-react';
import {
  APPLICATION_STATUS_LABELS,
  COURSE_CATEGORIES,
  STATUS_BADGE_CLASSES,
  type ApplicationStatus,
} from '../shared/constants.ts';
import type { CollegeDTO } from '../shared/types.ts';

interface ApplicationModalProps {
  open: boolean;
  initialTab?: 'apply' | 'track';
  colleges: CollegeDTO[];
  preselectedCollegeId?: number | null;
  preselectedCourseId?: number | null;
  preselectedCategory?: string;
  onClose: () => void;
}

interface TrackResult {
  referenceNo: string;
  studentName: string;
  status: string;
  preferredCategory: string;
  collegeName: string | null;
  courseName: string | null;
  createdAt: string;
  updatedAt: string;
}

export function ApplicationModal({
  open,
  initialTab = 'apply',
  colleges,
  preselectedCollegeId,
  preselectedCourseId,
  preselectedCategory,
  onClose,
}: ApplicationModalProps) {
  const [tab, setTab] = useState<'apply' | 'track'>(initialTab);
  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [qualification, setQualification] = useState('10+2 (Higher Secondary)');
  const [boardOrUniversity, setBoardOrUniversity] = useState('');
  const [percentageOrScore, setPercentageOrScore] = useState('');
  const [passingYear, setPassingYear] = useState(String(new Date().getFullYear()));
  const [preferredCollegeId, setPreferredCollegeId] = useState<string>('');
  const [preferredCourseId, setPreferredCourseId] = useState<string>('');
  const [preferredCategory, setPreferredCategory] = useState<string>('');
  const [hostelRequired, setHostelRequired] = useState(false);
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Tracking state
  const [trackRef, setTrackRef] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackResult, setTrackResult] = useState<TrackResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setFormError('');
    setSubmittedRef(null);
    setTrackError('');
    setTrackResult(null);
    setPreferredCollegeId(preselectedCollegeId ? String(preselectedCollegeId) : '');
    setPreferredCourseId(preselectedCourseId ? String(preselectedCourseId) : '');
    setPreferredCategory(preselectedCategory ?? '');
  }, [open, initialTab, preselectedCollegeId, preselectedCourseId, preselectedCategory]);

  if (!open) return null;

  const selectedCollege = colleges.find((c) => String(c.id) === preferredCollegeId);
  const availableCourses = selectedCollege?.courses ?? [];

  const handleCollegeChange = (value: string) => {
    setPreferredCollegeId(value);
    setPreferredCourseId('');
  };

  const handleCourseChange = (value: string) => {
    setPreferredCourseId(value);
    const matched = availableCourses.find((c) => String(c.id) === value);
    if (matched) {
      setPreferredCategory(matched.category);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName,
          email,
          phone,
          city,
          state: stateVal,
          qualification,
          boardOrUniversity,
          percentageOrScore,
          passingYear,
          preferredCollegeId: preferredCollegeId ? Number(preferredCollegeId) : null,
          preferredCourseId: preferredCourseId ? Number(preferredCourseId) : null,
          preferredCategory,
          hostelRequired,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? 'Failed to submit application.');
        return;
      }
      setSubmittedRef(data.referenceNo);
      setTrackRef(data.referenceNo);
      setTrackEmail(email);
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    setTrackLoading(true);
    try {
      const params = new URLSearchParams({
        ref: trackRef.trim().toUpperCase(),
        email: trackEmail.trim().toLowerCase(),
      });
      const res = await fetch(`/api/applications/track?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error ?? 'Application not found.');
        return;
      }
      setTrackResult(data);
    } catch {
      setTrackError('Unable to reach server. Please try again.');
    } finally {
      setTrackLoading(false);
    }
  };

  const resetForm = () => {
    setSubmittedRef(null);
    setStudentName('');
    setEmail('');
    setPhone('');
    setCity('');
    setStateVal('');
    setBoardOrUniversity('');
    setPercentageOrScore('');
    setMessage('');
    setHostelRequired(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-modal-title"
    >
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0b1f3a] text-white flex items-center justify-between gap-4">
          <div>
            <h2 id="application-modal-title" className="text-lg font-display font-bold">
              Student Admission Portal
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Submit your application or track an existing submission
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-300 hover:text-white rounded-md hover:bg-white/10 cursor-pointer"
            aria-label="Close application modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive segmented control */}
        <div className="px-6 py-3 border-b border-slate-200 bg-slate-50">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => setTab('apply')}
              className={`px-4 py-1.5 text-sm font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'apply'
                  ? 'bg-white text-[#0b1f3a] shadow-sm'
                  : 'text-slate-600 hover:text-[#0b1f3a]'
              }`}
            >
              Submit Application
            </button>
            <button
              type="button"
              onClick={() => setTab('track')}
              className={`px-4 py-1.5 text-sm font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'track'
                  ? 'bg-white text-[#0b1f3a] shadow-sm'
                  : 'text-slate-600 hover:text-[#0b1f3a]'
              }`}
            >
              Track Status
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-6 flex-1">
          {tab === 'apply' ? (
            submittedRef ? (
              <div className="py-10 text-center max-w-md mx-auto space-y-5">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-display font-bold text-[#0b1f3a]">
                    Application Submitted
                  </h3>
                  <p className="text-sm text-slate-600">
                    Thank you, {studentName}. An academic counsellor will review your profile and
                    reach out within 24 working hours.
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
                  <div className="text-xs text-slate-500 mb-1">Your Reference Number</div>
                  <div className="text-2xl font-mono font-semibold text-[#0b1f3a] tabular-nums">
                    {submittedRef}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setTab('track')}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] cursor-pointer"
                  >
                    Track Status
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-5 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                  >
                    Submit Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {formError && (
                  <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md">
                    {formError}
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-display font-semibold text-[#0b1f3a] mb-3 pb-2 border-b border-slate-200">
                    01. Personal Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g. Riya Sen"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@example.com"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98300 00000"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          City *
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Kolkata"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          State *
                        </label>
                        <input
                          type="text"
                          required
                          value={stateVal}
                          onChange={(e) => setStateVal(e.target.value)}
                          placeholder="West Bengal"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-display font-semibold text-[#0b1f3a] mb-3 pb-2 border-b border-slate-200">
                    02. Academic Background
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Highest Qualification *
                      </label>
                      <select
                        value={qualification}
                        onChange={(e) => setQualification(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
                      >
                        <option value="Class 10 (Secondary)">Class 10 (Secondary)</option>
                        <option value="10+2 (Higher Secondary)">10+2 (Higher Secondary)</option>
                        <option value="Diploma">Diploma</option>
                        <option value="Undergraduate Degree">Undergraduate Degree</option>
                        <option value="Postgraduate Degree">Postgraduate Degree</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Board / University
                      </label>
                      <input
                        type="text"
                        value={boardOrUniversity}
                        onChange={(e) => setBoardOrUniversity(e.target.value)}
                        placeholder="e.g. CBSE, ISC, State Board"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Percentage / CGPA / Entrance Rank *
                      </label>
                      <input
                        type="text"
                        required
                        value={percentageOrScore}
                        onChange={(e) => setPercentageOrScore(e.target.value)}
                        placeholder="e.g. 84.5% or NEET 520"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Passing Year
                      </label>
                      <input
                        type="text"
                        value={passingYear}
                        onChange={(e) => setPassingYear(e.target.value)}
                        placeholder="2026"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none font-mono tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-display font-semibold text-[#0b1f3a] mb-3 pb-2 border-b border-slate-200">
                    03. College & Course Preference
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Preferred College
                      </label>
                      <select
                        value={preferredCollegeId}
                        onChange={(e) => handleCollegeChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
                      >
                        <option value="">Open to recommendations</option>
                        {colleges.map((c) => (
                          <option key={c.id} value={String(c.id)}>
                            {c.name} ({c.city})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Preferred Course
                      </label>
                      <select
                        value={preferredCourseId}
                        onChange={(e) => handleCourseChange(e.target.value)}
                        disabled={!preferredCollegeId || availableCourses.length === 0}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white disabled:bg-slate-100 disabled:text-slate-500 focus:border-[#1d4ed8] focus:outline-none"
                      >
                        <option value="">
                          {preferredCollegeId ? 'Select a course' : 'Select college first'}
                        </option>
                        {availableCourses.map((crs) => (
                          <option key={crs.id} value={String(crs.id)}>
                            {crs.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Course Stream / Category
                      </label>
                      <select
                        value={preferredCategory}
                        onChange={(e) => setPreferredCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:border-[#1d4ed8] focus:outline-none"
                      >
                        <option value="">Select stream</option>
                        {COURSE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hostelRequired}
                          onChange={(e) => setHostelRequired(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-[#1d4ed8] focus:ring-[#1d4ed8]"
                        />
                        Hostel accommodation required
                      </label>
                    </div>
                  </div>
                  <div className="mt-4">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Counselling Notes or Questions
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share preferred budget, location preferences, or scholarship queries..."
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#ea580c] rounded-md hover:bg-[#c2410c] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="max-w-lg mx-auto space-y-6 py-2">
              <div>
                <h3 className="text-base font-display font-bold text-[#0b1f3a]">
                  Check Your Application Status
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Enter the reference number issued after submission along with your registered
                  email address.
                </p>
              </div>

              <form onSubmit={handleTrack} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Application Reference Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={trackRef}
                    onChange={(e) => setTrackRef(e.target.value)}
                    placeholder="e.g. MA-2026-000142"
                    className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Registered Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={trackEmail}
                    onChange={(e) => setTrackEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={trackLoading}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] disabled:opacity-60 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  {trackLoading ? 'Searching...' : 'Check Status'}
                </button>
              </form>

              {trackError && (
                <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md">
                  {trackError}
                </div>
              )}

              {trackResult && (
                <div className="border border-slate-200 rounded-md p-5 space-y-4 bg-slate-50">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">Reference Number</div>
                      <div className="text-base font-mono font-semibold text-[#0b1f3a] tabular-nums">
                        {trackResult.referenceNo}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold border rounded ${
                        STATUS_BADGE_CLASSES[trackResult.status as ApplicationStatus] ??
                        'text-slate-700 bg-white border-slate-200'
                      }`}
                    >
                      {APPLICATION_STATUS_LABELS[trackResult.status as ApplicationStatus] ??
                        trackResult.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2 border-t border-slate-200">
                    <div>
                      <div className="text-xs text-slate-500">Applicant</div>
                      <div className="font-medium text-slate-900">{trackResult.studentName}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Submitted On</div>
                      <div className="font-medium text-slate-900 tabular-nums">
                        {new Date(trackResult.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-xs text-slate-500">College / Course Preference</div>
                      <div className="font-medium text-slate-900">
                        {trackResult.collegeName ?? 'Counsellor recommendation requested'}
                        {trackResult.courseName ? ` · ${trackResult.courseName}` : ''}
                        {!trackResult.courseName && trackResult.preferredCategory
                          ? ` · ${trackResult.preferredCategory}`
                          : ''}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { COURSE_CATEGORIES, COURSE_LEVELS } from '../../shared/constants.ts';
import type { CollegeDTO, CourseDTO } from '../../shared/types.ts';

interface CourseEditorModalProps {
  open: boolean;
  course: CourseDTO | null;
  colleges: CollegeDTO[];
  defaultCollegeId?: number | null;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, id?: number) => Promise<void>;
}

export function CourseEditorModal({
  open,
  course,
  colleges,
  defaultCollegeId,
  onClose,
  onSave,
}: CourseEditorModalProps) {
  const [collegeId, setCollegeId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<(typeof COURSE_CATEGORIES)[number]>('Engineering');
  const [level, setLevel] = useState<(typeof COURSE_LEVELS)[number]>('Undergraduate');
  const [duration, setDuration] = useState('4 Years');
  const [annualTuitionFee, setAnnualTuitionFee] = useState('120000');
  const [admissionFee, setAdmissionFee] = useState('15000');
  const [hostelFee, setHostelFee] = useState('80000');
  const [eligibility, setEligibility] = useState('');
  const [intakeSeats, setIntakeSeats] = useState('60');
  const [entranceExam, setEntranceExam] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (course) {
      setCollegeId(String(course.collegeId));
      setName(course.name);
      setCategory(
        COURSE_CATEGORIES.includes(course.category as (typeof COURSE_CATEGORIES)[number])
          ? (course.category as (typeof COURSE_CATEGORIES)[number])
          : 'Engineering',
      );
      setLevel(
        COURSE_LEVELS.includes(course.level as (typeof COURSE_LEVELS)[number])
          ? (course.level as (typeof COURSE_LEVELS)[number])
          : 'Undergraduate',
      );
      setDuration(course.duration);
      setAnnualTuitionFee(String(course.annualTuitionFee));
      setAdmissionFee(String(course.admissionFee));
      setHostelFee(String(course.hostelFee));
      setEligibility(course.eligibility);
      setIntakeSeats(String(course.intakeSeats));
      setEntranceExam(course.entranceExam);
    } else {
      setCollegeId(
        defaultCollegeId ? String(defaultCollegeId) : colleges[0] ? String(colleges[0].id) : '',
      );
      setName('');
      setCategory('Engineering');
      setLevel('Undergraduate');
      setDuration('4 Years');
      setAnnualTuitionFee('120000');
      setAdmissionFee('15000');
      setHostelFee('80000');
      setEligibility('10+2 with minimum 50% aggregate');
      setIntakeSeats('60');
      setEntranceExam('');
    }
  }, [open, course, colleges, defaultCollegeId]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave(
        {
          collegeId: Number(collegeId),
          name,
          category,
          level,
          duration,
          annualTuitionFee: Number(annualTuitionFee),
          admissionFee: Number(admissionFee) || 0,
          hostelFee: Number(hostelFee) || 0,
          eligibility,
          intakeSeats: Number(intakeSeats) || 60,
          entranceExam,
        },
        course?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save course.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0b1f3a] text-white flex items-center justify-between">
          <h2 className="text-lg font-display font-bold">
            {course ? 'Edit Course & Fee Structure' : 'Add Course & Fee Structure'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-300 hover:text-white rounded-md cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">College *</label>
            <select
              required
              value={collegeId}
              onChange={(e) => setCollegeId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              {colleges.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Course Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. B.Tech Computer Science & Engineering"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as (typeof COURSE_CATEGORIES)[number])
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                {COURSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Level *</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as (typeof COURSE_LEVELS)[number])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                {COURSE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Duration *</label>
              <input
                type="text"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="4 Years"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Tuition Fee (₹) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={annualTuitionFee}
                onChange={(e) => setAnnualTuitionFee(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Admission Fee (₹)
              </label>
              <input
                type="number"
                min={0}
                value={admissionFee}
                onChange={(e) => setAdmissionFee(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hostel Fee / yr (₹)
              </label>
              <input
                type="number"
                min={0}
                value={hostelFee}
                onChange={(e) => setHostelFee(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Intake Seats
              </label>
              <input
                type="number"
                min={1}
                value={intakeSeats}
                onChange={(e) => setIntakeSeats(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Entrance Exam
              </label>
              <input
                type="text"
                value={entranceExam}
                onChange={(e) => setEntranceExam(e.target.value)}
                placeholder="e.g. JEE Main / Merit"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Eligibility Criteria *
            </label>
            <textarea
              rows={2}
              required
              value={eligibility}
              onChange={(e) => setEligibility(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : course ? 'Save Changes' : 'Add Course'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

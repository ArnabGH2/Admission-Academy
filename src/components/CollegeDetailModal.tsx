import { useState } from 'react';
import {
  BookOpen,
  Building2,
  ExternalLink,
  FlaskConical,
  Home,
  Mail,
  MapPin,
  Phone,
  TrendingUp,
  X,
} from 'lucide-react';
import { formatINR, isSafeHttpUrl } from '../shared/constants.ts';
import type { CollegeDTO, CourseDTO } from '../shared/types.ts';
import { CollegeMonogram, SafeImage } from './SafeImage.tsx';

interface CollegeDetailModalProps {
  college: CollegeDTO | null;
  loading?: boolean;
  onClose: () => void;
  onApply: (collegeId: number, course?: CourseDTO) => void;
}

export function CollegeDetailModal({
  college,
  loading,
  onClose,
  onApply,
}: CollegeDetailModalProps) {
  const [activeImage, setActiveImage] = useState(0);

  if (!college && !loading) return null;

  const gallery =
    college && college.galleryImages && college.galleryImages.length > 0
      ? college.galleryImages
      : college?.coverImage
        ? [college.coverImage]
        : [];
  const currentImg = gallery[activeImage] ?? gallery[0] ?? '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-2 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="college-detail-title"
    >
      <div className="bg-white rounded-lg max-w-5xl w-full max-h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
        {loading || !college ? (
          <div className="p-12 text-center text-slate-600 text-sm">
            Loading college profile...
          </div>
        ) : (
          <>
            {/* Top Header */}
            <div className="px-6 py-4 bg-[#0b1f3a] text-white flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <CollegeMonogram
                  code={college.shortCode}
                  className="w-11 h-11 text-xs bg-white/10 border border-white/20"
                />
                <div className="min-w-0">
                  <h2
                    id="college-detail-title"
                    className="text-lg sm:text-xl font-display font-bold truncate"
                  >
                    {college.name}
                  </h2>
                  <p className="text-xs text-slate-300 truncate">
                    {college.city}, {college.state} · Est. {college.establishedYear} ·{' '}
                    {college.collegeType}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-slate-300 hover:text-white rounded-md hover:bg-white/10 shrink-0 cursor-pointer"
                aria-label="Close college details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto flex-1">
              {/* Cover & Gallery */}
              <div className="relative bg-slate-900">
                <SafeImage
                  src={currentImg}
                  alt={college.name}
                  fallbackLabel={college.name}
                  className="w-full h-64 sm:h-80 object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-6 right-6 flex flex-wrap items-end justify-between gap-3">
                  <p className="text-sm text-white/95 font-medium max-w-2xl">
                    {college.accreditation}
                  </p>
                  {gallery.length > 1 && (
                    <div className="flex items-center gap-2">
                      {gallery.map((imgUrl, idx) => (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => setActiveImage(idx)}
                          className={`w-14 h-10 rounded overflow-hidden border-2 transition-opacity cursor-pointer ${
                            idx === activeImage
                              ? 'border-white opacity-100'
                              : 'border-white/40 opacity-75 hover:opacity-100'
                          }`}
                          aria-label={`View gallery photo ${idx + 1}`}
                        >
                          <SafeImage
                            src={imgUrl}
                            alt={`${college.name} gallery ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-8">
                {/* Key Overview Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-200">
                  <div className="md:col-span-2 space-y-4">
                    <div>
                      <h3 className="text-base font-display font-bold text-[#0b1f3a] mb-2">
                        About the Institution
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{college.about}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm">
                      <div>
                        <span className="block text-xs text-slate-500">University Affiliation</span>
                        <span className="font-medium text-slate-900">{college.affiliation}</span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">Accreditation</span>
                        <span className="font-medium text-slate-900">{college.accreditation}</span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">Complete Address</span>
                        <span className="font-medium text-slate-900 inline-flex items-start gap-1.5 mt-0.5">
                          <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <span>
                            {college.address}, {college.city}, {college.state}
                          </span>
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-slate-500">Official Website</span>
                        {college.website && isSafeHttpUrl(college.website) ? (
                          <a
                            href={college.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-[#1d4ed8] hover:underline mt-0.5 break-all"
                          >
                            {college.website.replace(/^https?:\/\//, '')}
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          </a>
                        ) : (
                          <span className="font-medium text-slate-500">Available on request</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Contact & Starting Fee Summary */}
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-5 space-y-4 h-fit">
                    <div>
                      <span className="text-xs text-slate-500 block">Starting Annual Tuition</span>
                      <span className="text-2xl font-mono font-semibold text-[#0b1f3a] tabular-nums">
                        {college.startingFee !== null && college.startingFee !== undefined
                          ? formatINR(college.startingFee)
                          : 'On enquiry'}
                      </span>
                    </div>
                    <div className="space-y-2.5 pt-3 border-t border-slate-200 text-sm text-slate-700">
                      {college.contactPhone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="tabular-nums">{college.contactPhone}</span>
                        </div>
                      )}
                      {college.contactEmail && (
                        <div className="flex items-center gap-2 min-w-0">
                          <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="truncate">{college.contactEmail}</span>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onApply(college.id)}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#ea580c] rounded-md hover:bg-[#c2410c] transition-colors cursor-pointer"
                    >
                      Apply for Admission
                    </button>
                  </div>
                </div>

                {/* Courses & Fee Structure Table */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-display font-bold text-[#0b1f3a]">
                      Courses, Eligibility & Fee Structure
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {college.courses?.length ?? 0} programs listed
                    </span>
                  </div>

                  {college.courses && college.courses.length > 0 ? (
                    <div className="overflow-x-auto border border-slate-200 rounded-md">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-3 px-4">Course</th>
                            <th className="py-3 px-4">Duration</th>
                            <th className="py-3 px-4">Eligibility & Exam</th>
                            <th className="py-3 px-4 text-right">Annual Tuition</th>
                            <th className="py-3 px-4 text-right">Admission Fee</th>
                            <th className="py-3 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {college.courses.map((course) => (
                            <tr key={course.id} className="hover:bg-slate-50/70">
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-slate-900">{course.name}</div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                  {course.category} · {course.level} · {course.intakeSeats} seats
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">
                                {course.duration}
                              </td>
                              <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                                <div>{course.eligibility}</div>
                                {course.entranceExam && (
                                  <div className="text-slate-500 mt-0.5">
                                    Exam: {course.entranceExam}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono font-medium text-[#0b1f3a] tabular-nums whitespace-nowrap">
                                {formatINR(course.annualTuitionFee)}
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                                {course.admissionFee > 0 ? formatINR(course.admissionFee) : '—'}
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onApply(college.id, course)}
                                  className="px-3 py-1.5 text-xs font-semibold text-[#1d4ed8] border border-[#1d4ed8]/30 rounded hover:bg-[#1d4ed8] hover:text-white transition-colors cursor-pointer"
                                >
                                  Apply
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Course fee records are being updated. Contact our counsellors for the latest
                      prospectus.
                    </p>
                  )}
                </div>

                {/* Infrastructure & Campus Life */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-display font-semibold text-[#0b1f3a]">
                      <Home className="w-4 h-4 text-[#1d4ed8]" />
                      Hostel Accommodation
                    </div>
                    <p className="text-xs text-slate-500">
                      {college.hostelAvailable ? 'Available on campus' : 'Off-campus guidance available'}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {college.hostelDetails || 'Contact admission desk for residential options.'}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-display font-semibold text-[#0b1f3a]">
                      <FlaskConical className="w-4 h-4 text-[#1d4ed8]" />
                      Laboratory Facilities
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {college.labDetails || 'Modern department-specific practical laboratories.'}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-display font-semibold text-[#0b1f3a]">
                      <BookOpen className="w-4 h-4 text-[#1d4ed8]" />
                      Library & Resources
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {college.libraryDetails || 'Print and digital academic library subscriptions.'}
                    </p>
                  </div>
                </div>

                {/* Facilities list */}
                {college.facilities && college.facilities.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <h4 className="text-sm font-display font-semibold text-[#0b1f3a] mb-3 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#1d4ed8]" />
                      Campus Facilities
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm text-slate-700">
                      {college.facilities.map((fac) => (
                        <div key={fac} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1d4ed8] shrink-0" />
                          <span>{fac}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Placement Information */}
                <div className="pt-6 border-t border-slate-200">
                  <h4 className="text-base font-display font-bold text-[#0b1f3a] mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#1d4ed8]" />
                    Placement Overview
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-5 border-b border-slate-100">
                    <div>
                      <div className="text-xs text-slate-500">Placement Assistance</div>
                      <div className="text-xl font-display font-bold text-[#0b1f3a] tabular-nums mt-0.5">
                        {college.placementRate || (college.placementAvailable ? 'Active Cell' : 'Academic Focus')}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Average Package</div>
                      <div className="text-xl font-mono font-semibold text-[#0b1f3a] tabular-nums mt-0.5">
                        {college.avgPackage || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Highest Package</div>
                      <div className="text-xl font-mono font-semibold text-[#0b1f3a] tabular-nums mt-0.5">
                        {college.highestPackage || '—'}
                      </div>
                    </div>
                  </div>
                  {college.topRecruiters && college.topRecruiters.length > 0 && (
                    <div className="pt-4">
                      <span className="text-xs text-slate-500 block mb-1.5">Top Recruiters</span>
                      <p className="text-sm font-medium text-slate-800">
                        {college.topRecruiters.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

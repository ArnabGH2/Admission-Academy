import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react';
import {
  COURSE_CATEGORIES,
  GENERATED_IMAGES,
  formatINR,
  isSafeMapsEmbedUrl,
} from '../shared/constants.ts';
import type { CollegeDTO, SiteSettingsMap, TestimonialDTO } from '../shared/types.ts';
import { SafeImage } from './SafeImage.tsx';

interface HomeViewProps {
  settings: SiteSettingsMap;
  featuredColleges: CollegeDTO[];
  testimonials: TestimonialDTO[];
  categoryCounts: Record<string, number>;
  onSearchColleges: (collegeQuery: string, courseQuery: string, category?: string) => void;
  onExploreAll: () => void;
  onViewCollege: (college: CollegeDTO) => void;
  onApply: (collegeId?: number) => void;
  onTrackStatus: () => void;
  onOpenLegal: (type: 'privacy' | 'terms') => void;
  onNavigateAdmin: () => void;
}

const WHY_CHOOSE_ITEMS = [
  {
    num: '01.',
    title: 'College Selection Assistance',
    desc: 'Shortlist accredited Government, Private, and Autonomous institutions aligned with your entrance rank, budget, and preferred city.',
  },
  {
    num: '02.',
    title: 'Admission Guidance',
    desc: 'Clear roadmap through counselling rounds, seat allotment rules, and direct institutional admission timelines.',
  },
  {
    num: '03.',
    title: 'Course & Fee Transparency',
    desc: 'Side-by-side annual tuition, one-time admission fee, and hostel cost comparisons with verified eligibility criteria.',
  },
  {
    num: '04.',
    title: 'Career Counselling',
    desc: 'Practical one-on-one consultations matching undergraduate, postgraduate, and diploma paths to realistic industry outcomes.',
  },
  {
    num: '05.',
    title: 'Application Assistance',
    desc: 'Document verification checklists and timely submission support so families never miss critical admission windows.',
  },
  {
    num: '06.',
    title: 'Dedicated Student Support',
    desc: 'Continued assistance for hostel placement, scholarship documentation, and education loan guidance through enrollment.',
  },
];

const ADMISSION_STEPS = [
  {
    step: '01',
    title: 'Explore Colleges',
    desc: 'Filter institutions by city, university affiliation, accreditation, and annual tuition range.',
  },
  {
    step: '02',
    title: 'Select Your Preferred Course',
    desc: 'Compare curricula, intake seats, eligibility standards, and placement histories.',
  },
  {
    step: '03',
    title: 'Submit Student Application',
    desc: 'Complete the online admission form and receive an instant reference number for tracking.',
  },
  {
    step: '04',
    title: 'Counselling & Verification',
    desc: 'Speak with an advisor to verify academic eligibility, fee options, and documents.',
  },
  {
    step: '05',
    title: 'Admission Assistance',
    desc: 'Finalize seat confirmation, hostel allotment, and official university enrollment.',
  },
];

export function HomeView({
  settings,
  featuredColleges,
  testimonials,
  categoryCounts,
  onSearchColleges,
  onExploreAll,
  onViewCollege,
  onApply,
  onTrackStatus,
  onOpenLegal,
  onNavigateAdmin,
}: HomeViewProps) {
  const [heroCollege, setHeroCollege] = useState('');
  const [heroCourse, setHeroCourse] = useState('');

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('Admission Guidance');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchColleges(heroCollege.trim(), heroCourse.trim());
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    setContactSuccess(false);
    setContactSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          subject: contactSubject,
          message: contactMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setContactError(data.error ?? 'Failed to send inquiry.');
        return;
      }
      setContactSuccess(true);
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactMessage('');
    } catch {
      setContactError('Network error. Please try again.');
    } finally {
      setContactSubmitting(false);
    }
  };

  const cleanWhatsApp = settings.whatsappNumber.replace(/\D/g, '');
  const validMapsUrl = isSafeMapsEmbedUrl(settings.mapsEmbedUrl) ? settings.mapsEmbedUrl : '';

  return (
    <div className="bg-white">
      {/* HERO SECTION */}
      <section className="relative bg-[#0b1f3a] text-white overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={GENERATED_IMAGES.heroCampus}
            alt="Modern university campus quadrangle"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#061325]/95 via-[#0b1f3a]/85 to-[#0b1f3a]/60" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl space-y-6">
            <h1 className="font-display font-bold tracking-tight text-white text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.08]">
              {settings.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              {settings.heroSubheadline}
            </p>

            {/* Unified College + Course Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="bg-white rounded-lg p-2.5 shadow-xl grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-2.5 max-w-3xl"
            >
              <div className="flex items-center gap-2.5 px-3 py-2 border-b md:border-b-0 md:border-r border-slate-200">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={heroCollege}
                  onChange={(e) => setHeroCollege(e.target.value)}
                  placeholder="Search college name or city"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  aria-label="Search college name or city"
                />
              </div>
              <div className="flex items-center gap-2.5 px-3 py-2">
                <input
                  type="text"
                  value={heroCourse}
                  onChange={(e) => setHeroCourse(e.target.value)}
                  placeholder="Course (e.g. B.Tech, MBA, Nursing)"
                  className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                  aria-label="Search course"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors whitespace-nowrap cursor-pointer"
              >
                Search Colleges
              </button>
            </form>

            {/* Hero CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onExploreAll}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#ea580c] rounded-md hover:bg-[#c2410c] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Colleges
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onApply()}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white border border-white/35 rounded-md hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Apply for Admission
              </button>
              <button
                type="button"
                onClick={onTrackStatus}
                className="text-sm font-medium text-slate-200 hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Track Application Status
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Key Proof Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-[#0b1f3a] tabular-nums">
                {settings.statsColleges}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                Partner & Listed Colleges
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-[#0b1f3a] tabular-nums">
                {settings.statsCourses}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                Undergraduate & PG Programs
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-[#0b1f3a] tabular-nums">
                {settings.statsStudents}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                Students Guided Since 2018
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-display font-bold text-[#0b1f3a] tabular-nums">
                {settings.statsSuccessRate}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 mt-1">
                Counselling Placement Success
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED COLLEGES */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-display font-bold text-[#0b1f3a] tracking-tight">
                Featured Colleges
              </h2>
              <p className="text-base text-slate-600 mt-2">
                Explore accredited institutions with verified tuition structures, campus facilities,
                and strong placement histories.
              </p>
            </div>
            <button
              type="button"
              onClick={onExploreAll}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1d4ed8] hover:text-[#1e40af] whitespace-nowrap cursor-pointer"
            >
              View All Colleges
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {featuredColleges.map((college) => (
              <article
                key={college.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col hover:border-[#1d4ed8]/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onViewCollege(college)}
                  className="block w-full overflow-hidden group cursor-pointer"
                >
                  <SafeImage
                    src={college.coverImage}
                    alt={college.name}
                    fallbackLabel={college.name}
                    className="w-full h-52 object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </button>
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 mb-1.5">
                    {college.city}, {college.state} · {college.collegeType}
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
                  <p className="text-xs text-slate-500 mt-3 line-clamp-1">
                    {(college.categories ?? []).join(' · ') || 'Undergraduate & Postgraduate'}
                  </p>

                  <div className="mt-auto pt-5">
                    <div className="pt-4 border-t border-slate-100 flex items-baseline justify-between mb-4">
                      <span className="text-xs text-slate-500">Starting annual fee</span>
                      <span className="text-base font-mono font-semibold text-[#0b1f3a] tabular-nums">
                        {college.startingFee !== null && college.startingFee !== undefined
                          ? formatINR(college.startingFee)
                          : 'On enquiry'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onViewCollege(college)}
                        className="py-2.5 px-3 text-xs font-semibold text-[#0b1f3a] border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onApply(college.id)}
                        className="py-2.5 px-3 text-xs font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* POPULAR COURSES */}
      <section id="courses" className="py-20 bg-slate-50 border-y border-slate-200 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-3xl font-display font-bold text-[#0b1f3a] tracking-tight">
              Popular Course Categories
            </h2>
            <p className="text-base text-slate-600 mt-2">
              Browse degree, diploma, and professional streams to compare colleges and fee ranges.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden">
            {COURSE_CATEGORIES.map((category) => {
              const count = categoryCounts[category] ?? 0;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onSearchColleges('', '', category)}
                  className="bg-white p-5 text-left hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 group cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-display font-semibold text-[#0b1f3a] group-hover:text-[#1d4ed8] transition-colors">
                      {category}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      {count > 0 ? `${count} ${count === 1 ? 'program' : 'programs'}` : 'Explore options'}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#1d4ed8] transition-colors shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT US & WHY CHOOSE US */}
      <section id="about" className="py-20 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch mb-20">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-[#0b1f3a] tracking-tight">
                Trusted Admission Guidance Built on Clarity
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">{settings.aboutIntro}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
                <div>
                  <h3 className="text-sm font-display font-bold text-[#0b1f3a] mb-1.5">
                    Our Mission
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{settings.mission}</p>
                </div>
                <div>
                  <h3 className="text-sm font-display font-bold text-[#0b1f3a] mb-1.5">
                    Our Vision
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{settings.vision}</p>
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onApply()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0b1f3a] rounded-md hover:bg-[#132d52] transition-colors cursor-pointer"
                >
                  Schedule Free Counselling
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <SafeImage
                src={GENERATED_IMAGES.counselling}
                alt="Senior education advisor counselling a student and parent"
                className="w-full h-72 lg:h-full object-cover rounded-lg"
              />
            </div>
          </div>

          {/* Why Choose Us — Editorial Numbered Grid */}
          <div className="pt-12 border-t border-slate-200">
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#0b1f3a] tracking-tight mb-10">
              Why Families Choose {settings.brandName}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
              {WHY_CHOOSE_ITEMS.map((item) => (
                <div key={item.num} className="space-y-2">
                  <div className="text-xs font-mono font-semibold text-[#ea580c] tabular-nums">
                    {item.num}
                  </div>
                  <h3 className="text-base font-display font-bold text-[#0b1f3a]">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ADMISSION PROCESS */}
      <section id="process" className="py-20 bg-[#0b1f3a] text-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl font-display font-bold tracking-tight">
              Five-Step Admission Process
            </h2>
            <p className="text-base text-slate-300 mt-2">
              A straightforward path from shortlisting your preferred colleges to confirmed
              university enrollment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            {ADMISSION_STEPS.map((item) => (
              <div
                key={item.step}
                className="border-t border-white/25 pt-5 space-y-2.5 flex flex-col"
              >
                <span className="text-xs font-mono font-semibold text-orange-400 tabular-nums">
                  Step {item.step}
                </span>
                <h3 className="text-base font-display font-semibold text-white">{item.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STUDENT TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="py-20 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-3xl font-display font-bold text-[#0b1f3a] tracking-tight">
                Student Outcomes & Reviews
              </h2>
              <p className="text-base text-slate-600 mt-2">
                Experiences shared by students and families admitted through our counselling desk.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {testimonials.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-lg p-7 flex flex-col justify-between gap-6"
                >
                  <blockquote className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    “{item.quote}”
                  </blockquote>
                  <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                      <div className="text-sm font-display font-bold text-[#0b1f3a]">
                        {item.studentName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.courseAndCollege} · Class of {item.admissionYear}
                      </div>
                    </div>
                    <div className="text-xs font-medium text-[#1d4ed8]">{item.outcome}</div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CONTACT SECTION */}
      <section id="contact" className="py-20 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Contact Details & Map */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <h2 className="text-3xl font-display font-bold text-[#0b1f3a] tracking-tight">
                  Contact Our Admissions Desk
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
                  Speak with an academic advisor about eligibility, scholarships, fee structures, or
                  campus visits.
                </p>
              </div>

              <div className="space-y-4 text-sm text-slate-700 pt-2">
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#1d4ed8] mt-0.5 shrink-0" />
                  <div>
                    <div className="font-semibold text-slate-900 tabular-nums">
                      {settings.contactPhone}
                    </div>
                    <div className="text-xs text-slate-500">{settings.officeHours}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#1d4ed8] mt-0.5 shrink-0" />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="font-medium text-slate-900 hover:text-[#1d4ed8]"
                  >
                    {settings.contactEmail}
                  </a>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#1d4ed8] mt-0.5 shrink-0" />
                  <span>{settings.officeAddress}</span>
                </div>
              </div>

              {cleanWhatsApp && (
                <a
                  href={`https://wa.me/${cleanWhatsApp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Support
                </a>
              )}

              {validMapsUrl && (
                <div className="border border-slate-200 rounded-lg overflow-hidden h-56 mt-4 bg-slate-100">
                  <iframe
                    src={validMapsUrl}
                    title="Office location map"
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-7">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 sm:p-8">
                <h3 className="text-xl font-display font-bold text-[#0b1f3a] mb-1">
                  Send an Enquiry
                </h3>
                <p className="text-sm text-slate-600 mb-6">
                  Share your question and our counselling team will reply shortly.
                </p>

                {contactSuccess && (
                  <div className="mb-5 p-4 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-3 text-sm text-emerald-800">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    Thank you! Your message has been received. We will contact you soon.
                  </div>
                )}

                {contactError && (
                  <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
                    {contactError}
                  </div>
                )}

                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Your name"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+91 98300 00000"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Subject
                      </label>
                      <select
                        value={contactSubject}
                        onChange={(e) => setContactSubject(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                      >
                        <option value="Admission Guidance">Admission Guidance</option>
                        <option value="Course & Fee Details">Course & Fee Details</option>
                        <option value="Hostel & Scholarship Query">Hostel & Scholarship Query</option>
                        <option value="Campus Visit Request">Campus Visit Request</option>
                        <option value="General Enquiry">General Enquiry</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Message *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us about your preferred course, city, or admission timeline..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1d4ed8] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1d4ed8] rounded-md hover:bg-[#1e40af] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {contactSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="bg-[#061325] text-slate-300 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-white/10">
            <div className="space-y-3">
              <div className="text-lg font-display font-bold text-white">{settings.brandName}</div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Independent college admission consultancy helping students compare accredited
                colleges, transparent fees, and career pathways.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-display font-semibold text-white mb-3">Quick Links</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={onExploreAll}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Explore Colleges
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onApply()}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Student Application
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onTrackStatus}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Track Application
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onNavigateAdmin}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Admin Portal
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-display font-semibold text-white mb-3">
                College Categories
              </h3>
              <ul className="space-y-2 text-sm">
                {COURSE_CATEGORIES.slice(0, 6).map((cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => onSearchColleges('', '', cat)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {cat}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-display font-semibold text-white mb-3">Contact</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                <li className="tabular-nums">{settings.contactPhone}</li>
                <li>{settings.contactEmail}</li>
                <li className="leading-relaxed">{settings.officeAddress}</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              © {new Date().getFullYear()} {settings.brandName}. All rights reserved.
            </div>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Terms & Conditions
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { COLLEGE_TYPES, GENERATED_IMAGES } from '../../shared/constants.ts';
import type { CollegeDTO } from '../../shared/types.ts';

interface CollegeEditorModalProps {
  open: boolean;
  college: CollegeDTO | null;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, id?: number) => Promise<void>;
}

export function CollegeEditorModal({
  open,
  college,
  onClose,
  onSave,
}: CollegeEditorModalProps) {
  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [tagline, setTagline] = useState('');
  const [coverImage, setCoverImage] = useState<string>(GENERATED_IMAGES.engineering);
  const [galleryText, setGalleryText] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [establishedYear, setEstablishedYear] = useState('2005');
  const [collegeType, setCollegeType] = useState<(typeof COLLEGE_TYPES)[number]>('Private');
  const [affiliation, setAffiliation] = useState('');
  const [accreditation, setAccreditation] = useState('');
  const [website, setWebsite] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [about, setAbout] = useState('');
  const [facilitiesText, setFacilitiesText] = useState('');
  const [hostelAvailable, setHostelAvailable] = useState(true);
  const [hostelDetails, setHostelDetails] = useState('');
  const [labDetails, setLabDetails] = useState('');
  const [libraryDetails, setLibraryDetails] = useState('');
  const [placementAvailable, setPlacementAvailable] = useState(true);
  const [placementRate, setPlacementRate] = useState('');
  const [avgPackage, setAvgPackage] = useState('');
  const [highestPackage, setHighestPackage] = useState('');
  const [recruitersText, setRecruitersText] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (college) {
      setName(college.name);
      setShortCode(college.shortCode);
      setTagline(college.tagline);
      setCoverImage(college.coverImage || GENERATED_IMAGES.engineering);
      setGalleryText((college.galleryImages ?? []).join('\n'));
      setAddress(college.address);
      setCity(college.city);
      setStateVal(college.state);
      setEstablishedYear(String(college.establishedYear));
      setCollegeType(
        COLLEGE_TYPES.includes(college.collegeType as (typeof COLLEGE_TYPES)[number])
          ? (college.collegeType as (typeof COLLEGE_TYPES)[number])
          : 'Private',
      );
      setAffiliation(college.affiliation);
      setAccreditation(college.accreditation);
      setWebsite(college.website);
      setContactPhone(college.contactPhone);
      setContactEmail(college.contactEmail);
      setAbout(college.about);
      setFacilitiesText((college.facilities ?? []).join(', '));
      setHostelAvailable(college.hostelAvailable);
      setHostelDetails(college.hostelDetails);
      setLabDetails(college.labDetails);
      setLibraryDetails(college.libraryDetails);
      setPlacementAvailable(college.placementAvailable);
      setPlacementRate(college.placementRate);
      setAvgPackage(college.avgPackage);
      setHighestPackage(college.highestPackage);
      setRecruitersText((college.topRecruiters ?? []).join(', '));
      setIsFeatured(college.isFeatured);
    } else {
      setName('');
      setShortCode('');
      setTagline('');
      setCoverImage(GENERATED_IMAGES.engineering);
      setGalleryText(GENERATED_IMAGES.engineering);
      setAddress('');
      setCity('');
      setStateVal('');
      setEstablishedYear('2005');
      setCollegeType('Private');
      setAffiliation('');
      setAccreditation('NAAC A · UGC Approved');
      setWebsite('');
      setContactPhone('');
      setContactEmail('');
      setAbout('');
      setFacilitiesText('Hostel Accommodation, Central Library, Computer Labs, Campus Wi-Fi');
      setHostelAvailable(true);
      setHostelDetails('');
      setLabDetails('');
      setLibraryDetails('');
      setPlacementAvailable(true);
      setPlacementRate('');
      setAvgPackage('');
      setHighestPackage('');
      setRecruitersText('');
      setIsFeatured(false);
    }
  }, [open, college]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const facilities = facilitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const topRecruiters = recruitersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const galleryImages = galleryText
        .split(/\n|,/)
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave(
        {
          name,
          shortCode,
          tagline,
          coverImage,
          galleryImages: galleryImages.length > 0 ? galleryImages : coverImage ? [coverImage] : [],
          address,
          city,
          state: stateVal,
          establishedYear: Number(establishedYear),
          collegeType,
          affiliation,
          accreditation,
          website,
          contactPhone,
          contactEmail,
          about,
          facilities,
          hostelAvailable,
          hostelDetails,
          labDetails,
          libraryDetails,
          placementAvailable,
          placementRate,
          avgPackage,
          highestPackage,
          topRecruiters,
          isFeatured,
        },
        college?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save college.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-[2px]">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[92vh] flex flex-col border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0b1f3a] text-white flex items-center justify-between">
          <h2 className="text-lg font-display font-bold">
            {college ? 'Edit College Profile' : 'Add New College'}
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

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6 flex-1">
          {error && (
            <div className="p-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                College Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Short Code *
              </label>
              <input
                type="text"
                required
                maxLength={8}
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value.toUpperCase())}
                placeholder="e.g. DITB"
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                College Type *
              </label>
              <select
                value={collegeType}
                onChange={(e) => setCollegeType(e.target.value as (typeof COLLEGE_TYPES)[number])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                {COLLEGE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
              <input
                type="text"
                required
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Established Year *
              </label>
              <input
                type="number"
                required
                min={1800}
                max={2030}
                value={establishedYear}
                onChange={(e) => setEstablishedYear(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Complete Address *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                University Affiliation *
              </label>
              <input
                type="text"
                required
                value={affiliation}
                onChange={(e) => setAffiliation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Accreditation *
              </label>
              <input
                type="text"
                required
                value={accreditation}
                onChange={(e) => setAccreditation(e.target.value)}
                placeholder="e.g. NAAC A+ · NBA Accredited"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Website</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cover Image URL
              </label>
              <input
                type="text"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Gallery Image URLs (one per line)
              </label>
              <textarea
                rows={2}
                value={galleryText}
                onChange={(e) => setGalleryText(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              About College *
            </label>
            <textarea
              rows={3}
              required
              minLength={10}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Facilities (comma separated)
            </label>
            <input
              type="text"
              value={facilitiesText}
              onChange={(e) => setFacilitiesText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hostel Details
              </label>
              <textarea
                rows={2}
                value={hostelDetails}
                onChange={(e) => setHostelDetails(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Laboratory Details
              </label>
              <textarea
                rows={2}
                value={labDetails}
                onChange={(e) => setLabDetails(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Library Details
              </label>
              <textarea
                rows={2}
                value={libraryDetails}
                onChange={(e) => setLibraryDetails(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Placement Rate
              </label>
              <input
                type="text"
                value={placementRate}
                onChange={(e) => setPlacementRate(e.target.value)}
                placeholder="e.g. 92%"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Avg Package</label>
              <input
                type="text"
                value={avgPackage}
                onChange={(e) => setAvgPackage(e.target.value)}
                placeholder="e.g. ₹6.5 LPA"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Highest Package
              </label>
              <input
                type="text"
                value={highestPackage}
                onChange={(e) => setHighestPackage(e.target.value)}
                placeholder="e.g. ₹24 LPA"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Top Recruiters
              </label>
              <input
                type="text"
                value={recruitersText}
                onChange={(e) => setRecruitersText(e.target.value)}
                placeholder="TCS, Infosys..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-slate-200">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={hostelAvailable}
                onChange={(e) => setHostelAvailable(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300"
              />
              Hostel Available
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={placementAvailable}
                onChange={(e) => setPlacementAvailable(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300"
              />
              Active Placement Cell
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300"
              />
              Feature on Homepage
            </label>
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
              {saving ? 'Saving...' : college ? 'Save Changes' : 'Create College'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { X } from 'lucide-react';

interface LegalModalProps {
  type: 'privacy' | 'terms' | null;
  brandName: string;
  contactEmail: string;
  onClose: () => void;
}

export function LegalModal({
  type,
  brandName,
  contactEmail,
  onClose,
}: LegalModalProps) {
  if (!type) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[85vh] flex flex-col border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="legal-modal-title" className="text-lg font-display font-bold text-[#0b1f3a]">
            {type === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto space-y-4 text-sm text-slate-600 leading-relaxed">
          {type === 'privacy' ? (
            <>
              <p>
                {brandName} collects only the academic and contact details you voluntarily submit
                through admission applications or counselling inquiry forms.
              </p>
              <h3 className="font-semibold text-slate-900">How We Use Information</h3>
              <p>
                Your details are used solely to review eligibility, share accurate college and fee
                information, coordinate counselling appointments, and process applications with your
                selected institutions upon your consent.
              </p>
              <h3 className="font-semibold text-slate-900">Data Security & Retention</h3>
              <p>
                Student records are stored in a secured cloud database with restricted administrator
                access. We never sell or rent personal contact details to third-party advertisers.
              </p>
              <h3 className="font-semibold text-slate-900">Contact for Requests</h3>
              <p>
                To request correction or removal of an application record, email{' '}
                <span className="font-medium text-slate-900">{contactEmail}</span> with your
                application reference number.
              </p>
            </>
          ) : (
            <>
              <p>
                By using the {brandName} portal, you agree that all fee figures, seat counts, and
                placement summaries published online are provided for informational comparison and
                remain subject to official confirmation by each institution.
              </p>
              <h3 className="font-semibold text-slate-900">Application Submission</h3>
              <p>
                Submitting a student application initiates a counselling and verification review.
                Final admission confirmation and fee payments are completed directly according to the
                affiliated university and regulatory guidelines.
              </p>
              <h3 className="font-semibold text-slate-900">Accuracy of Student Information</h3>
              <p>
                Applicants are responsible for providing accurate academic qualifications, scores,
                and valid contact details so our advisors can give reliable eligibility guidance.
              </p>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex justify-end bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0b1f3a] rounded-md hover:bg-[#132d52] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

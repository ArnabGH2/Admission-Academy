import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { isSafeHttpUrl } from '../shared/constants.ts';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeHttpUrl(src) ? src : '';

  if (!validSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0b1f3a] via-[#132d52] to-[#1d4ed8] text-white/90 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="h-8 w-8 opacity-75 mb-2" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-xs font-medium tracking-wide px-4 text-center opacity-85 line-clamp-1">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function CollegeMonogram({
  code,
  className = '',
}: {
  code: string;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-md bg-[#0b1f3a] text-white font-display font-bold tracking-tight shrink-0 ${className}`}
      aria-hidden="true"
    >
      {code.slice(0, 4).toUpperCase()}
    </div>
  );
}

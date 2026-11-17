import React, { useState, useEffect } from 'react';
import { Building2 } from 'lucide-react';
import {
  normalizeExternalImageUrl,
  buildProxyFallbackImageUrl,
  classifyImageOrientation,
  ImageOrientationCategory,
} from '../../utils/imageUpload';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackText?: string;
  /**
   * 'auto' (default): Automatically detects Portrait vs Landscape/Housing images.
   * Portrait images inside horizontal cards are rendered with an uncropped center frame
   * over a soft ambient architectural backdrop so roofs/foundations/portraits are never cut off.
   * 'cover': Forces edge-to-edge cover (used for full-bleed hero backgrounds).
   * 'contain': Forces full uncropped contain (used in Lightbox modals).
   */
  fitMode?: 'auto' | 'cover' | 'contain';
  onOrientationDetected?: (info: {
    category: ImageOrientationCategory;
    aspectLabel: string;
    width: number;
    height: number;
  }) => void;
}

const FALLBACK_LUXURY_IMAGE =
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80';

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackText,
  fitMode = 'auto',
  onOrientationDetected,
  ...props
}) => {
  const normalizedInitial = normalizeExternalImageUrl(src || '') || FALLBACK_LUXURY_IMAGE;
  const [imgSrc, setImgSrc] = useState<string>(normalizedInitial);
  const [triedProxy, setTriedProxy] = useState(false);
  const [hasFailedAll, setHasFailedAll] = useState(false);
  const [orientation, setOrientation] = useState<ImageOrientationCategory>('Housing');

  // Keep image reactive in real time whenever `src` updates from Admin CMS or Firestore!
  useEffect(() => {
    const nextNormalized = normalizeExternalImageUrl(src || '') || FALLBACK_LUXURY_IMAGE;
    setImgSrc(nextNormalized);
    setTriedProxy(false);
    setHasFailedAll(false);
  }, [src]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const imgEl = e.currentTarget;
    if (imgEl.naturalWidth && imgEl.naturalHeight) {
      const info = classifyImageOrientation(imgEl.naturalWidth, imgEl.naturalHeight);
      setOrientation(info.category);
      if (onOrientationDetected) {
        onOrientationDetected({
          category: info.category,
          aspectLabel: info.aspectLabel,
          width: imgEl.naturalWidth,
          height: imgEl.naturalHeight,
        });
      }
    }
    if (props.onLoad) {
      props.onLoad(e);
    }
  };

  const handleError = () => {
    if (!triedProxy && src && !src.startsWith('data:')) {
      const proxyUrl = buildProxyFallbackImageUrl(src);
      if (proxyUrl && proxyUrl !== imgSrc) {
        setTriedProxy(true);
        setImgSrc(proxyUrl);
        return;
      }
    }
    if (imgSrc !== FALLBACK_LUXURY_IMAGE) {
      setImgSrc(FALLBACK_LUXURY_IMAGE);
    } else {
      setHasFailedAll(true);
    }
  };

  if (hasFailedAll) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#07142B] to-[#0F295A] text-white p-6 text-center ${className}`}
      >
        <Building2 className="w-10 h-10 text-[#FACC15] mb-2 opacity-85" />
        <span className="text-xs font-mono-tech uppercase tracking-widest text-[#FACC15]">
          {fallbackText || alt || 'Etosmania Global Properties'}
        </span>
      </div>
    );
  }

  // If fitMode is 'auto' and the uploaded image is Portrait (vertical), render a dual-layer
  // luxury frame so the portrait house/building/flyer is never cropped or cut off in landscape cards.
  if (fitMode === 'auto' && orientation === 'Portrait' && !className.includes('object-contain')) {
    return (
      <div className={`relative overflow-hidden bg-[#07142B] ${className}`}>
        {/* Softly blurred ambient backdrop filling horizontal space */}
        <img
          src={imgSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center blur-xl scale-110 opacity-55 pointer-events-none select-none"
        />
        {/* Crisp uncropped portrait image centered in frame */}
        <img
          src={imgSrc}
          alt={alt || 'Etosmania Global Properties'}
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={handleError}
          className="relative z-10 w-full h-full object-contain object-center"
          {...props}
        />
      </div>
    );
  }

  const computedClassName =
    fitMode === 'contain'
      ? `${className.replace(/object-cover/g, '')} object-contain object-center`
      : fitMode === 'cover'
      ? `${className} object-cover object-center`
      : `${className} object-center`;

  return (
    <img
      src={imgSrc}
      alt={alt || 'Etosmania Global Properties'}
      referrerPolicy="no-referrer"
      onLoad={handleLoad}
      onError={handleError}
      className={computedClassName}
      {...props}
    />
  );
};

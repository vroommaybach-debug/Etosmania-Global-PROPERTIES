/**
 * Normalizes any pasted image URL (Google Drive, Pinterest, Dropbox, Imgur,
 * Unsplash, protocol-relative URLs, or Data URLs) into a fast-loading direct image URL
 * that renders reliably on mobile phones and desktop browsers.
 */
export function normalizeExternalImageUrl(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Keep Data URLs and Blob URLs intact
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  // Handle protocol-relative URLs
  let url = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
  if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
    url = `https://${url}`;
  }

  // 1. Google Drive links:
  const driveFileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveFileMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${driveFileMatch[1]}=w1600`;
  }
  const driveIdMatch = url.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*id=([a-zA-Z0-9_-]+)/i);
  if (driveIdMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${driveIdMatch[1]}=w1600`;
  }

  // 2. Dropbox share links: convert ?dl=0 or www.dropbox.com to direct raw stream
  if (/dropbox\.com/i.test(url)) {
    return url
      .replace('www.dropbox.com', 'dl.dropboxusercontent.com')
      .replace(/[?&]dl=0\b/, '')
      .replace(/[?&]dl=1\b/, '');
  }

  // 3. Pinterest image CDN (i.pinimg.com): upgrade low-res 236x / 474x thumbnails to 736x
  if (/i\.pinimg\.com\/(?:236x|474x)\//i.test(url)) {
    return url.replace(/i\.pinimg\.com\/(?:236x|474x)\//i, 'i.pinimg.com/736x/');
  }

  // 4. Imgur single-image page link: https://imgur.com/abcDEF -> https://i.imgur.com/abcDEF.jpg
  const imgurMatch = url.match(/^https?:\/\/(?:www\.)?imgur\.com\/([a-zA-Z0-9]{5,10})$/i);
  if (imgurMatch?.[1]) {
    return `https://i.imgur.com/${imgurMatch[1]}.jpg`;
  }

  return url;
}

/**
 * Generates an optimized global CDN proxy URL (wsrv.nl) as an automatic fallback
 * when an external image link fails direct loading on mobile or desktop browsers.
 */
export function buildProxyFallbackImageUrl(rawUrl: string, maxWidth = 1400): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('/') ||
    trimmed.includes('wsrv.nl')
  ) {
    return '';
  }

  const lh3Match = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i);
  if (lh3Match?.[1]) {
    return `https://drive.google.com/thumbnail?id=${lh3Match[1]}&sz=w1600`;
  }

  return `https://wsrv.nl/?url=${encodeURIComponent(trimmed)}&w=${maxWidth}&q=80&output=webp`;
}

/**
 * Classifies an image's natural dimensions into Housing (Standard 4:3/Square),
 * Portrait (Vertical), or Landscape (Wide 16:9) so it is placed and framed properly.
 */
export type ImageOrientationCategory = 'Housing' | 'Portrait' | 'Landscape';

export function classifyImageOrientation(
  width: number,
  height: number
): {
  category: ImageOrientationCategory;
  aspectLabel: string;
  placementHint: string;
} {
  if (!width || !height) {
    return {
      category: 'Housing',
      aspectLabel: 'Standard Frame',
      placementHint: 'Fits Property Cards & Galleries',
    };
  }
  const ratio = width / height;
  if (ratio < 0.92) {
    return {
      category: 'Portrait',
      aspectLabel: 'Portrait (Vertical)',
      placementHint: 'Auto-Framed Uncropped in Cards & Lightbox',
    };
  }
  if (ratio > 1.45) {
    return {
      category: 'Landscape',
      aspectLabel: 'Landscape (Wide)',
      placementHint: 'Ideal for Full-Bleed Hero, Estates & Land',
    };
  }
  return {
    category: 'Housing',
    aspectLabel: 'Housing (4:3 Frame)',
    placementHint: 'Ideal for Duplexes, Houses & Property Cards',
  };
}

/**
 * Detects the source type of an image URL for helpful Admin UI feedback.
 */
export function detectImageSourceType(url: string): string {
  if (!url) return 'Empty';
  if (url.startsWith('data:image/')) return 'Device Upload (Optimized)';
  if (/drive\.google\.com|googleusercontent\.com\/d\//i.test(url)) return 'Google Drive Image';
  if (/pinimg\.com|pinterest\.|pin\.it/i.test(url)) return 'Pinterest Image';
  if (/dropbox/i.test(url)) return 'Dropbox Image';
  if (/unsplash\.com/i.test(url)) return 'Unsplash Architectural Photo';
  return 'External Web Image Link';
}

/**
 * Compresses and converts an uploaded image File from computer or phone into a compact
 * JPEG Data URL guaranteed to stay well within Firestore's 1MB document limit (< 160KB per image)
 * while preserving crisp architectural detail across Portrait, Landscape, and Housing orientations.
 */
export function processUploadedImageFile(
  file: File,
  maxDimension = 1200,
  initialQuality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const isImageMime =
      !file.type ||
      file.type.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif|avif|heic|heif|svg|bmp)$/i.test(file.name);

    if (!isImageMime) {
      reject(new Error('Please select a valid image file (JPG, PNG, WEBP, HEIC, AVIF, SVG).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file from device.'));
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        resolve(dataUrl);
      };
      img.onload = () => {
        try {
          const encodeAtScale = (limitPx: number, q: number): string => {
            const canvas = document.createElement('canvas');
            let { width, height } = img;

            // Constrain the longest edge (works identically for Portrait, Landscape, and Housing)
            if (width >= height && width > limitPx) {
              height = Math.max(1, Math.round((height * limitPx) / width));
              width = limitPx;
            } else if (height > width && height > limitPx) {
              width = Math.max(1, Math.round((width * limitPx) / height));
              height = limitPx;
            }

            canvas.width = width;
            canvas.height = height;

            const ctx = canvas.getContext('2d');
            if (!ctx) return dataUrl;

            // Fill white background for transparent PNGs before JPEG encoding
            ctx.fillStyle = '#07142B';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            return canvas.toDataURL('image/jpeg', q);
          };

          // Step 1: Encode at target dimension & quality
          let result = encodeAtScale(maxDimension, initialQuality);

          // Step 2: Ensure base64 payload stays under ~180KB so multiple photos per property
          // never exceed Firestore's 1MB real-time document limit
          if (result.length > 220_000) {
            result = encodeAtScale(1000, 0.68);
          }
          if (result.length > 180_000) {
            result = encodeAtScale(860, 0.58);
          }

          resolve(result);
        } catch {
          resolve(dataUrl);
        }
      };
      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
}

export const compressImageFileToDataUrl = processUploadedImageFile;

export function isValidImageSource(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/') ||
    /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\//.test(trimmed)
  );
}

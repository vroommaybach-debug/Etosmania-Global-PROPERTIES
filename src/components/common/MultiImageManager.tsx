import React, { useRef, useState } from 'react';
import { Upload, Camera, Link as LinkIcon, X, Image as ImageIcon } from 'lucide-react';
import { SafeImage } from './SafeImage';
import {
  compressImageFileToDataUrl,
  isValidImageSource,
  normalizeExternalImageUrl,
  ImageOrientationCategory,
} from '../../utils/imageUpload';

interface MultiImageManagerProps {
  label: string;
  images: string[];
  onChange: (nextImages: string[]) => Promise<void> | void;
  onNotify?: (msg: string) => void;
  helperText?: string;
}

function estimatePayloadKb(items: string[]): number {
  const totalChars = items.reduce((sum, item) => sum + (item ? item.length : 0), 0);
  return Math.round(totalChars / 1024);
}

export const MultiImageManager: React.FC<MultiImageManagerProps> = ({
  label,
  images,
  onChange,
  onNotify,
  helperText = 'Upload multiple photos from your computer or phone. Portrait flyers & vertical shots auto-frame cleanly without cropping.',
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [newUrl, setNewUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [orientations, setOrientations] = useState<
    Record<string, { category: ImageOrientationCategory; aspectLabel: string }>
  >({});

  const payloadKb = estimatePayloadKb(images);
  const isNearLimit = payloadKb >= 780;

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);
    try {
      const files = Array.from(fileList);
      const uploaded: string[] = [];
      for (const file of files) {
        const dataUrl = await compressImageFileToDataUrl(file);
        uploaded.push(dataUrl);
      }

      const nextList = [...images, ...uploaded];
      await onChange(nextList);
      if (onNotify) {
        const nextKb = estimatePayloadKb(nextList);
        if (nextKb >= 850) {
          onNotify(
            `Added ${uploaded.length} photo(s). Total gallery size is ~${nextKb}KB (close to 1MB cloud limit). Consider removing older images or pasting hosted links.`
          );
        } else {
          onNotify(
            `Uploaded & optimized ${uploaded.length} photo(s) into gallery (${nextList.length} total).`
          );
        }
      }
    } catch (err) {
      console.error(err);
      if (onNotify) {
        onNotify('Could not process one or more image files. Please use JPG, PNG, or WEBP.');
      }
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddUrl = async () => {
    if (!isValidImageSource(newUrl)) {
      if (onNotify) onNotify('Please enter a valid image URL (https://...) or /assets/... path.');
      return;
    }
    const normalized = normalizeExternalImageUrl(newUrl.trim());
    const nextList = [...images, normalized];
    await onChange(nextList);
    setNewUrl('');
    if (onNotify) onNotify(`Added image link (${nextList.length} total in gallery).`);
  };

  const handleRemove = async (idx: number) => {
    const nextList = images.filter((_, i) => i !== idx);
    await onChange(nextList);
  };

  const handleMakeCover = async (idx: number) => {
    const picked = images[idx];
    const nextList = [picked, ...images.filter((_, i) => i !== idx)];
    await onChange(nextList);
    if (onNotify) onNotify('Updated cover image.');
  };

  return (
    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-[#0A1D42]" />
          <label className="block text-xs font-bold text-[#07142B]">{label}</label>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono-tech">
          <span className="font-bold text-[#0A1D42]">
            {images.length} Photo{images.length === 1 ? '' : 's'}
          </span>
          {payloadKb > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded font-semibold ${
                isNearLimit
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-slate-200/80 text-slate-600'
              }`}
              title="Estimated embedded image data size for real-time cloud sync"
            >
              ~{payloadKb}KB / 950KB
            </span>
          )}
        </div>
      </div>

      <p className="text-[11px] text-slate-500 leading-snug">{helperText}</p>

      <div className="grid grid-cols-2 gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFilesSelected}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#0A1D42] hover:bg-[#07142B] text-xs font-bold text-[#FACC15] cursor-pointer shadow-xs disabled:opacity-60"
        >
          <Upload className="w-3.5 h-3.5 text-[#FACC15]" />
          <span>{isUploading ? 'Processing...' : 'Upload Multiple Files'}</span>
        </button>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFilesSelected}
        />
        <button
          type="button"
          onClick={() => cameraInputRef.current?.click()}
          disabled={isUploading}
          className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:border-[#0A1D42] text-xs font-bold text-[#07142B] cursor-pointer disabled:opacity-60"
        >
          <Camera className="w-3.5 h-3.5 text-[#EAB308]" />
          <span>Take Camera Photo</span>
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Or paste image URL (https://... or /assets/...)"
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          className="px-3 py-2 rounded-xl bg-[#0A1D42] text-[#FACC15] text-xs font-bold cursor-pointer shrink-0"
        >
          Add Link
        </button>
      </div>

      {isNearLimit && (
        <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          Approaching cloud document size limit (~{payloadKb}KB). Use external image URLs or fewer
          large uploads so saving stays instant for all visitors.
        </p>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
          {images.map((img, idx) => {
            const orient = orientations[img];
            return (
              <div
                key={`${idx}-${img.slice(0, 32)}`}
                className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-[#07142B]"
              >
                <SafeImage
                  src={img}
                  alt={`Gallery image ${idx + 1}`}
                  className="w-full h-full object-cover"
                  onOrientationDetected={(info) => {
                    setOrientations((prev) =>
                      prev[img]?.category === info.category
                        ? prev
                        : {
                            ...prev,
                            [img]: {
                              category: info.category,
                              aspectLabel: info.aspectLabel,
                            },
                          }
                    );
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  className="absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center opacity-95 hover:opacity-100 cursor-pointer"
                  title="Remove photo"
                  aria-label={`Remove photo ${idx + 1}`}
                >
                  <X className="w-3 h-3" />
                </button>

                <div className="absolute bottom-1 left-1 right-1 z-20 flex items-center justify-between gap-1">
                  {idx === 0 ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#07142B] text-[9px] font-extrabold uppercase">
                      Cover
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleMakeCover(idx)}
                      className="px-1.5 py-0.5 rounded bg-black/75 text-white text-[9px] font-bold hover:bg-[#FACC15] hover:text-[#07142B] cursor-pointer"
                    >
                      Make Cover
                    </button>
                  )}
                  {orient && (
                    <span className="px-1.5 py-0.5 rounded bg-[#07142B]/90 text-white text-[9px] font-mono-tech">
                      {orient.category}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

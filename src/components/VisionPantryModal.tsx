import React, { useRef, useState } from 'react';
import { apiUrl } from '../lib/api';
import { Globe, Loader2, Trash2, Upload, X } from 'lucide-react';
import { FoodItem } from '../data/pantry';
import { FoodVisual } from './FoodVisual';

interface VisionPantryModalProps {
  isOpen: boolean;
  onClose: () => void;
  pantry: FoodItem[];
  onAddDishes: (dishes: FoodItem[]) => void;
  onRemoveDish: (id: string) => void;
  backendAvailable: boolean | null;
}

export const VisionPantryModal: React.FC<VisionPantryModalProps> = ({
  isOpen,
  onClose,
  pantry,
  onAddDishes,
  onRemoveDish,
  backendAvailable,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFetchingWeb, setIsFetchingWeb] = useState(false);
  const [isAnalyzingUpload, setIsAnalyzingUpload] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFetchWebFood = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setIsFetchingWeb(true);

    try {
      const response = await fetch(apiUrl('/api/food/web-discover'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery.trim() || undefined,
          count: 1,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not fetch web food images.');
      }
      if (Array.isArray(data.dishes) && data.dishes.length > 0) {
        onAddDishes(data.dishes);
        setStatusMessage(
          data.dishes.length === 1
            ? `Added a new dish labeled by AI Vision: ${data.dishes[0].name}.`
            : `Added ${data.dishes.length} new dishes labeled by AI Vision: ${data.dishes
                .map((d: FoodItem) => d.name)
                .join(', ')}.`,
        );
        setSearchQuery('');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch web food.';
      setErrorMessage(msg);
    } finally {
      setIsFetchingWeb(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setIsAnalyzingUpload(true);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the selected image file.'));
        reader.readAsDataURL(file);
      });

      const response = await fetch(apiUrl('/api/food/analyze-image'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: file.type || 'image/jpeg',
          hint: file.name.replace(/\.[a-z0-9]+$/i, ''),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to label uploaded food photo.');
      }

      const newDish: FoodItem = {
        id: `upload-${Date.now()}`,
        imageUrl: dataUrl,
        sourceType: 'uploaded',
        ...data.dish,
      };
      onAddDishes([newDish]);
      setStatusMessage(
        `Labeled "${newDish.name}" at HK$${newDish.hkdValue} and added it to Mr. Dane's kitchen!`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze image.';
      setErrorMessage(msg);
    } finally {
      setIsAnalyzingUpload(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2138]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pantry-modal-title"
    >
      <div className="bg-[#FFF9ED] border-2 border-[#2B2138] rounded-3xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-[6px_6px_0px_#2B2138] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-[#2B2138] bg-[#FEF08A]">
          <div>
            <h2
              id="pantry-modal-title"
              className="text-xl font-bold text-[#2B2138]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Kitchen Menu &amp; AI Food Scanner
            </h2>
            <p className="text-xs text-[#5B4636] mt-0.5">
              Pull random food photos from the web or upload your own meal photo to label it with AI Vision.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white border-2 border-[#2B2138] text-[#2B2138] hover:bg-rose-100 transition-colors"
            aria-label="Close kitchen modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Web Food Discovery */}
            <form
              onSubmit={handleFetchWebFood}
              className="bg-white border-2 border-[#2B2138] rounded-2xl p-4 space-y-3 shadow-[3px_3px_0px_#2B2138]"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[#2B2138]">
                <Globe className="w-4 h-4 text-sky-600" />
                <span>Pull Web Food Photos</span>
              </div>
              <p className="text-xs text-slate-600">
                Grabs random real food photos and labels the dish name and HKD price automatically.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Optional craving (e.g. dim sum, cake)..."
                  className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#FFF9ED] border-2 border-[#2B2138]/25 rounded-xl focus:outline-none focus:border-[#2B2138]"
                />
                <button
                  type="submit"
                  disabled={isFetchingWeb || backendAvailable === false}
                  className="px-4 py-2 text-sm font-bold bg-sky-500 text-white border-2 border-[#2B2138] rounded-xl hover:bg-sky-600 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
                >
                  {isFetchingWeb ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Scanning</span>
                    </>
                  ) : (
                    <span>Fetch 3 Dishes</span>
                  )}
                </button>
              </div>
            </form>

            {/* Upload Custom Food Photo */}
            <div className="bg-white border-2 border-[#2B2138] rounded-2xl p-4 space-y-3 shadow-[3px_3px_0px_#2B2138]">
              <div className="flex items-center gap-2 text-sm font-bold text-[#2B2138]">
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Scan Your Own Food Photo</span>
              </div>
              <p className="text-xs text-slate-600">
                Upload any meal photo and AI Vision will name it and price it in HKD for Mr. Dane!
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzingUpload || backendAvailable === false}
                className="w-full px-4 py-2 text-sm font-bold bg-emerald-400 border-2 border-[#2B2138] text-[#2B2138] rounded-xl hover:bg-emerald-500 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {isAnalyzingUpload ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Photo...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Upload Food Photo</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {backendAvailable === false && (
            <div className="bg-amber-100 border-2 border-[#2B2138] rounded-2xl px-4 py-3 text-xs font-semibold text-[#2B2138]">
              Live server-side AI Vision is unavailable in static-only hosting (such as GitHub Pages). The full game and local high scores still work offline!
            </div>
          )}

          {statusMessage && (
            <div className="bg-emerald-100 border-2 border-[#2B2138] rounded-2xl px-4 py-3 text-xs font-bold text-emerald-950">
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div className="bg-rose-100 border-2 border-[#2B2138] rounded-2xl px-4 py-3 text-xs font-bold text-rose-950">
              {errorMessage}
            </div>
          )}

          {/* Active Deck Grid (no bloat/rich spoilers!) */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <h3
                className="text-base font-bold text-[#2B2138]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Dishes in Rotation ({pantry.length})
              </h3>
              <span className="text-xs text-slate-600">
                Guess which dishes are light vs. super filling!
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {pantry.map((dish) => (
                <div
                  key={dish.id}
                  className="bg-white border-2 border-[#2B2138] rounded-2xl overflow-hidden flex flex-col shadow-[3px_3px_0px_#2B2138]"
                >
                  <div className="h-32 w-full bg-[#FFF6E5] relative">
                    <FoodVisual food={dish} />
                    {pantry.length > 3 && dish.sourceType !== 'curated' && (
                      <button
                        type="button"
                        onClick={() => onRemoveDish(dish.id)}
                        className="absolute top-2 right-2 p-1.5 bg-white hover:bg-rose-100 text-[#2B2138] hover:text-rose-700 rounded-xl border-2 border-[#2B2138] transition-colors"
                        aria-label={`Remove ${dish.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#2B2138] truncate">
                        {dish.name}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                        {dish.visionNote}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="font-extrabold text-emerald-700">HK${dish.hkdValue}</span>
                      <span className="text-slate-400">
                        {dish.sourceType === 'curated' ? 'Diner Classic' : 'AI Vision'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
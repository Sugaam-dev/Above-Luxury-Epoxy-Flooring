import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SlidersHorizontal, ChevronDown, X, Sparkles } from 'lucide-react';

const MAX_PROMPT_LENGTH = 500;

export default function CustomPromptSection({
  customPrompt = '',
  onChange = () => {},
  disabled = false,
  selectedCategoryTitle = ''
}) {
  const [isOpen, setIsOpen] = useState(false);

  const charCount = customPrompt.length;
  const isNearLimit = charCount >= 450;
  const isAtLimit = charCount >= MAX_PROMPT_LENGTH;

  const handleTextChange = (e) => {
    const text = e.target.value;
    if (text.length <= MAX_PROMPT_LENGTH) {
      onChange(text);
    } else {
      onChange(text.slice(0, MAX_PROMPT_LENGTH));
    }
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange('');
  };

  return (
    <div className="w-full rounded-xl border border-forest/15 bg-cream-card/90 overflow-hidden transition-all duration-200">
      {/* Header Toggle */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        aria-expanded={isOpen}
        className="w-full px-3 py-2.5 flex items-center justify-between text-left hover:bg-forest-pale/30 transition-colors focus:outline-none"
      >
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-forest/10 flex items-center justify-center text-forest">
            <SlidersHorizontal className="w-3 h-3" />
          </div>
          <span className="font-heading font-bold text-[11px] sm:text-xs tracking-wider uppercase text-ink">
            CUSTOMIZE YOUR DESIGN
          </span>
          <span className="font-ui text-[8px] tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-forest/10 text-forest font-semibold">
            Optional
          </span>
          {customPrompt.trim().length > 0 && !isOpen && (
            <span className="inline-flex items-center gap-1 font-ui text-[9px] text-forest font-medium bg-forest/10 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-forest animate-pulse" />
              Active
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-ash">
          <span className="font-ui text-[9px] uppercase tracking-wider hidden sm:inline">
            {isOpen ? 'Collapse' : 'Customize'}
          </span>
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </motion.div>
        </div>
      </button>

      {/* Collapsible Content */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="p-3 pt-0 border-t border-black/5 space-y-2 mt-1">
              {/* Context helper */}
              <div className="flex items-center justify-between text-[10px] text-ash/90 pt-1">
                <span className="flex items-center gap-1 truncate">
                  <Sparkles className="w-2.5 h-2.5 text-forest" />
                  Styling notes for <strong className="text-ink">{selectedCategoryTitle || 'Preset'}</strong>
                </span>
                {customPrompt.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={disabled}
                    className="hover:text-forest flex items-center gap-0.5 underline transition-colors"
                  >
                    <X className="w-2.5 h-2.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              {/* Textarea container */}
              <div className="relative rounded-lg border border-forest/20 bg-white/70 focus-within:bg-white focus-within:border-forest/50 focus-within:ring-1 focus-within:ring-forest/30 transition-all">
                <textarea
                  value={customPrompt}
                  onChange={handleTextChange}
                  disabled={disabled}
                  rows={3}
                  maxLength={MAX_PROMPT_LENGTH}
                  placeholder="Describe your preferred materials, colours, plants, lighting or design style..."
                  className="w-full p-2.5 pb-6 text-xs font-body text-ink placeholder:text-ash/60 bg-transparent resize-none focus:outline-none disabled:opacity-50"
                />

                {/* Character Counter */}
                <div className="absolute bottom-1.5 right-2 flex items-center gap-1 pointer-events-none">
                  <span
                    className={`font-ui text-[10px] tabular-nums font-medium ${
                      isAtLimit
                        ? 'text-red-500 font-bold'
                        : isNearLimit
                        ? 'text-amber-600 font-semibold'
                        : 'text-ash/70'
                    }`}
                  >
                    {charCount} / {MAX_PROMPT_LENGTH}
                  </span>
                </div>
              </div>

              {/* Example pill for inspiration */}
              <div className="flex items-center gap-1.5 pt-0.5">
                <span className="font-ui text-[9px] uppercase tracking-wider text-ash/70 flex-shrink-0">
                  Example:
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange('Create a Japanese Zen-style balcony with bonsai plants, wooden decking and warm ambient lighting.')}
                  className="font-body text-[10px] text-ash/80 hover:text-forest italic truncate text-left underline decoration-dotted transition-colors"
                  title="Click to apply: Japanese Zen-style balcony with bonsai plants, wooden decking and warm ambient lighting."
                >
                  "Japanese Zen-style with bonsai, wood decking & warm lighting"
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

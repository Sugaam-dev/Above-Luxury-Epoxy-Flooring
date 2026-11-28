import { motion } from 'framer-motion';
import {
  Sparkles,
  TreePine,
  Layers,
  Compass,
  Waves,
  Gem,
  Palette,
  Maximize2,
  Check
} from 'lucide-react';
import { TRANSFORMATION_CATEGORIES } from '../../utils/transformationPrompts';

// Icon map for presets
const CATEGORY_ICONS = {
  'balcony-garden': TreePine,
  'vertical-garden': Layers,
  'terrace-garden': Compass,
  'epoxy-3d-floor': Waves,
  'metallic-marble': Palette,
  'agate-floor': Gem,
  'textured-wall': Maximize2,
  'luxury-outdoor': Sparkles,
};

export default function TransformationSelector({
  selectedCategory,
  onSelectCategory,
  disabled = false
}) {
  return (
    <div className="w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <label className="font-ui text-[11px] tracking-[0.18em] uppercase text-ink font-bold flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-forest animate-pulse" />
          <span>Select Design Preset</span>
        </label>
        <span className="font-ui text-[10px] tracking-wider uppercase text-ash font-medium">
          {TRANSFORMATION_CATEGORIES.length} Architectural Styles
        </span>
      </div>

      {/* 8 Presets in Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {TRANSFORMATION_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.id] || Sparkles;
          const isSelected = cat.id === selectedCategory;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              disabled={disabled}
              className={`group text-left p-3 rounded-xl border transition-all duration-200 relative flex flex-col justify-between min-h-[108px] sm:min-h-[116px] ${
                isSelected
                  ? 'border-forest bg-forest/10 ring-2 ring-forest/35 shadow-md shadow-forest/10'
                  : 'border-black/10 hover:border-forest/40 bg-white hover:bg-forest-pale/25'
              } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {/* Header: Icon + Badge + Selected Checkmark */}
              <div className="flex items-center justify-between w-full">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-forest text-white shadow-sm'
                      : 'bg-forest/10 text-forest group-hover:bg-forest/20'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-ui text-[8px] tracking-wider uppercase px-2 py-0.5 rounded-full font-bold ${
                      isSelected
                        ? 'bg-forest text-white'
                        : 'bg-black/5 text-ash group-hover:text-ink'
                    }`}
                  >
                    {cat.badge}
                  </span>
                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-forest text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                    </div>
                  )}
                </div>
              </div>

              {/* Title & description */}
              <div className="mt-2">
                <h5 className={`font-heading font-bold text-xs sm:text-sm leading-snug line-clamp-1 transition-colors ${
                  isSelected ? 'text-forest-dark' : 'text-ink group-hover:text-forest'
                }`}>
                  {cat.title}
                </h5>
                <p className="font-body text-[10px] sm:text-[11px] text-ash mt-0.5 line-clamp-2 leading-relaxed">
                  {cat.subtitle || cat.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

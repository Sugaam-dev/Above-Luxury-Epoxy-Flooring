import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Wand2,
  Eye,
  UploadCloud,
  Check,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  SlidersHorizontal,
  CheckCircle2,
  RefreshCw,
  FileImage,
  AlertCircle
} from 'lucide-react';
import ImageUploader from './ImageUploader';
import TransformationSelector from './TransformationSelector';
import CustomPromptSection from './CustomPromptSection';
import TransformationResult from './TransformationResult';
import { TRANSFORMATION_CATEGORIES } from '../../utils/transformationPrompts';
import { generateAITransformation } from '../../services/imageTransformationService';

const fu = (d = 0) => ({
  initial:     { opacity: 0, y: 25 },
  whileInView: { opacity: 1, y: 0 },
  viewport:    { once: true, margin: '-40px' },
  transition:  { duration: 0.6, delay: d, ease: [0.16, 1, 0.3, 1] },
});

const STEPS = [
  { id: 1, name: 'Upload Space', label: 'Upload Your Space', icon: UploadCloud },
  { id: 2, name: 'Choose Preset', label: 'Choose Your Transformation', icon: Sparkles },
  { id: 3, name: 'Customize', label: 'Customize Your Design', icon: SlidersHorizontal },
  { id: 4, name: 'Generate', label: 'Generate Your Transformation', icon: Wand2 },
];

export default function AITransformationStudio() {
  const [currentStep, setCurrentStep] = useState(1);
  const [state, setState] = useState('idle'); // 'idle' | 'image_selected' | 'generating' | 'generated' | 'error'
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageMeta, setImageMeta] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(TRANSFORMATION_CATEGORIES[0].id);
  const [customPrompt, setCustomPrompt] = useState('');
  const [statusStepMessage, setStatusStepMessage] = useState('');
  const [generatedImage, setGeneratedImage] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Refs for tracking active request and generated Blob URL lifecycle
  const abortControllerRef = useRef(null);
  const generatedImageRef = useRef(null);

  // Selected category object
  const currentCategory = TRANSFORMATION_CATEGORIES.find(c => c.id === selectedCategory) || TRANSFORMATION_CATEGORIES[0];

  // Keep generated image ref in sync
  useEffect(() => {
    generatedImageRef.current = generatedImage;
  }, [generatedImage]);

  // Clean up object URLs and cancel pending requests on component unmount
  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
      if (generatedImageRef.current && generatedImageRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(generatedImageRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [imagePreview]);

  // Safely revoke previous generated image Blob URL
  const revokeGeneratedImage = useCallback(() => {
    if (generatedImageRef.current && generatedImageRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(generatedImageRef.current);
      generatedImageRef.current = null;
    }
    setGeneratedImage(null);
  }, []);

  // Handle image selection
  const handleImageSelected = useCallback(({ file, previewUrl, meta }) => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    revokeGeneratedImage();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setImageFile(file);
    setImagePreview(previewUrl);
    setImageMeta(meta);
    setErrorMessage('');
    setState('image_selected');
  }, [imagePreview, revokeGeneratedImage]);

  // Handle image removal
  const handleImageRemoved = useCallback(() => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    revokeGeneratedImage();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setImageFile(null);
    setImagePreview(null);
    setImageMeta(null);
    setErrorMessage('');
    setState('idle');
    setCurrentStep(1);
  }, [imagePreview, revokeGeneratedImage]);

  // Step navigation validations
  const canGoToStep2 = Boolean(imageFile || imagePreview);
  const canGoToStep3 = canGoToStep2 && Boolean(selectedCategory);
  const canGoToStep4 = canGoToStep3;

  const goToStep = (step) => {
    if (state === 'generating') return;
    if (step === 2 && !canGoToStep2) return;
    if (step === 3 && !canGoToStep3) return;
    if (step === 4 && !canGoToStep4) return;
    setCurrentStep(step);
  };

  const nextStep = () => {
    if (currentStep < 4) {
      goToStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      goToStep(currentStep - 1);
    }
  };

  // Execute AI image generation
  const handleGenerate = async () => {
    if (!imageFile && !imagePreview) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setCurrentStep(4);
    setState('generating');
    setErrorMessage('');
    setStatusStepMessage('Analyzing spatial geometry...');

    try {
      const result = await generateAITransformation({
        image: imageFile || imagePreview,
        category: selectedCategory,
        customInstructions: customPrompt.trim().slice(0, 500),
        onProgressStep: (msg) => setStatusStepMessage(msg),
        signal: controller.signal
      });

      if (generatedImageRef.current && generatedImageRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(generatedImageRef.current);
      }

      generatedImageRef.current = result.imageUrl;
      setGeneratedImage(result.imageUrl);
      setState('generated');
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      console.error('AI Generation Failed:', err);
      setErrorMessage(err.message || 'Transformation failed. Please retry.');
      setState('error');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleReset = () => {
    handleImageRemoved();
    setStatusStepMessage('');
    setCurrentStep(1);
  };

  return (
    <section id="ai-studio" className="relative py-14 md:py-20 px-4 sm:px-6 lg:px-8 bg-cream section-offset overflow-hidden">
      {/* Subtle ambient blur */}
      <div className="absolute top-1/4 -left-48 w-80 h-80 bg-forest/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-48 w-80 h-80 bg-champagne/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-[1560px] mx-auto relative z-10">

        {/* ── Section Header ── */}
        <div className="text-center max-w-2xl mx-auto mb-8 md:mb-10">
          <motion.div {...fu(0)} className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-forest/10 border border-forest/20 text-forest font-ui text-[10px] md:text-xs tracking-[0.2em] uppercase mb-3 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-forest animate-pulse" />
            <span>AI Studio · Step-by-Step Spatial Engine</span>
          </motion.div>

          <motion.h2
            {...fu(0.06)}
            className="font-heading font-bold text-ink leading-tight mb-2 text-3xl sm:text-4xl lg:text-5xl"
          >
            Reimagine <span className="text-gradient-green">Your Space.</span>
          </motion.h2>

          <motion.p {...fu(0.12)} className="font-body text-ink/70 text-xs sm:text-sm md:text-base leading-relaxed max-w-xl mx-auto">
            A guided 4-step experience: Upload your room, choose a signature style, customize architectural finishes, and render in photorealistic detail.
          </motion.p>
        </div>

        {/* ── Step Progress Indicator (Interactive 4-Step Stepper) ── */}
        <motion.div {...fu(0.14)} className="max-w-4xl mx-auto mb-8 sm:mb-10">
          <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-forest/15 p-3 sm:p-4 shadow-sm">
            {/* Step header bar */}
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="font-ui text-xs font-bold text-forest tracking-wider uppercase">
                Step {currentStep} of 4: <span className="text-ink font-heading font-semibold ml-1">{STEPS[currentStep - 1].label}</span>
              </span>
              <span className="font-ui text-[11px] text-ash tracking-wider uppercase hidden sm:inline">
                {Math.round((currentStep / 4) * 100)}% Completed
              </span>
            </div>

            {/* Stepper Progress Bar */}
            <div className="w-full bg-black/5 h-1.5 rounded-full overflow-hidden mb-4">
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-600 to-forest rounded-full"
                initial={false}
                animate={{ width: `${(currentStep / 4) * 100}%` }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
              />
            </div>

            {/* 4 Interactive Step Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STEPS.map((s) => {
                const Icon = s.icon;
                const isCurrent = s.id === currentStep;
                const isCompleted = s.id < currentStep || (s.id === 1 && imagePreview);
                const isAccessible = s.id === 1 || (s.id === 2 && canGoToStep2) || (s.id === 3 && canGoToStep3) || (s.id === 4 && canGoToStep4);

                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToStep(s.id)}
                    disabled={!isAccessible || state === 'generating'}
                    className={`flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border text-left transition-all duration-200 ${
                      isCurrent
                        ? 'border-forest bg-forest/10 ring-1 ring-forest/30 shadow-sm'
                        : isCompleted
                        ? 'border-forest/20 bg-forest/[0.04] text-forest hover:bg-forest/10'
                        : 'border-black/5 bg-transparent opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs flex-shrink-0 transition-colors ${
                        isCurrent
                          ? 'bg-forest text-white'
                          : isCompleted
                          ? 'bg-forest/20 text-forest'
                          : 'bg-black/5 text-ash'
                      }`}
                    >
                      {isCompleted && !isCurrent ? <Check className="w-3.5 h-3.5" /> : <span>0{s.id}</span>}
                    </div>

                    <div className="min-w-0">
                      <div className="font-ui text-[10px] tracking-wider uppercase text-ash/80 leading-none">
                        Step 0{s.id}
                      </div>
                      <div className={`font-heading font-bold text-xs truncate mt-0.5 ${isCurrent ? 'text-forest-dark' : 'text-ink'}`}>
                        {s.name}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* ── Two-Column Studio Workspace ── */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">

          {/* ── Left Column: Active Step Controls (42% width) ── */}
          <motion.div {...fu(0.16)} className="w-full lg:w-[42%] flex-shrink-0">
            <div className="card-light p-4 sm:p-6 bg-white rounded-2xl border border-forest/15 shadow-card space-y-5">

              {/* ── STEP 1: UPLOAD YOUR SPACE ── */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-black/5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-forest/10 flex items-center justify-center text-forest">
                        <UploadCloud className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-heading font-bold text-sm sm:text-base text-ink">
                          Step 1: Upload Your Space
                        </h3>
                        <p className="font-body text-ash text-xs">
                          Photograph of balcony, living area, terrace or commercial room.
                        </p>
                      </div>
                    </div>
                  </div>

                  <ImageUploader
                    imageFile={imageFile}
                    imagePreview={imagePreview}
                    imageMeta={imageMeta}
                    onImageSelected={handleImageSelected}
                    onImageRemoved={handleImageRemoved}
                    disabled={state === 'generating'}
                  />

                  {/* Format & Size Specs */}
                  <div className="p-3 rounded-xl bg-forest-pale/40 border border-forest/10 text-xs font-body text-ink/75 space-y-1">
                    <div className="flex items-center gap-2 font-ui font-semibold text-[11px] text-forest uppercase tracking-wider">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Supported Formats &amp; Validation
                    </div>
                    <p className="text-[11px] leading-relaxed text-ash">
                      • JPG, PNG, or WebP formats accepted.<br />
                      • Upload size limit: up to 12 MB (automatically validated and optimized).<br />
                      • Ensure good lighting and a clear perspective of the floor, walls, or balcony.
                    </p>
                  </div>

                  {/* Navigation Button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={!canGoToStep2 || state === 'generating'}
                      className={`btn-green w-full !py-3.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl transition-all ${
                        !canGoToStep2
                          ? 'opacity-40 cursor-not-allowed shadow-none'
                          : 'shadow-green-glow hover:scale-[1.01]'
                      }`}
                    >
                      <span>Continue to Step 2: Choose Transformation</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {!canGoToStep2 && (
                      <p className="text-center font-ui text-[10px] text-ash mt-2">
                        * Please upload a photograph of your space to proceed.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 2: CHOOSE YOUR TRANSFORMATION ── */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-black/5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-forest/10 flex items-center justify-center text-forest">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-heading font-bold text-sm sm:text-base text-ink">
                          Step 2: Choose Transformation Preset
                        </h3>
                        <p className="font-body text-ash text-xs">
                          Select an architectural style preset for spatial synthesis.
                        </p>
                      </div>
                    </div>
                  </div>

                  <TransformationSelector
                    selectedCategory={selectedCategory}
                    onSelectCategory={(catId) => {
                      setSelectedCategory(catId);
                    }}
                    disabled={state === 'generating'}
                  />

                  {/* Back & Continue Controls */}
                  <div className="pt-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={prevStep}
                      disabled={state === 'generating'}
                      className="btn-outline-green flex-1 !py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 rounded-xl"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back to Step 1</span>
                    </button>
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={!canGoToStep3 || state === 'generating'}
                      className="btn-green flex-1 !py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 rounded-xl shadow-green-glow"
                    >
                      <span>Continue to Step 3</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ── STEP 3: CUSTOMIZE YOUR DESIGN ── */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-black/5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-forest/10 flex items-center justify-center text-forest">
                        <SlidersHorizontal className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-heading font-bold text-sm sm:text-base text-ink">
                            Step 3: Customize Your Design
                          </h3>
                          <span className="font-ui text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-forest/10 text-forest font-bold">
                            Optional
                          </span>
                        </div>
                        <p className="font-body text-ash text-xs">
                          Fine-tune colors, plant types, materials, or lighting preferences.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Informative distinction notice */}
                  <div className="p-3 rounded-xl bg-forest-pale/40 border border-forest/15 text-xs text-ink/80 flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-forest mt-0.5 shrink-0" />
                    <p className="text-[11px] leading-relaxed">
                      <strong>AI Architectural Autonomy:</strong> If left empty, ABOVE° AI will automatically conceptualize the optimal lighting, plant selection, and surface textures for your target style: <strong>{currentCategory.title}</strong>.
                    </p>
                  </div>

                  <CustomPromptSection
                    customPrompt={customPrompt}
                    onChange={setCustomPrompt}
                    disabled={state === 'generating'}
                    selectedCategoryTitle={currentCategory.title}
                  />

                  {/* Back & Continue Controls */}
                  <div className="pt-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={prevStep}
                      disabled={state === 'generating'}
                      className="btn-outline-green flex-1 !py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 rounded-xl"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back to Step 2</span>
                    </button>
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={!canGoToStep4 || state === 'generating'}
                      className="btn-green flex-1 !py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 rounded-xl shadow-green-glow"
                    >
                      <span>Review &amp; Generate</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ── STEP 4: REVIEW & GENERATE ── */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-black/5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-forest/10 flex items-center justify-center text-forest">
                        <Wand2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-heading font-bold text-sm sm:text-base text-ink">
                          Step 4: Review &amp; Transform
                        </h3>
                        <p className="font-body text-ash text-xs">
                          Confirm transformation parameters before dispatching to Cloudflare AI.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Summary Review Card */}
                  <div className="p-4 rounded-xl border border-forest/20 bg-forest-pale/25 space-y-3">
                    <div className="flex items-center justify-between text-xs pb-2 border-b border-black/5">
                      <span className="font-ui uppercase tracking-wider text-ash text-[10px]">Transformation Summary</span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        disabled={state === 'generating'}
                        className="font-ui text-forest hover:underline text-[10px] uppercase font-bold"
                      >
                        Edit Details
                      </button>
                    </div>

                    {/* Review Row 1: Space Photograph */}
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-lg overflow-hidden border border-black/10 shrink-0 bg-void/5">
                        {imagePreview && (
                          <img src={imagePreview} alt="Review upload" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-ui text-[9px] uppercase tracking-wider text-forest font-semibold">
                          Source Photograph
                        </div>
                        <div className="font-heading font-bold text-xs truncate text-ink">
                          {imageMeta?.name || 'Selected Room Space'}
                        </div>
                        <div className="text-[10px] text-ash font-ui">
                          {imageMeta?.width ? `${imageMeta.width}×${imageMeta.height}` : 'Attached'} • {imageMeta?.formattedSize || 'Validated'}
                        </div>
                      </div>
                    </div>

                    {/* Review Row 2: Selected Preset */}
                    <div className="p-2.5 rounded-lg bg-white border border-forest/15">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="font-ui text-[9px] uppercase tracking-wider text-forest font-semibold">
                          Target Architectural Preset
                        </span>
                        <span className="font-ui text-[8px] uppercase px-1.5 py-0.5 rounded bg-forest/10 text-forest font-bold">
                          {currentCategory.badge}
                        </span>
                      </div>
                      <div className="font-heading font-bold text-sm text-ink">
                        {currentCategory.title}
                      </div>
                      <p className="font-body text-[11px] text-ash line-clamp-1 mt-0.5">
                        {currentCategory.subtitle || currentCategory.description}
                      </p>
                    </div>

                    {/* Review Row 3: Customization */}
                    <div className="p-2.5 rounded-lg bg-white border border-forest/15">
                      <div className="font-ui text-[9px] uppercase tracking-wider text-ash font-semibold mb-0.5">
                        Design Customization
                      </div>
                      <p className="font-body text-xs text-ink/90 italic">
                        {customPrompt.trim() ? `"${customPrompt.trim()}"` : 'Default AI architectural styling enabled.'}
                      </p>
                    </div>
                  </div>

                  {/* Generate CTA Button with duplicate-submission protection */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={!imagePreview || state === 'generating'}
                      className={`btn-green w-full !py-3.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 rounded-xl transition-all ${
                        !imagePreview || state === 'generating'
                          ? 'opacity-50 cursor-not-allowed shadow-none'
                          : 'shadow-green-glow hover:scale-[1.01]'
                      }`}
                    >
                      {state === 'generating' ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span className="tracking-wide uppercase">Generating Transformation...</span>
                        </>
                      ) : (
                        <>
                          <Wand2 className="w-4 h-4 text-emerald-300" />
                          <span className="tracking-wide uppercase">Generate Transformation</span>
                        </>
                      )}
                    </button>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={prevStep}
                        disabled={state === 'generating'}
                        className="text-ash hover:text-forest font-ui text-[11px] uppercase tracking-wider inline-flex items-center gap-1"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Back to Step 3</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(2)}
                        disabled={state === 'generating'}
                        className="text-ash hover:text-forest font-ui text-[11px] uppercase tracking-wider inline-flex items-center gap-1"
                      >
                        <span>Change Preset</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </motion.div>

          {/* ── Right Column: Interactive Canvas & Comparison Viewport (58% width) ── */}
          <motion.div {...fu(0.18)} className="w-full lg:w-[58%] flex-grow">

            {/* 1. Empty State (Before uploading) */}
            {state === 'idle' && (
              <div className="rounded-2xl border-2 border-dashed border-black/10 bg-white/70 p-6 sm:p-12 min-h-[440px] sm:min-h-[480px] lg:min-h-[530px] flex flex-col items-center justify-center text-center">
                <div className="w-14 h-14 rounded-2xl bg-forest/8 border border-forest/15 flex items-center justify-center text-forest mb-3.5">
                  <Eye className="w-7 h-7 opacity-70" />
                </div>
                <h4 className="font-heading font-bold text-ink text-lg sm:text-xl mb-1.5">
                  Your Transformation Canvas
                </h4>
                <p className="font-body text-ash text-xs sm:text-sm max-w-md leading-relaxed mb-5">
                  Follow Step 1 on the left to upload your photograph. The studio will visualize each phase and produce a high-fidelity Before/After comparison.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-md">
                  {['Balcony Gardens', '3D Epoxy Floors', 'Vertical Walls', 'Metallic Marble', 'Agate Floors'].map(t => (
                    <span key={t} className="font-ui text-[9px] tracking-wider uppercase px-2.5 py-1 rounded-full bg-black/5 text-ink/70">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Interactive Preview Canvas (During Steps 1, 2, 3 before generating) */}
            {(state === 'image_selected' || (!['generating', 'generated', 'error'].includes(state) && imagePreview)) && (
              <div className="card-light overflow-hidden bg-white rounded-2xl border border-forest/20 shadow-card">
                {/* Canvas Top Bar */}
                <div className="p-3 sm:p-3.5 border-b border-black/5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-forest animate-pulse" />
                    <span className="font-ui text-xs tracking-wider uppercase font-bold text-ink">
                      Active Space Viewport
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-ui text-[10px] tracking-wider uppercase px-2 py-0.5 rounded-full bg-forest/10 text-forest font-semibold">
                      Step {currentStep} of 4
                    </span>
                  </div>
                </div>

                {/* Full-width image viewport with BEFORE label and active style badge */}
                <div className="relative aspect-[4/3] sm:aspect-[16/10] w-full max-h-[520px] overflow-hidden bg-void/5">
                  <img
                    src={imagePreview}
                    alt="Original room"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 pointer-events-none">
                    <span className="font-ui text-[10px] tracking-[0.2em] uppercase px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white font-medium">
                      ORIGINAL SPACE
                    </span>
                  </div>
                  <div className="absolute bottom-3 right-3 pointer-events-none">
                    <div className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white font-ui text-[10px] tracking-wider uppercase flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                      Target: {currentCategory.title}
                    </div>
                  </div>
                </div>

                {/* Canvas Bottom Action Bar */}
                <div className="p-3 sm:p-4 bg-forest-pale/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-body text-xs text-ink font-semibold">
                      Target Style: <span className="text-forest">{currentCategory.title}</span>
                    </p>
                    <p className="font-body text-[11px] text-ash truncate max-w-sm">
                      {customPrompt.trim() ? `Custom: "${customPrompt.trim()}"` : 'AI architectural guidance active.'}
                    </p>
                  </div>
                  {currentStep < 4 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(4)}
                      className="btn-green !py-2 !px-4 text-xs inline-flex items-center justify-center gap-1.5 flex-shrink-0"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Ready to Generate</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={state === 'generating'}
                      className="btn-green !py-2 !px-4 text-xs inline-flex items-center justify-center gap-1.5 flex-shrink-0 shadow-green-glow"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Generate Now</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3. Generating / Generated / Error States (Using Preserved BeforeAfterSlider) */}
            {(state === 'generating' || state === 'generated' || state === 'error') && (
              <TransformationResult
                state={state}
                statusStepMessage={statusStepMessage}
                originalImage={imagePreview}
                generatedImage={generatedImage}
                selectedCategoryObj={currentCategory}
                errorMessage={errorMessage}
                onRegenerate={handleGenerate}
                onReset={handleReset}
                onRetry={handleGenerate}
              />
            )}

          </motion.div>

        </div>

      </div>
    </section>
  );
}

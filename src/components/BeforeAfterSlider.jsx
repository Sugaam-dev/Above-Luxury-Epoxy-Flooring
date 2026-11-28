import { useRef, useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function BeforeAfterSlider({
  beforeBg,
  afterBg,
  beforeImage,
  afterImage,
  beforeLabel = 'Before',
  afterLabel  = 'After ABOVE°',
  height      = '400px',
  className   = '',
}) {
  const [pos, setPos]         = useState(50);
  const isDragging            = useRef(false);
  const containerRef          = useRef(null);

  // Reset slider position to 50% whenever a new transformation image is loaded
  useEffect(() => {
    setPos(50);
  }, [afterImage]);

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const updatePos = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPos(clamp(((clientX - rect.left) / rect.width) * 100, 2, 98));
  }, []);

  // Window event listeners for seamless touch/mouse dragging even outside container bounds
  useEffect(() => {
    const handleGlobalMove = (e) => {
      if (!isDragging.current) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      updatePos(clientX);
    };

    const handleGlobalEnd = () => {
      isDragging.current = false;
    };

    window.addEventListener('mousemove', handleGlobalMove, { passive: true });
    window.addEventListener('mouseup', handleGlobalEnd);
    window.addEventListener('touchmove', handleGlobalMove, { passive: true });
    window.addEventListener('touchend', handleGlobalEnd);
    window.addEventListener('touchcancel', handleGlobalEnd);

    return () => {
      window.removeEventListener('mousemove', handleGlobalMove);
      window.removeEventListener('mouseup', handleGlobalEnd);
      window.removeEventListener('touchmove', handleGlobalMove);
      window.removeEventListener('touchend', handleGlobalEnd);
      window.removeEventListener('touchcancel', handleGlobalEnd);
    };
  }, [updatePos]);

  // Pointer event handlers with pointer capture for modern browsers
  const onPointerDown = (e) => {
    isDragging.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
    updatePos(e.clientX);
  };

  const onPointerMove = (e) => {
    if (isDragging.current) {
      updatePos(e.clientX);
    }
  };

  const onPointerUp = (e) => {
    isDragging.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch (_) {}
  };

  // Keyboard navigation for accessibility
  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPos(p => clamp(p - 5, 2, 98));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPos(p => clamp(p + 5, 2, 98));
    }
  };

  const effectiveBeforeImg = beforeImage || (typeof beforeBg === 'string' && (beforeBg.startsWith('data:') || beforeBg.startsWith('blob:') || beforeBg.startsWith('http') || beforeBg.startsWith('/')) ? beforeBg : null);
  const effectiveAfterImg = afterImage || (typeof afterBg === 'string' && (afterBg.startsWith('data:') || afterBg.startsWith('blob:') || afterBg.startsWith('http') || afterBg.startsWith('/')) ? afterBg : null);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="slider"
      aria-label="Before and After transformation comparison slider"
      aria-valuenow={Math.round(pos)}
      aria-valuemin={2}
      aria-valuemax={98}
      onKeyDown={onKeyDown}
      className={`relative overflow-hidden rounded-2xl select-none touch-none focus:outline-none focus:ring-2 focus:ring-forest/40 ${className}`}
      style={{ height, cursor: 'ew-resize' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onMouseDown={(e) => { isDragging.current = true; updatePos(e.clientX); }}
      onTouchStart={(e) => { isDragging.current = true; updatePos(e.touches[0].clientX); }}
    >
      {/* Before (full width background or image) */}
      {effectiveBeforeImg ? (
        <img
          src={effectiveBeforeImg}
          alt={beforeLabel}
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
        />
      ) : (
        <div className="absolute inset-0" style={{ background: beforeBg }} />
      )}

      {/* After (clipped to left of handle) */}
      {effectiveAfterImg ? (
        <div
          className="absolute inset-0 transition-none overflow-hidden"
          style={{
            clipPath: `polygon(0 0, ${pos}% 0, ${pos}% 100%, 0 100%)`,
          }}
        >
          <img
            src={effectiveAfterImg}
            alt={afterLabel}
            className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none"
          />
        </div>
      ) : (
        <div
          className="absolute inset-0 transition-none"
          style={{
            background: afterBg,
            clipPath: `polygon(0 0, ${pos}% 0, ${pos}% 100%, 0 100%)`,
          }}
        />
      )}

      {/* Labels */}
      <div className="absolute bottom-4 left-4 z-10 pointer-events-none">
        <span className="font-ui text-[10px] tracking-[0.25em] uppercase px-2.5 py-1 rounded-full"
          style={{ background: 'rgba(46,125,50,0.85)', color: 'white', backdropFilter: 'blur(6px)' }}>
          {afterLabel}
        </span>
      </div>
      <div className="absolute bottom-4 right-4 z-10 pointer-events-none">
        <span className="font-ui text-[10px] tracking-[0.25em] uppercase px-2.5 py-1 rounded-full"
          style={{ background: 'rgba(0,0,0,0.55)', color: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(6px)' }}>
          {beforeLabel}
        </span>
      </div>

      {/* Handle line */}
      <div className="ba-handle" style={{ left: `${pos}%` }}>
        <div className="ba-circle">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
            <path d="M7 4L3 10l4 6" stroke="#1a1a1a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M13 4l4 6-4 6" stroke="#1a1a1a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>

      {/* Drag hint (fades after first interaction) */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: pos === 50 ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        className="absolute inset-x-0 bottom-14 flex justify-center pointer-events-none z-10"
      >
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
          style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)' }}>
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
            <path d="M7 10H3M3 10l3-3M3 10l3 3M13 10h4M17 10l-3-3M17 10l-3 3" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="font-ui text-[9px] tracking-widest uppercase text-white/80">Drag to Compare</span>
        </div>
      </motion.div>
    </div>
  );
}

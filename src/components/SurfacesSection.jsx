import { useState, forwardRef } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import ScrollableGalleryFrame from './ScrollableGalleryFrame';

const fu = (d = 0) => ({
  initial:     { opacity: 0, y: 44 },
  whileInView: { opacity: 1, y: 0 },
  viewport:    { once: true, margin: '-60px' },
  transition:  { duration: 0.95, delay: d, ease: [0.16,1,0.3,1] },
});

const TAGS = [
  { id: 'all',             label: 'All Surfaces' },
  { id: '3d-epoxy',        label: '3D Epoxy Flooring' },
  { id: 'marble-stone',    label: 'Marble & Stone' },
  { id: 'concrete',        label: 'Decorative Concrete' },
  { id: 'wood-finish',     label: 'Wood & Wood-Look' },
  { id: 'textured-wall',   label: 'Textured Walls' },
  { id: 'modern-tile',     label: 'Modern Tile Treatments' },
];

const PORTFOLIO = [
  {
    id: 1,
    tag: '3d-epoxy',
    title: '3D Ocean Depth & Shoreline Epoxy',
    desc: 'Multi-layered optical depth resin casting with crystalline clarity, high gloss, and slip-resistant protective topcoat.',
    category: 'Resin Surface Engineering',
    image: '/images/surfaces/surface-3d-epoxy.jpg',
    accent: '#7B61FF',
  },
  {
    id: 2,
    tag: 'marble-stone',
    title: 'Fluid Metallic & Veined Stone Finish',
    desc: 'Seamless continuous marble veining created through hand-manipulated metallic pigments without grout lines.',
    category: 'Architectural Stone Inlay',
    image: '/images/surfaces/surface-marble-stone.jpg',
    accent: '#C8D6E5',
  },
  {
    id: 3,
    tag: 'concrete',
    title: 'Polished Decorative Architectural Concrete',
    desc: 'Micro-cement and polymer-modified screed delivering smooth industrial minimalism with scratch and UV resistance.',
    category: 'Decorative Screed Systems',
    image: '/images/surfaces/surface-decorative-concrete.jpg',
    accent: '#A08BFF',
  },
  {
    id: 4,
    tag: 'wood-finish',
    title: 'Engineered Wood-Look & Timber Decking',
    desc: 'High-density composite and weather-sealed hardwood surfaces designed for high humidity, indoor luxury, and outdoor balconies.',
    category: 'Architectural Joinery & Flooring',
    image: '/images/surfaces/surface-wood-finish.jpg',
    accent: '#E8D5B0',
  },
  {
    id: 5,
    tag: 'textured-wall',
    title: 'Sculptural Textured Wall & Plaster Finish',
    desc: 'Three-dimensional feature wall plasters combining Venetian lime, mineral textures, and directional grazing illumination.',
    category: 'Vertical Surface Artistry',
    image: '/images/surfaces/surface-textured-wall.jpg',
    accent: '#C080E0',
  },
  {
    id: 6,
    tag: 'modern-tile',
    title: 'Large-Format Modern Tile & Surface Treatments',
    desc: 'Precision-rectified ultra-thin porcelain slabs and bespoke mosaic patterns engineered for moisture barrier integrity.',
    category: 'Precision Surface Systems',
    image: '/images/surfaces/surface-modern-tile.jpg',
    accent: '#60A0E0',
  },
];

const PortfolioCard = forwardRef(function PortfolioCard({ item, index }, ref) {
  const [hovered, setHovered] = useState(false);
  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.45, delay: index * 0.05, ease: [0.16,1,0.3,1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative rounded-2xl overflow-hidden group border border-white/10 hover:border-champagne/40 bg-[#161622] transition-all duration-300 flex flex-col justify-between"
      style={{ minHeight: '340px' }}
    >
      {/* Real High-Quality Architectural Photograph */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/40">
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        {/* Subtle shadow gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#161622] via-transparent to-black/30 pointer-events-none" />

        {/* Tag pill */}
        <div className="absolute top-3 left-3 z-10">
          <span
            className="font-ui text-[9px] tracking-widest uppercase px-2.5 py-1 rounded-full font-bold shadow-sm"
            style={{
              background: 'rgba(17, 17, 24, 0.85)',
              border: `1px solid ${item.accent}60`,
              color: item.accent,
              backdropFilter: 'blur(8px)',
            }}
          >
            {TAGS.find(t => t.id === item.tag)?.label || item.category}
          </span>
        </div>
      </div>

      {/* Info panel */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="font-ui text-[9px] tracking-widest uppercase text-champagne/70 mb-1">
            {item.category}
          </div>
          <h4 className="font-heading font-bold text-white text-base leading-snug group-hover:text-champagne transition-colors mb-2">
            {item.title}
          </h4>
          <p className="font-body text-xs text-stellar/70 leading-relaxed">
            {item.desc}
          </p>
        </div>

        {/* Bottom CTA Row */}
        <div className="pt-4 mt-3 border-t border-white/10 flex items-center justify-between">
          <span className="font-ui text-[10px] tracking-wider text-stellar/50 uppercase">
            Turnkey Specification
          </span>
          <a
            href={`https://wa.me/918888159579?text=Hi%20ABOVE%C2%B0!%20I'm%20inquiring%20about%20the%20${encodeURIComponent(item.title)}%20surface%20finish.`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-ui text-[11px] font-bold tracking-wider uppercase text-champagne hover:underline inline-flex items-center gap-1"
          >
            Inquire Finish →
          </a>
        </div>
      </div>
    </motion.div>
  );
});

export default function SurfacesSection() {
  const [activeTag, setActiveTag] = useState('all');

  const filtered = activeTag === 'all'
    ? PORTFOLIO
    : PORTFOLIO.filter(p => p.tag === activeTag);

  return (
    <section id="surfaces" className="relative bg-charcoal-mid section-offset"
      style={{ background: 'linear-gradient(180deg,#111118 0%,#1C1C2A 50%,#111118 100%)' }}>

      {/* ── Intro ── */}
      <div className="py-20 md:py-28 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto">

          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14 md:mb-16">
            <div>
              <motion.div {...fu(0)} className="flex items-center gap-3 mb-5">
                <div className="h-3 w-3 rounded-full bg-champagne" />
                <span className="section-label text-champagne/70">Pillar 02</span>
              </motion.div>
              <motion.h2 {...fu(0.08)}
                className="font-heading font-bold text-white leading-tight"
                style={{ fontSize: 'clamp(2rem, 5vw, 3.8rem)' }}
              >
                Defying{' '}
                <span className="text-gradient-champagne">Surfaces</span>
                <br />
                <span className="text-stellar/60 font-light text-2xl md:text-3xl">
                  3D Floors · Metallic · Epoxy · Marble
                </span>
              </motion.h2>
            </div>
            <motion.p {...fu(0.15)} className="font-body text-white font-medium text-base md:text-lg leading-relaxed max-w-md lg:text-right">
              Next-generation surface solutions where material science meets visual artistry.
              The best alternative to conventional tiles — built to outlast and outshine.
            </motion.p>
          </div>

          {/* Real Project Gallery (Scrollable Frame) */}
          <motion.div {...fu(0.08)} className="mb-14 md:mb-18">
            <ScrollableGalleryFrame
              title="Architectural Surface Portfolio &amp; 3D Floor Real-Life Installations"
              badge="VERIFIED SURFACING INSTALLATIONS"
              accentColor="#E8D5B0"
              aspectRatio="aspect-[16/9]"
              items={[
                {
                  src: "/images/surfaces_triptych.jpg",
                  title: "Triptych of 3D Coastal Epoxy, Emerald Agate & Liquid Marble",
                  desc: "Three distinct architectural finishes: Ocean depth 3D wave effect on balcony, swirling emerald agate metallic in living area, and golden marble vein in suite bedroom.",
                  location: "Residential Installations, Pune & Mumbai",
                  tag: "NEXT-GEN SURFACES"
                },
                {
                  src: "/images/balcony_garden_hero.jpg",
                  title: "High-Gloss Emerald Agate Balcony Floor with Biophilic Wall",
                  desc: "Mirror-finish metallic epoxy flooring seamlessly paired with dense botanical gardens and atmospheric evening downlights.",
                  location: "Penthouse Balcony, Pune",
                  tag: "METALLIC FLOORING"
                }
              ]}
            />
          </motion.div>

          {/* ── Portfolio filter + grid ── */}
          <motion.div {...fu(0)}>
            <h3 className="font-heading font-bold text-white text-xl md:text-2xl mb-6 text-center">
              Our Surface Portfolio
            </h3>

            {/* Filter tags — scrollable on mobile */}
            <div className="flex gap-2 overflow-x-auto pb-2 mb-8 md:mb-10 scrollbar-hide justify-start md:justify-center flex-nowrap md:flex-wrap">
              {TAGS.map(tag => (
                <button
                  key={tag.id}
                  onClick={() => setActiveTag(tag.id)}
                  className={`tag-violet whitespace-nowrap flex-shrink-0 ${activeTag === tag.id ? 'active' : ''}`}
                >
                  {tag.label}
                </button>
              ))}
            </div>

            {/* Grid */}
            <LayoutGroup>
              <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                <AnimatePresence mode="popLayout">
                  {filtered.map((item, i) => (
                    <PortfolioCard key={item.id} item={item} index={i} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </LayoutGroup>

            {/* CTA */}
            <motion.div {...fu(0.2)} className="flex flex-col sm:flex-row items-center justify-center gap-4 text-center mt-10 md:mt-12">
              <a href="#contact" className="btn-violet">
                Request a Custom Surface Quote →
              </a>
              <a
                href="https://wa.me/918888159579?text=Hi%20ABOVE%C2%B0!%20Please%20share%20your%20surface%20catalogue."
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-white border-sage/40 text-sage hover:bg-sage/10"
              >
                💬 WhatsApp Catalogue (+91 88881 59579)
              </a>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* ── Services list (reference-style flat list with icons) ── */}
      <div className="border-t border-white/6 py-10 md:py-14 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 md:gap-6">
            {TAGS.filter(t => t.id !== 'all').map((t, i) => {
              const pItem = PORTFOLIO.find(p => p.tag === t.id);
              return (
                <motion.div key={t.id} {...fu(0.07 * i)}
                  className="flex flex-col items-center text-center gap-2.5 cursor-pointer group"
                  onClick={() => { setActiveTag(t.id); document.getElementById('surfaces')?.scrollIntoView({ behavior:'smooth' }); }}
                >
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-full overflow-hidden border border-white/15 flex items-center justify-center group-hover:border-champagne group-hover:ring-2 group-hover:ring-champagne/30 transition-all">
                    {pItem ? (
                      <img src={pItem.image} alt={t.label} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                    ) : (
                      <div className="w-4 h-4 rounded-sm bg-champagne/40" />
                    )}
                  </div>
                  <span className="font-ui text-[9px] md:text-[10px] tracking-[0.2em] uppercase text-stellar/60 group-hover:text-champagne transition-colors leading-tight font-medium">{t.label}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

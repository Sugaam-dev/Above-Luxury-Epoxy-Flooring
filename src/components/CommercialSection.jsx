import { useState, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Building2, Briefcase, ShoppingBag, UtensilsCrossed, Hotel, Palette, Users } from 'lucide-react';

const fu = (d = 0) => ({
  initial:     { opacity: 0, y: 36 },
  whileInView: { opacity: 1, y: 0 },
  viewport:    { once: true, margin: '-50px' },
  transition:  { duration: 0.8, delay: d, ease: [0.16, 1, 0.3, 1] },
});

const COMMERCIAL_CATEGORIES = [
  { id: 'all', label: 'All Commercial' },
  { id: 'workspaces', label: 'Workspaces', icon: Briefcase },
  { id: 'retail', label: 'Retail & Boutiques', icon: ShoppingBag },
  { id: 'hospitality', label: 'Restaurants & Dining', icon: UtensilsCrossed },
  { id: 'hotels', label: 'Hotels & Resorts', icon: Hotel },
  { id: 'showrooms', label: 'Showrooms & Studios', icon: Palette },
  { id: 'reception', label: 'Reception & Lobbies', icon: Users },
];

const COMMERCIAL_SPACES = [
  {
    id: 'corp-workspaces',
    category: 'workspaces',
    categoryLabel: 'Corporate Workspaces',
    title: 'Corporate Offices & Collaborative Hubs',
    description: 'Biophilic executive suites, acoustic break-out zones, and ergonomic open-plan offices designed to stimulate focus, innovation, and corporate wellbeing.',
    image: '/images/commercial/corporate-office.jpg',
    badge: 'Concept Visualization',
    highlights: ['Acoustic Teak Fluting', 'Integrated Living Moss Walls', 'Seamless Liquid Epoxy Floors'],
    accent: '#2E7D32',
  },
  {
    id: 'retail-boutique',
    category: 'retail',
    categoryLabel: 'Retail & Boutiques',
    title: 'Luxury Retail Stores & Fashion Boutiques',
    description: 'Immersive retail spaces with sculptural architectural downlights, custom metal-and-wood display joinery, and mirror-finish metallic marble floors.',
    image: '/images/commercial/retail-boutique.jpg',
    badge: 'Design Inspiration',
    highlights: ['Micro-Cement Floor Sheen', 'Architectural Track Lighting', 'Custom Display Inlays'],
    accent: '#C9A84C',
  },
  {
    id: 'dining-cafe',
    category: 'hospitality',
    categoryLabel: 'Restaurants & Dining',
    title: 'Fine Dining Restaurants & Artisanal Cafés',
    description: 'Atmospheric hospitality spaces harmonizing warm timber textures, ambient indirect illumination, and living vertical plant installations.',
    image: '/images/commercial/restaurant-cafe.jpg',
    badge: 'Concept Visualization',
    highlights: ['Warm Teak Decking & Paneling', 'Automated Misting Plants', 'Stain-Resistant 3D Epoxy'],
    accent: '#E8A050',
  },
  {
    id: 'hotel-resort',
    category: 'hotels',
    categoryLabel: 'Hotels & Hospitality',
    title: 'Hotels, Luxury Resorts & Guest Suites',
    description: 'Grand atrium landscapes, tranquil courtyard lounges, and high-gloss metallic reception floors engineered for intense foot traffic with zero degradation.',
    image: '/images/commercial/hotel-hospitality.jpg',
    badge: 'Design Inspiration',
    highlights: ['Emerald Agate Floor Accents', 'Climate-Adapted Indoor Palms', 'Ambient Linear Downlights'],
    accent: '#52D68A',
  },
  {
    id: 'showroom-studio',
    category: 'showrooms',
    categoryLabel: 'Showrooms & Studios',
    title: 'Showrooms & Commercial Creative Studios',
    description: 'Minimalist gallery-grade presentation spaces featuring clean spatial geometry, neutral textured surfaces, and museum-grade spotlight framing.',
    image: '/images/commercial/showroom-studio.jpg',
    badge: 'Concept Visualization',
    highlights: ['Monolithic Grey Micro-Screed', 'Frameless Glass Partitions', 'Sculptural Plant Pots'],
    accent: '#7B61FF',
  },
  {
    id: 'reception-lobby',
    category: 'reception',
    categoryLabel: 'Reception & Waiting Areas',
    title: 'Executive Reception & Corporate Waiting Lounges',
    description: 'High-impact entrance lobbies featuring 3D marble feature walls, suspended biophilic planters, and bespoke architectural desk woodwork.',
    image: '/images/commercial/reception-lounge.jpg',
    badge: 'Design Inspiration',
    highlights: ['Bookmatched Italian Marble', 'Hypercare Soil Sensor Zones', 'Illuminated Brand Backdrop'],
    accent: '#2E7D32',
  },
];

export default function CommercialSection() {
  const [activeTab, setActiveTab] = useState('all');

  const filteredSpaces = activeTab === 'all'
    ? COMMERCIAL_SPACES
    : COMMERCIAL_SPACES.filter(s => s.category === activeTab);

  return (
    <section id="commercial" className="relative bg-forest-pale/40 py-20 md:py-28 px-4 sm:px-6 lg:px-8 section-offset overflow-hidden">
      {/* Background architectural grid pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.035]"
        style={{
          backgroundImage: 'linear-gradient(rgba(46,125,50,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(46,125,50,0.8) 1px, transparent 1px)',
          backgroundSize: '72px 72px',
        }}
      />

      <div className="max-w-7xl mx-auto relative z-10">

        {/* ── Section Header ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
          <div className="max-w-2xl">
            <motion.div {...fu(0)} className="flex items-center gap-2.5 mb-3.5">
              <span className="w-2.5 h-2.5 rounded-full bg-forest animate-pulse" />
              <span className="section-label text-forest">Commercial &amp; Enterprise Environments</span>
            </motion.div>

            <motion.h2
              {...fu(0.08)}
              className="font-heading font-bold text-ink leading-tight text-3xl sm:text-4xl lg:text-5xl"
            >
              Architectural Living for{' '}
              <span className="text-gradient-green">Commercial Spaces.</span>
            </motion.h2>

            <motion.p {...fu(0.14)} className="font-body text-ink/70 text-sm sm:text-base leading-relaxed mt-4">
              Beyond private sky-villas, ABOVE° transforms corporate offices, retail flagships, hospitality retreats, and commercial studios into biophilic, high-performance spatial statements.
            </motion.p>
          </div>

          <motion.div {...fu(0.18)} className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a href="#contact" className="btn-green text-center">
              Book Commercial Consultation →
            </a>
            <a
              href="https://wa.me/918888159579?text=Hi%20ABOVE%C2%B0!%20I'm%20inquiring%20about%20a%20Commercial%20Interior%20/%20Office%20transformation."
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-green text-center"
            >
              💬 WhatsApp Enterprise
            </a>
          </motion.div>
        </div>

        {/* ── Category Filter Pills ── */}
        <motion.div {...fu(0.15)} className="flex gap-2 overflow-x-auto pb-3 mb-10 scrollbar-hide flex-nowrap md:flex-wrap">
          {COMMERCIAL_CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const isActive = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full font-ui text-xs tracking-wider uppercase whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'bg-forest text-white shadow-md shadow-forest/20 font-bold'
                    : 'bg-white/80 hover:bg-white text-ink/70 hover:text-ink border border-forest/15'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </motion.div>

        {/* ── Responsive Card Grid (1 col mobile, 2 col tablet, 3 col desktop) ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 lg:gap-8">
          <AnimatePresence mode="popLayout">
            {filteredSpaces.map((item, idx) => (
              <motion.article
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.96, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className="group bg-white rounded-2xl overflow-hidden border border-forest/15 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                {/* Image Container with Consistent Aspect Ratio */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-void/10">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                  {/* Subtle dark gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                    <span className="font-ui text-[9px] tracking-widest uppercase px-2.5 py-1 rounded-full bg-forest text-white font-bold backdrop-blur-md shadow-sm">
                      {item.categoryLabel}
                    </span>
                    <span className="font-ui text-[9px] tracking-widest uppercase px-2 py-0.5 rounded-full bg-black/60 text-white/90 border border-white/20 backdrop-blur-md">
                      {item.badge}
                    </span>
                  </div>

                  {/* Bottom Image Caption Overlay on Mobile */}
                  <div className="absolute bottom-3 left-3 right-3 text-white pointer-events-none md:hidden">
                    <h3 className="font-heading font-bold text-sm drop-shadow">{item.title}</h3>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-ink text-base sm:text-lg mb-2.5 leading-snug group-hover:text-forest transition-colors">
                      {item.title}
                    </h3>
                    <p className="font-body text-ash text-xs sm:text-sm leading-relaxed mb-4">
                      {item.description}
                    </p>

                    {/* Architectural Feature Highlights */}
                    <div className="flex flex-wrap gap-1.5 mb-5">
                      {item.highlights.map(h => (
                        <span
                          key={h}
                          className="font-ui text-[9px] uppercase tracking-wider px-2 py-0.5 rounded bg-forest/8 text-forest font-medium border border-forest/10"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Footer CTA Link */}
                  <div className="pt-3 border-t border-black/5 flex items-center justify-between">
                    <span className="font-ui text-[10px] text-ink/60 uppercase tracking-wider">
                      Turnkey Execution Available
                    </span>
                    <a
                      href={`https://wa.me/918888159579?text=Hi%20ABOVE%C2%B0!%20I'm%20interested%20in%20a%20commercial%20interior%20design%20concept%20for%20${encodeURIComponent(item.categoryLabel)}.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-forest font-ui text-xs font-bold uppercase tracking-wider hover:underline"
                    >
                      Inquire →
                    </a>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>

        {/* ── Illustrative Transparency Disclaimer & Enterprise Banner ── */}
        <motion.div {...fu(0.25)} className="mt-12 p-4 sm:p-5 rounded-2xl bg-white/70 border border-forest/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-forest/10 border border-forest/20 flex items-center justify-center text-forest shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-heading font-bold text-ink text-xs sm:text-sm">
                Transparent Architectural Visualization
              </h4>
              <p className="font-body text-ash text-[11px] sm:text-xs">
                Renderings &amp; photographs above are labeled Concept Visualizations &amp; Design Inspirations representing our commercial surface, landscaping, and finish capabilities.
              </p>
            </div>
          </div>

          <a
            href="#contact"
            className="font-ui text-xs text-forest font-bold tracking-wider uppercase hover:underline shrink-0"
          >
            Schedule On-Site Commercial Audit →
          </a>
        </motion.div>

      </div>
    </section>
  );
}

import { useState, useEffect, useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion'
import { ArrowRight, ChevronDown } from 'lucide-react'
import MagneticButton from '../Motion/MagneticButton'

/* ── Light / Dark Browser Mockup ───────────────────────────────────────── */
function BrowserMockup({ children, className = '' }) {
  return (
    <div className={`rounded-2xl overflow-hidden border border-[#E5EAF1] dark:border-white/10 bg-white dark:bg-[#0B1020] shadow-soft dark:shadow-none transition-colors duration-300 ${className}`}>
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 px-4 py-3 bg-[#F1F5F9] dark:bg-[#131B2E] border-b border-[#E5EAF1] dark:border-white/10">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
        <div className="ml-3 flex-1 h-5 rounded-md bg-white dark:bg-[#070913] border border-[#E5EAF1] dark:border-white/10 flex items-center px-3 shadow-xs">
          <span className="text-[9px] text-[#6B7280] dark:text-slate-400 font-mono truncate">NEXORA DIGITAL</span>
        </div>
      </div>
      {children}
    </div>
  )
}

/* ── Animated 3D Interactive Hero Visual ─────────────────────────────────── */
function HeroVisual() {
  const containerRef = useRef(null)
  const shouldReduceMotion = useReducedMotion()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024 || 'ontouchstart' in window)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Mouse position values for parallax
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  const mouseXSpring = useSpring(x, { stiffness: 150, damping: 20 })
  const mouseYSpring = useSpring(y, { stiffness: 150, damping: 20 })

  // 3D rotations for visual mockup
  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], [6, -6])
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], [-8, 8])

  // Parallax offsets for floating badges
  const badge1X = useTransform(mouseXSpring, [-0.5, 0.5], [-12, 12])
  const badge1Y = useTransform(mouseYSpring, [-0.5, 0.5], [-10, 10])

  const badge2X = useTransform(mouseXSpring, [-0.5, 0.5], [14, -14])
  const badge2Y = useTransform(mouseYSpring, [-0.5, 0.5], [12, -12])

  const handleMouseMove = (e) => {
    if (isMobile || shouldReduceMotion || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const xPct = (e.clientX - rect.left) / rect.width - 0.5
    const yPct = (e.clientY - rect.top) / rect.height - 0.5
    x.set(xPct)
    y.set(yPct)
  }

  const handleMouseLeave = () => {
    if (isMobile || shouldReduceMotion) return
    x.set(0)
    y.set(0)
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-full flex items-center justify-center perspective-1000"
    >
      {/* Background ambient glow */}
      <motion.div
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.4, 0.7, 0.4],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute inset-0 rounded-3xl"
        style={{
          background: 'radial-gradient(circle at 50% 50%, rgba(0, 102, 255, 0.08) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      {/* Main 3D Card Stack Mockup */}
      <motion.div
        style={{
          rotateX: isMobile || shouldReduceMotion ? 0 : rotateX,
          rotateY: isMobile || shouldReduceMotion ? 0 : rotateY,
          transformStyle: 'preserve-3d',
        }}
        animate={{
          y: shouldReduceMotion ? 0 : [-6, 6, -6],
        }}
        transition={{
          y: {
            duration: 5,
            repeat: Infinity,
            ease: 'easeInOut',
          },
        }}
        className="relative w-full max-w-[320px] sm:max-w-md shadow-2xl rounded-2xl"
      >
        <BrowserMockup className="w-full">
          {/* Website UI simulation */}
          <div className="p-4 sm:p-5 bg-white dark:bg-[#0B1020] transition-colors duration-300">
            {/* Nav bar simulation */}
            <div className="flex items-center justify-between mb-4 sm:mb-5 pb-3 border-b border-[#F1F5F9] dark:border-white/10">
              <div className="w-16 sm:w-20 h-3.5 rounded-md bg-[#0066FF]/80" />
              <div className="flex gap-2 sm:gap-2.5">
                {[1, 2, 3].map(i => <div key={i} className="w-6 sm:w-8 h-2 rounded bg-slate-200 dark:bg-white/10" />)}
                <div className="w-14 sm:w-16 h-5 rounded-md bg-[#0066FF] flex items-center justify-center">
                  <span className="text-[7px] text-white font-semibold">Contact</span>
                </div>
              </div>
            </div>

            {/* Hero section simulation */}
            <div className="mb-4 sm:mb-5 py-1 sm:py-2">
              <div className="w-24 h-2 rounded-full bg-blue-100 dark:bg-blue-500/20 text-[#0066FF] dark:text-[#38BDF8] mb-3 flex items-center px-2">
                <span className="text-[6px] font-bold">DIGITAL AGENCY</span>
              </div>
              <div className="w-5/6 h-3.5 sm:h-4 rounded bg-[#0B1020] dark:bg-white/90 mb-2" />
              <div className="w-2/3 h-3.5 sm:h-4 rounded bg-[#0066FF] mb-3 sm:mb-4" />
              <div className="w-full h-2 rounded bg-slate-200 dark:bg-white/10 mb-1.5" />
              <div className="w-4/5 h-2 rounded bg-slate-200 dark:bg-white/10 mb-3 sm:mb-4" />
              <div className="flex gap-2">
                <div className="w-18 sm:w-20 h-5 sm:h-6 rounded-md bg-[#0066FF] flex items-center justify-center">
                  <span className="text-[6px] sm:text-[7px] text-white font-semibold">Get Started</span>
                </div>
                <div className="w-14 sm:w-16 h-5 sm:h-6 rounded-md border border-slate-200 dark:border-white/10 flex items-center justify-center">
                  <span className="text-[6px] sm:text-[7px] text-slate-600 dark:text-slate-300 font-medium">Learn More</span>
                </div>
              </div>
            </div>

            {/* Services cards simulation grid */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 pt-2 border-t border-[#F1F5F9] dark:border-white/10">
              {[
                { title: 'Websites', color: 'bg-blue-50 dark:bg-blue-500/10 text-[#0066FF] dark:text-[#38BDF8]' },
                { title: 'SEO', color: 'bg-indigo-50 dark:indigo-500/10 text-indigo-600 dark:text-indigo-400' },
                { title: 'E-commerce', color: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' }
              ].map((card, i) => (
                <div key={i} className={`p-1.5 sm:p-2 rounded-lg border border-slate-100 dark:border-white/5 ${card.color}`}>
                  <div className="w-3.5 sm:w-4 h-3.5 sm:h-4 rounded bg-current opacity-20 mb-1" />
                  <div className="text-[6.5px] sm:text-[7px] font-bold truncate">{card.title}</div>
                </div>
              ))}
            </div>
          </div>
        </BrowserMockup>

        {/* Floating badge top-right with independent parallax depth */}
        <motion.div
          style={{
            x: isMobile || shouldReduceMotion ? 0 : badge1X,
            y: isMobile || shouldReduceMotion ? 0 : badge1Y,
            translateZ: 30,
          }}
          className="absolute -top-3 -right-2 sm:-top-4 sm:-right-4 px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 rounded-xl bg-white/95 dark:bg-[#0B1020]/95 backdrop-blur-md border border-[#E5EAF1] dark:border-white/10 shadow-lg flex items-center gap-2 sm:gap-2.5 z-20"
        >
          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500 flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
          </div>
          <div>
            <div className="text-[9px] sm:text-[10px] font-bold text-[#0B1020] dark:text-white leading-tight">SEO Ready</div>
            <div className="text-[7px] sm:text-[8px] text-[#6B7280] dark:text-slate-400 leading-tight">Optimized Structure</div>
          </div>
        </motion.div>

        {/* Floating badge bottom-left with independent parallax depth */}
        <motion.div
          style={{
            x: isMobile || shouldReduceMotion ? 0 : badge2X,
            y: isMobile || shouldReduceMotion ? 0 : badge2Y,
            translateZ: 40,
          }}
          className="absolute -bottom-3 -left-2 sm:-bottom-4 sm:-left-4 px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 rounded-xl bg-white/95 dark:bg-[#0B1020]/95 backdrop-blur-md border border-[#E5EAF1] dark:border-white/10 shadow-lg flex items-center gap-2 sm:gap-2.5 z-20"
        >
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-50 dark:bg-blue-500/20 text-[#0066FF] dark:text-[#38BDF8] flex items-center justify-center font-bold text-[10px] sm:text-xs">
            ⚡
          </div>
          <div>
            <div className="text-[9px] sm:text-[10px] font-bold text-[#0B1020] dark:text-white leading-tight">Fast Performance</div>
            <div className="text-[7px] sm:text-[8px] text-[#6B7280] dark:text-slate-400 leading-tight">100% Responsive</div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  )
}

/* ── Hero Section ───────────────────────────────────────────────────────── */
export default function Hero() {
  const scrollToWork = () => {
    const el = document.getElementById('work')
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  const scrollToContact = () => {
    const el = document.getElementById('contact')
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  // Entrance variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
    },
  }

  return (
    <section
      id="home"
      aria-label="Hero section"
      className="relative min-h-[92vh] lg:min-h-screen flex items-center pt-20 overflow-hidden bg-[#F7F9FC] dark:bg-[#05070D] transition-colors duration-300"
    >
      {/* Subtle Architectural Grid + Radial Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute inset-0 bg-grid-pattern opacity-80"
          style={{
            maskImage: 'radial-gradient(ellipse 80% 70% at 50% 40%, black 35%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 40%, black 35%, transparent 100%)',
          }}
        />
        <div
          className="absolute top-1/4 left-1/3 -translate-x-1/2 w-[680px] h-[480px] rounded-full blur-3xl opacity-50 dark:opacity-35"
          style={{ background: 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.12) 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-[420px] h-[360px] rounded-full blur-3xl opacity-40 dark:opacity-25"
          style={{ background: 'radial-gradient(ellipse at center, rgba(56, 189, 248, 0.12) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-16 lg:py-24">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left — Copy Entrance Animation */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Eyebrow */}
            <motion.div variants={itemVariants} className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-blue-500/20 dark:border-blue-400/25 bg-white/80 dark:bg-blue-500/10 backdrop-blur-sm text-[#0066FF] dark:text-[#38BDF8] shadow-2xs mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0066FF] dark:bg-[#38BDF8] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0066FF] dark:bg-[#38BDF8]" />
              </span>
              <span className="text-[11px] font-bold tracking-widest uppercase">
                NEXORA DIGITAL • BUILDING DIGITAL SUCCESS
              </span>
            </motion.div>

            {/* H1 Headline */}
            <motion.h1 variants={itemVariants} className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-[#0B1020] dark:text-white leading-[1.1] tracking-[-0.025em] mb-5 sm:mb-6">
              Digital Solutions That <br className="hidden sm:inline" />
              <span className="text-gradient-blue">Move Your Business Forward.</span>
            </motion.h1>

            {/* Supporting copy */}
            <motion.p variants={itemVariants} className="text-[#4B5563] dark:text-slate-300 text-base sm:text-lg leading-relaxed mb-7 sm:mb-9 max-w-xl">
              Custom websites, Shopify &amp; WordPress stores, technical SEO, and reliable cloud hosting — engineered with clean code to build trust and convert visitors into customers.
            </motion.p>

            {/* CTAs with Magnetic Buttons — full-width touch friendly on mobile */}
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-8 sm:mb-10 w-full sm:w-auto">
              <MagneticButton onClick={scrollToContact} className="w-full sm:w-auto">
                <button
                  type="button"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold rounded-xl transition-all duration-200 shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 text-sm sm:text-base cursor-pointer"
                >
                  <span>Get Free Quote</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </MagneticButton>

              <MagneticButton onClick={scrollToWork} className="w-full sm:w-auto">
                <button
                  type="button"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 sm:py-4 bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 text-[#0B1020] dark:text-white font-semibold rounded-xl transition-all duration-200 hover:bg-gray-50 dark:hover:bg-white/5 shadow-xs text-sm sm:text-base cursor-pointer"
                >
                  <span>View Our Work</span>
                  <ChevronDown size={17} aria-hidden="true" />
                </button>
              </MagneticButton>
            </motion.div>

            {/* Tags strip */}
            <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[#6B7280] dark:text-slate-400 text-xs sm:text-sm font-medium">
              {['Web Development', 'SEO', 'E-commerce', 'Graphic Design'].map((tag, i) => (
                <span key={tag} className="flex items-center gap-2.5 sm:gap-3">
                  {i > 0 && <span className="text-gray-300 dark:text-gray-600" aria-hidden="true">•</span>}
                  <span>{tag}</span>
                </span>
              ))}
            </motion.div>
          </motion.div>

          {/* Visual Showcase (Both Mobile & Desktop) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-[340px] sm:max-w-md mx-auto mt-6 sm:mt-10 lg:mt-0 py-4 flex items-center justify-center"
          >
            <HeroVisual />
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 opacity-50 hover:opacity-80 transition-opacity" aria-hidden="true">
        <div className="w-px h-8 bg-gradient-to-b from-transparent to-[#0066FF]" />
        <span className="text-[10px] text-[#6B7280] tracking-widest uppercase font-semibold">Scroll</span>
      </div>
    </section>
  )
}

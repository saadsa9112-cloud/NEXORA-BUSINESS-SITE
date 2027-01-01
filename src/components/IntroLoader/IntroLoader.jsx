import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import nexoraIconHd from '../../assets/nexora-icon-hd.png'

const SESSION_KEY = 'nexora_intro_played'

const TAGLINE_STATEMENTS = [
  'WE CREATE DIGITAL EXPERIENCES.',
  'TURNING IDEAS INTO REALITY.',
  'INNOVATION BEYOND LIMITS.',
  'YOUR VISION. OUR DIGITAL CRAFT.',
]

const NEXORA_CHARS = ['N', 'E', 'X', 'O', 'R', 'A']
const DIGITAL_CHARS = ['D', 'I', 'G', 'I', 'T', 'A', 'L']

const EASE_CINEMATIC = [0.16, 1, 0.3, 1]
const EASE_FOLD_OUT = [0.7, 0, 0.84, 0]
const EASE_CURTAIN = [0.76, 0, 0.24, 1]

/* ── 3D Word-by-Word Unfolding & Reverse-Folding Statement ──────────────── */
function FoldingStatement({ text, shouldReduceMotion, className = '' }) {
  const words = text.split(' ')

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      exit="exit"
      className={`flex flex-wrap items-center justify-center gap-x-2.5 sm:gap-x-3.5 gap-y-1 px-4 ${className}`}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden py-1.5"
          style={{ perspective: '1100px' }}
        >
          <motion.span
            variants={{
              hidden: shouldReduceMotion
                ? { opacity: 0 }
                : {
                    y: '118%',
                    rotateX: 86,
                    opacity: 0,
                    transformOrigin: '50% 100%',
                  },
              visible: {
                y: '0%',
                rotateX: 0,
                opacity: 1,
                transformOrigin: '50% 100%',
                transition: {
                  duration: shouldReduceMotion ? 0.2 : 0.62,
                  delay: shouldReduceMotion ? 0 : idx * 0.048,
                  ease: EASE_CINEMATIC,
                },
              },
              exit: shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0.15 } }
                : {
                    y: '-112%',
                    rotateX: -82,
                    opacity: 0,
                    transformOrigin: '50% 0%',
                    transition: {
                      duration: 0.4,
                      delay: idx * 0.026,
                      ease: EASE_FOLD_OUT,
                    },
                  },
            }}
            style={{ transformStyle: 'preserve-3d' }}
            className="inline-block will-change-transform"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </motion.div>
  )
}

export default function IntroLoader({ onComplete }) {
  const shouldReduceMotion = useReducedMotion()

  // Play once per session
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return !sessionStorage.getItem(SESSION_KEY)
    } catch {
      return true
    }
  })

  // Phases: 'logo-center' -> 'brand-reveal' -> 'taglines' -> 'finale'
  const [phase, setPhase] = useState('logo-center')
  const [taglineIdx, setTaglineIdx] = useState(0)
  const [sweepTrigger, setSweepTrigger] = useState(0)
  const [exiting, setExiting] = useState(false)

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      // Ignore storage errors
    }
    setExiting(true)
    const exitMs = shouldReduceMotion ? 250 : 750
    setTimeout(() => {
      setVisible(false)
      if (onComplete) onComplete()
    }, exitMs)
  }, [shouldReduceMotion, onComplete])

  // Strictly lock scroll on both <html> and <body> (mouse wheel, touch, keys) while intro is active
  useEffect(() => {
    if (!visible || exiting) return

    const html = document.documentElement
    const body = document.body
    const prevHtmlOverflow = html.style.overflow
    const prevBodyOverflow = body.style.overflow
    const prevHtmlOverscroll = html.style.overscrollBehavior
    const prevBodyOverscroll = body.style.overscrollBehavior

    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    html.style.overscrollBehavior = 'none'
    body.style.overscrollBehavior = 'none'

    const preventScroll = (e) => {
      e.preventDefault()
    }
    const preventScrollKeys = (e) => {
      const keys = ['Space', 'PageUp', 'PageDown', 'End', 'Home', 'ArrowUp', 'ArrowDown']
      if (keys.includes(e.code)) {
        e.preventDefault()
      }
    }

    window.addEventListener('wheel', preventScroll, { passive: false })
    window.addEventListener('touchmove', preventScroll, { passive: false })
    window.addEventListener('keydown', preventScrollKeys)

    return () => {
      html.style.overflow = prevHtmlOverflow
      body.style.overflow = prevBodyOverflow
      html.style.overscrollBehavior = prevHtmlOverscroll
      body.style.overscrollBehavior = prevBodyOverscroll
      window.removeEventListener('wheel', preventScroll)
      window.removeEventListener('touchmove', preventScroll)
      window.removeEventListener('keydown', preventScrollKeys)
    }
  }, [visible, exiting])

  // Master Choreography Timeline
  useEffect(() => {
    if (!visible) return

    if (shouldReduceMotion) {
      setPhase('finale')
      const t = setTimeout(finishIntro, 1100)
      return () => clearTimeout(t)
    }

    const timers = [
      // 1. Logo settles in center, then physically travels upward & reveals NEXORA DIGITAL
      setTimeout(() => {
        setPhase('brand-reveal')
        setSweepTrigger(1)
      }, 1050),

      // 2. Tagline sequence (4 statements unfolding & reverse-folding)
      setTimeout(() => {
        setPhase('taglines')
        setTaglineIdx(0)
      }, 2400),
      setTimeout(() => setTaglineIdx(1), 3550),
      setTimeout(() => setTaglineIdx(2), 4700),
      setTimeout(() => setTaglineIdx(3), 5850),

      // 3. Grand Brand Finale + final light sweep
      setTimeout(() => {
        setPhase('finale')
        setSweepTrigger(2)
      }, 7050),

      // 4. Seamless curtain exit into homepage
      setTimeout(finishIntro, 8850),
    ]

    return () => timers.forEach(clearTimeout)
  }, [visible, shouldReduceMotion, finishIntro])

  if (!visible) return null

  const isLogoSettled = phase !== 'logo-center'

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="nexora-cinematic-intro"
          role="presentation"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={exiting ? { y: '-100%' } : { y: '0%' }}
          transition={{
            duration: shouldReduceMotion ? 0.25 : 0.75,
            ease: EASE_CURTAIN,
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden overscroll-none touch-none bg-[#F7F9FC] dark:bg-[#05070D] select-none will-change-transform"
        >
          {/* Architectural Grid Background */}
          <div
            className="absolute inset-0 bg-grid-pattern opacity-65 pointer-events-none"
            style={{
              maskImage: 'radial-gradient(ellipse 72% 58% at 50% 50%, black 20%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 72% 58% at 50% 50%, black 20%, transparent 100%)',
            }}
          />

          {/* Layered Atmospheric Electric-Blue Lighting */}
          <motion.div
            initial={{ scale: 0.65, opacity: 0 }}
            animate={{
              scale: phase === 'finale' ? 1.2 : isLogoSettled ? 1.02 : 0.9,
              opacity: phase === 'finale' ? 0.9 : 0.6,
            }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
            className="absolute w-[340px] h-[260px] sm:w-[700px] sm:h-[400px] rounded-full blur-3xl pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.16) 0%, rgba(56, 189, 248, 0.08) 48%, transparent 76%)',
            }}
          />

          {/* Subtle Traveling Electric-Blue Horizon Beam */}
          {!shouldReduceMotion && (
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px overflow-hidden pointer-events-none">
              <motion.div
                initial={{ x: '-100%', opacity: 0 }}
                animate={{ x: '100%', opacity: [0, 0.9, 0.9, 0] }}
                transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }}
                className="w-2/3 h-full bg-gradient-to-r from-transparent via-[#0066FF] dark:via-[#38BDF8] to-transparent"
              />
            </div>
          )}

          {/* Main Composition Stage */}
          <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-8 flex flex-col items-center justify-center text-center">
            {/* 1. PERSISTENT LOGO: Opens centered in 3D, then physically travels upward */}
            <motion.div
              animate={
                shouldReduceMotion
                  ? { y: 0, scale: 1 }
                  : isLogoSettled
                  ? { y: -10, scale: 0.86 }
                  : { y: 42, scale: 1.08 }
              }
              transition={{ duration: 0.85, ease: EASE_CINEMATIC }}
              className="relative flex items-center justify-center will-change-transform"
              style={{ perspective: '1200px' }}
            >
              {/* Subtle Orbital Light Ring */}
              {!shouldReduceMotion && (
                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, rotate: 360 }}
                  transition={{
                    scale: { duration: 0.9, ease: EASE_CINEMATIC },
                    opacity: { duration: 0.7 },
                    rotate: { duration: 18, repeat: Infinity, ease: 'linear' },
                  }}
                  className="absolute -inset-3 rounded-3xl border border-[#0066FF]/20 dark:border-[#38BDF8]/25 pointer-events-none"
                />
              )}

              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { y: 45, rotateX: 72, rotateY: -16, scale: 0.75, opacity: 0 }
                }
                animate={{ y: 0, rotateX: 0, rotateY: 0, scale: 1, opacity: 1 }}
                transition={{ duration: 0.85, ease: EASE_CINEMATIC }}
                style={{
                  transformOrigin: '50% 100%',
                  transformStyle: 'preserve-3d',
                }}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/95 dark:bg-[#0B1020]/95 backdrop-blur-md border border-[#E5EAF1] dark:border-white/15 shadow-2xl shadow-blue-500/20 flex items-center justify-center p-3.5"
              >
                <img
                  src={nexoraIconHd}
                  alt="NEXORA DIGITAL"
                  className="w-full h-full object-contain"
                  loading="eager"
                  decoding="sync"
                />
              </motion.div>
            </motion.div>

            {/* 2. BRAND NAME: NEXORA DIGITAL (Unfolds beneath the logo once it moves up) */}
            <motion.div
              initial={false}
              animate={
                isLogoSettled
                  ? { opacity: 1, y: 0, height: 'auto' }
                  : { opacity: 0, y: 18, height: 0 }
              }
              transition={{ duration: 0.7, ease: EASE_CINEMATIC }}
              className="relative overflow-hidden flex flex-col items-center mt-2"
            >
              {isLogoSettled && (
                <div className="relative inline-flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 py-1.5 px-3 overflow-hidden">
                  {/* NEXORA */}
                  <div className="flex items-center">
                    {NEXORA_CHARS.map((char, i) => (
                      <span
                        key={`n-${i}`}
                        className="inline-block overflow-hidden py-0.5"
                        style={{ perspective: '1200px' }}
                      >
                        <motion.span
                          initial={
                            shouldReduceMotion
                              ? { opacity: 0 }
                              : { y: '115%', rotateX: 88, opacity: 0 }
                          }
                          animate={{ y: '0%', rotateX: 0, opacity: 1 }}
                          transition={{
                            duration: shouldReduceMotion ? 0.25 : 0.7,
                            delay: shouldReduceMotion ? 0 : i * 0.04,
                            ease: EASE_CINEMATIC,
                          }}
                          style={{
                            transformOrigin: '50% 100%',
                            transformStyle: 'preserve-3d',
                            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
                          }}
                          className="inline-block text-3xl sm:text-5xl md:text-[3.25rem] font-black tracking-[0.08em] uppercase text-[#0B1020] dark:text-white leading-none will-change-transform"
                        >
                          {char}
                        </motion.span>
                      </span>
                    ))}
                  </div>

                  {/* DIGITAL */}
                  <div className="flex items-center">
                    {DIGITAL_CHARS.map((char, i) => (
                      <span
                        key={`d-${i}`}
                        className="inline-block overflow-hidden py-0.5"
                        style={{ perspective: '1200px' }}
                      >
                        <motion.span
                          initial={
                            shouldReduceMotion
                              ? { opacity: 0 }
                              : { y: '115%', rotateX: 88, opacity: 0 }
                          }
                          animate={{ y: '0%', rotateX: 0, opacity: 1 }}
                          transition={{
                            duration: shouldReduceMotion ? 0.25 : 0.7,
                            delay: shouldReduceMotion ? 0 : 0.2 + i * 0.036,
                            ease: EASE_CINEMATIC,
                          }}
                          style={{
                            transformOrigin: '50% 100%',
                            transformStyle: 'preserve-3d',
                            fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
                          }}
                          className="inline-block text-3xl sm:text-5xl md:text-[3.25rem] font-black tracking-[0.08em] uppercase text-[#0066FF] dark:text-[#38BDF8] leading-none will-change-transform"
                        >
                          {char}
                        </motion.span>
                      </span>
                    ))}
                  </div>

                  {/* Electric-Blue Light Sweep */}
                  {!shouldReduceMotion && sweepTrigger > 0 && (
                    <motion.span
                      key={`sweep-${sweepTrigger}`}
                      aria-hidden="true"
                      initial={{ x: '-130%', opacity: 0 }}
                      animate={{ x: '140%', opacity: [0, 0.9, 0] }}
                      transition={{
                        duration: 1.05,
                        delay: sweepTrigger === 1 ? 0.55 : 0.15,
                        ease: [0.4, 0, 0.2, 1],
                      }}
                      className="pointer-events-none absolute inset-y-0 w-1/3 skew-x-[-22deg] will-change-transform"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.5) 50%, transparent 100%)',
                        mixBlendMode: 'screen',
                      }}
                    />
                  )}
                </div>
              )}

              {/* Luminous Accent Divider */}
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={isLogoSettled ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
                transition={{ duration: 0.75, delay: 0.35, ease: EASE_CINEMATIC }}
                className="w-44 sm:w-72 h-px bg-gradient-to-r from-transparent via-[#0066FF]/75 dark:via-[#38BDF8]/75 to-transparent my-4 sm:my-5"
              />
            </motion.div>

            {/* 3 & 4. TAGLINE SEQUENCE -> GRAND BRAND FINALE */}
            <div className="relative w-full min-h-[96px] sm:min-h-[112px] flex flex-col items-center justify-center">
              <AnimatePresence mode="wait">
                {phase === 'taglines' && (
                  <motion.div
                    key="scene-taglines"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                    className="w-full flex items-center justify-center"
                  >
                    <AnimatePresence mode="wait">
                      <FoldingStatement
                        key={taglineIdx}
                        text={TAGLINE_STATEMENTS[taglineIdx]}
                        shouldReduceMotion={shouldReduceMotion}
                        className="text-lg sm:text-2xl md:text-3xl font-extrabold tracking-[0.06em] uppercase text-[#0B1020] dark:text-white leading-[1.25]"
                      />
                    </AnimatePresence>
                  </motion.div>
                )}

                {phase === 'finale' && (
                  <motion.div
                    key="scene-finale"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center gap-2 text-center"
                  >
                    <div className="overflow-hidden py-1" style={{ perspective: '1100px' }}>
                      <motion.p
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { y: '115%', rotateX: 84, opacity: 0 }
                        }
                        animate={{ y: '0%', rotateX: 0, opacity: 1 }}
                        transition={{
                          duration: shouldReduceMotion ? 0.25 : 0.65,
                          delay: 0.1,
                          ease: EASE_CINEMATIC,
                        }}
                        style={{ transformOrigin: '50% 100%', transformStyle: 'preserve-3d' }}
                        className="text-xs sm:text-sm md:text-base font-bold uppercase tracking-[0.26em] text-[#4B5563] dark:text-slate-300"
                      >
                        WE DON&apos;T JUST BUILD WEBSITES.
                      </motion.p>
                    </div>

                    <div className="overflow-hidden py-1" style={{ perspective: '1100px' }}>
                      <motion.p
                        initial={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { y: '115%', rotateX: 84, opacity: 0 }
                        }
                        animate={{ y: '0%', rotateX: 0, opacity: 1 }}
                        transition={{
                          duration: shouldReduceMotion ? 0.25 : 0.72,
                          delay: 0.3,
                          ease: EASE_CINEMATIC,
                        }}
                        style={{ transformOrigin: '50% 100%', transformStyle: 'preserve-3d' }}
                        className="text-lg sm:text-2xl md:text-3xl font-black uppercase tracking-[0.14em] text-gradient-blue"
                      >
                        WE BUILD DIGITAL FUTURES.
                      </motion.p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Minimal Bottom Controls */}
          <div className="absolute bottom-6 left-0 right-0 px-6 flex items-center justify-between max-w-7xl mx-auto">
            <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-[#6B7280] dark:text-slate-500">
              NEXORA DIGITAL • EST. KARACHI
            </span>
            <button
              type="button"
              onClick={finishIntro}
              className="text-[11px] font-semibold text-[#6B7280] dark:text-slate-400 hover:text-[#0066FF] dark:hover:text-[#38BDF8] transition-colors cursor-pointer px-2.5 py-1 rounded-lg hover:bg-white/60 dark:hover:bg-white/5"
            >
              Skip Intro →
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

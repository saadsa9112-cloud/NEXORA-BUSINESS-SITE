import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import nexoraIconHd from '../../assets/nexora-icon-hd.png'

const SESSION_KEY = 'nexora_intro_played'

const TAGLINE_STATEMENTS = [
  'We Create Digital Experiences.',
  'Turning Ideas Into Digital Reality.',
  'Built To Make You Stand Out.',
]

const NEXORA_CHARS = ['N', 'E', 'X', 'O', 'R', 'A']
const DIGITAL_CHARS = ['D', 'I', 'G', 'I', 'T', 'A', 'L']

const EASE_CINEMATIC = [0.16, 1, 0.3, 1]
const EASE_FOLD_OUT = [0.7, 0, 0.84, 0]
const EASE_CURTAIN = [0.76, 0, 0.24, 1]

/* ── 3D Word-by-Word Unfolding & Reverse-Folding Line ───────────────────── */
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
                    y: '115%',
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
                  delay: shouldReduceMotion ? 0 : idx * 0.05,
                  ease: EASE_CINEMATIC,
                },
              },
              exit: shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0.15 } }
                : {
                    y: '-110%',
                    rotateX: -82,
                    opacity: 0,
                    transformOrigin: '50% 0%',
                    transition: {
                      duration: 0.42,
                      delay: idx * 0.028,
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

/* ── 3D Letter-by-Letter Brand Title (NEXORA DIGITAL) ────────────────────── */
function BrandWordmark3D({
  shouldReduceMotion,
  sweepKey,
  sizeClass = 'text-3xl sm:text-5xl md:text-6xl',
}) {
  return (
    <div className="relative inline-flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-5 overflow-hidden py-2 px-3">
      {/* NEXORA */}
      <div className="flex items-center">
        {NEXORA_CHARS.map((char, i) => (
          <span
            key={`n-${i}`}
            className="inline-block overflow-hidden py-1"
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
                duration: shouldReduceMotion ? 0.25 : 0.72,
                delay: shouldReduceMotion ? 0 : i * 0.042,
                ease: EASE_CINEMATIC,
              }}
              style={{
                transformOrigin: '50% 100%',
                transformStyle: 'preserve-3d',
                fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
              }}
              className={`inline-block font-black tracking-[0.1em] uppercase text-[#0B1020] dark:text-white leading-none will-change-transform ${sizeClass}`}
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
            className="inline-block overflow-hidden py-1"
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
                duration: shouldReduceMotion ? 0.25 : 0.72,
                delay: shouldReduceMotion ? 0 : 0.22 + i * 0.038,
                ease: EASE_CINEMATIC,
              }}
              style={{
                transformOrigin: '50% 100%',
                transformStyle: 'preserve-3d',
                fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
              }}
              className={`inline-block font-black tracking-[0.1em] uppercase text-[#0066FF] dark:text-[#38BDF8] leading-none will-change-transform ${sizeClass}`}
            >
              {char}
            </motion.span>
          </span>
        ))}
      </div>

      {/* Cinematic Electric-Blue Light Sweep */}
      {!shouldReduceMotion && (
        <motion.span
          key={sweepKey}
          aria-hidden="true"
          initial={{ x: '-130%', opacity: 0 }}
          animate={{ x: '140%', opacity: [0, 0.9, 0] }}
          transition={{ duration: 1.05, delay: 0.62, ease: [0.4, 0, 0.2, 1] }}
          className="pointer-events-none absolute inset-y-0 w-1/3 skew-x-[-22deg] will-change-transform"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.5) 50%, transparent 100%)',
            mixBlendMode: 'screen',
          }}
        />
      )}
    </div>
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

  // Scenes: 'opening' -> 'brand' -> 'taglines' -> 'finale'
  const [scene, setScene] = useState('opening')
  const [taglineIdx, setTaglineIdx] = useState(0)
  const [exiting, setExiting] = useState(false)

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setExiting(true)
    const exitMs = shouldReduceMotion ? 250 : 750
    setTimeout(() => {
      setVisible(false)
      if (onComplete) onComplete()
    }, exitMs)
  }, [shouldReduceMotion, onComplete])

  // Lock body scroll only while splash is active
  useEffect(() => {
    if (!visible) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [visible])

  // Master 4-Scene Choreography Timeline
  useEffect(() => {
    if (!visible) return

    if (shouldReduceMotion) {
      setScene('finale')
      const t = setTimeout(finishIntro, 1100)
      return () => clearTimeout(t)
    }

    const timers = [
      // Scene 2: NEXORA DIGITAL 3D Reveal
      setTimeout(() => setScene('brand'), 520),

      // Scene 3: Powerful Tagline Sequence (3 statements)
      setTimeout(() => {
        setScene('taglines')
        setTaglineIdx(0)
      }, 2250),
      setTimeout(() => setTaglineIdx(1), 3350),
      setTimeout(() => setTaglineIdx(2), 4450),

      // Scene 4: Grand Brand Finale
      setTimeout(() => setScene('finale'), 5600),

      // Seamless transition into homepage
      setTimeout(finishIntro, 7350),
    ]

    return () => timers.forEach(clearTimeout)
  }, [visible, shouldReduceMotion, finishIntro])

  if (!visible) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="nexora-cinematic-unfold"
          role="presentation"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={exiting ? { y: '-100%' } : { y: '0%' }}
          transition={{
            duration: shouldReduceMotion ? 0.25 : 0.75,
            ease: EASE_CURTAIN,
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#F7F9FC] dark:bg-[#05070D] select-none will-change-transform"
        >
          {/* Layered Architectural Grid */}
          <div
            className="absolute inset-0 bg-grid-pattern opacity-65 pointer-events-none"
            style={{
              maskImage: 'radial-gradient(ellipse 70% 55% at 50% 50%, black 20%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 70% 55% at 50% 50%, black 20%, transparent 100%)',
            }}
          />

          {/* Layered Atmospheric Depth Lighting */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{
              scale: scene === 'finale' ? 1.15 : 1,
              opacity: scene === 'finale' ? 0.85 : 0.55,
            }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className="absolute w-[340px] h-[240px] sm:w-[680px] sm:h-[380px] rounded-full blur-3xl pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.16) 0%, rgba(56, 189, 248, 0.08) 48%, transparent 75%)',
            }}
          />

          {/* Scene 1: Traveling Electric-Blue Light Beam */}
          {!shouldReduceMotion && (
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px overflow-hidden pointer-events-none">
              <motion.div
                initial={{ x: '-100%', opacity: 0 }}
                animate={{ x: '100%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.95, ease: [0.4, 0, 0.2, 1] }}
                className="w-2/3 h-full bg-gradient-to-r from-transparent via-[#0066FF] dark:via-[#38BDF8] to-transparent shadow-[0_0_24px_rgba(0,102,255,0.65)]"
              />
            </div>
          )}

          {/* Center Cinematic Stage */}
          <div className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-8 flex flex-col items-center justify-center text-center min-h-[260px]">
            <AnimatePresence mode="wait">
              {/* SCENE 1 & 2: Atmospheric Opening -> NEXORA DIGITAL 3D Reveal */}
              {(scene === 'opening' || scene === 'brand') && (
                <motion.div
                  key="scene-brand"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: -24,
                          rotateX: -25,
                          transition: { duration: 0.45, ease: EASE_FOLD_OUT },
                        }
                  }
                  style={{ perspective: '1200px' }}
                  className="flex flex-col items-center"
                >
                  {/* Minimalist Glass Emblem */}
                  <div className="overflow-hidden py-1 mb-5" style={{ perspective: '1000px' }}>
                    <motion.div
                      initial={
                        shouldReduceMotion
                          ? { opacity: 0 }
                          : { y: 40, rotateX: 75, opacity: 0, scale: 0.85 }
                      }
                      animate={{ y: 0, rotateX: 0, opacity: 1, scale: 1 }}
                      transition={{ duration: 0.75, ease: EASE_CINEMATIC }}
                      style={{ transformOrigin: '50% 100%' }}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-md border border-[#E5EAF1] dark:border-white/15 shadow-xl shadow-blue-500/15 flex items-center justify-center p-3"
                    >
                      <img
                        src={nexoraIconHd}
                        alt="NEXORA DIGITAL"
                        className="w-full h-full object-contain"
                        loading="eager"
                        decoding="sync"
                      />
                    </motion.div>
                  </div>

                  {scene === 'brand' && (
                    <>
                      <BrandWordmark3D
                        shouldReduceMotion={shouldReduceMotion}
                        sweepKey="scene2-sweep"
                      />
                      <motion.div
                        initial={{ scaleX: 0, opacity: 0 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        transition={{ duration: 0.65, delay: 0.35, ease: EASE_CINEMATIC }}
                        className="w-36 sm:w-56 h-px bg-gradient-to-r from-transparent via-[#0066FF]/70 dark:via-[#38BDF8]/70 to-transparent mt-4"
                      />
                    </>
                  )}
                </motion.div>
              )}

              {/* SCENE 3: Powerful Tagline Sequence */}
              {scene === 'taglines' && (
                <motion.div
                  key="scene-taglines"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.25 } }}
                  className="w-full flex flex-col items-center justify-center"
                >
                  <div className="mb-4 text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.35em] text-[#0066FF] dark:text-[#38BDF8]">
                    NEXORA DIGITAL
                  </div>
                  <div className="relative w-full min-h-[72px] sm:min-h-[84px] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      <FoldingStatement
                        key={taglineIdx}
                        text={TAGLINE_STATEMENTS[taglineIdx]}
                        shouldReduceMotion={shouldReduceMotion}
                        className="text-2xl sm:text-4xl md:text-[2.65rem] font-extrabold tracking-tight text-[#0B1020] dark:text-white leading-[1.2]"
                      />
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {/* SCENE 4: Grand Brand Finale */}
              {scene === 'finale' && (
                <motion.div
                  key="scene-finale"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center text-center"
                >
                  <BrandWordmark3D
                    shouldReduceMotion={shouldReduceMotion}
                    sweepKey="scene4-sweep"
                    sizeClass="text-3xl sm:text-5xl md:text-6xl"
                  />

                  <motion.div
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    transition={{ duration: 0.7, delay: 0.25, ease: EASE_CINEMATIC }}
                    className="w-44 sm:w-72 h-px bg-gradient-to-r from-transparent via-[#0066FF] dark:via-[#38BDF8] to-transparent my-5"
                  />

                  <div className="flex flex-col items-center gap-2">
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
                          delay: 0.35,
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
                          delay: 0.55,
                          ease: EASE_CINEMATIC,
                        }}
                        style={{ transformOrigin: '50% 100%', transformStyle: 'preserve-3d' }}
                        className="text-lg sm:text-2xl md:text-3xl font-black uppercase tracking-[0.14em] text-gradient-blue"
                      >
                        WE BUILD DIGITAL FUTURES.
                      </motion.p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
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

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import nexoraIconHd from '../../assets/nexora-icon-hd.png'

const SESSION_KEY = 'nexora_intro_played'

const BRAND_STATEMENTS = [
  'We Build Digital Experiences.',
  'Where Vision Meets Innovation.',
  'Beyond Ordinary. Beyond Limits.',
  'Your Vision, Our Digital Craft.',
  'Think Bigger. Build Smarter.',
]

// Smooth cinematic easing curves
const UNFOLD_EASE = [0.16, 1, 0.3, 1]
const EXIT_EASE = [0.76, 0, 0.24, 1]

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

  const [exiting, setExiting] = useState(false)
  const [statementIndex, setStatementIndex] = useState(0)
  const [sweepActive, setSweepActive] = useState(false)

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setExiting(true)
    const exitDelay = shouldReduceMotion ? 260 : 720
    setTimeout(() => {
      setVisible(false)
      if (onComplete) onComplete()
    }, exitDelay)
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

  // Choreographed sequence for brand reveal + 5 sequential statements
  useEffect(() => {
    if (!visible) return

    if (shouldReduceMotion) {
      setStatementIndex(BRAND_STATEMENTS.length - 1)
      const timer = setTimeout(finishIntro, 900)
      return () => clearTimeout(timer)
    }

    const timers = []

    // Trigger electric-blue light sweep across NEXORA DIGITAL
    timers.push(setTimeout(() => setSweepActive(true), 780))

    // Sequential 3D unfolding statements
    const stepMs = 920
    const startAt = 900
    for (let i = 1; i < BRAND_STATEMENTS.length; i++) {
      timers.push(
        setTimeout(() => {
          setStatementIndex(i)
        }, startAt + (i - 1) * stepMs)
      )
    }

    // Hold final statement ("Think Bigger. Build Smarter.") briefly, then transition seamlessly
    const totalHoldEnd = startAt + (BRAND_STATEMENTS.length - 1) * stepMs + 1150
    timers.push(setTimeout(finishIntro, totalHoldEnd))

    return () => timers.forEach(clearTimeout)
  }, [visible, shouldReduceMotion, finishIntro])

  if (!visible) return null

  const progressPct = ((statementIndex + 1) / BRAND_STATEMENTS.length) * 100

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="nexora-cinematic-intro"
          role="presentation"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={
            exiting
              ? { y: '-100%', opacity: 0.98 }
              : { y: '0%', opacity: 1 }
          }
          transition={{
            duration: shouldReduceMotion ? 0.25 : 0.72,
            ease: EXIT_EASE,
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#F7F9FC] dark:bg-[#05070D] select-none"
        >
          {/* Subtle Architectural Grid */}
          <div
            className="absolute inset-0 bg-grid-pattern opacity-60 pointer-events-none"
            style={{
              maskImage: 'radial-gradient(ellipse 65% 55% at 50% 50%, black 20%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 65% 55% at 50% 50%, black 20%, transparent 100%)',
            }}
          />

          {/* Refined Electric-Blue Ambient Lighting */}
          <motion.div
            initial={{ scale: 0.75, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.6 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            className="absolute w-[340px] h-[260px] sm:w-[620px] sm:h-[360px] rounded-full blur-3xl pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.16) 0%, rgba(56, 189, 248, 0.07) 50%, transparent 75%)',
            }}
          />

          {/* Main 3D Stage */}
          <div className="relative z-10 w-full max-w-4xl mx-auto px-5 sm:px-8 flex flex-col items-center text-center">
            {/* Minimalist Glass Emblem Reveal */}
            <div
              className="mb-6 sm:mb-7 overflow-hidden py-1"
              style={{ perspective: '1000px' }}
            >
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 32, rotateX: 65, scale: 0.85 }
                }
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                transition={{ duration: 0.75, ease: UNFOLD_EASE }}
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

            {/* Brand Name: NEXORA DIGITAL (3D Unfolding + Electric-Blue Light Sweep) */}
            <div
              className="relative overflow-hidden py-2 px-2"
              style={{ perspective: '1200px' }}
            >
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: '105%',
                        rotateX: 82,
                        filter: 'blur(6px)',
                      }
                }
                animate={{
                  opacity: 1,
                  y: '0%',
                  rotateX: 0,
                  filter: 'blur(0px)',
                }}
                transition={{
                  duration: shouldReduceMotion ? 0.3 : 0.85,
                  delay: 0.12,
                  ease: UNFOLD_EASE,
                }}
                style={{
                  transformOrigin: '50% 100%',
                  transformStyle: 'preserve-3d',
                }}
                className="relative inline-block"
              >
                <h1
                  className="text-3xl sm:text-5xl md:text-6xl font-black tracking-[0.12em] uppercase text-[#0B1020] dark:text-white leading-[1.15]"
                  style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
                >
                  NEXORA{' '}
                  <span className="text-[#0066FF] dark:text-[#38BDF8]">
                    DIGITAL
                  </span>
                </h1>

                {/* Subtle Electric-Blue Light Sweep Overlay */}
                {!shouldReduceMotion && (
                  <motion.span
                    aria-hidden="true"
                    initial={{ x: '-120%', opacity: 0 }}
                    animate={
                      sweepActive
                        ? { x: '130%', opacity: [0, 0.85, 0] }
                        : { x: '-120%', opacity: 0 }
                    }
                    transition={{ duration: 1.15, ease: [0.4, 0, 0.2, 1] }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 skew-x-[-20deg]"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.45) 50%, transparent 100%)',
                      mixBlendMode: 'screen',
                    }}
                  />
                )}
              </motion.div>
            </div>

            {/* Horizontal Surface Divider Line */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.75, delay: 0.25, ease: UNFOLD_EASE }}
              className="w-40 sm:w-64 h-px bg-gradient-to-r from-transparent via-[#0066FF]/60 dark:via-[#38BDF8]/60 to-transparent my-4 sm:my-5"
            />

            {/* Sequential 3D Unfolding Brand Statements Stage */}
            <div
              className="relative w-full h-14 sm:h-16 flex items-center justify-center overflow-hidden"
              style={{ perspective: '1200px' }}
            >
              <AnimatePresence mode="wait">
                <motion.p
                  key={statementIndex}
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: '110%',
                          rotateX: 84,
                          filter: 'blur(4px)',
                        }
                  }
                  animate={{
                    opacity: 1,
                    y: '0%',
                    rotateX: 0,
                    filter: 'blur(0px)',
                  }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: '-105%',
                          rotateX: -78,
                          filter: 'blur(4px)',
                        }
                  }
                  transition={{
                    duration: shouldReduceMotion ? 0.2 : 0.52,
                    ease: UNFOLD_EASE,
                  }}
                  style={{
                    transformOrigin: '50% 50%',
                    transformStyle: 'preserve-3d',
                  }}
                  className={`px-3 text-base sm:text-xl md:text-2xl font-semibold tracking-tight leading-[1.3] ${
                    statementIndex === BRAND_STATEMENTS.length - 1
                      ? 'text-[#0066FF] dark:text-[#38BDF8] font-bold'
                      : 'text-[#374151] dark:text-slate-200'
                  }`}
                >
                  {BRAND_STATEMENTS[statementIndex]}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Minimalist Precision Step Indicator */}
            <div className="mt-7 w-40 sm:w-52">
              <div className="h-[2px] w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#0066FF] to-[#38BDF8]"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.45, ease: UNFOLD_EASE }}
                />
              </div>
            </div>
          </div>

          {/* Minimal Bottom Controls */}
          <div className="absolute bottom-6 left-0 right-0 px-6 flex items-center justify-between max-w-7xl mx-auto">
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#6B7280] dark:text-slate-500">
              {String(statementIndex + 1).padStart(2, '0')} /{' '}
              {String(BRAND_STATEMENTS.length).padStart(2, '0')}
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

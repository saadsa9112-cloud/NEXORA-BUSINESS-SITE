import { useState, useEffect } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import nexoraIconHd from '../../assets/nexora-icon-hd.png'

const BRAND_LETTERS = ['N', 'E', 'X', 'O', 'R', 'A']

const STATUS_PHASES = [
  { threshold: 0, label: 'INITIALIZING ARCHITECTURE' },
  { threshold: 38, label: 'CALIBRATING INTERFACE' },
  { threshold: 76, label: 'LAUNCHING EXPERIENCE' },
]

export default function IntroLoader({ onComplete }) {
  const shouldReduceMotion = useReducedMotion()
  const [visible, setVisible] = useState(true)
  const [exiting, setExiting] = useState(false)
  const [progress, setProgress] = useState(0)

  // Lock body scroll only while splash is active
  useEffect(() => {
    if (!visible) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [visible])

  // Precision progress counter & choreographed exit
  useEffect(() => {
    if (shouldReduceMotion) {
      setProgress(100)
      const timer = setTimeout(() => {
        setExiting(true)
        setTimeout(() => {
          setVisible(false)
          if (onComplete) onComplete()
        }, 250)
      }, 300)
      return () => clearTimeout(timer)
    }

    const totalDuration = 1750 // ms — crisp, executive, never sluggish
    const startTime = performance.now()
    let rafId

    const tick = (now) => {
      const elapsed = now - startTime
      const t = Math.min(elapsed / totalDuration, 1)
      // Smooth easeOutQuart curve
      const eased = 1 - Math.pow(1 - t, 4)
      setProgress(Math.round(eased * 100))

      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        setTimeout(() => {
          setExiting(true)
          setTimeout(() => {
            setVisible(false)
            if (onComplete) onComplete()
          }, 680)
        }, 180)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [shouldReduceMotion, onComplete])

  const handleSkip = () => {
    setExiting(true)
    setTimeout(() => {
      setVisible(false)
      if (onComplete) onComplete()
    }, 450)
  }

  if (!visible) return null

  const currentPhase =
    [...STATUS_PHASES].reverse().find((p) => progress >= p.threshold)?.label ||
    STATUS_PHASES[0].label

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="nexora-intro-loader"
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
            ease: [0.76, 0, 0.24, 1],
          }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#F7F9FC] dark:bg-[#05070D] select-none"
        >
          {/* Subtle Architectural Grid */}
          <div
            className="absolute inset-0 bg-grid-pattern opacity-70 pointer-events-none"
            style={{
              maskImage: 'radial-gradient(ellipse 65% 55% at 50% 50%, black 25%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 65% 55% at 50% 50%, black 25%, transparent 100%)',
            }}
          />

          {/* Ambient Radial Glows */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: [0.85, 1.12, 1], opacity: [0, 0.75, 0.55] }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
            className="absolute w-[340px] h-[340px] sm:w-[520px] sm:h-[520px] rounded-full blur-3xl pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(0, 102, 255, 0.18) 0%, rgba(56, 189, 248, 0.08) 45%, transparent 72%)',
            }}
          />

          {/* Centerpiece Choreography */}
          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            {/* Orbital Rings + 3D Emblem */}
            <div className="relative flex items-center justify-center w-28 h-28 sm:w-32 sm:h-32 mb-7">
              {/* Outer Kinetic Ring */}
              <motion.svg
                viewBox="0 0 120 120"
                className="absolute inset-0 w-full h-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              >
                <defs>
                  <linearGradient id="nexoraRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0066FF" stopOpacity="0.9" />
                    <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#0066FF" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r="56"
                  fill="none"
                  stroke="url(#nexoraRingGrad)"
                  strokeWidth="1.75"
                  strokeDasharray="190 160"
                  strokeLinecap="round"
                />
              </motion.svg>

              {/* Inner Counter-Rotating Precision Ring */}
              <motion.svg
                viewBox="0 0 120 120"
                className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)]"
                animate={{ rotate: -360 }}
                transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              >
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  className="stroke-[#0066FF]/20 dark:stroke-[#38BDF8]/25"
                  strokeWidth="1"
                  strokeDasharray="6 8"
                />
              </motion.svg>

              {/* Glassmorphic Emblem Backdrop */}
              <motion.div
                initial={{ scale: 0.4, opacity: 0, rotateY: -35 }}
                animate={{ scale: 1, opacity: 1, rotateY: 0 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-md border border-[#E5EAF1] dark:border-white/15 shadow-xl shadow-blue-500/15 flex items-center justify-center p-3"
              >
                <img
                  src={nexoraIconHd}
                  alt="NEXORA"
                  className="w-full h-full object-contain"
                  loading="eager"
                  decoding="sync"
                />
              </motion.div>
            </div>

            {/* Staggered Letter-by-Letter Brand Reveal */}
            <div className="overflow-hidden flex items-center justify-center gap-1 sm:gap-1.5 mb-2">
              {BRAND_LETTERS.map((char, idx) => (
                <motion.span
                  key={idx}
                  initial={{ y: '110%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: 0.22 + idx * 0.055,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="inline-block text-3xl sm:text-5xl font-black tracking-[0.14em] text-[#0B1020] dark:text-white"
                  style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
                >
                  {char}
                </motion.span>
              ))}
            </div>

            {/* DIGITAL Sub-Brand Reveal */}
            <motion.div
              initial={{ opacity: 0, letterSpacing: '0.5em' }}
              animate={{ opacity: 1, letterSpacing: '0.36em' }}
              transition={{ duration: 0.7, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="text-[11px] sm:text-xs font-bold uppercase text-[#0066FF] dark:text-[#38BDF8] mb-8 pl-[0.36em]"
            >
              DIGITAL
            </motion.div>

            {/* Precision Progress Bar + Telemetry */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="w-60 sm:w-72"
            >
              <div className="flex items-center justify-between text-[10px] font-mono font-semibold tracking-widest text-[#6B7280] dark:text-slate-400 mb-2">
                <span>{currentPhase}</span>
                <span className="text-[#0066FF] dark:text-[#38BDF8] tabular-nums">
                  {String(progress).padStart(2, '0')}%
                </span>
              </div>

              <div className="h-1 w-full rounded-full bg-slate-200/80 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0066FF] via-[#1F90FF] to-[#38BDF8] transition-all duration-75 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </motion.div>
          </div>

          {/* Bottom Tagline & Skip Control */}
          <div className="absolute bottom-6 left-0 right-0 px-6 flex items-center justify-between max-w-7xl mx-auto">
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#6B7280] dark:text-slate-500">
              Building Digital Success
            </span>
            <button
              type="button"
              onClick={handleSkip}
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

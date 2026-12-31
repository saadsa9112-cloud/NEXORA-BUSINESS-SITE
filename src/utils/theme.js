// Theme Manager for Nexora Digital (Light / Dark Mode)
const THEME_KEY = 'nexora_theme'
const TRANSITION_CLASS = 'theme-transitioning'
const TRANSITION_DURATION_MS = 400

let transitionTimer = null
let pendingRaf = null

export const getInitialTheme = () => {
  if (typeof window === 'undefined') return 'light'
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'dark' || saved === 'light') return saved
  // Always default strictly to 'light' mode
  return 'light'
}

export const applyTheme = (theme, { animate = false } = {}) => {
  if (typeof document === 'undefined') return
  const root = document.documentElement

  const commitClass = () => {
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!animate || prefersReducedMotion) {
    commitClass()
    return
  }

  // Cancel any in-flight theme switch without snapping
  if (pendingRaf !== null) {
    cancelAnimationFrame(pendingRaf)
    pendingRaf = null
  }
  if (transitionTimer !== null) {
    clearTimeout(transitionTimer)
    transitionTimer = null
  }

  // Apply transition rules first so the browser captures current colors,
  // then flip the theme class on the next animation frame (zero forced reflow)
  root.classList.add(TRANSITION_CLASS)

  pendingRaf = requestAnimationFrame(() => {
    pendingRaf = null
    commitClass()

    transitionTimer = setTimeout(() => {
      root.classList.remove(TRANSITION_CLASS)
      transitionTimer = null
    }, TRANSITION_DURATION_MS)
  })
}

export const toggleTheme = (currentTheme) => {
  const next = currentTheme === 'dark' ? 'light' : 'dark'
  applyTheme(next, { animate: true })
  return next
}

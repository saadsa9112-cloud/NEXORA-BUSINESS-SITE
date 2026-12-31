// Theme Manager for Nexora Digital (Light / Dark Mode)
const THEME_KEY = 'nexora_theme'

export const getInitialTheme = () => {
  if (typeof window === 'undefined') return 'light'
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // Ignore storage errors
  }
  return 'light'
}

export const applyTheme = (theme) => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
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

export const toggleTheme = (currentTheme) => {
  const next = currentTheme === 'dark' ? 'light' : 'dark'
  applyTheme(next)
  return next
}

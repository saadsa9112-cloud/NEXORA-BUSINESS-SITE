import { useState, useEffect } from 'react'
import { Menu, X, ArrowRight, Sun, Moon } from 'lucide-react'
import { NAV_LINKS, CONTACT } from '../../data/siteData'
import NexoraBrand from '../NexoraBrand/NexoraBrand'
import { getInitialTheme, toggleTheme } from '../../utils/theme'
import { openEmailCompose, getGmailComposeUrl } from '../../utils/emailAction'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [theme, setTheme] = useState(getInitialTheme)

  const handleToggleTheme = () => {
    const next = toggleTheme(theme)
    setTheme(next)
  }

  useEffect(() => {
    const handleScroll = () => {
      if (window.location.hash === '#ai-tools' || window.location.pathname === '/ai-tools') {
        setActiveSection('ai-tools')
        setScrolled(window.scrollY > 20)
        return
      }
      if (window.location.hash === '#file-converter' || window.location.pathname === '/file-converter') {
        setActiveSection('file-converter')
        setScrolled(window.scrollY > 20)
        return
      }

      setScrolled(window.scrollY > 20)

      const sectionIds = ['home', 'services', 'work', 'pricing', 'about', 'faq', 'contact']

      if (window.scrollY < 100) {
        setActiveSection('home')
        return
      }

      let currentSection = 'home'
      for (let i = 0; i < sectionIds.length; i++) {
        const id = sectionIds[i]
        const el = document.getElementById(id)
        if (el) {
          const rect = el.getBoundingClientRect()
          if (rect.top <= 200 && rect.bottom >= 100) {
            currentSection = id
          }
        }
      }
      setActiveSection(currentSection)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('hashchange', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('hashchange', handleScroll)
    }
  }, [])

  // Close mobile menu on ESC key
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setMobileOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const handleNavClick = (href) => {
    setMobileOpen(false)
    const id = href.replace('#', '')
    setActiveSection(id)

    if (href === '#ai-tools' || href === '#file-converter') {
      window.location.hash = href
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    if (
      window.location.hash === '#ai-tools' ||
      window.location.pathname === '/ai-tools' ||
      window.location.hash === '#file-converter' ||
      window.location.pathname === '/file-converter'
    ) {
      window.location.hash = href
      setTimeout(() => {
        const el = document.getElementById(id)
        if (el) {
          const offset = 80
          const top = el.getBoundingClientRect().top + window.scrollY - offset
          window.scrollTo({ top, behavior: 'smooth' })
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      }, 150)
      return
    }

    const el = document.getElementById(id)
    if (el) {
      const offset = 80
      const top = el.getBoundingClientRect().top + window.scrollY - offset
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <>
      <header
        role="banner"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${
          scrolled
            ? 'bg-white/95 dark:bg-[#05070D]/95 backdrop-blur-md border-b border-[#E5EAF1] dark:border-white/10 shadow-md shadow-slate-200/50 dark:shadow-black/40 text-[#0B1020] dark:text-white'
            : 'bg-white/90 dark:bg-[#05070D]/90 backdrop-blur-md border-b border-[#E5EAF1]/70 dark:border-white/10 shadow-xs text-[#0B1020] dark:text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">

            {/* Official Brand Logo */}
            <a
              href="#home"
              onClick={(e) => { e.preventDefault(); handleNavClick('#home') }}
              aria-label="NEXORA DIGITAL — Home"
              className="flex-shrink-0 flex items-center group py-2"
            >
              <NexoraBrand variant="navbar" isScrolled={scrolled} />
            </a>

            {/* Desktop Navigation */}
            <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeSection === link.href.replace('#', '')
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => { e.preventDefault(); handleNavClick(link.href) }}
                    className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                      isActive
                        ? 'text-[#0066FF] font-bold bg-blue-50 ring-1 ring-[#0066FF]/20 dark:bg-white/10 dark:text-[#38BDF8]'
                        : 'text-[#4B5563] hover:text-[#0B1020] hover:bg-gray-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/5'
                    }`}
                  >
                    {link.label}
                  </a>
                )
              })}
            </nav>

            {/* CTA + Theme Toggle + Mobile Hamburger */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Theme Toggle Button (Light / Dark) */}
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl transition-all duration-200 border border-[#E5EAF1] bg-white text-slate-700 hover:bg-gray-100 hover:text-black dark:border-white/10 dark:bg-white/5 dark:text-amber-400 cursor-pointer"
                title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              >
                {theme === 'dark' ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} className="text-slate-700" />}
              </button>

              <a
                href="#contact"
                onClick={(e) => { e.preventDefault(); handleNavClick('#contact') }}
                className="hidden sm:flex items-center gap-2 px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5"
              >
                <span>Get Free Quote</span>
                <ArrowRight size={14} />
              </a>

              {/* Mobile hamburger */}
              <button
                type="button"
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((v) => !v)}
                className="lg:hidden flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-lg transition-all duration-200 text-[#0B1020] hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
              >
                {mobileOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Menu Panel */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed top-0 right-0 bottom-0 z-50 w-72 bg-white dark:bg-[#0B1020] border-l border-[#E5EAF1] dark:border-white/10 lg:hidden transform transition-transform duration-300 shadow-2xl ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-[#E5EAF1] dark:border-white/10">
          <NexoraBrand variant="navbar" isScrolled={false} />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="flex items-center justify-center w-8 h-8 rounded-lg border border-[#E5EAF1] bg-gray-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-amber-400"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
            </button>
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center w-8 h-8 rounded-lg text-[#0B1020] dark:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-all"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <nav aria-label="Mobile navigation" className="px-4 py-6 flex flex-col gap-1">
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.href.replace('#', '')
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => { e.preventDefault(); handleNavClick(link.href) }}
                className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'text-[#0066FF] font-semibold bg-blue-50 dark:bg-white/10 dark:text-[#38BDF8]'
                    : 'text-[#4B5563] hover:text-[#0B1020] hover:bg-gray-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/5'
                }`}
              >
                {link.label}
              </a>
            )
          })}
        </nav>

        <div className="absolute bottom-8 left-4 right-4 flex flex-col gap-3">
          <a
            href="#contact"
            onClick={(e) => { e.preventDefault(); handleNavClick('#contact') }}
            className="flex items-center justify-center gap-2 w-full px-5 py-3 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-md shadow-blue-500/20"
          >
            Get Free Quote →
          </a>
          <a
            href={getGmailComposeUrl({ subject: 'Project Inquiry — NEXORA DIGITAL' })}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.preventDefault()
              setMobileOpen(false)
              openEmailCompose({
                subject: 'Project Inquiry — NEXORA DIGITAL',
                body: "Hello NEXORA DIGITAL, I'm interested in your services and would like to discuss my project.",
              })
            }}
            className="flex items-center justify-center gap-2 w-full px-5 py-3 bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/15 text-[#0B1020] dark:text-white text-sm font-semibold rounded-xl transition-all duration-200 hover:border-[#0066FF] hover:text-[#0066FF]"
          >
            Email Us
          </a>
        </div>
      </div>
    </>
  )
}

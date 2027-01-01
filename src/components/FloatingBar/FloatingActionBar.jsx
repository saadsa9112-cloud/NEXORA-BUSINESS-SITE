import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mail, Zap } from 'lucide-react'
import { CONTACT } from '../../data/siteData'
import { openEmailCompose, getGmailComposeUrl } from '../../utils/emailAction'

export default function FloatingActionBar() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToContact = () => {
    const el = document.getElementById('contact')
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0, x: '-50%' }}
          animate={{ y: 0, opacity: 1, x: '-50%' }}
          exit={{ y: 80, opacity: 0, x: '-50%' }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className="hidden sm:block fixed bottom-6 left-1/2 z-40 w-auto max-w-sm"
        >
          <div className="bg-white/95 dark:bg-[#0B1020]/95 backdrop-blur-md border border-[#E5EAF1] dark:border-white/10 shadow-2xl rounded-2xl px-2.5 py-2 sm:px-4 sm:py-2.5 flex items-center gap-2 text-xs font-semibold">
            {/* Status indicator — desktop only */}
            <div className="hidden sm:flex items-center gap-2 pr-2 border-r border-[#E5EAF1] dark:border-white/10">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
              <span className="text-[11px] text-[#0B1020] dark:text-white font-bold">Online</span>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 w-full">
              <a
                href={getGmailComposeUrl({ subject: 'Project Inquiry — NEXORA DIGITAL' })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault()
                  openEmailCompose({
                    subject: 'Project Inquiry — NEXORA DIGITAL',
                    body: "Hello NEXORA DIGITAL, I'm interested in your services and would like to discuss my project.",
                  })
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl bg-slate-50 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/15 text-[#0B1020] dark:text-white hover:text-[#0066FF] dark:hover:text-[#38BDF8] border border-[#E5EAF1] dark:border-white/10 transition-all text-xs font-semibold"
              >
                <Mail size={13} />
                <span>Email Us</span>
              </a>

              <button
                type="button"
                onClick={scrollToContact}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white shadow-md shadow-blue-500/20 transition-all text-xs font-semibold"
              >
                <Zap size={13} />
                <span>Get Quote</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

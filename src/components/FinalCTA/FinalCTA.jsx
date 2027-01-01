import { Mail } from 'lucide-react'
import { CONTACT } from '../../data/siteData'
import { openEmailCompose, getGmailComposeUrl } from '../../utils/emailAction'
import MagneticButton from '../Motion/MagneticButton'
import ScrollReveal from '../Motion/ScrollReveal'

export default function FinalCTA() {
  const scrollToContact = () => {
    const el = document.getElementById('contact')
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 80
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <section aria-labelledby="finalcta-heading" className="py-20 lg:py-28 bg-white dark:bg-[#070913] border-t border-[#E5EAF1] dark:border-white/10 relative overflow-hidden transition-colors duration-300">
      {/* Subtle Grid & Ambient Glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div
          className="absolute inset-0 bg-grid-pattern opacity-60"
          style={{
            maskImage: 'radial-gradient(ellipse 70% 60% at 50% 50%, black 20%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 50%, black 20%, transparent 100%)',
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[320px] rounded-full blur-3xl opacity-45 dark:opacity-25"
          style={{ background: 'radial-gradient(ellipse at center, rgba(0, 102, 255, 0.12) 0%, transparent 70%)' }}
        />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <ScrollReveal variant="fadeUp">
          {/* Label */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-blue-500/20 bg-blue-50 dark:bg-blue-500/10 text-[#0066FF] dark:text-[#38BDF8] mb-6">
            <span className="w-2 h-2 rounded-full bg-[#0066FF] dark:bg-[#38BDF8] animate-pulse" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wider uppercase">Strategic Digital Growth</span>
          </div>

          <h2 id="finalcta-heading" className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#0B1020] dark:text-white leading-tight tracking-tight mb-5">
            Ready to Accelerate <span className="text-gradient-blue">Your Digital Presence?</span>
          </h2>

          <p className="text-[#4B5563] dark:text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl mx-auto mb-8">
            Partner with NEXORA DIGITAL (by HMS) to engineer a high-performance web platform that commands authority and drives measurable enterprise growth.
          </p>

          {/* Magnetic Buttons */}
          <div className="flex flex-wrap justify-center gap-4">
            <MagneticButton onClick={scrollToContact}>
              <button
                type="button"
                className="inline-flex items-center gap-2 px-8 py-4 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold rounded-xl text-base transition-all duration-200 shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 cursor-pointer"
              >
                Get Your Free Quote →
              </button>
            </MagneticButton>

            <MagneticButton>
              <a
                href={getGmailComposeUrl({
                  subject: 'Project Inquiry — NEXORA DIGITAL',
                  body: "Hello NEXORA DIGITAL, I'm interested in your services and would like to discuss my project.",
                })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault()
                  openEmailCompose({
                    subject: 'Project Inquiry — NEXORA DIGITAL',
                    body: "Hello NEXORA DIGITAL, I'm interested in your services and would like to discuss my project.",
                  })
                }}
                className="inline-flex items-center gap-2 px-8 py-4 bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/15 text-[#0B1020] dark:text-white font-semibold rounded-xl text-base transition-all duration-200 hover:border-[#0066FF] hover:text-[#0066FF] dark:hover:text-[#38BDF8]"
              >
                <Mail size={18} aria-hidden="true" />
                Email Us
              </a>
            </MagneticButton>
          </div>
        </ScrollReveal>
      </div>
    </section>
  )
}

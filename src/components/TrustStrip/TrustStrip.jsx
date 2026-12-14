import { CheckCircle2 } from 'lucide-react'

const TRUST_ITEMS = [
  'Enterprise Web Architecture',
  'Adaptive Mobile UX',
  'Technical SEO Supremacy',
  'OWASP Hardened Security',
]

export default function TrustStrip() {
  return (
    <section aria-label="Trust indicators" className="py-8 border-y border-[#E5EAF1] dark:border-white/10 bg-white/90 dark:bg-[#070913]/90 backdrop-blur-sm transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
          {/* Trust items */}
          <div className="flex flex-wrap justify-center lg:justify-start gap-x-8 gap-y-3">
            {TRUST_ITEMS.map((item) => (
              <div key={item} className="flex items-center gap-2.5 group">
                <span className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2
                    size={14}
                    className="text-[#0066FF] dark:text-[#38BDF8]"
                    aria-hidden="true"
                  />
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#0B1020] dark:text-white whitespace-nowrap">
                  {item}
                </span>
              </div>
            ))}
          </div>

          {/* Tagline */}
          <p className="text-center lg:text-right text-[11px] text-[#6B7280] dark:text-slate-400 font-semibold tracking-widest uppercase">
            Global Enterprises • High-Growth Startups • Local Brands
          </p>
        </div>
      </div>
    </section>
  )
}

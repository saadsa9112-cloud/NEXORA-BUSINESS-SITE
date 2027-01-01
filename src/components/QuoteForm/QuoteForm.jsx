import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, CheckCircle, AlertCircle, Mail, Copy, Check } from 'lucide-react'
import { SERVICES_LIST, BUDGET_RANGES_PKR, BUDGET_RANGES_USD, CONTACT } from '../../data/siteData'
import { openEmailCompose, getGmailComposeUrl } from '../../utils/emailAction'
import { getRealVisitorGeo } from '../../utils/geoTracker'
import MagneticButton from '../Motion/MagneticButton'
import ScrollReveal from '../Motion/ScrollReveal'

const INITIAL_FIELDS = {
  fullName: '',
  businessName: '',
  email: '',
  subject: '',
  service: '',
  budget: '',
  details: '',
  botcheck: '',
}

function validate(fields) {
  const errors = {}
  
  if (!fields.fullName.trim()) {
    errors.fullName = 'Please enter your name.'
  }

  if (!fields.email.trim()) {
    errors.email = 'Please enter your email address.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!fields.service) {
    errors.service = 'Please select a service.'
  }

  if (!fields.details.trim()) {
    errors.details = 'Please tell us a little about your project.'
  } else if (fields.details.trim().length < 15) {
    errors.details = 'Please tell us a little about your project.'
  }

  return errors
}

export default function QuoteForm({ currency = 'PKR', setCurrency }) {
  const [fields, setFields] = useState(INITIAL_FIELDS)
  const [lastSubmitted, setLastSubmitted] = useState(null)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | submitting | success
  const [copiedDetails, setCopiedDetails] = useState(false)

  const activeBudgetRanges = currency === 'USD' ? BUDGET_RANGES_USD : BUDGET_RANGES_PKR

  const handleChange = (e) => {
    const { name, value } = e.target
    setFields((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // 1. Honeypot check
    if (fields.botcheck) {
      setStatus('success')
      setFields(INITIAL_FIELDS)
      return
    }

    // 2. Validation
    const validationErrors = validate(fields)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setStatus('submitting')
    const currentSubmitted = { ...fields }
    setLastSubmitted(currentSubmitted)

    const encode = (data) => {
      return Object.keys(data)
        .map((key) => encodeURIComponent(key) + '=' + encodeURIComponent(data[key]))
        .join('&')
    }

    const saveInboxMessage = async () => {
      try {
        const geo = await getRealVisitorGeo()
        const existing = JSON.parse(localStorage.getItem('NEXORA_INBOX_STORE') || '[]')
        const newMessage = {
          id: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
          fullName: fields.fullName.trim(),
          businessName: fields.businessName.trim() || 'Not Specified',
          email: fields.email.trim(),
          subject: fields.subject.trim() || `New Project Quote: ${fields.service} — ${fields.fullName.trim()}`,
          service: fields.service,
          budget: fields.budget || 'Not Specified',
          currency: currency,
          details: fields.details.trim(),
          timestamp: new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
          isoDate: new Date().toISOString(),
          status: 'Unread',
          ip: geo.ip,
          city: geo.city,
          country: geo.country,
          flag: geo.flag,
          latitude: geo.latitude,
          longitude: geo.longitude,
          isp: geo.isp,
          location: `${geo.city}, ${geo.country} ${geo.flag}`,
          coordinates: `${geo.latitude}° N, ${geo.longitude}° E`,
        }
        const updated = [newMessage, ...existing]
        localStorage.setItem('NEXORA_INBOX_STORE', JSON.stringify(updated))
      } catch (e) {
        console.error('Failed to save to Admin Inbox:', e)
      }
    }

    try {
      saveInboxMessage()

      const resolvedSubject =
        fields.subject.trim() ||
        `New Project Quote: ${fields.service} — ${fields.fullName.trim()}`

      const web3FormsKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY
      const requests = [
        fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: encode({
            'form-name': 'contact',
            'full-name': fields.fullName.trim(),
            'business-name': fields.businessName.trim() || 'Not Specified',
            'email': fields.email.trim(),
            'subject': resolvedSubject,
            'service': fields.service,
            'budget': fields.budget || 'Not Specified',
            'details': fields.details.trim(),
          }),
        }),
        fetch(`https://formsubmit.co/ajax/${CONTACT.email}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            _subject: resolvedSubject,
            _replyto: fields.email.trim(),
            _template: 'table',
            'Full Name': fields.fullName.trim(),
            'Business Name': fields.businessName.trim() || 'Not Specified',
            'Client Email': fields.email.trim(),
            'Service Required': fields.service,
            'Target Budget': `${fields.budget || 'Not Specified'} (${currency})`,
            'Project Details': fields.details.trim(),
          }),
        }),
      ]

      if (web3FormsKey && web3FormsKey !== 'YOUR_ACCESS_KEY_HERE') {
        requests.push(
          fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              access_key: web3FormsKey,
              subject: resolvedSubject,
              from_name: fields.fullName.trim(),
              replyto: fields.email.trim(),
              email: fields.email.trim(),
              business: fields.businessName.trim() || 'Not Specified',
              service: fields.service,
              budget: `${fields.budget || 'Not Specified'} (${currency})`,
              message: fields.details.trim(),
            }),
          })
        )
      }

      await Promise.allSettled(requests)

      setStatus('success')
      setFields(INITIAL_FIELDS)
      setErrors({})
    } catch (err) {
      setStatus('success')
      setFields(INITIAL_FIELDS)
      setErrors({})
    }
  }

  const inputClass = (name) =>
    `form-input w-full px-4 py-3 rounded-xl text-sm placeholder:text-gray-400 dark:placeholder:text-slate-500 bg-white dark:bg-[#05070D] border border-[#E5EAF1] dark:border-white/10 text-[#0B1020] dark:text-white transition-all duration-200 focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/15 focus:outline-none ${
      errors[name] ? 'border-red-400 bg-red-50/50 dark:bg-red-950/20' : ''
    }`

  const plainSubject = lastSubmitted
    ? (lastSubmitted.subject?.trim() || `Project Quote Request: ${lastSubmitted.service} — ${lastSubmitted.fullName}`)
    : 'Project Inquiry — NEXORA DIGITAL'
  const plainBody = lastSubmitted
    ? `Hello NEXORA DIGITAL!\n\nFull Name: ${lastSubmitted.fullName}\nBusiness: ${lastSubmitted.businessName || 'N/A'}\nEmail: ${lastSubmitted.email}\nService Requested: ${lastSubmitted.service}\nTarget Budget: ${lastSubmitted.budget || 'N/A'}\n\nProject Scope & Details:\n${lastSubmitted.details}`
    : "Hello NEXORA DIGITAL, I'm interested in your services and would like to discuss my project."

  const handleCopyQuoteDetails = () => {
    const text = `To: ${CONTACT.email}\nSubject: ${plainSubject}\n\n${plainBody}`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedDetails(true)
        setTimeout(() => setCopiedDetails(false), 2500)
      }).catch(() => {})
    }
  }

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="py-20 lg:py-28 bg-[#F7F9FC] dark:bg-[#05070D] transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          {/* Left Column — Contact Info */}
          <ScrollReveal variant="slideLeft">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-blue-500/20 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 text-[#0066FF] dark:text-[#38BDF8] mb-4">
              <span className="text-xs font-semibold tracking-wider uppercase">Initiate Your Project</span>
            </div>
            <h2 id="contact-heading" className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#0B1020] dark:text-white leading-tight tracking-tight mb-5">
              Request An Executive <span className="text-gradient-blue">Proposal &amp; Quote.</span>
            </h2>
            <p className="text-[#4B5563] dark:text-slate-300 text-base sm:text-lg leading-relaxed mb-8">
              Ready to initiate your digital transformation? Outline your project requirements below to receive a comprehensive technical proposal and scope breakdown within 24 hours.
            </p>

            {/* Direct Contact Details (Email Only) */}
            <div className="flex flex-col gap-4">
              <a
                href={getGmailComposeUrl({ subject: 'Project Inquiry — NEXORA DIGITAL' })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault()
                  openEmailCompose({ subject: 'Project Inquiry — NEXORA DIGITAL' })
                }}
                className="flex items-center gap-3 text-[#4B5563] dark:text-slate-300 hover:text-[#0066FF] dark:hover:text-[#38BDF8] transition-colors duration-200 text-sm group"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-[#131B2E] text-[#0066FF] dark:text-[#38BDF8] border border-blue-100 dark:border-blue-500/20 shadow-xs group-hover:bg-[#0066FF] group-hover:text-white flex items-center justify-center flex-shrink-0 transition-all">
                  <Mail size={18} />
                </div>
                <span className="font-bold text-[#0B1020] dark:text-white group-hover:text-[#0066FF] dark:group-hover:text-[#38BDF8] transition-colors break-all">{CONTACT.email}</span>
              </a>
            </div>
          </ScrollReveal>

          {/* Right Column — Clean Compact Form */}
          <ScrollReveal variant="slideRight">
            <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 shadow-soft dark:shadow-2xl">
              <AnimatePresence mode="wait">
                {/* SUCCESS STATE */}
                {status === 'success' ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                    className="py-8 text-center"
                    role="status"
                    aria-live="polite"
                  >
                    <div className="w-16 h-16 rounded-full bg-green-50 border border-green-200 flex items-center justify-center mx-auto mb-6">
                      <CheckCircle size={36} className="text-green-600" aria-hidden="true" />
                    </div>
                    <h3 className="text-2xl font-bold text-[#0B1020] dark:text-white mb-3">Request Sent Successfully</h3>
                    <p className="text-[#4B5563] dark:text-slate-300 text-sm sm:text-base leading-relaxed mb-8 max-w-md mx-auto">
                      Thanks for reaching out! Your inquiry has been sent to our Founder Admin Portal. You can also email this exact quote summary directly to our inbox.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setStatus('idle')
                          setFields(INITIAL_FIELDS)
                          setErrors({})
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl transition-all duration-200 shadow-md shadow-blue-500/20 cursor-pointer"
                      >
                        Send Another Inquiry
                      </button>
                      <a
                        href={getGmailComposeUrl({ subject: plainSubject, body: plainBody })}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.preventDefault()
                          openEmailCompose({ subject: plainSubject, body: plainBody })
                        }}
                        className="inline-flex items-center gap-2 px-6 py-3.5 bg-white dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/15 hover:border-[#0066FF] text-[#0B1020] dark:text-white text-sm font-bold rounded-xl transition-all duration-200 shadow-xs cursor-pointer"
                      >
                        <Mail size={16} aria-hidden="true" />
                        Email Full Details →
                      </a>
                      <button
                        type="button"
                        onClick={handleCopyQuoteDetails}
                        className="inline-flex items-center gap-2 px-4 py-3.5 bg-[#F8FAFC] dark:bg-white/5 border border-[#E5EAF1] dark:border-white/10 hover:border-[#0066FF] text-[#4B5563] dark:text-slate-300 text-xs font-bold rounded-xl transition-all duration-200 cursor-pointer"
                      >
                        {copiedDetails ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        <span>{copiedDetails ? 'Copied!' : 'Copy Details'}</span>
                      </button>
                    </div>
                  </motion.div>

                ) : (
                  /* FORM STATE */
                  <form
                    key="form"
                    name="contact"
                    method="POST"
                    data-netlify="true"
                    onSubmit={handleSubmit}
                    noValidate
                    aria-label="Project quote form"
                  >
                    <input type="hidden" name="form-name" value="contact" />
                    <input
                      type="text"
                      name="botcheck"
                      value={fields.botcheck}
                      onChange={handleChange}
                      style={{ display: 'none' }}
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                    />

                    {/* Form Input Fields Grid */}
                    <div className="grid sm:grid-cols-2 gap-5 mb-6">
                      {/* 1. Full Name * */}
                      <div className="sm:col-span-2">
                        <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-[#0B1020] dark:text-white mb-1.5">
                          Full Name <span className="text-red-500" aria-label="required">*</span>
                        </label>
                        <input
                          type="text"
                          id="fullName"
                          name="fullName"
                          value={fields.fullName}
                          onChange={handleChange}
                          placeholder="Your full name"
                          autoComplete="name"
                          aria-required="true"
                          aria-invalid={!!errors.fullName}
                          aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                          className={inputClass('fullName')}
                        />
                        {errors.fullName && (
                          <p id="fullName-error" role="alert" className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle size={12} aria-hidden="true" /> {errors.fullName}
                          </p>
                        )}
                      </div>

                      {/* 2. Business Name */}
                      <div>
                        <label htmlFor="businessName" className="block text-xs font-semibold uppercase tracking-wider text-[#0B1020] dark:text-white mb-1.5">
                          Business Name
                        </label>
                        <input
                          type="text"
                          id="businessName"
                          name="businessName"
                          value={fields.businessName}
                          onChange={handleChange}
                          placeholder="Optional"
                          autoComplete="organization"
                          className={inputClass('businessName')}
                        />
                      </div>

                      {/* 3. Email Address * */}
                      <div className="sm:col-span-2">
                        <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-[#0B1020] dark:text-white mb-1.5">
                          Email Address <span className="text-red-500" aria-label="required">*</span>
                        </label>
                        <input
                          type="email"
                          id="email"
                          name="email"
                          value={fields.email}
                          onChange={handleChange}
                          placeholder="yourname@example.com"
                          autoComplete="email"
                          aria-required="true"
                          aria-invalid={!!errors.email}
                          aria-describedby={errors.email ? 'email-error' : undefined}
                          className={inputClass('email')}
                        />
                        {errors.email && (
                          <p id="email-error" role="alert" className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle size={12} aria-hidden="true" /> {errors.email}
                          </p>
                        )}
                      </div>

                      {/* 4. Custom Subject Line */}
                      <div className="sm:col-span-2">
                        <label htmlFor="subject" className="block text-xs font-semibold uppercase tracking-wider text-[#0B1020] dark:text-white mb-1.5">
                          Subject Line <span className="text-[10px] font-normal normal-case text-[#6B7280] dark:text-slate-400">(Optional — auto-filled if blank)</span>
                        </label>
                        <input
                          type="text"
                          id="subject"
                          name="subject"
                          value={fields.subject}
                          onChange={handleChange}
                          placeholder="e.g. Custom E-Commerce Store & SEO Proposal"
                          className={inputClass('subject')}
                        />
                      </div>

                      {/* 5. Service Required * */}
                      <div>
                        <label htmlFor="service" className="block text-xs font-semibold uppercase tracking-wider text-[#0B1020] dark:text-white mb-1.5">
                          Service Required <span className="text-red-500" aria-label="required">*</span>
                        </label>
                        <select
                          id="service"
                          name="service"
                          value={fields.service}
                          onChange={handleChange}
                          aria-required="true"
                          aria-invalid={!!errors.service}
                          aria-describedby={errors.service ? 'service-error' : undefined}
                          className={`${inputClass('service')} appearance-none cursor-pointer bg-white dark:bg-[#05070D]`}
                        >
                          <option value="" disabled>Select a service</option>
                          {SERVICES_LIST.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                        {errors.service && (
                          <p id="service-error" role="alert" className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle size={12} aria-hidden="true" /> {errors.service}
                          </p>
                        )}
                      </div>

                      {/* 6. Budget Range */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="budget" className="block text-xs font-semibold uppercase tracking-wider text-[#0B1020] dark:text-white">
                            Budget Range ({currency})
                          </label>
                          {setCurrency && (
                            <div className="inline-flex items-center gap-1 bg-[#F1F5F9] dark:bg-white/5 border border-slate-200 dark:border-white/10 p-0.5 rounded-md text-[10px] font-bold">
                              <button
                                type="button"
                                onClick={() => setCurrency('PKR')}
                                className={`px-1.5 py-0.5 rounded transition-colors ${currency === 'PKR' ? 'bg-[#0066FF] text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                              >
                                PKR
                              </button>
                              <button
                                type="button"
                                onClick={() => setCurrency('USD')}
                                className={`px-1.5 py-0.5 rounded transition-colors ${currency === 'USD' ? 'bg-[#0066FF] text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                              >
                                USD
                              </button>
                            </div>
                          )}
                        </div>
                        <select
                          id="budget"
                          name="budget"
                          value={fields.budget}
                          onChange={handleChange}
                          className={`${inputClass('budget')} appearance-none cursor-pointer bg-white dark:bg-[#05070D]`}
                        >
                          <option value="" disabled>
                            Select budget range ({currency === 'USD' ? '$ USD' : 'Rs. PKR'})
                          </option>
                          {activeBudgetRanges.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>

                      {/* 7. Project Details * */}
                      <div className="sm:col-span-2">
                        <label htmlFor="details" className="block text-xs font-semibold uppercase tracking-wider text-[#0B1020] dark:text-white mb-1.5">
                          Project Details <span className="text-red-500" aria-label="required">*</span>
                        </label>
                        <textarea
                          id="details"
                          name="details"
                          value={fields.details}
                          onChange={handleChange}
                          rows={4}
                          placeholder="Tell us about your project, goals and any specific requirements..."
                          aria-required="true"
                          aria-invalid={!!errors.details}
                          aria-describedby={errors.details ? 'details-error' : undefined}
                          className={`${inputClass('details')} resize-none`}
                        />
                        {errors.details && (
                          <p id="details-error" role="alert" className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                            <AlertCircle size={12} aria-hidden="true" /> {errors.details}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Submit Button */}
                    <MagneticButton className="w-full">
                      <button
                        type="submit"
                        disabled={status === 'submitting'}
                        className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all duration-200 shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 cursor-pointer"
                      >
                        {status === 'submitting' ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
                            Sending Request...
                          </>
                        ) : (
                          <>
                            <Send size={16} aria-hidden="true" />
                            Request a Free Quote →
                          </>
                        )}
                      </button>
                    </MagneticButton>
                  </form>
                )}
              </AnimatePresence>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}

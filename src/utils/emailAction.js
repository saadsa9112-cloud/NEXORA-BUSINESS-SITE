import { CONTACT } from '../data/siteData'

export const getMailtoUrl = ({ to = CONTACT.email, subject = '', body = '' } = {}) => {
  const params = []
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`)
  if (body) params.push(`body=${encodeURIComponent(body)}`)
  return `mailto:${to}${params.length ? `?${params.join('&')}` : ''}`
}

export const getGmailComposeUrl = ({ to = CONTACT.email, subject = '', body = '' } = {}) => {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to,
  })
  if (subject) params.set('su', subject)
  if (body) params.set('body', body)
  return `https://mail.google.com/mail/?${params.toString()}`
}

export const openEmailCompose = ({ to = CONTACT.email, subject = '', body = '' } = {}) => {
  // Copy recipient email silently as a reliable fallback
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(to).catch(() => {})
  }

  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

  if (isMobile) {
    window.location.href = getMailtoUrl({ to, subject, body })
    return
  }

  // On desktop, Gmail web compose works reliably even when no OS mail client is configured
  const gmailUrl = getGmailComposeUrl({ to, subject, body })
  const opened = window.open(gmailUrl, '_blank', 'noopener,noreferrer')
  if (!opened) {
    window.location.href = getMailtoUrl({ to, subject, body })
  }
}

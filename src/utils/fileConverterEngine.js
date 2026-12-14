import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import JSZip from 'jszip'
import * as XLSX from 'xlsx'
import mammoth from 'mammoth'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

// ─── HELPERS ────────────────────────────────────────────────────────────────

export function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

export function getBaseName(filename) {
  const idx = filename.lastIndexOf('.')
  return idx > 0 ? filename.slice(0, idx) : filename
}

export function hexToRgbNorm(hex) {
  const clean = (hex || '#0066FF').replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  }
}

export function parsePageRanges(rangeStr, totalPages) {
  if (!rangeStr || !rangeStr.trim() || rangeStr.trim().toLowerCase() === 'all') {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const pages = new Set()
  const parts = rangeStr.split(',')
  for (const part of parts) {
    const trimmed = part.trim()
    if (!trimmed) continue
    if (trimmed.includes('-')) {
      const [startRaw, endRaw] = trimmed.split('-').map((n) => parseInt(n.trim(), 10))
      if (!Number.isNaN(startRaw) && !Number.isNaN(endRaw)) {
        const start = Math.max(1, Math.min(startRaw, endRaw))
        const end = Math.min(totalPages, Math.max(startRaw, endRaw))
        for (let p = start; p <= end; p++) pages.add(p)
      }
    } else {
      const p = parseInt(trimmed, 10)
      if (!Number.isNaN(p) && p >= 1 && p <= totalPages) pages.add(p)
    }
  }
  return Array.from(pages).sort((a, b) => a - b)
}

export async function getPdfPageCount(file) {
  const buf = await file.arrayBuffer()
  const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
  return doc.getPageCount()
}

export async function bundleResultsAsZip(results, zipName = 'nexora-converted.zip') {
  const zip = new JSZip()
  results.forEach((item) => {
    zip.file(item.name, item.blob)
  })
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } })
  return {
    name: zipName,
    blob,
    size: blob.size,
    mime: 'application/zip',
  }
}

// ─── 1. MERGE PDF ───────────────────────────────────────────────────────────

export async function mergePdfs(files, onProgress = () => {}) {
  const merged = await PDFDocument.create()
  for (let i = 0; i < files.length; i++) {
    onProgress(Math.round(((i + 0.5) / files.length) * 90), `Merging ${files[i].name}...`)
    const bytes = await files[i].arrayBuffer()
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
    const copied = await merged.copyPages(pdf, pdf.getPageIndices())
    copied.forEach((p) => merged.addPage(p))
  }
  const outBytes = await merged.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'Merged PDF ready!')
  return [{
    name: `merged-${files.length}-files.pdf`,
    blob,
    size: blob.size,
    mime: 'application/pdf',
  }]
}

// ─── 2. SPLIT PDF ───────────────────────────────────────────────────────────

export async function splitPdf(file, options = {}, onProgress = () => {}) {
  const { mode = 'range', rangeStr = '1' } = options
  const bytes = await file.arrayBuffer()
  const srcPdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
  const total = srcPdf.getPageCount()
  const base = getBaseName(file.name)

  if (mode === 'every-page') {
    const outputs = []
    for (let i = 0; i < total; i++) {
      onProgress(Math.round(((i + 1) / total) * 95), `Extracting page ${i + 1} of ${total}...`)
      const out = await PDFDocument.create()
      const [page] = await out.copyPages(srcPdf, [i])
      out.addPage(page)
      const outBytes = await out.save({ useObjectStreams: true })
      const blob = new Blob([outBytes], { type: 'application/pdf' })
      outputs.push({
        name: `${base}-page-${i + 1}.pdf`,
        blob,
        size: blob.size,
        mime: 'application/pdf',
      })
    }
    onProgress(100, `Split into ${total} PDFs!`)
    return outputs
  }

  const pages = parsePageRanges(rangeStr, total)
  if (pages.length === 0) throw new Error(`No valid pages found in range "${rangeStr}" (document has ${total} pages).`)

  onProgress(50, `Extracting ${pages.length} selected page(s)...`)
  const out = await PDFDocument.create()
  const copied = await out.copyPages(srcPdf, pages.map((p) => p - 1))
  copied.forEach((p) => out.addPage(p))
  const outBytes = await out.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'Split PDF ready!')
  return [{
    name: `${base}-pages-${rangeStr.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`,
    blob,
    size: blob.size,
    mime: 'application/pdf',
  }]
}

// ─── 3. COMPRESS PDF ────────────────────────────────────────────────────────

export async function compressPdf(file, options = {}, onProgress = () => {}) {
  const { level = 'recommended' } = options // 'lossless' | 'recommended' | 'extreme'
  const base = getBaseName(file.name)
  const buf = await file.arrayBuffer()

  if (level === 'lossless') {
    onProgress(40, 'Optimizing PDF object streams...')
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
    doc.setTitle('')
    doc.setAuthor('')
    doc.setSubject('')
    doc.setKeywords([])
    doc.setProducer('NexoraConvert')
    doc.setCreator('NexoraConvert')
    const outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false })
    const blob = new Blob([outBytes], { type: 'application/pdf' })
    onProgress(100, 'Lossless compression complete!')
    return [{
      name: `${base}-compressed.pdf`,
      blob,
      size: blob.size,
      originalSize: file.size,
      mime: 'application/pdf',
    }]
  }

  // Raster compression for image-heavy PDFs
  const scale = level === 'extreme' ? 1.0 : 1.5
  const jpegQuality = level === 'extreme' ? 0.45 : 0.72

  const loadingTask = pdfjsLib.getDocument({ data: buf })
  const pdf = await loadingTask.promise
  const outDoc = await PDFDocument.create()

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress(Math.round((i / pdf.numPages) * 90), `Compressing page ${i} of ${pdf.numPages}...`)
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport }).promise

    const jpegDataUrl = canvas.toDataURL('image/jpeg', jpegQuality)
    const jpegBytes = await fetch(jpegDataUrl).then((r) => r.arrayBuffer())
    const jpgImg = await outDoc.embedJpg(jpegBytes)
    const origViewport = page.getViewport({ scale: 1 })
    const newPage = outDoc.addPage([origViewport.width, origViewport.height])
    newPage.drawImage(jpgImg, { x: 0, y: 0, width: origViewport.width, height: origViewport.height })
  }

  const outBytes = await outDoc.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'PDF compressed!')
  return [{
    name: `${base}-compressed.pdf`,
    blob,
    size: blob.size,
    originalSize: file.size,
    mime: 'application/pdf',
  }]
}

// ─── 4. PDF TO IMAGES ───────────────────────────────────────────────────────

export async function pdfToImages(file, options = {}, onProgress = () => {}) {
  const { format = 'png', scale = 2, quality = 0.92 } = options
  const mime = format === 'jpg' || format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png'
  const ext = format === 'jpeg' ? 'jpg' : format
  const base = getBaseName(file.name)
  const buf = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise
  const results = []

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress(Math.round((i / pdf.numPages) * 95), `Rendering page ${i} of ${pdf.numPages}...`)
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale: Number(scale) || 2 })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport }).promise

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, Number(quality) || 0.92))
    results.push({
      name: `${base}-page-${i}.${ext}`,
      blob,
      size: blob.size,
      mime,
      previewUrl: URL.createObjectURL(blob),
    })
  }
  onProgress(100, `Rendered ${pdf.numPages} page(s)!`)
  return results
}

// ─── 5. IMAGES TO PDF ───────────────────────────────────────────────────────

async function fileToPngOrJpgBytes(file) {
  if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
    return { type: 'jpg', bytes: await file.arrayBuffer() }
  }
  if (file.type === 'image/png') {
    return { type: 'png', bytes: await file.arrayBuffer() }
  }
  // Convert WebP / BMP / GIF via canvas to PNG
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImageElement(url)
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'))
    return { type: 'png', bytes: await blob.arrayBuffer() }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function imagesToPdf(files, options = {}, onProgress = () => {}) {
  const { pageSize = 'a4', orientation = 'auto', margin = 20 } = options
  const doc = await PDFDocument.create()
  const marginPt = Number(margin) || 0

  for (let i = 0; i < files.length; i++) {
    onProgress(Math.round(((i + 0.5) / files.length) * 90), `Embedding ${files[i].name}...`)
    const { type, bytes } = await fileToPngOrJpgBytes(files[i])
    const img = type === 'jpg' ? await doc.embedJpg(bytes) : await doc.embedPng(bytes)
    const imgW = img.width
    const imgH = img.height

    let pageW, pageH
    if (pageSize === 'fit') {
      pageW = imgW + marginPt * 2
      pageH = imgH + marginPt * 2
    } else {
      const baseW = pageSize === 'letter' ? 612 : 595.28 // A4
      const baseH = pageSize === 'letter' ? 792 : 841.89
      const isLandscape = orientation === 'landscape' || (orientation === 'auto' && imgW > imgH)
      pageW = isLandscape ? baseH : baseW
      pageH = isLandscape ? baseW : baseH
    }

    const page = doc.addPage([pageW, pageH])
    const availW = pageW - marginPt * 2
    const availH = pageH - marginPt * 2
    const ratio = Math.min(availW / imgW, availH / imgH)
    const drawW = imgW * ratio
    const drawH = imgH * ratio
    const x = (pageW - drawW) / 2
    const y = (pageH - drawH) / 2
    page.drawImage(img, { x, y, width: drawW, height: drawH })
  }

  const outBytes = await doc.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'PDF created!')
  return [{
    name: files.length === 1 ? `${getBaseName(files[0].name)}.pdf` : `images-combined-${files.length}.pdf`,
    blob,
    size: blob.size,
    mime: 'application/pdf',
  }]
}

// ─── 6. ROTATE PDF ──────────────────────────────────────────────────────────

export async function rotatePdf(file, options = {}, onProgress = () => {}) {
  const { angle = 90, rangeStr = 'all' } = options
  const buf = await file.arrayBuffer()
  const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
  const total = doc.getPageCount()
  const pages = parsePageRanges(rangeStr, total)
  const deg = Number(angle) || 90

  onProgress(50, `Rotating ${pages.length} page(s) by ${deg}°...`)
  pages.forEach((pNum) => {
    const page = doc.getPage(pNum - 1)
    const current = page.getRotation().angle
    page.setRotation(degrees((current + deg) % 360))
  })

  const outBytes = await doc.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'Rotated PDF ready!')
  return [{
    name: `${getBaseName(file.name)}-rotated.pdf`,
    blob,
    size: blob.size,
    mime: 'application/pdf',
  }]
}

// ─── 7. WATERMARK PDF ───────────────────────────────────────────────────────

export async function watermarkPdf(file, options = {}, onProgress = () => {}) {
  const {
    text = 'CONFIDENTIAL',
    opacity = 0.25,
    fontSize = 48,
    angle = 45,
    colorHex = '#0066FF',
  } = options

  const buf = await file.arrayBuffer()
  const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
  const font = await doc.embedFont(StandardFonts.HelveticaBold)
  const { r, g, b } = hexToRgbNorm(colorHex)
  const pages = doc.getPages()

  const rawText = (text || 'CONFIDENTIAL').trim()
  const hasNonWinAnsi = /[^\x20-\x7E\xA0-\xFF]/.test(rawText)

  if (hasNonWinAnsi) {
    // Render Unicode (Urdu/Arabic/Emoji) watermark as transparent PNG stamp
    const wmCanvas = document.createElement('canvas')
    wmCanvas.width = 900
    wmCanvas.height = 300
    const ctx = wmCanvas.getContext('2d')
    ctx.clearRect(0, 0, wmCanvas.width, wmCanvas.height)
    ctx.globalAlpha = Number(opacity)
    ctx.fillStyle = colorHex || '#0066FF'
    ctx.font = `bold ${Math.min(96, Number(fontSize) * 1.5)}px system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(rawText, wmCanvas.width / 2, wmCanvas.height / 2)
    const wmDataUrl = wmCanvas.toDataURL('image/png')
    const wmBytes = await fetch(wmDataUrl).then((res) => res.arrayBuffer())
    const wmImg = await doc.embedPng(wmBytes)

    pages.forEach((page, idx) => {
      onProgress(Math.round(((idx + 1) / pages.length) * 90), `Watermarking page ${idx + 1}...`)
      const { width, height } = page.getSize()
      const drawW = Math.min(width * 0.8, 420)
      const drawH = (drawW / 900) * 300
      page.drawImage(wmImg, {
        x: (width - drawW) / 2,
        y: (height - drawH) / 2,
        width: drawW,
        height: drawH,
        rotate: degrees(Number(angle)),
      })
    })
  } else {
    pages.forEach((page, idx) => {
      onProgress(Math.round(((idx + 1) / pages.length) * 90), `Watermarking page ${idx + 1}...`)
      const { width, height } = page.getSize()
      const textW = font.widthOfTextAtSize(rawText, Number(fontSize))
      page.drawText(rawText, {
        x: Math.max(20, (width - textW * 0.7) / 2),
        y: height / 2,
        size: Number(fontSize),
        font,
        color: rgb(r, g, b),
        opacity: Number(opacity),
        rotate: degrees(Number(angle)),
      })
    })
  }

  const outBytes = await doc.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'Watermark applied!')
  return [{
    name: `${getBaseName(file.name)}-watermarked.pdf`,
    blob,
    size: blob.size,
    mime: 'application/pdf',
  }]
}

// ─── 8. ADD PAGE NUMBERS ────────────────────────────────────────────────────

export async function addPageNumbersPdf(file, options = {}, onProgress = () => {}) {
  const { position = 'bottom-center', startFrom = 1, fontSize = 11 } = options
  const buf = await file.arrayBuffer()
  const doc = await PDFDocument.load(buf, { ignoreEncryption: true })
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const pages = doc.getPages()
  const total = pages.length
  const start = Number(startFrom) || 1

  pages.forEach((page, idx) => {
    onProgress(Math.round(((idx + 1) / total) * 90), `Numbering page ${idx + 1}...`)
    const { width, height } = page.getSize()
    const label = `Page ${idx + start} of ${total + start - 1}`
    const tw = font.widthOfTextAtSize(label, Number(fontSize))
    let x = (width - tw) / 2
    let y = 24
    if (position.includes('right')) x = width - tw - 32
    if (position.includes('left')) x = 32
    if (position.includes('top')) y = height - 32

    page.drawText(label, {
      x,
      y,
      size: Number(fontSize),
      font,
      color: rgb(0.25, 0.3, 0.4),
    })
  })

  const outBytes = await doc.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'Page numbers added!')
  return [{
    name: `${getBaseName(file.name)}-numbered.pdf`,
    blob,
    size: blob.size,
    mime: 'application/pdf',
  }]
}

// ─── 9. ORGANIZE / DELETE PDF PAGES ─────────────────────────────────────────

export async function organizePdf(file, options = {}, onProgress = () => {}) {
  const { action = 'keep', rangeStr = '1' } = options // 'keep' | 'delete' | 'reverse'
  const buf = await file.arrayBuffer()
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true })
  const total = srcDoc.getPageCount()
  let targetPages = []

  if (action === 'reverse') {
    targetPages = Array.from({ length: total }, (_, i) => total - i)
  } else if (action === 'delete') {
    const toDelete = new Set(parsePageRanges(rangeStr, total))
    targetPages = Array.from({ length: total }, (_, i) => i + 1).filter((p) => !toDelete.has(p))
  } else {
    targetPages = parsePageRanges(rangeStr, total)
  }

  if (targetPages.length === 0) throw new Error('Resulting PDF would have 0 pages.')

  onProgress(60, `Rebuilding PDF with ${targetPages.length} pages...`)
  const outDoc = await PDFDocument.create()
  const copied = await outDoc.copyPages(srcDoc, targetPages.map((p) => p - 1))
  copied.forEach((p) => outDoc.addPage(p))

  const outBytes = await outDoc.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'PDF organized!')
  return [{
    name: `${getBaseName(file.name)}-organized.pdf`,
    blob,
    size: blob.size,
    mime: 'application/pdf',
  }]
}

// ─── 9B. PDF TO WORD (.DOC / .RTF) ──────────────────────────────────────────

export async function pdfToWord(file, options = {}, onProgress = () => {}) {
  const { format = 'doc' } = options // 'doc' | 'rtf'
  const base = getBaseName(file.name)
  const buf = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise
  const pages = []

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress(Math.round((i / pdf.numPages) * 90), `Converting page ${i} of ${pdf.numPages}...`)
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    let pageStr = ''
    for (const item of content.items) {
      pageStr += item.str + (item.hasEOL ? '\n' : ' ')
    }
    pages.push({ page: i, text: pageStr.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() })
  }

  if (format === 'rtf') {
    const rtfBody = pages
      .map((p) => `{\\b Page ${p.page}}\\par\n${p.text.replace(/[\\{}]/g, '\\$&').replace(/\n/g, '\\par\n')}`)
      .join('\\page\n')
    const rtf = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Calibri;}}\\fs22\n${rtfBody}\n}`
    const blob = new Blob([rtf], { type: 'application/rtf' })
    onProgress(100, 'Converted PDF to RTF!')
    return [{ name: `${base}.rtf`, blob, size: blob.size, mime: 'application/rtf' }]
  }

  // Word-compatible HTML .doc (opens cleanly in MS Word, Google Docs & LibreOffice)
  const sections = pages
    .map(
      (p) =>
        `<div style="page-break-after:always;margin-bottom:24pt;">` +
        `<p style="color:#64748B;font-size:9pt;margin-bottom:8pt;">Page ${p.page}</p>` +
        p.text
          .split(/\n\n+/)
          .map((para) => `<p style="margin:0 0 10pt 0;line-height:1.5;">${escapeHtml(para).replace(/\n/g, '<br/>')}</p>`)
          .join('') +
        `</div>`
    )
    .join('')

  const wordHtml =
    `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">` +
    `<head><meta charset="utf-8"><title>${escapeHtml(base)}</title></head>` +
    `<body style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#0F172A;">${sections}</body></html>`

  const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword' })
  onProgress(100, 'Converted PDF to Word (.doc)!')
  return [{ name: `${base}.doc`, blob, size: blob.size, mime: 'application/msword' }]
}

// ─── 9C. GRAYSCALE / B&W PDF ────────────────────────────────────────────────

export async function grayscalePdf(file, _options = {}, onProgress = () => {}) {
  const base = getBaseName(file.name)
  const buf = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise
  const outDoc = await PDFDocument.create()

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress(Math.round((i / pdf.numPages) * 90), `Converting page ${i} to Grayscale...`)
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale: 1.75 })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    await page.render({ canvasContext: ctx, viewport }).promise

    // Convert pixels to grayscale
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const d = imgData.data
    for (let p = 0; p < d.length; p += 4) {
      const lum = Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2])
      d[p] = lum
      d[p + 1] = lum
      d[p + 2] = lum
    }
    ctx.putImageData(imgData, 0, 0)

    const jpgUrl = canvas.toDataURL('image/jpeg', 0.82)
    const jpgBytes = await fetch(jpgUrl).then((r) => r.arrayBuffer())
    const jpgImg = await outDoc.embedJpg(jpgBytes)
    const origVp = page.getViewport({ scale: 1 })
    const newPage = outDoc.addPage([origVp.width, origVp.height])
    newPage.drawImage(jpgImg, { x: 0, y: 0, width: origVp.width, height: origVp.height })
  }

  const outBytes = await outDoc.save({ useObjectStreams: true })
  const blob = new Blob([outBytes], { type: 'application/pdf' })
  onProgress(100, 'Grayscale PDF ready!')
  return [{ name: `${base}-grayscale.pdf`, blob, size: blob.size, originalSize: file.size, mime: 'application/pdf' }]
}

// ─── 10. PDF TO TEXT / MD / HTML ────────────────────────────────────────────

export async function pdfToText(file, options = {}, onProgress = () => {}) {
  const { format = 'txt' } = options // 'txt' | 'md' | 'html'
  const base = getBaseName(file.name)
  const buf = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise
  const pageTexts = []

  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress(Math.round((i / pdf.numPages) * 90), `Extracting text from page ${i}...`)
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    let pageStr = ''
    for (const item of content.items) {
      pageStr += item.str + (item.hasEOL ? '\n' : ' ')
    }
    pageTexts.push({ page: i, text: pageStr.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() })
  }

  let output = ''
  let mime = 'text/plain'
  if (format === 'md') {
    mime = 'text/markdown'
    output = pageTexts.map((p) => `## Page ${p.page}\n\n${p.text}`).join('\n\n---\n\n')
  } else if (format === 'html') {
    mime = 'text/html'
    const body = pageTexts.map((p) => `<section><h2>Page ${p.page}</h2><p>${escapeHtml(p.text)}</p></section>`).join('\n')
    output = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(base)}</title><style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;line-height:1.6;padding:0 20px;color:#111}</style></head><body><h1>${escapeHtml(base)}</h1>${body}</body></html>`
  } else {
    output = pageTexts.map((p) => `--- Page ${p.page} ---\n${p.text}`).join('\n\n')
  }

  const blob = new Blob([output], { type: mime })
  onProgress(100, 'Text extracted!')
  return [{
    name: `${base}.${format}`,
    blob,
    size: blob.size,
    mime,
    textPreview: output.slice(0, 4000),
  }]
}

// ─── IMAGE HELPERS & CONVERTERS ─────────────────────────────────────────────

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to decode image file.'))
    img.src = src
  })
}

function canvasToIcoBlob(canvas) {
  // Creates a valid single-image PNG-encoded ICO container (modern Windows/Web ICO standard)
  return new Promise((resolve) => {
    const icoCanvas = document.createElement('canvas')
    const size = Math.min(256, Math.max(canvas.width, canvas.height))
    icoCanvas.width = size
    icoCanvas.height = size
    const ctx = icoCanvas.getContext('2d')
    ctx.drawImage(canvas, 0, 0, size, size)

    icoCanvas.toBlob(async (pngBlob) => {
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer())
      const header = new Uint8Array(22)
      const view = new DataView(header.buffer)
      view.setUint16(0, 0, true) // reserved
      view.setUint16(2, 1, true) // type = 1 (ICO)
      view.setUint16(4, 1, true) // image count = 1
      header[6] = size === 256 ? 0 : size
      header[7] = size === 256 ? 0 : size
      header[8] = 0 // color palette
      header[9] = 0 // reserved
      view.setUint16(10, 1, true) // color planes
      view.setUint16(12, 32, true) // bits per pixel
      view.setUint32(14, pngBytes.length, true) // image size
      view.setUint32(18, 22, true) // offset
      const icoBytes = new Uint8Array(22 + pngBytes.length)
      icoBytes.set(header, 0)
      icoBytes.set(pngBytes, 22)
      resolve(new Blob([icoBytes], { type: 'image/x-icon' }))
    }, 'image/png')
  })
}

export async function convertImages(files, options = {}, onProgress = () => {}) {
  const {
    format = 'webp',
    quality = 0.8,
    maxWidth = 0,
    scalePercent = 100,
    bgColor = '#FFFFFF',
    rotate = 0,
    flipH = false,
    flipV = false,
    filter = 'none',
    compressMode = false,
  } = options
  const ext = format === 'jpeg' ? 'jpg' : format
  const mime =
    format === 'jpg' || format === 'jpeg'
      ? 'image/jpeg'
      : format === 'webp'
      ? 'image/webp'
      : format === 'bmp'
      ? 'image/bmp'
      : format === 'ico'
      ? 'image/x-icon'
      : 'image/png'

  const results = []
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    onProgress(Math.round(((i + 0.5) / files.length) * 95), `Processing ${file.name}...`)
    const url = URL.createObjectURL(file)
    try {
      const img = await loadImageElement(url)
      let w = img.naturalWidth || 800
      let h = img.naturalHeight || 600

      if (Number(scalePercent) > 0 && Number(scalePercent) !== 100) {
        const s = Number(scalePercent) / 100
        w = Math.max(1, Math.round(w * s))
        h = Math.max(1, Math.round(h * s))
      }
      if (Number(maxWidth) > 0 && w > Number(maxWidth)) {
        const ratio = Number(maxWidth) / w
        w = Math.round(w * ratio)
        h = Math.max(1, Math.round(h * ratio))
      }

      const rot = ((Number(rotate) % 360) + 360) % 360
      const swapDims = rot === 90 || rot === 270
      const canvas = document.createElement('canvas')
      canvas.width = swapDims ? h : w
      canvas.height = swapDims ? w : h
      const ctx = canvas.getContext('2d')

      if (mime === 'image/jpeg' || mime === 'image/bmp') {
        ctx.fillStyle = bgColor || '#FFFFFF'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }

      if (filter === 'grayscale') ctx.filter = 'grayscale(100%)'
      else if (filter === 'sepia') ctx.filter = 'sepia(100%)'
      else if (filter === 'contrast') ctx.filter = 'contrast(125%) saturate(115%)'

      ctx.save()
      ctx.translate(canvas.width / 2, canvas.height / 2)
      if (rot) ctx.rotate((rot * Math.PI) / 180)
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1)
      ctx.drawImage(img, -w / 2, -h / 2, w, h)
      ctx.restore()

      let outExt = ext
      let outMime = mime
      let q = Number(quality) || 0.8
      let blob =
        format === 'ico'
          ? await canvasToIcoBlob(canvas)
          : await new Promise((res) => canvas.toBlob(res, mime, q))

      // In compressMode, if lossy output is still larger than input, step down quality to guarantee savings
      if (compressMode && blob && (mime === 'image/webp' || mime === 'image/jpeg')) {
        for (const stepQ of [Math.min(q, 0.65), 0.5, 0.35]) {
          if (blob.size <= file.size * 0.92) break
          const smaller = await new Promise((res) => canvas.toBlob(res, mime, stepQ))
          if (smaller && smaller.size < blob.size) blob = smaller
        }
      }

      if (!blob) {
        outExt = 'png'
        outMime = 'image/png'
        blob = await new Promise((res) => canvas.toBlob(res, 'image/png'))
      }

      results.push({
        name: `${getBaseName(file.name)}.${outExt}`,
        blob,
        size: blob.size,
        originalSize: file.size,
        mime: outMime,
        previewUrl: URL.createObjectURL(blob),
      })
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  onProgress(100, `Processed ${results.length} image(s)!`)
  return results
}

export async function generateFaviconPack(file, onProgress = () => {}) {
  const url = URL.createObjectURL(file)
  try {
    onProgress(20, 'Decoding source logo...')
    const img = await loadImageElement(url)
    const sizes = [
      { size: 16, name: 'favicon-16x16.png' },
      { size: 32, name: 'favicon-32x32.png' },
      { size: 180, name: 'apple-touch-icon.png' },
      { size: 512, name: 'android-chrome-512x512.png' },
    ]
    const outputs = []

    for (let i = 0; i < sizes.length; i++) {
      const { size, name } = sizes[i]
      onProgress(25 + i * 15, `Generating ${name}...`)
      const c = document.createElement('canvas')
      c.width = size
      c.height = size
      const ctx = c.getContext('2d')
      ctx.drawImage(img, 0, 0, size, size)
      const blob = await new Promise((res) => c.toBlob(res, 'image/png'))
      outputs.push({ name, blob, size: blob.size, mime: 'image/png', previewUrl: URL.createObjectURL(blob) })
    }

    onProgress(85, 'Building favicon.ico...')
    const icoCanvas = document.createElement('canvas')
    icoCanvas.width = 64
    icoCanvas.height = 64
    icoCanvas.getContext('2d').drawImage(img, 0, 0, 64, 64)
    const icoBlob = await canvasToIcoBlob(icoCanvas)
    outputs.unshift({ name: 'favicon.ico', blob: icoBlob, size: icoBlob.size, mime: 'image/x-icon' })

    onProgress(100, 'Favicon pack ready!')
    return outputs
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function rasterizeSvgs(files, options = {}, onProgress = () => {}) {
  const { format = 'png', scale = 2, quality = 0.95 } = options
  const mime = format === 'jpg' || format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png'
  const ext = format === 'jpeg' ? 'jpg' : format
  const results = []

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    onProgress(Math.round(((i + 0.5) / files.length) * 95), `Rasterizing ${file.name}...`)
    const svgText = await file.text()
    const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)
    try {
      const img = await loadImageElement(url)
      const mult = Number(scale) || 2
      const w = (img.naturalWidth || 512) * mult
      const h = (img.naturalHeight || 512) * mult
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, w, h)
      }
      ctx.drawImage(img, 0, 0, w, h)
      const outBlob = await new Promise((res) => canvas.toBlob(res, mime, Number(quality) || 0.95))
      results.push({
        name: `${getBaseName(file.name)}-${mult}x.${ext}`,
        blob: outBlob,
        size: outBlob.size,
        originalSize: file.size,
        mime,
        previewUrl: URL.createObjectURL(outBlob),
      })
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  onProgress(100, 'SVG rasterization complete!')
  return results
}

export async function fileToBase64DataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Failed to read file as Base64'))
    reader.readAsDataURL(file)
  })
}

export async function base64ToImageBlob(base64Str, filename = 'decoded-image.png') {
  const clean = base64Str.trim()
  const dataUri = clean.startsWith('data:') ? clean : `data:image/png;base64,${clean}`
  const res = await fetch(dataUri)
  const blob = await res.blob()
  return {
    name: filename,
    blob,
    size: blob.size,
    mime: blob.type || 'image/png',
    previewUrl: URL.createObjectURL(blob),
  }
}

// ─── DOCUMENT & OFFICE SUITE ────────────────────────────────────────────────

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function htmlToMarkdownSimple(html) {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>(.*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>(.*?)<\/i>/gi, '*$1*')
    .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
    .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function markdownToHtmlSimple(md) {
  let html = escapeHtml(md)
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^- (.*$)/gim, '<li>$1</li>')
    .replace(/\n\n/g, '</p><p>')
  return `<div class="doc-body"><p>${html}</p></div>`
}

/**
 * Renders any Unicode text (English, Urdu, Arabic, symbols, etc.) onto crisp
 * 2x DPI Canvas pages and embeds them into a real multi-page PDF.
 */
export async function textToPdfBlob(text, title = 'document', pageSize = 'a4') {
  const pageW = pageSize === 'letter' ? 612 : 595.28
  const pageH = pageSize === 'letter' ? 792 : 841.89
  const scale = 2
  const margin = 44
  const maxWidth = pageW - margin * 2
  const fontSize = 12
  const lineHeight = 18

  const doc = await PDFDocument.create()
  const measureCanvas = document.createElement('canvas')
  const mCtx = measureCanvas.getContext('2d')
  mCtx.font = `${fontSize}px system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif`

  const wrappedLines = []
  const rawLines = String(text || '').split(/\r?\n/)
  for (const rawLine of rawLines) {
    if (!rawLine.trim()) {
      wrappedLines.push('')
      continue
    }
    const words = rawLine.split(' ')
    let current = ''
    for (const word of words) {
      const test = current ? `${current} ${word}` : word
      if (mCtx.measureText(test).width > maxWidth && current) {
        wrappedLines.push(current)
        current = word
      } else {
        current = test
      }
    }
    wrappedLines.push(current)
  }

  let lineIdx = 0
  let pageNum = 0
  while (lineIdx < wrappedLines.length || pageNum === 0) {
    pageNum++
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(pageW * scale)
    canvas.height = Math.round(pageH * scale)
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, pageW, pageH)

    let y = margin
    if (pageNum === 1 && title) {
      ctx.fillStyle = '#0B1020'
      ctx.font = 'bold 17px system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif'
      ctx.fillText(title, margin, y + 14)
      y += 32
      ctx.strokeStyle = '#E5EAF1'
      ctx.beginPath()
      ctx.moveTo(margin, y - 8)
      ctx.lineTo(pageW - margin, y - 8)
      ctx.stroke()
    }

    ctx.fillStyle = '#1E293B'
    ctx.font = `${fontSize}px system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif`
    while (lineIdx < wrappedLines.length && y + lineHeight <= pageH - margin) {
      const line = wrappedLines[lineIdx]
      if (line) ctx.fillText(line, margin, y + 12)
      y += lineHeight
      lineIdx++
    }

    const pngDataUrl = canvas.toDataURL('image/png')
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer())
    const img = await doc.embedPng(pngBytes)
    const pdfPage = doc.addPage([pageW, pageH])
    pdfPage.drawImage(img, { x: 0, y: 0, width: pageW, height: pageH })

    if (lineIdx >= wrappedLines.length) break
  }

  const outBytes = await doc.save({ useObjectStreams: true })
  return new Blob([outBytes], { type: 'application/pdf' })
}

/**
 * Converts a SheetJS worksheet into a high-fidelity, merge-aware, Unicode-safe PDF
 * preserving !merges (banners, KPI cards, totals), column proportions, cell styles,
 * RTL Urdu/Arabic text, and word-wrapping without clipping any data.
 */
export async function sheetToPdfBlob(worksheet, title = 'Spreadsheet') {
  const ref = worksheet['!ref']
  if (!ref) return rowsToPdfBlob([['Empty Sheet']], title)

  const range = XLSX.utils.decode_range(ref)
  const merges = worksheet['!merges'] || []

  // Find actual used bounds (trimming empty leading/trailing rows & cols like A-G, 1-7)
  let minR = range.e.r
  let maxR = range.s.r
  let minC = range.e.c
  let maxC = range.s.c
  let hasAny = false

  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = worksheet[XLSX.utils.encode_cell({ r, c })]
      const val = cell ? (cell.w !== undefined ? String(cell.w) : cell.v !== undefined ? String(cell.v) : '') : ''
      if (val.trim() !== '') {
        hasAny = true
        if (r < minR) minR = r
        if (r > maxR) maxR = r
        if (c < minC) minC = c
        if (c > maxC) maxC = c
      }
    }
  }
  if (!hasAny) return rowsToPdfBlob([['Empty Sheet']], title)

  // Expand bounds if a merge starts inside and extends further
  merges.forEach((m) => {
    if (m.s.r >= minR && m.s.r <= maxR && m.s.c >= minC && m.s.c <= maxC) {
      if (m.e.c > maxC) maxC = m.e.c
      if (m.e.r > maxR) maxR = m.e.r
    }
  })

  const numRows = maxR - minR + 1
  const numCols = maxC - minC + 1

  // Build merge lookup: key "r,c" -> { rs, cs, isOrigin, originKey }
  const mergeMap = new Map()
  merges.forEach((m) => {
    if (m.e.r < minR || m.s.r > maxR || m.e.c < minC || m.s.c > maxC) return
    const sr = Math.max(minR, m.s.r) - minR
    const sc = Math.max(minC, m.s.c) - minC
    const er = Math.min(maxR, m.e.r) - minR
    const ec = Math.min(maxC, m.e.c) - minC
    const rs = er - sr + 1
    const cs = ec - sc + 1
    for (let r = sr; r <= er; r++) {
      for (let c = sc; c <= ec; c++) {
        mergeMap.set(`${r},${c}`, {
          sr,
          sc,
          rs,
          cs,
          isOrigin: r === sr && c === sc,
        })
      }
    }
  })

  const parseRgb = (colorObj) => {
    if (!colorObj || !colorObj.rgb) return null
    const hex = String(colorObj.rgb).replace(/^FF/i, '')
    if (/^[0-9A-Fa-f]{6}$/.test(hex)) return `#${hex}`
    return null
  }

  const isDarkHex = (hex) => {
    if (!hex) return false
    const n = parseInt(hex.slice(1), 16)
    const r = (n >> 16) & 255
    const g = (n >> 8) & 255
    const b = n & 255
    return 0.299 * r + 0.587 * g + 0.114 * b < 140
  }

  // Extract normalized grid
  const grid = []
  for (let r = 0; r < numRows; r++) {
    const rowCells = []
    let rowHasContent = false
    for (let c = 0; c < numCols; c++) {
      const cell = worksheet[XLSX.utils.encode_cell({ r: minR + r, c: minC + c })]
      const text = cell
        ? (cell.w !== undefined ? String(cell.w) : cell.v !== undefined ? String(cell.v) : '').trim()
        : ''
      if (text) rowHasContent = true
      const fillHex = parseRgb(cell?.s?.fgColor) || parseRgb(cell?.s?.fill?.fgColor) || null
      const fontHex = parseRgb(cell?.s?.font?.color) || null
      const bold = Boolean(cell?.s?.font?.bold)
      rowCells.push({ text, fillHex, fontHex, bold })
    }
    grid.push({ cells: rowCells, isEmptyRow: !rowHasContent })
  }

  // Page size: Landscape A4 for 5-9 cols, A3 Landscape for 10+ cols, Portrait A4 for <=4
  let pageW = 595.28
  let pageH = 841.89
  if (numCols >= 10) {
    pageW = 1190.55
    pageH = 841.89
  } else if (numCols > 4) {
    pageW = 841.89
    pageH = 595.28
  }

  const scale = 2
  const margin = 24
  const usableW = pageW - margin * 2
  const baseFontSize = numCols >= 10 ? 8.5 : 9.5
  const lineH = baseFontSize + 4
  const cellPadX = 6
  const cellPadY = 5
  const fontFamily = 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif'

  const mCanvas = document.createElement('canvas')
  const mCtx = mCanvas.getContext('2d')

  // Measure single-column (non-merged) cells for proportional column widths
  const naturalWidths = new Array(numCols).fill(46)
  for (let r = 0; r < numRows; r++) {
    for (let c = 0; c < numCols; c++) {
      const m = mergeMap.get(`${r},${c}`)
      if (m && m.cs > 1) continue // skip wide banners when sizing individual columns
      const cell = grid[r].cells[c]
      if (!cell.text) continue
      mCtx.font = `bold ${baseFontSize}px ${fontFamily}`
      const w = Math.min(200, mCtx.measureText(cell.text).width + cellPadX * 2 + 6)
      if (w > naturalWidths[c]) naturalWidths[c] = w
    }
  }
  const totalNat = naturalWidths.reduce((a, b) => a + b, 0)
  const colWidths = naturalWidths.map((w) => Math.max(36, (w / totalNat) * usableW))

  const wrapText = (text, maxW, isBold) => {
    if (!text) return ['']
    mCtx.font = `${isBold ? 'bold ' : ''}${baseFontSize}px ${fontFamily}`
    const paras = text.split(/\r?\n/)
    const out = []
    for (const p of paras) {
      const words = p.split(' ')
      let cur = ''
      for (const word of words) {
        const test = cur ? `${cur} ${word}` : word
        if (mCtx.measureText(test).width > maxW && cur) {
          out.push(cur)
          cur = word
        } else {
          cur = test
        }
      }
      out.push(cur)
    }
    return out
  }

  // Compute row heights & wrapped lines (accounting for merged column spans!)
  const preparedRows = grid.map((rowObj, r) => {
    if (rowObj.isEmptyRow) {
      return { isEmptyRow: true, rowH: 10, cells: [] }
    }
    let maxLines = 1
    const cellsMeta = rowObj.cells.map((cell, c) => {
      const m = mergeMap.get(`${r},${c}`)
      if (m && !m.isOrigin) return { skip: true }
      const span = m ? m.cs : 1
      let spanW = 0
      for (let k = 0; k < span; k++) spanW += colWidths[c + k] || 0
      const isFullBanner = span >= Math.max(3, numCols - 1)
      const isBold = cell.bold || isFullBanner || isDarkHex(cell.fillHex)
      const lines = wrapText(cell.text, Math.max(20, spanW - cellPadX * 2), isBold)
      if (lines.length > maxLines) maxLines = lines.length
      return { ...cell, span, spanW, isBold, isFullBanner, lines }
    })
    const rowH = Math.max(20, maxLines * lineH + cellPadY * 2)
    return { isEmptyRow: false, rowH, cells: cellsMeta }
  })

  const doc = await PDFDocument.create()
  let rIdx = 0
  let pageNum = 0

  while (rIdx < preparedRows.length || pageNum === 0) {
    pageNum++
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(pageW * scale)
    canvas.height = Math.round(pageH * scale)
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, pageW, pageH)

    let y = margin
    if (pageNum === 1 && title) {
      ctx.fillStyle = '#64748B'
      ctx.font = `bold 9px ${fontFamily}`
      ctx.fillText(title, margin, y + 8)
      y += 16
    }

    while (rIdx < preparedRows.length) {
      const row = preparedRows[rIdx]
      if (y + row.rowH > pageH - margin && rIdx > 0) break

      if (row.isEmptyRow) {
        y += row.rowH
        rIdx++
        continue
      }

      let x = margin
      for (let c = 0; c < numCols; c++) {
        const cw = colWidths[c]
        const meta = row.cells[c]
        if (!meta || meta.skip) {
          x += cw
          continue
        }

        const drawW = meta.spanW
        const fill =
          meta.fillHex ||
          (meta.isFullBanner ? '#1B365D' : rIdx % 2 === 1 ? '#F8FAFC' : '#FFFFFF')
        ctx.fillStyle = fill
        ctx.fillRect(x, y, drawW, row.rowH)

        ctx.strokeStyle = '#CBD5E1'
        ctx.lineWidth = 0.75
        ctx.strokeRect(x, y, drawW, row.rowH)

        const darkBg = isDarkHex(fill)
        const textColor = meta.fontHex && !(darkBg && meta.fontHex === '#000000')
          ? meta.fontHex
          : darkBg
          ? '#FFFFFF'
          : '#0F172A'

        ctx.fillStyle = textColor
        ctx.font = `${meta.isBold ? 'bold ' : ''}${baseFontSize}px ${fontFamily}`

        meta.lines.forEach((line, lIdx) => {
          if (!line) return
          const hasRtl = /[\u0600-\u06FF]/.test(line)
          let tx = x + cellPadX
          if (meta.isFullBanner || meta.span > 1) {
            ctx.direction = hasRtl ? 'rtl' : 'ltr'
            ctx.textAlign = 'center'
            tx = x + drawW / 2
          } else if (hasRtl) {
            ctx.direction = 'rtl'
            ctx.textAlign = 'right'
            tx = x + drawW - cellPadX
          } else {
            ctx.direction = 'ltr'
            ctx.textAlign = 'left'
          }
          const ty = y + cellPadY + baseFontSize + lIdx * lineH - 1
          ctx.fillText(line, tx, ty)
        })

        ctx.direction = 'ltr'
        ctx.textAlign = 'left'
        x += cw
      }

      y += row.rowH
      rIdx++
    }

    const pngDataUrl = canvas.toDataURL('image/png')
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer())
    const img = await doc.embedPng(pngBytes)
    const pdfPage = doc.addPage([pageW, pageH])
    pdfPage.drawImage(img, { x: 0, y: 0, width: pageW, height: pageH })

    if (rIdx >= preparedRows.length) break
  }

  const outBytes = await doc.save({ useObjectStreams: true })
  return new Blob([outBytes], { type: 'application/pdf' })
}

/**
 * Renders a 2D array of spreadsheet rows into a formatted, bordered table PDF
 * with smart column widths, full cell word-wrapping (zero data truncation),
 * dynamic row heights, and full Unicode (Urdu/Arabic/English) support.
 */
export async function rowsToPdfBlob(rows, title = 'Spreadsheet') {
  const rawRows = Array.isArray(rows) && rows.length > 0 ? rows : [['Empty Sheet']]

  // 1. Remove completely empty rows & completely empty columns so real data gets full width
  const nonEmptyRows = rawRows.filter((r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== ''))
  const workingRows = nonEmptyRows.length > 0 ? nonEmptyRows : [['Empty Sheet']]
  const rawMaxCols = Math.max(1, ...workingRows.map((r) => r.length))
  const activeColIndices = []
  for (let c = 0; c < rawMaxCols; c++) {
    if (workingRows.some((r) => String(r[c] ?? '').trim() !== '')) {
      activeColIndices.push(c)
    }
  }
  const colsToUse = activeColIndices.length > 0 ? activeColIndices : [0]
  const cleanRows = workingRows.map((r) => colsToUse.map((c) => String(r[c] ?? '').trim()))
  const numCols = cleanRows[0].length

  // 2. Choose page size: Portrait A4 (<=4 cols), Landscape A4 (5-9 cols), Landscape A3 (10+ cols)
  let pageW = 595.28
  let pageH = 841.89
  if (numCols >= 10) {
    pageW = 1190.55 // A3 Landscape
    pageH = 841.89
  } else if (numCols > 4) {
    pageW = 841.89 // A4 Landscape
    pageH = 595.28
  }

  const scale = 2
  const margin = 28
  const usableW = pageW - margin * 2
  const fontSize = numCols >= 10 ? 9 : 10
  const lineH = fontSize + 4
  const cellPadX = 6
  const cellPadY = 6

  const mCanvas = document.createElement('canvas')
  const mCtx = mCanvas.getContext('2d')
  const fontFamily = 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif'

  // 3. Measure natural width of each column and distribute proportional widths
  const naturalWidths = new Array(numCols).fill(48)
  cleanRows.slice(0, 80).forEach((row, rIdx) => {
    mCtx.font = `${rIdx === 0 ? 'bold ' : ''}${fontSize}px ${fontFamily}`
    row.forEach((val, cIdx) => {
      if (!val) return
      const measured = Math.min(260, mCtx.measureText(val).width + cellPadX * 2 + 6)
      if (measured > naturalWidths[cIdx]) naturalWidths[cIdx] = measured
    })
  })
  const totalNatural = naturalWidths.reduce((a, b) => a + b, 0)
  const colWidths = naturalWidths.map((w) => Math.max(38, (w / totalNatural) * usableW))

  // Helper to wrap text inside a column without cutting off any characters
  const wrapCellText = (text, maxTextW, isHeader) => {
    if (!text) return ['']
    mCtx.font = `${isHeader ? 'bold ' : ''}${fontSize}px ${fontFamily}`
    const paragraphs = text.split(/\r?\n/)
    const lines = []
    for (const para of paragraphs) {
      const words = para.split(' ')
      let current = ''
      for (const word of words) {
        const test = current ? `${current} ${word}` : word
        if (mCtx.measureText(test).width > maxTextW && current) {
          lines.push(current)
          current = word
        } else {
          current = test
        }
      }
      lines.push(current)
    }
    return lines
  }

  // Pre-wrap every row & calculate exact row height
  const preparedRows = cleanRows.map((row, rIdx) => {
    const isHeader = rIdx === 0
    const wrappedCells = row.map((val, cIdx) => wrapCellText(val, Math.max(20, colWidths[cIdx] - cellPadX * 2), isHeader))
    const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length))
    const rowH = Math.max(22, maxLines * lineH + cellPadY * 2)
    return { wrappedCells, rowH, isHeader }
  })

  const doc = await PDFDocument.create()
  let rowIdx = 0
  let pageNum = 0
  const headerRow = preparedRows[0]

  while (rowIdx < preparedRows.length || pageNum === 0) {
    pageNum++
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(pageW * scale)
    canvas.height = Math.round(pageH * scale)
    const ctx = canvas.getContext('2d')
    ctx.scale(scale, scale)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, pageW, pageH)

    let y = margin
    if (pageNum === 1 && title) {
      ctx.fillStyle = '#0B1020'
      ctx.font = `bold 14px ${fontFamily}`
      ctx.fillText(title, margin, y + 12)
      y += 24
    }

    const drawTableRow = (rowObj, isAlt) => {
      const { wrappedCells, rowH, isHeader } = rowObj
      ctx.fillStyle = isHeader ? '#0B1020' : isAlt ? '#F8FAFC' : '#FFFFFF'
      ctx.fillRect(margin, y, usableW, rowH)

      ctx.strokeStyle = '#CBD5E1'
      ctx.lineWidth = 0.75
      ctx.strokeRect(margin, y, usableW, rowH)

      ctx.font = `${isHeader ? 'bold ' : ''}${fontSize}px ${fontFamily}`
      let x = margin
      for (let c = 0; c < numCols; c++) {
        const cw = colWidths[c]
        if (c > 0) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x, y + rowH)
          ctx.stroke()
        }
        const lines = wrappedCells[c] || ['']
        ctx.fillStyle = isHeader ? '#FFFFFF' : '#0F172A'
        lines.forEach((line, lIdx) => {
          if (!line) return
          const hasRtl = /[\u0600-\u06FF]/.test(line)
          ctx.direction = hasRtl ? 'rtl' : 'ltr'
          ctx.textAlign = hasRtl ? 'right' : 'left'
          const tx = hasRtl ? x + cw - cellPadX : x + cellPadX
          const ty = y + cellPadY + fontSize + lIdx * lineH - 1
          ctx.fillText(line, tx, ty)
        })
        x += cw
      }
      ctx.direction = 'ltr'
      ctx.textAlign = 'left'
      y += rowH
    }

    // Repeat header row on page 2+ for readability
    if (pageNum > 1 && headerRow && y + headerRow.rowH <= pageH - margin) {
      drawTableRow(headerRow, false)
    }

    while (rowIdx < preparedRows.length) {
      const rObj = preparedRows[rowIdx]
      if (y + rObj.rowH > pageH - margin && rowIdx > 0) break
      drawTableRow(rObj, rowIdx % 2 === 1)
      rowIdx++
    }

    const pngDataUrl = canvas.toDataURL('image/png')
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer())
    const img = await doc.embedPng(pngBytes)
    const pdfPage = doc.addPage([pageW, pageH])
    pdfPage.drawImage(img, { x: 0, y: 0, width: pageW, height: pageH })

    if (rowIdx >= preparedRows.length) break
  }

  const outBytes = await doc.save({ useObjectStreams: true })
  return new Blob([outBytes], { type: 'application/pdf' })
}

export async function convertDocx(file, options = {}, onProgress = () => {}) {
  const { outputFormat = 'pdf' } = options // 'pdf' | 'html' | 'md' | 'txt'
  const base = getBaseName(file.name)
  onProgress(35, `Reading ${file.name}...`)
  const buf = await file.arrayBuffer()

  if (outputFormat === 'txt') {
    const { value } = await mammoth.extractRawText({ arrayBuffer: buf })
    const blob = new Blob([value], { type: 'text/plain' })
    onProgress(100, 'Converted DOCX to TXT!')
    return [{ name: `${base}.txt`, blob, size: blob.size, mime: 'text/plain', textPreview: value.slice(0, 4000) }]
  }

  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buf })
  if (outputFormat === 'html') {
    const fullHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(base)}</title><style>body{font-family:system-ui,sans-serif;max-width:820px;margin:40px auto;line-height:1.65;padding:0 24px;color:#0B1020}</style></head><body>${html}</body></html>`
    const blob = new Blob([fullHtml], { type: 'text/html' })
    onProgress(100, 'Converted DOCX to HTML!')
    return [{ name: `${base}.html`, blob, size: blob.size, mime: 'text/html', textPreview: html.slice(0, 4000) }]
  }

  if (outputFormat === 'md') {
    const md = htmlToMarkdownSimple(html)
    const blob = new Blob([md], { type: 'text/markdown' })
    onProgress(100, 'Converted DOCX to Markdown!')
    return [{ name: `${base}.md`, blob, size: blob.size, mime: 'text/markdown', textPreview: md.slice(0, 4000) }]
  }

  // DOCX -> PDF (preserve headings & bullet structure from HTML)
  onProgress(70, 'Generating formatted PDF...')
  const structuredText = htmlToMarkdownSimple(html)
  const blob = await textToPdfBlob(structuredText, base)
  onProgress(100, 'Converted DOCX to PDF!')
  return [{ name: `${base}.pdf`, blob, size: blob.size, mime: 'application/pdf' }]
}

// ─── SPREADSHEET & DATA SUITE ───────────────────────────────────────────────

export async function convertSpreadsheet(file, options = {}, onProgress = () => {}) {
  const { outputFormat = 'xlsx' } = options // 'xlsx' | 'csv' | 'json' | 'html' | 'pdf'
  const base = getBaseName(file.name)
  onProgress(35, `Parsing ${file.name}...`)

  let workbook
  const lowerName = file.name.toLowerCase()
  if (lowerName.endsWith('.json')) {
    const jsonText = await file.text()
    const parsed = JSON.parse(jsonText)
    const rows = Array.isArray(parsed) ? parsed : [parsed]
    const ws = XLSX.utils.json_to_sheet(rows)
    workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, ws, 'Sheet1')
  } else if (lowerName.endsWith('.csv') || lowerName.endsWith('.tsv')) {
    // Decode as UTF-8 text so Urdu/Arabic characters in CSVs are never garbled
    const csvText = await file.text()
    workbook = XLSX.read(csvText, { type: 'string', cellStyles: true })
  } else {
    const buf = await file.arrayBuffer()
    workbook = XLSX.read(buf, { type: 'array', cellStyles: true })
  }

  const firstSheetName = workbook.SheetNames[0]
  const firstSheet = workbook.Sheets[firstSheetName]

  if (outputFormat === 'xlsx') {
    const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    onProgress(100, 'Exported XLSX!')
    return [{ name: `${base}.xlsx`, blob, size: blob.size, mime: blob.type }]
  }

  if (outputFormat === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(firstSheet)
    const blob = new Blob([csv], { type: 'text/csv' })
    onProgress(100, 'Exported CSV!')
    return [{ name: `${base}.csv`, blob, size: blob.size, mime: 'text/csv', textPreview: csv.slice(0, 4000) }]
  }

  if (outputFormat === 'json') {
    const json = XLSX.utils.sheet_to_json(firstSheet, { defval: '' })
    const str = JSON.stringify(json, null, 2)
    const blob = new Blob([str], { type: 'application/json' })
    onProgress(100, 'Exported JSON!')
    return [{ name: `${base}.json`, blob, size: blob.size, mime: 'application/json', textPreview: str.slice(0, 4000) }]
  }

  if (outputFormat === 'html') {
    const html = XLSX.utils.sheet_to_html(firstSheet)
    const blob = new Blob([html], { type: 'text/html' })
    onProgress(100, 'Exported HTML table!')
    return [{ name: `${base}.html`, blob, size: blob.size, mime: 'text/html', textPreview: html.slice(0, 4000) }]
  }

  // PDF table export (merge-aware + cell styles + formatted values)
  onProgress(75, 'Rendering formatted spreadsheet to PDF...')
  const blob = await sheetToPdfBlob(firstSheet, `${base} (${firstSheetName})`)
  onProgress(100, 'Exported PDF!')
  return [{ name: `${base}.pdf`, blob, size: blob.size, mime: 'application/pdf' }]
}

export function convertStructuredData(inputText, inputFormat, outputFormat, tableName = 'nexora_data') {
  let rows = []

  // Parse input
  if (inputFormat === 'json') {
    const parsed = JSON.parse(inputText)
    rows = Array.isArray(parsed) ? parsed : [parsed]
  } else if (inputFormat === 'csv') {
    const wb = XLSX.read(inputText, { type: 'string' })
    rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' })
  } else if (inputFormat === 'xml') {
    const parser = new DOMParser()
    const xmlDoc = parser.parseFromString(inputText, 'text/xml')
    const itemNodes = Array.from(xmlDoc.documentElement?.children || [])
    rows = itemNodes.map((node) => {
      const obj = {}
      Array.from(node.children).forEach((c) => {
        obj[c.tagName] = c.textContent
      })
      return obj
    })
  } else if (inputFormat === 'yaml') {
    // Lightweight YAML list-of-objects parser
    const blocks = inputText.split(/\n-\s+/).map((b, i) => (i === 0 ? b.replace(/^-\s+/, '') : b))
    rows = blocks
      .map((block) => {
        const obj = {}
        block.split('\n').forEach((line) => {
          const idx = line.indexOf(':')
          if (idx > 0) {
            const k = line.slice(0, idx).trim()
            const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '')
            if (k) obj[k] = v
          }
        })
        return obj
      })
      .filter((o) => Object.keys(o).length > 0)
  }

  if (outputFormat === 'json') {
    return JSON.stringify(rows, null, 2)
  }
  if (outputFormat === 'csv') {
    const ws = XLSX.utils.json_to_sheet(rows)
    return XLSX.utils.sheet_to_csv(ws)
  }
  if (outputFormat === 'xml') {
    const items = rows
      .map((row) => {
        const fields = Object.entries(row)
          .map(([k, v]) => `    <${k.replace(/[^a-zA-Z0-9_-]/g, '_')}>${escapeHtml(v)}</${k.replace(/[^a-zA-Z0-9_-]/g, '_')}>`)
          .join('\n')
        return `  <record>\n${fields}\n  </record>`
      })
      .join('\n')
    return `<?xml version="1.0" encoding="UTF-8"?>\n<records>\n${items}\n</records>`
  }
  if (outputFormat === 'yaml') {
    return rows
      .map((row) =>
        Object.entries(row)
          .map(([k, v], idx) => `${idx === 0 ? '- ' : '  '}${k}: ${JSON.stringify(v)}`)
          .join('\n')
      )
      .join('\n')
  }
  if (outputFormat === 'sql') {
    return rows
      .map((row) => {
        const cols = Object.keys(row).map((c) => `\`${c}\``).join(', ')
        const vals = Object.values(row)
          .map((v) => (typeof v === 'number' ? v : `'${String(v).replace(/'/g, "''")}'`))
          .join(', ')
        return `INSERT INTO \`${tableName}\` (${cols}) VALUES (${vals});`
      })
      .join('\n')
  }
  return ''
}

// ─── AUDIO TO WAV (WEB AUDIO API) ───────────────────────────────────────────

function audioBufferToWav(buffer) {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const format = 1 // PCM
  const bitDepth = 16
  const length = buffer.length * numChannels * 2
  const out = new ArrayBuffer(44 + length)
  const view = new DataView(out)

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + length, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, format, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * numChannels * 2, true)
  view.setUint16(32, numChannels * 2, true)
  view.setUint16(34, bitDepth, true)
  writeStr(36, 'data')
  view.setUint32(40, length, true)

  const channels = []
  for (let i = 0; i < numChannels; i++) channels.push(buffer.getChannelData(i))

  let offset = 44
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]))
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true)
      offset += 2
    }
  }
  return new Blob([out], { type: 'audio/wav' })
}

export async function audioToWav(file, onProgress = () => {}) {
  onProgress(30, `Decoding ${file.name}...`)
  const arrayBuf = await file.arrayBuffer()
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  const ctx = new AudioCtx()
  try {
    const audioBuffer = await ctx.decodeAudioData(arrayBuf)
    onProgress(75, 'Encoding PCM WAV...')
    const wavBlob = audioBufferToWav(audioBuffer)
    onProgress(100, 'WAV ready!')
    return [{
      name: `${getBaseName(file.name)}.wav`,
      blob: wavBlob,
      size: wavBlob.size,
      originalSize: file.size,
      mime: 'audio/wav',
    }]
  } finally {
    await ctx.close()
  }
}

// ─── VIDEO FRAME EXTRACTOR ──────────────────────────────────────────────────

export async function extractVideoFrames(file, options = {}, onProgress = () => {}) {
  const { frameCount = 6, format = 'png', quality = 0.92 } = options
  const mime = format === 'jpg' || format === 'jpeg' ? 'image/jpeg' : 'image/png'
  const ext = format === 'jpeg' ? 'jpg' : format
  const base = getBaseName(file.name)
  const url = URL.createObjectURL(file)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.src = url

  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve
      video.onerror = () => reject(new Error('Could not load video file in browser.'))
    })

    const duration = video.duration || 1
    const count = Math.min(30, Math.max(1, Number(frameCount) || 6))
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 1280
    canvas.height = video.videoHeight || 720
    const ctx = canvas.getContext('2d')
    const frames = []

    for (let i = 0; i < count; i++) {
      const targetTime = count === 1 ? duration / 2 : (duration * i) / (count - 1)
      video.currentTime = Math.min(duration - 0.05, Math.max(0, targetTime))
      await new Promise((res) => {
        video.onseeked = res
      })
      onProgress(Math.round(((i + 1) / count) * 95), `Capturing frame ${i + 1} of ${count}...`)
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((res) => canvas.toBlob(res, mime, Number(quality) || 0.92))
      frames.push({
        name: `${base}-frame-${i + 1}.${ext}`,
        blob,
        size: blob.size,
        mime,
        previewUrl: URL.createObjectURL(blob),
      })
    }

    onProgress(100, `Extracted ${frames.length} frames!`)
    return frames
  } finally {
    URL.revokeObjectURL(url)
  }
}

// ─── ARCHIVE TOOLS (ZIP) ────────────────────────────────────────────────────

export async function createZipArchive(files, options = {}, onProgress = () => {}) {
  const { zipName = 'nexora-archive.zip', compressionLevel = 6 } = options
  const zip = new JSZip()
  files.forEach((f, i) => {
    onProgress(Math.round(((i + 1) / files.length) * 60), `Adding ${f.name}...`)
    zip.file(f.name, f)
  })
  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: Number(compressionLevel) || 6 } },
    (meta) => onProgress(60 + Math.round(meta.percent * 0.4), 'Compressing ZIP...')
  )
  onProgress(100, 'ZIP archive ready!')
  return [{
    name: zipName.endsWith('.zip') ? zipName : `${zipName}.zip`,
    blob,
    size: blob.size,
    mime: 'application/zip',
  }]
}

export async function inspectZipArchive(file, onProgress = () => {}) {
  onProgress(40, `Opening ${file.name}...`)
  const zip = await JSZip.loadAsync(file)
  const entries = []
  const fileEntries = Object.values(zip.files).filter((e) => !e.dir)
  for (let i = 0; i < fileEntries.length; i++) {
    const entry = fileEntries[i]
    onProgress(40 + Math.round(((i + 1) / Math.max(1, fileEntries.length)) * 55), `Extracting ${entry.name}...`)
    const blob = await entry.async('blob')
    entries.push({
      name: entry.name.split('/').pop() || entry.name,
      fullPath: entry.name,
      blob,
      size: blob.size,
      mime: blob.type || 'application/octet-stream',
    })
  }
  onProgress(100, `Extracted ${entries.length} file(s)!`)
  return entries
}

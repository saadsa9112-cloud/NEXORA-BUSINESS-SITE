import { useState, useRef, useEffect } from 'react'
import {
  ArrowLeft,
  Upload,
  X,
  ArrowUp,
  ArrowDown,
  Download,
  Archive,
  Play,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  FileText,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  formatBytes,
  getPdfPageCount,
  bundleResultsAsZip,
  mergePdfs,
  splitPdf,
  compressPdf,
  pdfToImages,
  imagesToPdf,
  rotatePdf,
  watermarkPdf,
  addPageNumbersPdf,
  organizePdf,
  pdfToText,
  pdfToWord,
  grayscalePdf,
  convertImages,
  generateFaviconPack,
  rasterizeSvgs,
  fileToBase64DataUri,
  base64ToImageBlob,
  convertDocx,
  textToPdfBlob,
  markdownToHtmlSimple,
  convertSpreadsheet,
  convertStructuredData,
  audioToWav,
  extractVideoFrames,
  createZipArchive,
  inspectZipArchive,
} from '../../utils/fileConverterEngine'

export default function ToolWorkspace({ tool, initialFiles = [], initialOutputFormat = null, onBack }) {
  const fileInputRef = useRef(null)
  const [files, setFiles] = useState([])
  const [pdfPagesMap, setPdfPagesMap] = useState({})
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [statusText, setStatusText] = useState('')
  const [error, setError] = useState('')
  const [results, setResults] = useState([])
  const [copied, setCopied] = useState(false)

  // Tool-specific options
  const [splitMode, setSplitMode] = useState('range')
  const [pageRange, setPageRange] = useState('1-3')
  const [compressLevel, setCompressLevel] = useState('recommended')
  const [imgFormat, setImgFormat] = useState(
    initialOutputFormat && ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'ico'].includes(initialOutputFormat)
      ? initialOutputFormat
      : ['image-converter', 'image-compressor'].includes(tool.id)
      ? 'webp'
      : tool.id === 'image-rotate-flip'
      ? 'jpg'
      : 'png'
  )
  const [imgScale, setImgScale] = useState(2)
  const [imgQuality, setImgQuality] = useState(tool.id === 'image-compressor' ? 75 : 85)
  const [imgScalePercent, setImgScalePercent] = useState(100)
  const [imgFilter, setImgFilter] = useState('none')
  const [imgFlipH, setImgFlipH] = useState(false)
  const [imgFlipV, setImgFlipV] = useState(false)
  const [wordFormat, setWordFormat] = useState('doc')
  const [maxWidth, setMaxWidth] = useState(0)
  const [bgColor, setBgColor] = useState('#FFFFFF')
  const [pdfPageSize, setPdfPageSize] = useState('a4')
  const [pdfOrientation, setPdfOrientation] = useState('auto')
  const [pdfMargin, setPdfMargin] = useState(20)
  const [rotateAngle, setRotateAngle] = useState(90)
  const [watermarkText, setWatermarkText] = useState('NEXORA DIGITAL')
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.25)
  const [watermarkSize, setWatermarkSize] = useState(48)
  const [watermarkAngle, setWatermarkAngle] = useState(45)
  const [watermarkColor, setWatermarkColor] = useState('#0066FF')
  const [pageNumPos, setPageNumPos] = useState('bottom-center')
  const [pageNumStart, setPageNumStart] = useState(1)
  const [organizeAction, setOrganizeAction] = useState('keep')
  const [textFormat, setTextFormat] = useState(
    initialOutputFormat && ['txt', 'md', 'html'].includes(initialOutputFormat) ? initialOutputFormat : 'txt'
  )
  const [docxOutFormat, setDocxOutFormat] = useState(
    initialOutputFormat && ['pdf', 'html', 'md', 'txt'].includes(initialOutputFormat) ? initialOutputFormat : 'pdf'
  )
  const [sheetOutFormat, setSheetOutFormat] = useState(
    initialOutputFormat && ['xlsx', 'csv', 'json', 'html', 'pdf'].includes(initialOutputFormat) ? initialOutputFormat : 'xlsx'
  )
  const [videoFrames, setVideoFrames] = useState(6)
  const [zipName, setZipName] = useState('nexora-archive.zip')

  // Text / Code / Base64 editors
  const [editorInput, setEditorInput] = useState('')
  const [editorOutput, setEditorOutput] = useState('')
  const [dataInFormat, setDataInFormat] = useState('json')
  const [dataOutFormat, setDataOutFormat] = useState('csv')
  const [mdDirection, setMdDirection] = useState('md-to-html')
  const [base64Mode, setBase64Mode] = useState('encode')

  useEffect(() => {
    if (initialFiles.length > 0) {
      addFiles(initialFiles)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addFiles = async (incomingList) => {
    const incoming = Array.from(incomingList || [])
    if (incoming.length === 0) return
    setError('')
    setResults([])

    const nextFiles = tool.multiple ? [...files, ...incoming] : [incoming[0]]
    setFiles(nextFiles)

    // Detect PDF page counts
    for (const f of incoming) {
      if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
        try {
          const count = await getPdfPageCount(f)
          setPdfPagesMap((prev) => ({ ...prev, [f.name + f.size]: count }))
        } catch {
          // ignore encrypted or malformed preview
        }
      }
    }

    // Auto-populate editor for text/data tools if single file uploaded
    if (['text-to-pdf', 'markdown-html', 'data-format-converter'].includes(tool.id) && incoming[0]) {
      const text = await incoming[0].text()
      setEditorInput(text)
    }
  }

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx))
    setResults([])
  }

  const moveFile = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= files.length) return
    const copy = [...files]
    const [moved] = copy.splice(idx, 1)
    copy.splice(target, 0, moved)
    setFiles(copy)
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const triggerDownload = (item) => {
    const url = URL.createObjectURL(item.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = item.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  const handleDownloadAllZip = async () => {
    if (results.length === 0) return
    const zipItem = await bundleResultsAsZip(results, `${tool.id}-bundle.zip`)
    triggerDownload(zipItem)
  }

  const handleProcess = async () => {
    setError('')
    setResults([])
    setEditorOutput('')

    if (tool.minFiles > 0 && files.length < tool.minFiles) {
      setError(`Please add at least ${tool.minFiles} file${tool.minFiles > 1 ? 's' : ''} to continue.`)
      return
    }

    setIsProcessing(true)
    setProgress(5)
    setStatusText('Initializing local engine...')

    const onProg = (pct, msg) => {
      setProgress(pct)
      if (msg) setStatusText(msg)
    }

    try {
      let out = []

      switch (tool.id) {
        case 'merge-pdf':
          out = await mergePdfs(files, onProg)
          break
        case 'split-pdf':
          out = await splitPdf(files[0], { mode: splitMode, rangeStr: pageRange }, onProg)
          break
        case 'compress-pdf':
          for (const f of files) {
            const res = await compressPdf(f, { level: compressLevel }, onProg)
            out.push(...res)
          }
          break
        case 'pdf-to-image':
          out = await pdfToImages(files[0], { format: imgFormat, scale: imgScale, quality: imgQuality / 100 }, onProg)
          break
        case 'image-to-pdf':
          out = await imagesToPdf(files, { pageSize: pdfPageSize, orientation: pdfOrientation, margin: pdfMargin }, onProg)
          break
        case 'rotate-pdf':
          for (const f of files) {
            out.push(...(await rotatePdf(f, { angle: rotateAngle, rangeStr: pageRange || 'all' }, onProg)))
          }
          break
        case 'watermark-pdf':
          for (const f of files) {
            out.push(
              ...(await watermarkPdf(
                f,
                {
                  text: watermarkText || 'CONFIDENTIAL',
                  opacity: watermarkOpacity,
                  fontSize: watermarkSize,
                  angle: watermarkAngle,
                  colorHex: watermarkColor,
                },
                onProg
              ))
            )
          }
          break
        case 'page-numbers-pdf':
          for (const f of files) {
            out.push(...(await addPageNumbersPdf(f, { position: pageNumPos, startFrom: pageNumStart }, onProg)))
          }
          break
        case 'organize-pdf':
          out = await organizePdf(files[0], { action: organizeAction, rangeStr: pageRange }, onProg)
          break
        case 'pdf-to-text':
          for (const f of files) {
            out.push(...(await pdfToText(f, { format: textFormat }, onProg)))
          }
          break
        case 'pdf-to-word':
          for (const f of files) {
            out.push(...(await pdfToWord(f, { format: wordFormat }, onProg)))
          }
          break
        case 'grayscale-pdf':
          for (const f of files) {
            out.push(...(await grayscalePdf(f, {}, onProg)))
          }
          break
        case 'image-converter':
          out = await convertImages(
            files,
            { format: imgFormat, quality: imgQuality / 100, maxWidth, bgColor },
            onProg
          )
          break
        case 'image-compressor':
          out = await convertImages(
            files,
            {
              format: imgFormat,
              quality: imgQuality / 100,
              maxWidth: maxWidth || 1920,
              scalePercent: imgScalePercent,
              bgColor: '#FFFFFF',
              compressMode: true,
            },
            onProg
          )
          break
        case 'image-rotate-flip':
          out = await convertImages(
            files,
            {
              format: imgFormat,
              quality: imgQuality / 100,
              rotate: rotateAngle,
              flipH: imgFlipH,
              flipV: imgFlipV,
              filter: imgFilter,
              bgColor: '#FFFFFF',
            },
            onProg
          )
          break
        case 'favicon-generator':
          out = await generateFaviconPack(files[0], onProg)
          break
        case 'svg-to-image':
          out = await rasterizeSvgs(files, { format: imgFormat, scale: imgScale, quality: imgQuality / 100 }, onProg)
          break
        case 'image-to-base64':
          if (base64Mode === 'encode') {
            if (!files[0]) throw new Error('Please upload an image to encode.')
            onProg(50, 'Encoding image to Base64...')
            const dataUri = await fileToBase64DataUri(files[0])
            setEditorOutput(dataUri)
            onProg(100, 'Base64 string generated!')
          } else {
            if (!editorInput.trim()) throw new Error('Paste a Base64 or Data URI string first.')
            onProg(50, 'Decoding Base64 to image...')
            out = [await base64ToImageBlob(editorInput, 'decoded-image.png')]
            onProg(100, 'Image decoded!')
          }
          break
        case 'docx-converter':
          for (const f of files) {
            out.push(...(await convertDocx(f, { outputFormat: docxOutFormat }, onProg)))
          }
          break
        case 'text-to-pdf': {
          if (files.length > 0) {
            for (const f of files) {
              onProg(50, `Converting ${f.name} to PDF...`)
              const txt = await f.text()
              const blob = await textToPdfBlob(txt, f.name.replace(/\.[^.]+$/, ''), pdfPageSize)
              out.push({ name: `${f.name.replace(/\.[^.]+$/, '')}.pdf`, blob, size: blob.size, mime: 'application/pdf' })
            }
          } else if (editorInput.trim()) {
            onProg(50, 'Generating PDF from text...')
            const blob = await textToPdfBlob(editorInput, 'Nexora Document', pdfPageSize)
            out.push({ name: 'nexora-document.pdf', blob, size: blob.size, mime: 'application/pdf' })
          } else {
            throw new Error('Upload a text/markdown/HTML file or type content in the editor.')
          }
          onProg(100, 'PDF ready!')
          break
        }
        case 'markdown-html': {
          if (!editorInput.trim()) throw new Error('Enter or upload Markdown / HTML content.')
          onProg(60, 'Converting...')
          if (mdDirection === 'md-to-html') {
            const html = markdownToHtmlSimple(editorInput)
            setEditorOutput(html)
            const blob = new Blob([html], { type: 'text/html' })
            out = [{ name: 'converted.html', blob, size: blob.size, mime: 'text/html' }]
          } else {
            const tmp = editorInput
              .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
              .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
              .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
              .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
              .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
              .replace(/<[^>]+>/g, '')
              .trim()
            setEditorOutput(tmp)
            const blob = new Blob([tmp], { type: 'text/markdown' })
            out = [{ name: 'converted.md', blob, size: blob.size, mime: 'text/markdown' }]
          }
          onProg(100, 'Conversion complete!')
          break
        }
        case 'spreadsheet-converter':
          for (const f of files) {
            out.push(...(await convertSpreadsheet(f, { outputFormat: sheetOutFormat }, onProg)))
          }
          break
        case 'data-format-converter': {
          if (!editorInput.trim()) throw new Error('Paste or upload structured data first.')
          onProg(50, `Converting ${dataInFormat.toUpperCase()} → ${dataOutFormat.toUpperCase()}...`)
          const converted = convertStructuredData(editorInput, dataInFormat, dataOutFormat)
          setEditorOutput(converted)
          const blob = new Blob([converted], { type: 'text/plain' })
          out = [{ name: `converted.${dataOutFormat}`, blob, size: blob.size, mime: 'text/plain' }]
          onProg(100, 'Data transformed!')
          break
        }
        case 'audio-to-wav':
          for (const f of files) {
            out.push(...(await audioToWav(f, onProg)))
          }
          break
        case 'video-frame-extractor':
          out = await extractVideoFrames(files[0], { frameCount: videoFrames, format: imgFormat, quality: 0.92 }, onProg)
          break
        case 'files-to-zip':
          out = await createZipArchive(files, { zipName }, onProg)
          break
        case 'extract-zip':
          out = await inspectZipArchive(files[0], onProg)
          break
        default:
          throw new Error('Unknown converter tool.')
      }

      setResults(out)
    } catch (err) {
      setError(err?.message || 'Conversion failed. Please verify the input file format.')
    } finally {
      setIsProcessing(false)
    }
  }

  const isTextOrCodeTool = ['text-to-pdf', 'markdown-html', 'data-format-converter', 'image-to-base64'].includes(tool.id)

  const getDynamicButtonLabel = () => {
    switch (tool.id) {
      case 'spreadsheet-converter':
        return `Convert to ${sheetOutFormat.toUpperCase()}`
      case 'docx-converter':
        return `Convert Word to ${docxOutFormat.toUpperCase()}`
      case 'pdf-to-text':
        return `Extract as ${textFormat.toUpperCase()}`
      case 'pdf-to-word':
        return `Convert PDF to ${wordFormat.toUpperCase()}`
      case 'grayscale-pdf':
        return 'Convert to B&W PDF'
      case 'image-rotate-flip':
        return 'Apply & Export Image'
      case 'favicon-generator':
        return 'Generate Favicon Pack'
      case 'pdf-to-image':
      case 'image-converter':
      case 'image-compressor':
      case 'svg-to-image':
        return `Convert to ${imgFormat.toUpperCase()}`
      case 'image-to-pdf':
      case 'text-to-pdf':
        return 'Create PDF'
      case 'merge-pdf':
        return files.length > 1 ? `Merge ${files.length} PDFs` : 'Merge PDFs'
      case 'split-pdf':
        return 'Split PDF'
      case 'compress-pdf':
        return 'Compress PDF'
      case 'audio-to-wav':
        return 'Convert to WAV'
      case 'files-to-zip':
        return 'Create ZIP Archive'
      case 'extract-zip':
        return 'Extract ZIP Files'
      default:
        return 'Convert Now'
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#131B2E] hover:bg-slate-200 dark:hover:bg-white/10 text-xs font-bold text-[#0B1020] dark:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>All Tools</span>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-[#0B1020] dark:text-white">{tool.name}</h2>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: tool.accent }}
              >
                {tool.outputFormats.join(' / ')}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-slate-400">{tool.shortDesc}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
          <Sparkles size={13} />
          <span>100% Private Browser Processing</span>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Dropzone, File Queue & Text/Code Editor */}
        <div className="lg:col-span-2 space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              addFiles(e.dataTransfer.files)
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-3xl p-8 sm:p-10 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-[#0066FF] bg-blue-500/10 scale-[1.01]'
                : 'border-[#CBD5E1] dark:border-white/15 bg-white dark:bg-[#0B1020] hover:border-[#0066FF]/60 hover:bg-blue-50/30 dark:hover:bg-white/[0.02]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={tool.accept}
              multiple={tool.multiple}
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
              className="hidden"
            />
            <div
              className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg"
              style={{ backgroundColor: tool.accent }}
            >
              <Upload size={24} />
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#0B1020] dark:text-white">
              Drop {tool.inputFormats.join(', ')} file{tool.multiple ? 's' : ''} here or click to browse
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
              {tool.multiple ? 'Supports batch multi-file processing & reordering' : 'Single file processing'} • Zero server upload
            </p>
          </div>

          {/* File Queue */}
          {files.length > 0 && (
            <div className="bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  Queued Files ({files.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFiles([])
                    setResults([])
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 size={13} />
                  Clear All
                </button>
              </div>

              <div className="divide-y divide-[#E5EAF1] dark:divide-white/10 max-h-72 overflow-y-auto">
                {files.map((f, idx) => {
                  const pages = pdfPagesMap[f.name + f.size]
                  return (
                    <div key={`${f.name}-${idx}`} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#131B2E] flex items-center justify-center text-[#0066FF] dark:text-[#38BDF8] shrink-0">
                          <FileText size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#0B1020] dark:text-white truncate">{f.name}</p>
                          <p className="text-[11px] text-gray-500 dark:text-slate-400">
                            {formatBytes(f.size)}
                            {pages ? ` • ${pages} page${pages > 1 ? 's' : ''}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {tool.multiple && files.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() => moveFile(idx, -1)}
                              disabled={idx === 0}
                              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveFile(idx, 1)}
                              disabled={idx === files.length - 1}
                              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown size={13} />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          title="Remove"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Text / Code / Base64 Editor */}
          {isTextOrCodeTool && (
            <div className="bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {tool.id === 'image-to-base64' ? 'Base64 / Data URI Studio' : 'Direct Text / Code Input'}
                </span>
                {editorInput && (
                  <button
                    type="button"
                    onClick={() => setEditorInput('')}
                    className="text-xs text-gray-400 hover:text-rose-500 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                rows={7}
                value={editorInput}
                onChange={(e) => setEditorInput(e.target.value)}
                placeholder={
                  tool.id === 'data-format-converter'
                    ? '[{"name": "Nexora", "tier": "Enterprise", "speed": 100}]'
                    : tool.id === 'image-to-base64'
                    ? 'Paste Base64 or data:image/png;base64,... string here to decode'
                    : 'Paste or type your Text / Markdown / HTML content here...'
                }
                className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs font-mono text-[#0B1020] dark:text-slate-200 focus:outline-none focus:border-[#0066FF]"
              />

              {editorOutput && (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Converted Output</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(editorOutput)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-xs font-semibold cursor-pointer"
                    >
                      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                      <span>{copied ? 'Copied' : 'Copy Output'}</span>
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={7}
                    value={editorOutput}
                    className="w-full p-3.5 rounded-xl bg-slate-900 text-emerald-300 border border-white/10 text-xs font-mono focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-medium">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Results & Download Panel */}
          {results.length > 0 && (
            <div className="bg-white dark:bg-[#0B1020] border border-emerald-500/30 rounded-3xl p-5 space-y-4 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={20} />
                  <h3 className="text-base font-black">Conversion Complete ({results.length} file{results.length > 1 ? 's' : ''})</h3>
                </div>
                {results.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDownloadAllZip}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-bold shadow-md cursor-pointer"
                  >
                    <Archive size={14} />
                    <span>Download All (.ZIP)</span>
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {results.map((item, idx) => {
                  const savedPct =
                    item.originalSize && item.size < item.originalSize
                      ? Math.round(((item.originalSize - item.size) / item.originalSize) * 100)
                      : null
                  return (
                    <div
                      key={`${item.name}-${idx}`}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        {item.previewUrl ? (
                          <img
                            src={item.previewUrl}
                            alt={item.name}
                            className="w-12 h-12 rounded-xl object-cover border border-black/10 shrink-0 bg-white"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-[#0066FF] dark:text-[#38BDF8] shrink-0">
                            <FileText size={20} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#0B1020] dark:text-white truncate">{item.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[11px] font-mono text-gray-500 dark:text-slate-400">
                              {formatBytes(item.size)}
                            </span>
                            {savedPct !== null && savedPct > 0 && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                                -{savedPct}% smaller
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {item.textPreview && (
                        <pre className="text-[10px] font-mono bg-white dark:bg-[#0B1020] p-2 rounded-lg border border-[#E5EAF1] dark:border-white/10 max-h-24 overflow-auto text-gray-600 dark:text-slate-300 whitespace-pre-wrap">
                          {item.textPreview}
                        </pre>
                      )}

                      <button
                        type="button"
                        onClick={() => triggerDownload(item)}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Download size={13} />
                        <span>Download</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Step 2 & 3 Settings & Convert Action */}
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 rounded-3xl p-5 sm:p-6 space-y-5 sticky top-24 shadow-xs">
            <div className="flex items-center gap-2.5 border-b border-[#E5EAF1] dark:border-white/10 pb-3">
              <span className="w-6 h-6 rounded-full bg-[#0066FF] text-white text-xs font-black flex items-center justify-center shrink-0">
                2
              </span>
              <h3 className="text-sm font-black uppercase tracking-wider text-[#0B1020] dark:text-white">
                Choose Output &amp; Convert
              </h3>
            </div>

            {/* Dynamic Options per Tool */}
            {tool.id === 'split-pdf' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300">Split Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'range', label: 'Page Range' },
                    { id: 'every-page', label: 'Every Page (ZIP)' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSplitMode(m.id)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                        splitMode === m.id
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10 text-gray-600 dark:text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {splitMode === 'range' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Pages (e.g. 1-3, 5, 7-9)</label>
                    <input
                      type="text"
                      value={pageRange}
                      onChange={(e) => setPageRange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            {tool.id === 'compress-pdf' && (
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300">Compression Level</label>
                {[
                  { id: 'lossless', label: 'Lossless Stream Optimization', desc: 'Keeps vector text crisp' },
                  { id: 'recommended', label: 'Recommended (Balanced)', desc: 'Great size reduction + clarity' },
                  { id: 'extreme', label: 'Extreme Compression', desc: 'Smallest size for sharing' },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setCompressLevel(lvl.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      compressLevel === lvl.id
                        ? 'border-[#0066FF] bg-blue-500/10'
                        : 'border-[#E5EAF1] dark:border-white/10 bg-slate-50 dark:bg-[#131B2E]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#0B1020] dark:text-white">{lvl.label}</p>
                    <p className="text-[11px] text-gray-500 dark:text-slate-400">{lvl.desc}</p>
                  </button>
                ))}
              </div>
            )}

            {['pdf-to-image', 'image-converter', 'image-compressor', 'image-rotate-flip', 'svg-to-image', 'video-frame-extractor'].includes(tool.id) && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Output Format</label>
                  <div className="flex flex-wrap gap-2">
                    {(tool.id === 'image-converter'
                      ? ['webp', 'jpg', 'png', 'bmp', 'ico']
                      : tool.id === 'image-compressor'
                      ? ['webp', 'jpg', 'png']
                      : tool.id === 'video-frame-extractor'
                      ? ['png', 'jpg']
                      : ['jpg', 'png', 'webp']
                    ).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setImgFormat(fmt)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                          imgFormat === fmt
                            ? 'bg-[#0066FF] text-white border-[#0066FF]'
                            : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10 text-gray-600 dark:text-slate-300'
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                  {['image-compressor', 'image-converter'].includes(tool.id) && imgFormat === 'png' && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1.5">
                      Tip: PNG is lossless &amp; larger. Pick <strong>WebP</strong> or <strong>JPG</strong> for smaller file size.
                    </p>
                  )}
                </div>

                {tool.id === 'image-compressor' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">
                      Resize Dimensions
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[100, 75, 50, 25].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setImgScalePercent(pct)}
                          className={`py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                            imgScalePercent === pct
                              ? 'bg-[#0066FF] text-white border-[#0066FF]'
                              : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tool.id === 'image-rotate-flip' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Rotate</label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[0, 90, 180, 270].map((deg) => (
                          <button
                            key={deg}
                            type="button"
                            onClick={() => setRotateAngle(deg)}
                            className={`py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                              rotateAngle === deg
                                ? 'bg-[#0066FF] text-white border-[#0066FF]'
                                : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                            }`}
                          >
                            {deg}°
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setImgFlipH(!imgFlipH)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          imgFlipH
                            ? 'bg-[#0066FF] text-white border-[#0066FF]'
                            : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                        }`}
                      >
                        Flip Horizontal
                      </button>
                      <button
                        type="button"
                        onClick={() => setImgFlipV(!imgFlipV)}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          imgFlipV
                            ? 'bg-[#0066FF] text-white border-[#0066FF]'
                            : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                        }`}
                      >
                        Flip Vertical
                      </button>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Color Filter</label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {['none', 'grayscale', 'sepia', 'contrast'].map((flt) => (
                          <button
                            key={flt}
                            type="button"
                            onClick={() => setImgFilter(flt)}
                            className={`py-1.5 rounded-xl text-[11px] font-bold capitalize border cursor-pointer ${
                              imgFilter === flt
                                ? 'bg-[#0066FF] text-white border-[#0066FF]'
                                : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                            }`}
                          >
                            {flt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {['pdf-to-image', 'svg-to-image'].includes(tool.id) && (
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Resolution Scale</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[1, 2, 3].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setImgScale(s)}
                          className={`py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                            imgScale === s
                              ? 'bg-[#0066FF] text-white border-[#0066FF]'
                              : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                          }`}
                        >
                          {s}x {s === 2 ? 'HD' : s === 3 ? 'Ultra' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tool.id === 'video-frame-extractor' && (
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
                      Frames to Extract: {videoFrames}
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="24"
                      value={videoFrames}
                      onChange={(e) => setVideoFrames(Number(e.target.value))}
                      className="w-full accent-[#0066FF]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
                    Quality: {imgQuality}%
                  </label>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={imgQuality}
                    onChange={(e) => setImgQuality(Number(e.target.value))}
                    className="w-full accent-[#0066FF]"
                  />
                </div>

                {['image-converter', 'image-compressor'].includes(tool.id) && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
                        Max Width (px)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={maxWidth}
                        onChange={(e) => setMaxWidth(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
                        JPG/BMP Fill
                      </label>
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="w-full h-8 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {['image-to-pdf', 'text-to-pdf'].includes(tool.id) && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Page Size</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(tool.id === 'image-to-pdf' ? ['a4', 'letter', 'fit'] : ['a4', 'letter']).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPdfPageSize(sz)}
                        className={`py-1.5 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                          pdfPageSize === sz
                            ? 'bg-[#0066FF] text-white border-[#0066FF]'
                            : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
                {tool.id === 'image-to-pdf' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Orientation</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['auto', 'portrait', 'landscape'].map((ori) => (
                          <button
                            key={ori}
                            type="button"
                            onClick={() => setPdfOrientation(ori)}
                            className={`py-1.5 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                              pdfOrientation === ori
                                ? 'bg-[#0066FF] text-white border-[#0066FF]'
                                : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                            }`}
                          >
                            {ori}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
                        Margin: {pdfMargin}pt
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="60"
                        step="10"
                        value={pdfMargin}
                        onChange={(e) => setPdfMargin(Number(e.target.value))}
                        className="w-full accent-[#0066FF]"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {tool.id === 'rotate-pdf' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300">Rotation Angle</label>
                <div className="grid grid-cols-3 gap-2">
                  {[90, 180, 270].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setRotateAngle(deg)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        rotateAngle === deg
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Pages (or "all")</label>
                  <input
                    type="text"
                    value={pageRange}
                    onChange={(e) => setPageRange(e.target.value)}
                    placeholder="all"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            {tool.id === 'watermark-pdf' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">Watermark Text</label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">
                      Opacity ({Math.round(watermarkOpacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min="0.05"
                      max="0.9"
                      step="0.05"
                      value={watermarkOpacity}
                      onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                      className="w-full accent-[#0066FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">Color</label>
                    <input
                      type="color"
                      value={watermarkColor}
                      onChange={(e) => setWatermarkColor(e.target.value)}
                      className="w-full h-8 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">Font Size</label>
                    <input
                      type="number"
                      min="14"
                      max="120"
                      value={watermarkSize}
                      onChange={(e) => setWatermarkSize(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">Angle (°)</label>
                    <input
                      type="number"
                      min="-90"
                      max="90"
                      value={watermarkAngle}
                      onChange={(e) => setWatermarkAngle(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {tool.id === 'page-numbers-pdf' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300">Position</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'bottom-center', label: 'Bottom Center' },
                    { id: 'bottom-right', label: 'Bottom Right' },
                    { id: 'top-center', label: 'Top Center' },
                    { id: 'top-right', label: 'Top Right' },
                  ].map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setPageNumPos(pos.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        pageNumPos === pos.id
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">Start Number</label>
                  <input
                    type="number"
                    min="1"
                    value={pageNumStart}
                    onChange={(e) => setPageNumStart(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs"
                  />
                </div>
              </div>
            )}

            {tool.id === 'organize-pdf' && (
              <div className="space-y-3">
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300">Action</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'keep', label: 'Keep Only' },
                    { id: 'delete', label: 'Delete' },
                    { id: 'reverse', label: 'Reverse All' },
                  ].map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => setOrganizeAction(act.id)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        organizeAction === act.id
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
                {organizeAction !== 'reverse' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Pages (e.g. 1-2, 4)</label>
                    <input
                      type="text"
                      value={pageRange}
                      onChange={(e) => setPageRange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            {tool.id === 'pdf-to-text' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Export Format</label>
                <div className="grid grid-cols-3 gap-2">
                  {['txt', 'md', 'html'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setTextFormat(fmt)}
                      className={`py-2 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                        textFormat === fmt
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tool.id === 'pdf-to-word' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Word Format</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'doc', label: 'Word (.doc)' },
                    { id: 'rtf', label: 'Rich Text (.rtf)' },
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setWordFormat(fmt.id)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        wordFormat === fmt.id
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tool.id === 'docx-converter' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Target Format</label>
                <div className="grid grid-cols-2 gap-2">
                  {['pdf', 'html', 'md', 'txt'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setDocxOutFormat(fmt)}
                      className={`py-2 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                        docxOutFormat === fmt
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tool.id === 'spreadsheet-converter' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Target Format</label>
                <div className="flex flex-wrap gap-2">
                  {['xlsx', 'csv', 'json', 'html', 'pdf'].map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setSheetOutFormat(fmt)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                        sheetOutFormat === fmt
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tool.id === 'data-format-converter' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">From</label>
                  <select
                    value={dataInFormat}
                    onChange={(e) => setDataInFormat(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs font-bold uppercase"
                  >
                    {['json', 'csv', 'xml', 'yaml'].map((f) => (
                      <option key={f} value={f}>
                        {f.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">To</label>
                  <select
                    value={dataOutFormat}
                    onChange={(e) => setDataOutFormat(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs font-bold uppercase"
                  >
                    {['json', 'csv', 'xml', 'yaml', 'sql'].map((f) => (
                      <option key={f} value={f}>
                        {f.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {tool.id === 'markdown-html' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Direction</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'md-to-html', label: 'MD → HTML' },
                    { id: 'html-to-md', label: 'HTML → MD' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setMdDirection(d.id)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        mdDirection === d.id
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tool.id === 'image-to-base64' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'encode', label: 'Image → Base64' },
                    { id: 'decode', label: 'Base64 → PNG' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setBase64Mode(m.id)}
                      className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        base64Mode === m.id
                          ? 'bg-[#0066FF] text-white border-[#0066FF]'
                          : 'bg-slate-50 dark:bg-[#131B2E] border-[#E5EAF1] dark:border-white/10'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tool.id === 'files-to-zip' && (
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1">Archive Filename</label>
                <input
                  type="text"
                  value={zipName}
                  onChange={(e) => setZipName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 text-xs"
                />
              </div>
            )}

            {/* Progress Bar */}
            {isProcessing && (
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#0066FF] dark:text-[#38BDF8]">
                  <span className="truncate">{statusText}</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-[#131B2E] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0066FF] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Primary Action Button */}
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleProcess}
              className="w-full py-3.5 px-5 rounded-2xl text-white font-black text-sm shadow-lg transition-all flex items-center justify-center gap-2 hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              style={{ backgroundColor: tool.accent }}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  <span>{getDynamicButtonLabel()}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

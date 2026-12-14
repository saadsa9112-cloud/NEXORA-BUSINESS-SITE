import { useState, useMemo, useRef, useEffect } from 'react'
import {
  Search,
  Upload,
  ShieldCheck,
  Layers,
  Scissors,
  Minimize2,
  Image,
  FileImage,
  RotateCw,
  Stamp,
  Hash,
  LayoutGrid,
  FileText,
  RefreshCw,
  Sliders,
  PenTool,
  Code2,
  FileType,
  FileCode,
  ArrowLeftRight,
  Table,
  Braces,
  Music,
  Film,
  Archive,
  FolderOpen,
  ArrowRight,
  X,
  FileSpreadsheet,
  Contrast,
  Globe,
} from 'lucide-react'
import {
  CONVERTER_CATEGORIES,
  CONVERTER_TOOLS,
} from '../data/fileConverterTools'
import { formatBytes } from '../utils/fileConverterEngine'
import ToolWorkspace from '../components/FileConverter/ToolWorkspace'

const ICON_MAP = {
  Layers,
  Scissors,
  Minimize2,
  Image,
  FileImage,
  RotateCw,
  Stamp,
  Hash,
  LayoutGrid,
  FileText,
  RefreshCw,
  Sliders,
  PenTool,
  Code2,
  FileType,
  FileCode,
  ArrowLeftRight,
  Table,
  Braces,
  Music,
  Film,
  Archive,
  FolderOpen,
  Contrast,
  Globe,
}

/**
 * Returns direct, human-friendly conversion actions for any dropped file,
 * pre-selecting both the right tool AND the target output format.
 */
function getDirectActionsForFile(files) {
  if (!files || files.length === 0) return []
  const first = files[0]
  const name = first.name.toLowerCase()
  const type = (first.type || '').toLowerCase()
  const byId = (id) => CONVERTER_TOOLS.find((t) => t.id === id)

  if (/\.(xlsx|xls|csv|tsv)$/.test(name)) {
    const sheetTool = byId('spreadsheet-converter')
    return [
      { label: 'Convert to PDF', sub: 'Export as clean PDF', tool: sheetTool, presetFormat: 'pdf', color: '#E11D48' },
      { label: 'Convert to CSV', sub: 'Comma-separated', tool: sheetTool, presetFormat: 'csv', color: '#059669' },
      { label: 'Convert to JSON', sub: 'Structured JSON data', tool: sheetTool, presetFormat: 'json', color: '#7C3AED' },
      { label: 'Convert to HTML Table', sub: 'Web-ready table', tool: sheetTool, presetFormat: 'html', color: '#0066FF' },
      { label: 'Convert to Excel (.xlsx)', sub: 'Standard workbook', tool: sheetTool, presetFormat: 'xlsx', color: '#10B981' },
      { label: 'Zip File', sub: 'Compress to .zip', tool: byId('files-to-zip'), presetFormat: null, color: '#475569' },
    ]
  }

  if (name.endsWith('.pdf') || type === 'application/pdf') {
    return [
      { label: 'Convert to Word (.doc)', sub: 'Editable Word document', tool: byId('pdf-to-word'), presetFormat: null, color: '#2563EB' },
      { label: 'Compress PDF', sub: 'Reduce file size', tool: byId('compress-pdf'), presetFormat: null, color: '#10B981' },
      { label: 'Convert to JPG / PNG', sub: 'PDF pages to images', tool: byId('pdf-to-image'), presetFormat: 'jpg', color: '#F59E0B' },
      { label: 'Split / Extract Pages', sub: 'Pick specific pages', tool: byId('split-pdf'), presetFormat: null, color: '#F43F5E' },
      { label: 'Merge with Another PDF', sub: 'Combine PDFs', tool: byId('merge-pdf'), presetFormat: null, color: '#E11D48' },
      { label: 'Grayscale / Extract Text', sub: 'B&W PDF or TXT', tool: byId('grayscale-pdf'), presetFormat: null, color: '#475569' },
    ]
  }

  if (name.endsWith('.svg') || type === 'image/svg+xml') {
    const svgTool = byId('svg-to-image')
    return [
      { label: 'Convert to PNG (HD)', sub: 'Transparent background', tool: svgTool, presetFormat: 'png', color: '#0066FF' },
      { label: 'Convert to JPG', sub: 'Standard photo format', tool: svgTool, presetFormat: 'jpg', color: '#F59E0B' },
      { label: 'Convert to WebP', sub: 'Lightweight web image', tool: svgTool, presetFormat: 'webp', color: '#10B981' },
      { label: 'Get Base64 Code', sub: 'Data URI string', tool: byId('image-to-base64'), presetFormat: null, color: '#8B5CF6' },
    ]
  }

  if (type.startsWith('image/') || /\.(png|jpe?g|webp|bmp|gif|ico)$/.test(name)) {
    const imgTool = byId('image-converter')
    return [
      { label: 'Convert to PDF', sub: 'Turn image(s) into PDF', tool: byId('image-to-pdf'), presetFormat: null, color: '#E11D48' },
      { label: 'Convert to JPG', sub: 'Universal photo format', tool: imgTool, presetFormat: 'jpg', color: '#F59E0B' },
      { label: 'Convert to PNG', sub: 'Lossless image', tool: imgTool, presetFormat: 'png', color: '#0066FF' },
      { label: 'Convert to WebP', sub: 'Smallest web size', tool: imgTool, presetFormat: 'webp', color: '#10B981' },
      { label: 'Compress & Resize', sub: 'Reduce image KB/MB', tool: byId('image-compressor'), presetFormat: 'webp', color: '#0EA5E9' },
      { label: 'Rotate / Flip / Filter', sub: 'Edit image & B&W', tool: byId('image-rotate-flip'), presetFormat: 'jpg', color: '#EC4899' },
      { label: 'Favicon Pack (ZIP)', sub: 'ICO + 16/32/180/512px', tool: byId('favicon-generator'), presetFormat: null, color: '#6366F1' },
    ]
  }

  if (name.endsWith('.docx')) {
    const docxTool = byId('docx-converter')
    return [
      { label: 'Convert to PDF', sub: 'Export Word as PDF', tool: docxTool, presetFormat: 'pdf', color: '#E11D48' },
      { label: 'Convert to HTML', sub: 'Clean web markup', tool: docxTool, presetFormat: 'html', color: '#0066FF' },
      { label: 'Convert to Markdown', sub: '.md document', tool: docxTool, presetFormat: 'md', color: '#6366F1' },
      { label: 'Extract Plain Text', sub: '.txt file', tool: docxTool, presetFormat: 'txt', color: '#10B981' },
    ]
  }

  if (/\.(json|xml|ya?ml)$/.test(name)) {
    const dataTool = byId('data-format-converter')
    const sheetTool = byId('spreadsheet-converter')
    return [
      { label: 'Convert to Excel (.xlsx)', sub: 'Open in Excel', tool: sheetTool, presetFormat: 'xlsx', color: '#059669' },
      { label: 'Convert to CSV', sub: 'Spreadsheet table', tool: sheetTool, presetFormat: 'csv', color: '#10B981' },
      { label: 'Convert to PDF', sub: 'Printable table PDF', tool: sheetTool, presetFormat: 'pdf', color: '#E11D48' },
      { label: 'JSON / XML / YAML / SQL', sub: 'Transform data format', tool: dataTool, presetFormat: 'csv', color: '#7C3AED' },
    ]
  }

  if (/\.(md|markdown|html?|txt)$/.test(name)) {
    return [
      { label: 'Convert to PDF', sub: 'Formatted PDF document', tool: byId('text-to-pdf'), presetFormat: null, color: '#E11D48' },
      { label: 'Markdown ↔ HTML', sub: 'Switch MD / HTML', tool: byId('markdown-html'), presetFormat: null, color: '#6366F1' },
      { label: 'Zip File', sub: 'Compress to .zip', tool: byId('files-to-zip'), presetFormat: null, color: '#475569' },
    ]
  }

  if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac|aac)$/.test(name)) {
    return [
      { label: 'Convert to WAV', sub: 'Lossless PCM audio', tool: byId('audio-to-wav'), presetFormat: null, color: '#DB2777' },
      { label: 'Zip File', sub: 'Compress to .zip', tool: byId('files-to-zip'), presetFormat: null, color: '#475569' },
    ]
  }

  if (type.startsWith('video/') || /\.(mp4|webm|mov)$/.test(name)) {
    return [
      { label: 'Extract Video Frames', sub: 'Save PNG/JPG snapshots', tool: byId('video-frame-extractor'), presetFormat: 'png', color: '#EA580C' },
      { label: 'Zip File', sub: 'Compress to .zip', tool: byId('files-to-zip'), presetFormat: null, color: '#475569' },
    ]
  }

  if (name.endsWith('.zip')) {
    return [
      { label: 'Unzip / Extract Files', sub: 'View & download contents', tool: byId('extract-zip'), presetFormat: null, color: '#0F766E' },
    ]
  }

  return [
    { label: 'Create ZIP Archive', sub: 'Compress into .zip', tool: byId('files-to-zip'), presetFormat: null, color: '#475569' },
  ]
}

export default function FileConverterPage({ onOpenContact }) {
  const [activeCategory, setActiveCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTool, setSelectedTool] = useState(null)
  const [presetFormat, setPresetFormat] = useState(null)
  const [stagedFiles, setStagedFiles] = useState([])
  const [isSmartDragging, setIsSmartDragging] = useState(false)
  const smartInputRef = useRef(null)

  useEffect(() => {
    const prevTitle = document.title
    document.title = 'NexoraConvert Pro | Universal PDF & All-Format File Converter — Nexora Digital'
    return () => {
      document.title = prevTitle
    }
  }, [])

  const filteredTools = useMemo(() => {
    return CONVERTER_TOOLS.filter((tool) => {
      const catMatch = activeCategory === 'all' || tool.category === activeCategory
      const q = searchQuery.toLowerCase().trim()
      const searchMatch =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.shortDesc.toLowerCase().includes(q) ||
        tool.inputFormats.some((f) => f.toLowerCase().includes(q)) ||
        tool.outputFormats.some((f) => f.toLowerCase().includes(q))
      return catMatch && searchMatch
    })
  }, [activeCategory, searchQuery])

  const directActions = useMemo(() => getDirectActionsForFile(stagedFiles), [stagedFiles])

  const handleSmartFiles = (fileList) => {
    const arr = Array.from(fileList || [])
    if (arr.length === 0) return
    setStagedFiles(arr)
  }

  const openAction = (action) => {
    if (!action.tool) return
    setPresetFormat(action.presetFormat || null)
    setSelectedTool(action.tool)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="pt-24 pb-20 space-y-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      {/* ─── CLEAN HERO HEADER ───────────────────────────────────────────── */}
      {!selectedTool && (
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
            <ShieldCheck size={14} />
            100% Free &amp; Private &mdash; Files Stay in Your Browser
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-[#0B1020] dark:text-white tracking-tight">
            Universal <span className="text-[#0066FF] dark:text-[#38BDF8]">File &amp; PDF</span> Converter
          </h1>

          <p className="text-sm sm:text-base text-[#4B5563] dark:text-slate-300">
            Drop any file below (Excel, PDF, Word, Image, CSV, Audio, Video, ZIP) and pick what you want to convert it into.
          </p>
        </div>
      )}

      {/* ─── ACTIVE TOOL WORKSPACE OR CLEAN UPLOAD + GRID ────────────────── */}
      {selectedTool ? (
        <ToolWorkspace
          tool={selectedTool}
          initialFiles={stagedFiles}
          initialOutputFormat={presetFormat}
          onBack={() => {
            setSelectedTool(null)
            setPresetFormat(null)
            setStagedFiles([])
          }}
        />
      ) : (
        <>
          {/* Step 1 -> Step 2 Smart Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsSmartDragging(true)
            }}
            onDragLeave={() => setIsSmartDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsSmartDragging(false)
              handleSmartFiles(e.dataTransfer.files)
            }}
            className={`rounded-3xl border-2 border-dashed p-6 sm:p-10 transition-all ${
              isSmartDragging
                ? 'border-[#0066FF] bg-blue-500/10 scale-[1.01]'
                : 'border-[#CBD5E1] dark:border-white/15 bg-white dark:bg-[#0B1020] shadow-sm'
            }`}
          >
            <input
              ref={smartInputRef}
              type="file"
              multiple
              onChange={(e) => {
                handleSmartFiles(e.target.files)
                e.target.value = ''
              }}
              className="hidden"
            />

            {stagedFiles.length === 0 ? (
              <div
                onClick={() => smartInputRef.current?.click()}
                className="flex flex-col items-center text-center gap-4 cursor-pointer py-2"
              >
                <div className="w-16 h-16 rounded-2xl bg-[#0066FF] text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
                  <Upload size={28} />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg sm:text-xl font-black text-[#0B1020] dark:text-white">
                    Drop any file here to convert
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
                    Excel (.xlsx, .csv), PDF, Word (.docx), Images (.png, .jpg, .webp, .svg), JSON, MP3, MP4, or ZIP
                  </p>
                </div>
                <button
                  type="button"
                  className="px-6 py-3 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-bold shadow-md cursor-pointer"
                >
                  Choose File from Device
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Uploaded File Summary */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5EAF1] dark:border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-[#0066FF] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
                      <FileSpreadsheet size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-black text-[#0B1020] dark:text-white">
                        {stagedFiles.length === 1
                          ? stagedFiles[0].name
                          : `${stagedFiles.length} files selected (${stagedFiles[0].name}...)`}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400">
                        {formatBytes(stagedFiles.reduce((s, f) => s + f.size, 0))} &bull; Ready to convert
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStagedFiles([])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-xs font-bold text-gray-600 dark:text-slate-300 hover:text-rose-500 cursor-pointer"
                  >
                    <X size={14} />
                    Change File
                  </button>
                </div>

                {/* Clear Step 2 Output Buttons */}
                <div className="space-y-3">
                  <p className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    What do you want to convert this file into?
                  </p>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {directActions.map((action, idx) => (
                      <button
                        key={`${action.label}-${idx}`}
                        type="button"
                        onClick={() => openAction(action)}
                        className="group flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-[#131B2E] border border-[#E5EAF1] dark:border-white/10 hover:border-[#0066FF] hover:shadow-md transition-all text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: action.color }}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-black text-[#0B1020] dark:text-white group-hover:text-[#0066FF] dark:group-hover:text-[#38BDF8] truncate">
                              {action.label}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">
                              {action.sub}
                            </p>
                          </div>
                        </div>
                        <ArrowRight size={16} className="text-gray-400 group-hover:text-[#0066FF] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Or Pick a Specific Tool */}
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {CONVERTER_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0066FF] text-white shadow-sm'
                          : 'bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 text-gray-600 dark:text-slate-300 hover:text-[#0B1020] dark:hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  )
                })}
              </div>

              <div className="relative w-full md:w-64 shrink-0">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tool or format..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 text-xs text-[#0B1020] dark:text-white focus:outline-none focus:border-[#0066FF]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredTools.map((tool) => {
                const Icon = ICON_MAP[tool.icon] || FileText
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setStagedFiles([])
                      setPresetFormat(null)
                      setSelectedTool(tool)
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    className="group text-left bg-white dark:bg-[#0B1020] border border-[#E5EAF1] dark:border-white/10 hover:border-[#0066FF]/50 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                  >
                    <div className="space-y-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform"
                        style={{ backgroundColor: tool.accent }}
                      >
                        <Icon size={19} />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-[#0B1020] dark:text-white group-hover:text-[#0066FF] dark:group-hover:text-[#38BDF8] transition-colors">
                          {tool.name}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {tool.shortDesc}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#E5EAF1] dark:border-white/10 flex items-center justify-between text-[10px] font-mono text-gray-400 dark:text-slate-500">
                      <span className="truncate">
                        {tool.inputFormats.slice(0, 2).join('/')} &rarr; {tool.outputFormats.slice(0, 3).join('/')}
                      </span>
                      <ArrowRight size={13} className="group-hover:text-[#0066FF] transition-colors shrink-0" />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Compact Agency CTA */}
          <div className="rounded-3xl bg-[#05070D] border border-white/10 p-7 sm:p-9 flex flex-col sm:flex-row items-center justify-between gap-6 text-white shadow-xl">
            <div className="space-y-1 text-center sm:text-left">
              <h2 className="text-xl sm:text-2xl font-black text-white">
                Need Custom Document Automation or SaaS Tools?
              </h2>
              <p className="text-xs sm:text-sm text-gray-400">
                Nexora Digital builds custom web apps, PDF pipelines, and business automation tools.
              </p>
            </div>
            <a
              href="#contact"
              onClick={onOpenContact}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-xs sm:text-sm rounded-xl transition-all shrink-0 cursor-pointer"
            >
              <span>Contact Nexora</span>
              <ArrowRight size={15} />
            </a>
          </div>
        </>
      )}
    </div>
  )
}

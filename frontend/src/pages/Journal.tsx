import { useState, useEffect } from 'react'
import { Plus, Loader2, BookOpen, X, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  journal as journalApi,
  type JournalEntryOut,
  type JournalMood,
  type LifeArea,
} from '@/lib/api'

const MOOD_EMOJI: Record<JournalMood, string> = {
  great: '\u{1F60A}',
  good: '\u{1F642}',
  okay: '\u{1F610}',
  bad: '\u{1F61E}',
  terrible: '\u{1F622}',
}

const MOOD_LABEL: Record<JournalMood, string> = {
  great: 'Great',
  good: 'Good',
  okay: 'Okay',
  bad: 'Bad',
  terrible: 'Terrible',
}

const LIFE_AREA_LABELS: Record<LifeArea, string> = {
  finance: 'Finance',
  health: 'Health',
  work: 'Work',
  education: 'Education',
  personal: 'Personal',
  relationships: 'Relationships',
  wellness: 'Wellness',
  other: 'Other',
}

const LIFE_AREA_COLORS: Record<LifeArea, string> = {
  finance: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  health: 'bg-red-500/10 text-red-400 border-red-500/20',
  work: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  education: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  personal: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  relationships: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  wellness: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  other: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
}

const ALL_MOODS: JournalMood[] = ['great', 'good', 'okay', 'bad', 'terrible']
const ALL_AREAS: LifeArea[] = ['finance', 'health', 'work', 'education', 'personal', 'relationships', 'wellness', 'other']

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function entryTitle(entry: JournalEntryOut): string {
  if (entry.title) return entry.title
  const firstLine = entry.content.split('\n')[0]
  return firstLine.length > 60 ? firstLine.slice(0, 60) + '...' : firstLine
}

export function Journal() {
  const [entries, setEntries] = useState<JournalEntryOut[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [areaFilter, setAreaFilter] = useState<LifeArea | 'all'>('all')

  useEffect(() => {
    loadEntries()
  }, [areaFilter])

  const loadEntries = () => {
    setLoading(true)
    const area = areaFilter === 'all' ? undefined : areaFilter
    journalApi.list(area)
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  const handleCreated = (entry: JournalEntryOut) => {
    setEntries((prev) => [entry, ...prev])
    setShowCreate(false)
  }

  const handleDeleted = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  return (
    <div className="animate-fade-in -m-8 min-h-screen flex flex-col bg-[#050507]">
      <div className="flex-1 flex flex-col px-6 pt-10 pb-10">
        <div className="max-w-3xl mx-auto w-full">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-5 h-5 text-muted-foreground" />
                <h1 className="text-2xl font-semibold text-foreground tracking-tight">Journal</h1>
              </div>
              <p className="text-[15px] text-muted-foreground mt-1">
                Reflect on your day, track your mood, and capture thoughts.
              </p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-medium bg-white text-black hover:bg-zinc-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Entry
            </button>
          </div>

          {/* Area filters */}
          <div className="flex items-center gap-1.5 mb-6 overflow-x-auto pb-1">
            <button
              onClick={() => setAreaFilter('all')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap',
                areaFilter === 'all'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]'
              )}
            >
              All
            </button>
            {ALL_AREAS.map((area) => (
              <button
                key={area}
                onClick={() => setAreaFilter(area)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap',
                  areaFilter === area
                    ? 'bg-white/[0.1] text-white'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]'
                )}
              >
                {LIFE_AREA_LABELS[area]}
              </button>
            ))}
          </div>

          {/* Entries */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-20">
              <BookOpen className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
              <p className="text-[16px] text-zinc-400 font-medium">No journal entries yet</p>
              <p className="text-[14px] text-zinc-600 mt-1">Start writing to capture your thoughts and track your mood.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  className="w-full text-left rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 transition-all hover:bg-white/[0.05] hover:border-white/[0.12] group"
                  onClick={() => {}}
                >
                  <div className="flex items-start gap-4">
                    {entry.mood && (
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white/[0.04] text-xl">
                        {MOOD_EMOJI[entry.mood]}
                      </div>
                    )}
                    {!entry.mood && (
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white/[0.04]">
                        <BookOpen className="w-5 h-5 text-zinc-500" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 mb-1">
                        <h3 className="text-[15px] font-medium text-foreground truncate">{entryTitle(entry)}</h3>
                        {entry.life_area && (
                          <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium border shrink-0', LIFE_AREA_COLORS[entry.life_area])}>
                            {LIFE_AREA_LABELS[entry.life_area]}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-zinc-500 line-clamp-2 mb-2">{entry.content}</p>
                      <div className="flex items-center gap-3 text-[12px] text-zinc-600">
                        <span>{formatDate(entry.created_at)}</span>
                        <span>{formatTime(entry.created_at)}</span>
                        {entry.mood && (
                          <span className="capitalize">{MOOD_LABEL[entry.mood]}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <NewEntryModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />
      )}
    </div>
  )
}

function NewEntryModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (entry: JournalEntryOut) => void
}) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [mood, setMood] = useState<JournalMood | ''>('')
  const [lifeArea, setLifeArea] = useState<LifeArea | ''>('')
  const [creating, setCreating] = useState(false)

  const handleCreate = async () => {
    if (!content.trim()) return
    setCreating(true)
    try {
      const entry = await journalApi.create({
        title: title.trim() || undefined,
        content: content.trim(),
        mood: mood || undefined,
        life_area: lifeArea || undefined,
      })
      onCreated(entry)
    } catch {}
    setCreating(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#0c0c10] shadow-2xl mx-4">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-zinc-500 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8">
          <h2 className="text-xl font-semibold text-foreground mb-6">New Journal Entry</h2>

          <div className="mb-5">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Title (optional)</label>
            <input
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors"
              placeholder="Give this entry a title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="mb-5">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">What's on your mind?</label>
            <textarea
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors resize-none"
              placeholder="Write your thoughts..."
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          {/* Mood selector */}
          <div className="mb-5">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">How are you feeling?</label>
            <div className="flex items-center gap-2">
              {ALL_MOODS.map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(mood === m ? '' : m)}
                  className={cn(
                    'flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl border transition-colors',
                    mood === m
                      ? 'bg-white/[0.08] border-white/[0.15] text-white'
                      : 'bg-white/[0.02] border-white/[0.06] text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300'
                  )}
                >
                  <span className="text-xl">{MOOD_EMOJI[m]}</span>
                  <span className="text-[11px] font-medium">{MOOD_LABEL[m]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Life area selector */}
          <div className="mb-6">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Life Area</label>
            <div className="flex flex-wrap gap-2">
              {ALL_AREAS.map((area) => (
                <button
                  key={area}
                  onClick={() => setLifeArea(lifeArea === area ? '' : area)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors',
                    lifeArea === area
                      ? 'bg-white/[0.08] border-white/[0.15] text-white'
                      : 'bg-white/[0.02] border-white/[0.06] text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-300'
                  )}
                >
                  {LIFE_AREA_LABELS[area]}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleCreate}
            disabled={!content.trim() || creating}
            className={cn(
              'w-full py-3 rounded-xl text-[15px] font-semibold transition-colors',
              content.trim() && !creating
                ? 'bg-white text-black hover:bg-zinc-200'
                : 'bg-white/[0.06] text-zinc-600 cursor-not-allowed'
            )}
          >
            {creating ? 'Saving...' : 'Save Entry'}
          </button>
        </div>
      </div>
    </div>
  )
}

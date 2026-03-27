import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, Loader2, CheckCircle2, Circle, Clock, AlertTriangle, Eye, Ban,
  ChevronRight, X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveIcon } from '@/lib/icons'
import {
  issues as issuesApi,
  agents as agentsApi,
  type IssueSummary,
  type IssueStatus,
  type IssuePriority,
  type AgentOut,
} from '@/lib/api'

const STATUS_ICONS: Record<IssueStatus, typeof Circle> = {
  open: Circle,
  in_progress: Clock,
  blocked: AlertTriangle,
  in_review: Eye,
  done: CheckCircle2,
  cancelled: Ban,
}

const STATUS_COLORS: Record<IssueStatus, string> = {
  open: 'text-blue-400',
  in_progress: 'text-amber-400',
  blocked: 'text-red-400',
  in_review: 'text-purple-400',
  done: 'text-emerald-400',
  cancelled: 'text-zinc-500',
}

const PRIORITY_DOT: Record<IssuePriority, string> = {
  urgent: 'bg-red-400',
  high: 'bg-orange-400',
  medium: 'bg-amber-400',
  low: 'bg-zinc-500',
}

export function IssuesList() {
  const navigate = useNavigate()
  const [allIssues, setAllIssues] = useState<IssueSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = useState<IssuePriority | 'all'>('all')
  const [showCreate, setShowCreate] = useState(false)

  useEffect(() => {
    issuesApi.list().then(setAllIssues).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const filtered = allIssues.filter((i) => {
    if (statusFilter !== 'all' && i.status !== statusFilter) return false
    if (priorityFilter !== 'all' && i.priority !== priorityFilter) return false
    return true
  })

  const statusCounts = {
    all: allIssues.length,
    open: allIssues.filter((i) => i.status === 'open').length,
    in_progress: allIssues.filter((i) => i.status === 'in_progress').length,
    blocked: allIssues.filter((i) => i.status === 'blocked').length,
    in_review: allIssues.filter((i) => i.status === 'in_review').length,
    done: allIssues.filter((i) => i.status === 'done').length,
  }

  const handleCreated = (issue: IssueSummary) => {
    setAllIssues((prev) => [issue, ...prev])
    setShowCreate(false)
    navigate(`/issues/${issue.id}`)
  }

  if (loading) {
    return (
      <div className="animate-fade-in -m-8 h-screen flex items-center justify-center bg-[#050507]">
        <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
      </div>
    )
  }

  return (
    <div className="animate-fade-in -m-8 min-h-screen flex flex-col bg-[#050507]">
      <div className="flex-1 flex flex-col px-6 pt-10 pb-10">
        <div className="max-w-4xl mx-auto w-full">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-semibold text-foreground tracking-tight">Issues</h1>
              <p className="text-[15px] text-muted-foreground mt-1">
                All issues across goals and standalone.
              </p>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-medium bg-white text-black hover:bg-zinc-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Issue
            </button>
          </div>

          {/* Status filters */}
          <div className="flex items-center gap-2 mb-4">
            {(['all', 'open', 'in_progress', 'blocked', 'in_review', 'done'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors',
                  statusFilter === f
                    ? 'bg-white/[0.1] text-white'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]'
                )}
              >
                {f === 'all' ? 'All' : f.replace('_', ' ')}
                <span className="ml-1.5 text-[11px] text-zinc-600">{statusCounts[f as keyof typeof statusCounts] ?? 0}</span>
              </button>
            ))}
          </div>

          {/* Priority filter */}
          <div className="flex items-center gap-2 mb-6">
            <span className="text-[11px] text-zinc-600 uppercase tracking-wider font-medium">Priority:</span>
            {(['all', 'urgent', 'high', 'medium', 'low'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors flex items-center gap-1.5',
                  priorityFilter === p
                    ? 'bg-white/[0.08] text-white'
                    : 'text-zinc-600 hover:text-zinc-400 hover:bg-white/[0.04]'
                )}
              >
                {p !== 'all' && <div className={cn('w-1.5 h-1.5 rounded-full', PRIORITY_DOT[p as IssuePriority])} />}
                {p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>

          {/* Issue list */}
          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <Circle className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
              <p className="text-[16px] text-zinc-400 font-medium">No issues found</p>
              <p className="text-[14px] text-zinc-600 mt-1">
                {allIssues.length > 0 ? 'Try changing your filters.' : 'Create an issue to get started.'}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((issue) => {
                const StIcon = STATUS_ICONS[issue.status] || Circle
                const AgentIcon = resolveIcon(issue.assigned_agent_icon)
                return (
                  <button
                    key={issue.id}
                    onClick={() => navigate(`/issues/${issue.id}`)}
                    className="w-full text-left flex items-center gap-3 px-4 py-3.5 rounded-xl hover:bg-white/[0.04] transition-colors group"
                  >
                    <div className={cn('w-2 h-2 rounded-full shrink-0', PRIORITY_DOT[issue.priority])} />
                    <StIcon className={cn('w-4 h-4 shrink-0', STATUS_COLORS[issue.status])} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] text-zinc-200 truncate">{issue.title}</p>
                    </div>
                    {issue.case_id && (
                      <span className="text-[11px] text-zinc-600 bg-white/[0.04] px-2 py-0.5 rounded-md shrink-0">
                        Goal
                      </span>
                    )}
                    {issue.criteria_total > 0 && (
                      <span className="text-[11px] text-zinc-600 shrink-0">{issue.criteria_met}/{issue.criteria_total}</span>
                    )}
                    {issue.comment_count > 0 && (
                      <span className="text-[11px] text-zinc-600 shrink-0">{issue.comment_count}💬</span>
                    )}
                    {issue.assigned_agent_name && (
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: issue.assigned_agent_color ? `${issue.assigned_agent_color}20` : 'rgba(255,255,255,0.08)' }}
                        title={issue.assigned_agent_name}
                      >
                        <AgentIcon className="w-3 h-3" style={{ color: issue.assigned_agent_color || '#999' }} />
                      </div>
                    )}
                    <ChevronRight className="w-4 h-4 text-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <NewStandaloneIssueModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />
      )}
    </div>
  )
}

function NewStandaloneIssueModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (issue: IssueSummary) => void
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<IssuePriority>('medium')
  const [creating, setCreating] = useState(false)

  const handleCreate = async () => {
    if (!title.trim()) return
    setCreating(true)
    try {
      const issue = await issuesApi.create({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
      })
      const summary: IssueSummary = {
        id: issue.id,
        case_id: issue.case_id,
        title: issue.title,
        status: issue.status,
        priority: issue.priority,
        assigned_agent_id: issue.assigned_agent_id,
        assigned_agent_name: issue.assigned_agent_name,
        assigned_agent_icon: issue.assigned_agent_icon,
        assigned_agent_color: issue.assigned_agent_color,
        due_date: issue.due_date,
        comment_count: 0,
        criteria_total: 0,
        criteria_met: 0,
        created_at: issue.created_at,
      }
      onCreated(summary)
    } catch {}
    setCreating(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl border border-white/[0.08] bg-[#0c0c10] shadow-2xl mx-4">
        <button onClick={onClose} className="absolute top-4 right-4 p-1.5 text-zinc-500 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors z-10">
          <X className="w-5 h-5" />
        </button>
        <div className="p-8">
          <h2 className="text-xl font-semibold text-foreground mb-6">New Issue</h2>

          <div className="mb-4">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Title</label>
            <input
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors"
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="mb-4">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Description</label>
            <textarea
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors resize-none"
              placeholder="Details, instructions..."
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="mb-6">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as IssuePriority)}
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground outline-none focus:border-white/[0.16] transition-colors"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <button
            onClick={handleCreate}
            disabled={!title.trim() || creating}
            className={cn(
              'w-full py-3 rounded-xl text-[15px] font-semibold transition-colors',
              title.trim() && !creating
                ? 'bg-white text-black hover:bg-zinc-200'
                : 'bg-white/[0.06] text-zinc-600 cursor-not-allowed'
            )}
          >
            {creating ? 'Creating...' : 'Create Issue'}
          </button>
        </div>
      </div>
    </div>
  )
}

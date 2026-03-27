import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, ArrowUp, ChevronDown, Loader2, CheckCircle2, Circle, Clock,
  AlertTriangle, Eye, Ban, Calendar, MessageSquare,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveIcon } from '@/lib/icons'
import {
  issues as issuesApi,
  type IssueOut,
  type IssueCommentOut,
  type IssueStatus,
  type IssuePriority,
} from '@/lib/api'

const STATUS_OPTIONS: { value: IssueStatus; label: string; icon: typeof Circle; color: string }[] = [
  { value: 'open', label: 'Open', icon: Circle, color: 'text-blue-400' },
  { value: 'in_progress', label: 'In Progress', icon: Clock, color: 'text-amber-400' },
  { value: 'blocked', label: 'Blocked', icon: AlertTriangle, color: 'text-red-400' },
  { value: 'in_review', label: 'In Review', icon: Eye, color: 'text-purple-400' },
  { value: 'done', label: 'Done', icon: CheckCircle2, color: 'text-emerald-400' },
  { value: 'cancelled', label: 'Cancelled', icon: Ban, color: 'text-zinc-500' },
]

const PRIORITY_OPTIONS: { value: IssuePriority; label: string; dot: string }[] = [
  { value: 'urgent', label: 'Urgent', dot: 'bg-red-400' },
  { value: 'high', label: 'High', dot: 'bg-orange-400' },
  { value: 'medium', label: 'Medium', dot: 'bg-amber-400' },
  { value: 'low', label: 'Low', dot: 'bg-zinc-500' },
]

export function IssueDetail() {
  const { issueId } = useParams<{ issueId: string }>()
  const navigate = useNavigate()
  const [issue, setIssue] = useState<IssueOut | null>(null)
  const [comments, setComments] = useState<IssueCommentOut[]>([])
  const [loading, setLoading] = useState(true)
  const [commentInput, setCommentInput] = useState('')
  const [sending, setSending] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
  const [priorityOpen, setPriorityOpen] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!issueId) return
    setLoading(true)
    Promise.all([
      issuesApi.get(issueId),
      issuesApi.listComments(issueId),
    ]).then(([i, c]) => {
      setIssue(i)
      setComments(c)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [issueId])

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [comments])

  const handleStatusChange = async (newStatus: IssueStatus) => {
    setStatusOpen(false)
    if (!issueId || !issue || newStatus === issue.status) return
    try {
      const updated = await issuesApi.update(issueId, { status: newStatus })
      setIssue(updated)
    } catch {}
  }

  const handlePriorityChange = async (newPriority: IssuePriority) => {
    setPriorityOpen(false)
    if (!issueId || !issue || newPriority === issue.priority) return
    try {
      const updated = await issuesApi.update(issueId, { priority: newPriority })
      setIssue(updated)
    } catch {}
  }

  const handleToggleCriterion = async (index: number) => {
    if (!issueId) return
    try {
      const updated = await issuesApi.toggleCriterion(issueId, index)
      setIssue(updated)
    } catch {}
  }

  const handleSendComment = async () => {
    if (!commentInput.trim() || !issueId || sending) return
    const text = commentInput.trim()
    setCommentInput('')
    setSending(true)
    try {
      const comment = await issuesApi.addComment(issueId, text)
      const refreshedComments = await issuesApi.listComments(issueId)
      setComments(refreshedComments)
    } catch {}
    setSending(false)
  }

  if (loading || !issue) {
    return (
      <div className="animate-fade-in -m-8 h-screen flex items-center justify-center bg-[#050507]">
        <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
      </div>
    )
  }

  const currentStatus = STATUS_OPTIONS.find((s) => s.value === issue.status) || STATUS_OPTIONS[0]
  const currentPriority = PRIORITY_OPTIONS.find((p) => p.value === issue.priority) || PRIORITY_OPTIONS[2]
  const AgentIcon = resolveIcon(issue.assigned_agent_icon)
  const criteria = issue.acceptance_criteria || []
  const criteriaMet = criteria.filter((c) => c.is_met).length

  return (
    <div className="animate-fade-in -m-8 min-h-screen bg-[#050507] flex flex-col">
      {/* Header */}
      <div className="shrink-0 px-6 pt-6 pb-4 border-b border-white/[0.04]">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-2 mb-3">
            <button
              onClick={() => issue.case_id ? navigate(`/cases/${issue.case_id}`) : navigate('/cases')}
              className="flex items-center gap-1.5 text-[13px] text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {issue.case_name ? issue.case_name : 'Goals'}
            </button>
          </div>
          <h1 className="text-xl font-semibold text-foreground">{issue.title}</h1>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Main area */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
              {/* Description */}
              {issue.description && (
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium mb-2">Instructions</p>
                  <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl px-5 py-4">
                    <p className="text-[14px] text-zinc-300 leading-relaxed whitespace-pre-wrap">{issue.description}</p>
                  </div>
                </div>
              )}

              {/* Acceptance Criteria */}
              {criteria.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium mb-2">
                    Acceptance Criteria <span className="text-zinc-700">{criteriaMet}/{criteria.length}</span>
                  </p>
                  <div className="space-y-1">
                    {criteria.map((c, i) => (
                      <button
                        key={i}
                        onClick={() => handleToggleCriterion(i)}
                        className="w-full flex items-start gap-3 px-4 py-3 rounded-xl hover:bg-white/[0.04] transition-colors text-left group"
                      >
                        {c.is_met ? (
                          <CheckCircle2 className="w-[18px] h-[18px] text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-[18px] h-[18px] text-zinc-600 shrink-0 mt-0.5 group-hover:text-zinc-400" />
                        )}
                        <p className={cn('text-[14px] leading-relaxed', c.is_met ? 'text-zinc-500 line-through' : 'text-zinc-300')}>
                          {c.text}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Comments */}
              <div>
                <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium mb-3">
                  <MessageSquare className="w-3 h-3 inline mr-1" />
                  Comments <span className="text-zinc-700">{comments.length}</span>
                </p>
                <div className="space-y-4">
                  {comments.length === 0 && (
                    <p className="text-[13px] text-zinc-600 text-center py-4">No comments yet. Start the conversation below.</p>
                  )}
                  {comments.map((c) => {
                    const isUser = c.role === 'user'
                    const CommentAgentIcon = resolveIcon(c.agent_icon)
                    return (
                      <div key={c.id} className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
                        {!isUser && (
                          <div
                            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mr-3 mt-1"
                            style={{ backgroundColor: c.agent_color ? `${c.agent_color}20` : 'rgba(255,255,255,0.08)' }}
                          >
                            <CommentAgentIcon className="w-4 h-4" style={{ color: c.agent_color || '#999' }} />
                          </div>
                        )}
                        <div className={cn(
                          'max-w-[80%] rounded-2xl px-4 py-3',
                          isUser
                            ? 'bg-white/[0.07] rounded-br-sm'
                            : 'bg-white/[0.03] border border-white/[0.06] rounded-tl-sm'
                        )}>
                          {!isUser && c.agent_name && (
                            <p className="text-[12px] font-semibold text-zinc-400 mb-1">{c.agent_name}</p>
                          )}
                          <p className="text-[14px] text-zinc-300 leading-relaxed whitespace-pre-wrap">{c.content}</p>
                          <p className="text-[10px] text-zinc-700 mt-1.5">
                            {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                  <div ref={chatEndRef} />
                </div>
              </div>
            </div>
          </div>

          {/* Comment input */}
          <div className="shrink-0 pb-5 pt-2 px-6 border-t border-white/[0.04]">
            <div className="max-w-3xl mx-auto">
              <div className="relative flex items-end bg-white/[0.04] rounded-2xl transition-colors focus-within:bg-white/[0.06]">
                <input
                  className="flex-1 bg-transparent text-[15px] text-foreground placeholder-zinc-600 outline-none px-5 py-4 min-h-[52px]"
                  placeholder="Write a comment..."
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendComment() } }}
                />
                <div className="flex items-center gap-1 pr-3 pb-3">
                  <button
                    onClick={handleSendComment}
                    disabled={!commentInput.trim() || sending}
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200',
                      commentInput.trim()
                        ? 'bg-white text-black hover:bg-zinc-200'
                        : 'bg-white/[0.06] text-zinc-600 cursor-default'
                    )}
                  >
                    <ArrowUp className="w-[18px] h-[18px]" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right sidebar */}
        <div className="w-[280px] shrink-0 border-l border-white/[0.04] overflow-y-auto p-5 space-y-5 hidden lg:block">
          {/* Status */}
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2">Status</p>
            <div className="relative">
              <button
                onClick={() => setStatusOpen(!statusOpen)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[13px] hover:bg-white/[0.06] transition-colors"
              >
                <currentStatus.icon className={cn('w-3.5 h-3.5', currentStatus.color)} />
                <span className="text-zinc-300 flex-1 text-left">{currentStatus.label}</span>
                <ChevronDown className="w-3 h-3 text-zinc-600" />
              </button>
              {statusOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setStatusOpen(false)} />
                  <div className="absolute top-full left-0 mt-1 z-50 w-full bg-[#161619] border border-white/[0.08] rounded-xl shadow-2xl py-1">
                    {STATUS_OPTIONS.map((s) => (
                      <button
                        key={s.value}
                        onClick={() => handleStatusChange(s.value)}
                        className={cn(
                          'w-full text-left px-3 py-2 text-[13px] flex items-center gap-2 transition-colors',
                          s.value === issue.status ? 'text-white bg-white/[0.06]' : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                        )}
                      >
                        <s.icon className={cn('w-3.5 h-3.5', s.color)} />
                        {s.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Priority */}
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2">Priority</p>
            <div className="relative">
              <button
                onClick={() => setPriorityOpen(!priorityOpen)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[13px] hover:bg-white/[0.06] transition-colors"
              >
                <div className={cn('w-2 h-2 rounded-full', currentPriority.dot)} />
                <span className="text-zinc-300 flex-1 text-left">{currentPriority.label}</span>
                <ChevronDown className="w-3 h-3 text-zinc-600" />
              </button>
              {priorityOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setPriorityOpen(false)} />
                  <div className="absolute top-full left-0 mt-1 z-50 w-full bg-[#161619] border border-white/[0.08] rounded-xl shadow-2xl py-1">
                    {PRIORITY_OPTIONS.map((p) => (
                      <button
                        key={p.value}
                        onClick={() => handlePriorityChange(p.value)}
                        className={cn(
                          'w-full text-left px-3 py-2 text-[13px] flex items-center gap-2 transition-colors',
                          p.value === issue.priority ? 'text-white bg-white/[0.06]' : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                        )}
                      >
                        <div className={cn('w-2 h-2 rounded-full', p.dot)} />
                        {p.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Assigned Agent */}
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2">Assigned To</p>
            {issue.assigned_agent_name ? (
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06]">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: issue.assigned_agent_color ? `${issue.assigned_agent_color}20` : 'rgba(255,255,255,0.08)' }}
                >
                  <AgentIcon className="w-3.5 h-3.5" style={{ color: issue.assigned_agent_color || '#999' }} />
                </div>
                <span className="text-[13px] text-zinc-300">{issue.assigned_agent_name}</span>
              </div>
            ) : (
              <p className="text-[13px] text-zinc-600 px-3 py-2">Unassigned</p>
            )}
          </div>

          {/* Goal */}
          {issue.case_name && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2">Goal</p>
              <Link
                to={`/cases/${issue.case_id}`}
                className="block text-[13px] text-zinc-300 hover:text-white px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.06] transition-colors"
              >
                {issue.case_name}
              </Link>
            </div>
          )}

          {/* Due date */}
          {issue.due_date && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2">Due Date</p>
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.06] text-[13px] text-zinc-300">
                <Calendar className="w-3.5 h-3.5 text-zinc-600" />
                {new Date(issue.due_date).toLocaleDateString()}
              </div>
            </div>
          )}

          {/* Meta */}
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium mb-2">Created</p>
            <p className="text-[12px] text-zinc-500 px-3">
              {new Date(issue.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

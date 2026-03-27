import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ChevronDown, Plus, Loader2, Users, X, Search,
  CheckCircle2, Circle, Clock, AlertTriangle, Eye, Ban, Pause,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveIcon } from '@/lib/icons'
import {
  cases as casesApi,
  issues as issuesApi,
  agents as agentsApi,
  team as teamApi,
  type CaseOut,
  type CaseStatus,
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

const CASE_STATUS_COLORS: Record<string, string> = {
  active: 'bg-blue-500/15 text-blue-400 border-blue-500/25',
  in_progress: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  paused: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/25',
}
const CASE_STATUS_LABELS: Record<string, string> = { active: 'Active', in_progress: 'In Progress', completed: 'Completed', paused: 'Paused' }
const ALL_CASE_STATUSES: CaseStatus[] = ['active', 'in_progress', 'completed', 'paused']

export function CaseDetail() {
  const { caseId } = useParams<{ caseId: string }>()
  const navigate = useNavigate()
  const [caseData, setCaseData] = useState<CaseOut | null>(null)
  const [issueList, setIssueList] = useState<IssueSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [statusOpen, setStatusOpen] = useState(false)
  const [issueFilter, setIssueFilter] = useState<IssueStatus | 'all'>('all')
  const [showNewIssue, setShowNewIssue] = useState(false)
  const [showAddAgent, setShowAddAgent] = useState(false)

  useEffect(() => {
    if (!caseId) return
    setLoading(true)
    Promise.all([
      casesApi.get(caseId),
      issuesApi.list({ case_id: caseId }),
    ]).then(([c, i]) => {
      setCaseData(c)
      setIssueList(i)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [caseId])

  if (loading || !caseData) {
    return (
      <div className="animate-fade-in -m-8 h-screen flex items-center justify-center bg-[#050507]">
        <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
      </div>
    )
  }

  const Icon = resolveIcon(caseData.icon)
  const filteredIssues = issueFilter === 'all'
    ? issueList
    : issueList.filter((i) => i.status === issueFilter)

  const handleStatusChange = async (newStatus: CaseStatus) => {
    setStatusOpen(false)
    if (!caseId || newStatus === caseData.case_status) return
    try {
      const updated = await casesApi.update(caseId, { case_status: newStatus })
      setCaseData(updated)
    } catch {}
  }

  const handleIssueCreated = (issue: IssueSummary) => {
    setIssueList((prev) => [issue, ...prev])
    setShowNewIssue(false)
  }

  return (
    <div className="animate-fade-in -m-8 min-h-screen bg-[#050507] flex flex-col">
      {/* Header */}
      <div className="shrink-0 px-6 pt-6 pb-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => navigate('/cases')}
            className="flex items-center gap-1.5 text-[13px] text-zinc-500 hover:text-zinc-300 mb-4 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to goals
          </button>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white/[0.04] shrink-0">
              <Icon className="w-6 h-6 text-zinc-300" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 mb-1">
                <h1 className="text-xl font-semibold text-foreground">{caseData.name}</h1>
                <div className="relative">
                  <button
                    onClick={() => setStatusOpen(!statusOpen)}
                    className={cn('text-[11px] px-2.5 py-0.5 rounded-full font-semibold border flex items-center gap-1 transition-colors hover:brightness-125', CASE_STATUS_COLORS[caseData.case_status])}
                  >
                    {CASE_STATUS_LABELS[caseData.case_status]}
                    <ChevronDown className="w-2.5 h-2.5" />
                  </button>
                  {statusOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setStatusOpen(false)} />
                      <div className="absolute top-full left-0 mt-1.5 z-50 bg-[#161619] border border-white/[0.08] rounded-xl shadow-2xl py-1.5 min-w-[150px]">
                        {ALL_CASE_STATUSES.map((s) => (
                          <button
                            key={s}
                            onClick={() => handleStatusChange(s)}
                            className={cn(
                              'w-full text-left px-3 py-2 text-[13px] font-medium transition-colors flex items-center gap-2.5',
                              s === caseData.case_status ? 'text-white bg-white/[0.06]' : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                            )}
                          >
                            <div className={cn('w-2 h-2 rounded-full', s === 'active' ? 'bg-blue-400' : s === 'in_progress' ? 'bg-amber-400' : s === 'completed' ? 'bg-emerald-400' : 'bg-zinc-400')} />
                            {CASE_STATUS_LABELS[s]}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
              {caseData.goal && <p className="text-[14px] text-zinc-500 leading-relaxed">{caseData.goal}</p>}
            </div>
          </div>

          {/* Team */}
          <div className="flex items-center gap-3 mt-4">
            <p className="text-[11px] uppercase tracking-wider text-zinc-600 font-medium">Team</p>
            <div className="flex items-center gap-1">
              {caseData.agents.map((a) => {
                const AIcon = resolveIcon(a.agent_icon)
                return (
                  <div
                    key={a.id}
                    title={a.agent_name || ''}
                    className="w-7 h-7 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: a.agent_color ? `${a.agent_color}20` : 'rgba(255,255,255,0.08)' }}
                  >
                    <AIcon className="w-3.5 h-3.5" style={{ color: a.agent_color || '#999' }} />
                  </div>
                )
              })}
            </div>
            <button
              onClick={() => setShowAddAgent(true)}
              className="w-7 h-7 rounded-full flex items-center justify-center border border-dashed border-white/[0.12] text-zinc-600 hover:text-zinc-300 hover:border-white/[0.25] transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Issue list */}
      <div className="flex-1 px-6 pb-10">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-4 mt-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-semibold text-foreground">Issues</h2>
              <span className="text-[13px] text-zinc-600">{issueList.length}</span>
            </div>
            <button
              onClick={() => setShowNewIssue(true)}
              className="flex items-center gap-1.5 text-[13px] font-medium text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> New Issue
            </button>
          </div>

          {/* Issue filters */}
          <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1">
            {(['all', 'open', 'in_progress', 'blocked', 'in_review', 'done'] as const).map((f) => {
              const count = f === 'all' ? issueList.length : issueList.filter((i) => i.status === f).length
              return (
                <button
                  key={f}
                  onClick={() => setIssueFilter(f)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors whitespace-nowrap',
                    issueFilter === f
                      ? 'bg-white/[0.08] text-white'
                      : 'text-zinc-600 hover:text-zinc-400 hover:bg-white/[0.04]'
                  )}
                >
                  {f === 'all' ? 'All' : f.replace('_', ' ')}
                  <span className="ml-1 text-[10px] text-zinc-700">{count}</span>
                </button>
              )
            })}
          </div>

          {filteredIssues.length === 0 ? (
            <div className="text-center py-12">
              <Circle className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
              <p className="text-[14px] text-zinc-500">No issues yet. Create one to get started.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredIssues.map((issue) => {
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
                    {issue.criteria_total > 0 && (
                      <span className="text-[11px] text-zinc-600">{issue.criteria_met}/{issue.criteria_total}</span>
                    )}
                    {issue.comment_count > 0 && (
                      <span className="text-[11px] text-zinc-600">{issue.comment_count} comment{issue.comment_count !== 1 ? 's' : ''}</span>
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
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {showNewIssue && caseId && (
        <NewIssueModal
          caseId={caseId}
          caseAgents={caseData.agents}
          onClose={() => setShowNewIssue(false)}
          onCreated={handleIssueCreated}
        />
      )}

      {showAddAgent && caseId && (
        <AddAgentModal
          caseId={caseId}
          existingAgentIds={new Set(caseData.agents.map((a) => a.agent_id))}
          onClose={() => setShowAddAgent(false)}
          onAdded={(ca) => {
            setCaseData((prev) => prev ? { ...prev, agents: [...prev.agents, ca] } : prev)
            setShowAddAgent(false)
          }}
        />
      )}
    </div>
  )
}

function NewIssueModal({
  caseId,
  caseAgents,
  onClose,
  onCreated,
}: {
  caseId: string
  caseAgents: CaseOut['agents']
  onClose: () => void
  onCreated: (issue: IssueSummary) => void
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<IssuePriority>('medium')
  const [assignedAgentId, setAssignedAgentId] = useState<string>('')
  const [criteriaText, setCriteriaText] = useState('')
  const [criteria, setCriteria] = useState<{ text: string; is_met: boolean }[]>([])
  const [creating, setCreating] = useState(false)

  const addCriterion = () => {
    if (!criteriaText.trim()) return
    setCriteria((prev) => [...prev, { text: criteriaText.trim(), is_met: false }])
    setCriteriaText('')
  }

  const removeCriterion = (idx: number) => {
    setCriteria((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleCreate = async () => {
    if (!title.trim()) return
    setCreating(true)
    try {
      const issue = await issuesApi.create({
        title: title.trim(),
        description: description.trim() || undefined,
        case_id: caseId,
        assigned_agent_id: assignedAgentId || undefined,
        priority,
        acceptance_criteria: criteria.length > 0 ? criteria : undefined,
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
        criteria_total: criteria.length,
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
      <div className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border border-white/[0.08] bg-[#0c0c10] shadow-2xl mx-4">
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
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Instructions</label>
            <textarea
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors resize-none"
              placeholder="Detailed instructions for the agent..."
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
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
            <div>
              <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Assign To</label>
              <select
                value={assignedAgentId}
                onChange={(e) => setAssignedAgentId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground outline-none focus:border-white/[0.16] transition-colors"
              >
                <option value="">Unassigned</option>
                {caseAgents.map((a) => (
                  <option key={a.agent_id} value={a.agent_id}>{a.agent_name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-6">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Acceptance Criteria</label>
            <div className="flex items-center gap-2 mb-2">
              <input
                className="flex-1 px-4 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[13px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors"
                placeholder="Add a criterion..."
                value={criteriaText}
                onChange={(e) => setCriteriaText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCriterion() } }}
              />
              <button onClick={addCriterion} disabled={!criteriaText.trim()} className="px-3 py-2 rounded-lg bg-white/[0.06] text-zinc-400 hover:text-white text-[13px] disabled:opacity-30 transition-colors">
                Add
              </button>
            </div>
            {criteria.length > 0 && (
              <div className="space-y-1">
                {criteria.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.02]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                    <span className="flex-1 text-[13px] text-zinc-300">{c.text}</span>
                    <button onClick={() => removeCriterion(i)} className="text-zinc-600 hover:text-red-400 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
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

function AddAgentModal({
  caseId,
  existingAgentIds,
  onClose,
  onAdded,
}: {
  caseId: string
  existingAgentIds: Set<string>
  onClose: () => void
  onAdded: (ca: CaseOut['agents'][0]) => void
}) {
  const [catalog, setCatalog] = useState<AgentOut[]>([])
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState<Set<string>>(new Set())

  useEffect(() => { agentsApi.list().then(setCatalog).catch(() => {}) }, [])

  const query = search.toLowerCase().trim()
  const available = catalog.filter((a) =>
    !existingAgentIds.has(a.id) &&
    (!query || a.name.toLowerCase().includes(query) || (a.category || '').toLowerCase().includes(query))
  )

  const handleAdd = async (agent: AgentOut) => {
    if (adding.has(agent.id)) return
    setAdding((p) => new Set(p).add(agent.id))
    try {
      const ca = await casesApi.addAgent(caseId, agent.id)
      try { await teamApi.hire({ agent_id: agent.id }) } catch {}
      onAdded(ca)
    } catch {}
    setAdding((p) => { const n = new Set(p); n.delete(agent.id); return n })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#0c0c10] shadow-2xl mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-semibold text-foreground">Add Agent to Goal</h3>
          <button onClick={onClose} className="p-1.5 text-zinc-500 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
          <input
            className="w-full pl-8 pr-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[13px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors"
            placeholder="Search agents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto space-y-1">
          {available.length === 0 ? (
            <p className="text-[13px] text-zinc-600 text-center py-6">No agents available.</p>
          ) : (
            available.map((agent) => {
              const AgentIcon = resolveIcon(agent.icon)
              return (
                <button
                  key={agent.id}
                  onClick={() => handleAdd(agent)}
                  disabled={adding.has(agent.id)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-white/[0.04] transition-colors text-left disabled:opacity-50"
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: agent.color ? `${agent.color}15` : 'rgba(255,255,255,0.06)' }}
                  >
                    <AgentIcon className="w-4 h-4" style={{ color: agent.color || '#999' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] text-zinc-200 font-medium truncate">{agent.name}</p>
                    <p className="text-[12px] text-zinc-600 truncate">{agent.category || 'General'}</p>
                  </div>
                  <Plus className="w-4 h-4 text-zinc-600 shrink-0" />
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

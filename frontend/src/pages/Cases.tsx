import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Plus, Loader2, CheckCircle2, Clock, Circle, ChevronRight, X, Search,
  AlertCircle, Pause,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { resolveIcon } from '@/lib/icons'
import {
  cases as casesApi,
  issues as issuesApi,
  team as teamApi,
  agents as agentsApi,
  type CaseSummary,
  type CaseStatus,
  type IssueSummary,
  type TeamAgentOut,
  type AgentOut,
} from '@/lib/api'

const STATUS_CONFIG: Record<CaseStatus, { label: string; color: string; bg: string; border: string; icon: typeof Circle }> = {
  active: { label: 'Active', color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/20', icon: Circle },
  in_progress: { label: 'In Progress', color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', icon: Clock },
  completed: { label: 'Completed', color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20', icon: CheckCircle2 },
  paused: { label: 'Paused', color: 'text-zinc-400', bg: 'bg-zinc-400/10', border: 'border-zinc-400/20', icon: Pause },
}

const ISSUE_STATUS_COLOR: Record<string, string> = {
  open: 'text-blue-400',
  in_progress: 'text-amber-400',
  blocked: 'text-red-400',
  in_review: 'text-purple-400',
  done: 'text-emerald-400',
  cancelled: 'text-zinc-500',
}

const PRIORITY_DOT: Record<string, string> = {
  urgent: 'bg-red-400',
  high: 'bg-orange-400',
  medium: 'bg-amber-400',
  low: 'bg-zinc-500',
}

const ICON_OPTIONS = ['Megaphone', 'Scale', 'TrendingUp', 'Bot', 'Code', 'Briefcase', 'Search', 'PenTool', 'BarChart3', 'Users', 'Shield', 'Palette']

export function Cases() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [caseList, setCaseList] = useState<CaseSummary[]>([])
  const [standaloneIssues, setStandaloneIssues] = useState<IssueSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<CaseStatus | 'all'>('all')
  const [showCreate, setShowCreate] = useState(searchParams.get('new') === '1')

  useEffect(() => {
    Promise.all([casesApi.list(), issuesApi.list()])
      .then(([c, allIssues]) => {
        setCaseList(c)
        setStandaloneIssues(allIssues.filter((i) => !i.case_id))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = filter === 'all' ? caseList : caseList.filter((c) => c.case_status === filter)
  const counts = {
    all: caseList.length,
    active: caseList.filter((c) => c.case_status === 'active').length,
    in_progress: caseList.filter((c) => c.case_status === 'in_progress').length,
    completed: caseList.filter((c) => c.case_status === 'completed').length,
    paused: caseList.filter((c) => c.case_status === 'paused').length,
  }

  const handleCreated = (cs: CaseSummary) => {
    setCaseList((prev) => [cs, ...prev])
    setShowCreate(false)
    navigate(`/cases/${cs.id}`)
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
              <h1 className="text-2xl font-semibold text-foreground tracking-tight">Goals</h1>
              <p className="text-[15px] text-muted-foreground mt-1">
                Group related issues into goals. Or create standalone issues.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate('/issues/new')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-medium border border-white/[0.12] text-zinc-300 hover:bg-white/[0.04] transition-colors"
              >
                <AlertCircle className="w-4 h-4" />
                New Issue
              </button>
              <button
                onClick={() => setShowCreate(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-medium bg-white text-black hover:bg-zinc-200 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New Goal
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2 mb-6">
            {(['all', 'active', 'in_progress', 'completed', 'paused'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors',
                  filter === f
                    ? 'bg-white/[0.1] text-white'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04]'
                )}
              >
                {f === 'all' ? 'All' : STATUS_CONFIG[f].label}
                <span className="ml-1.5 text-[11px] text-zinc-600">{counts[f]}</span>
              </button>
            ))}
          </div>

          {/* Goal list */}
          {filtered.length === 0 && standaloneIssues.length === 0 ? (
            <div className="text-center py-16">
              <Circle className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
              <p className="text-[16px] text-zinc-400 font-medium">No goals yet</p>
              <p className="text-[14px] text-zinc-600 mt-1">Create a goal or issue to get started.</p>
            </div>
          ) : (
            <>
              <div className="space-y-3 mb-8">
                {filtered.map((c) => {
                  const Icon = resolveIcon(c.icon)
                  const st = STATUS_CONFIG[c.case_status] || STATUS_CONFIG.active
                  const StIcon = st.icon
                  return (
                    <button
                      key={c.id}
                      onClick={() => navigate(`/cases/${c.id}`)}
                      className="w-full text-left rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 transition-all hover:bg-white/[0.05] hover:border-white/[0.12] group"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-white/[0.04]">
                          <Icon className="w-5 h-5 text-zinc-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2.5 mb-1">
                            <h3 className="text-[15px] font-medium text-foreground">{c.name}</h3>
                            <span className={cn('text-[11px] px-2 py-0.5 rounded-full font-medium border flex items-center gap-1', st.bg, st.color, st.border)}>
                              <StIcon className="w-3 h-3" />
                              {st.label}
                            </span>
                          </div>
                          {c.goal && <p className="text-[13px] text-zinc-500 mb-2 line-clamp-1">{c.goal}</p>}
                          <div className="flex items-center gap-4 text-[12px] text-zinc-600">
                            <span>{c.agent_count} agent{c.agent_count !== 1 ? 's' : ''}</span>
                            <span>{c.issue_done_count}/{c.issue_count} issues done</span>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-zinc-700 shrink-0 mt-1 group-hover:text-zinc-400 transition-colors" />
                      </div>
                    </button>
                  )
                })}
              </div>

              {/* Standalone Issues */}
              {standaloneIssues.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium mb-3 px-1">Standalone Issues</p>
                  <div className="space-y-1">
                    {standaloneIssues.map((issue) => {
                      const AgentIcon = resolveIcon(issue.assigned_agent_icon)
                      return (
                        <button
                          key={issue.id}
                          onClick={() => navigate(`/issues/${issue.id}`)}
                          className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-white/[0.04] transition-colors group"
                        >
                          <div className={cn('w-2 h-2 rounded-full shrink-0', PRIORITY_DOT[issue.priority] || PRIORITY_DOT.medium)} />
                          <div className="flex-1 min-w-0">
                            <p className="text-[14px] text-zinc-200 truncate">{issue.title}</p>
                          </div>
                          <span className={cn('text-[11px] capitalize', ISSUE_STATUS_COLOR[issue.status] || 'text-zinc-500')}>
                            {issue.status.replace('_', ' ')}
                          </span>
                          {issue.assigned_agent_name && (
                            <div className="flex items-center gap-1.5 text-[11px] text-zinc-600">
                              <AgentIcon className="w-3 h-3" style={{ color: issue.assigned_agent_color || '#666' }} />
                              <span>{issue.assigned_agent_name}</span>
                            </div>
                          )}
                          <ChevronRight className="w-4 h-4 text-zinc-700 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showCreate && (
        <NewGoalModal onClose={() => setShowCreate(false)} onCreated={handleCreated} />
      )}
    </div>
  )
}

function NewGoalModal({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (cs: CaseSummary) => void
}) {
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [icon, setIcon] = useState('Briefcase')
  const [catalog, setCatalog] = useState<AgentOut[]>([])
  const [teamList, setTeamList] = useState<TeamAgentOut[]>([])
  const [selectedAgents, setSelectedAgents] = useState<Set<string>>(new Set())
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    agentsApi.list().then(setCatalog).catch(() => {})
    teamApi.list().then(setTeamList).catch(() => {})
  }, [])

  const hiredIds = new Set(teamList.map((ta) => ta.agent_id))
  const query = search.toLowerCase().trim()
  const filtered = query
    ? catalog.filter((a) => a.name.toLowerCase().includes(query) || (a.category || '').toLowerCase().includes(query))
    : catalog

  const toggleAgent = (agentId: string) => {
    setSelectedAgents((prev) => {
      const next = new Set(prev)
      if (next.has(agentId)) next.delete(agentId)
      else next.add(agentId)
      return next
    })
  }

  const handleCreate = async () => {
    if (!name.trim()) return
    setCreating(true)
    try {
      const cs = await casesApi.create({
        name: name.trim(),
        goal: goal.trim() || undefined,
        icon,
      })

      for (const agentId of selectedAgents) {
        await casesApi.addAgent(cs.id, agentId)
        if (!hiredIds.has(agentId)) {
          try { await teamApi.hire({ agent_id: agentId }) } catch {}
        }
      }

      const summary: CaseSummary = {
        id: cs.id,
        name: cs.name,
        case_status: cs.case_status,
        goal: cs.goal,
        icon: cs.icon,
        agent_count: selectedAgents.size,
        issue_count: 0,
        issue_done_count: 0,
        created_at: cs.created_at,
      }
      onCreated(summary)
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
          <h2 className="text-xl font-semibold text-foreground mb-6">New Goal</h2>

          <div className="mb-5">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Goal Name</label>
            <input
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors"
              placeholder="e.g. Get healthier, Learn a new language, Save for a house..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="mb-5">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Description (optional)</label>
            <textarea
              className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-[14px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors resize-none"
              placeholder="What do you want to achieve with this goal?"
              rows={2}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
            />
          </div>

          <div className="mb-6">
            <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">Icon</label>
            <div className="flex flex-wrap gap-2">
              {ICON_OPTIONS.map((ico) => {
                const Ico = resolveIcon(ico)
                return (
                  <button
                    key={ico}
                    onClick={() => setIcon(ico)}
                    className={cn(
                      'w-9 h-9 rounded-lg flex items-center justify-center transition-colors border',
                      icon === ico
                        ? 'bg-white/[0.1] border-white/[0.2] text-white'
                        : 'bg-white/[0.03] border-white/[0.06] text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.06]'
                    )}
                  >
                    <Ico className="w-4 h-4" />
                  </button>
                )
              })}
            </div>
          </div>

          {catalog.length > 0 && (
            <div className="mb-6">
              <label className="text-[12px] uppercase tracking-wider text-zinc-500 font-medium mb-2 block">
                Assign Agents ({selectedAgents.size} selected)
              </label>
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                <input
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-[13px] text-foreground placeholder-zinc-600 outline-none focus:border-white/[0.16] transition-colors"
                  placeholder="Search agents..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="max-h-48 overflow-y-auto grid grid-cols-2 gap-2">
                {filtered.map((agent) => {
                  const AgentIcon = resolveIcon(agent.icon)
                  const selected = selectedAgents.has(agent.id)
                  return (
                    <button
                      key={agent.id}
                      onClick={() => toggleAgent(agent.id)}
                      className={cn(
                        'flex items-center gap-2.5 px-3 py-2.5 rounded-lg border transition-colors text-left',
                        selected
                          ? 'bg-white/[0.08] border-white/[0.15] text-white'
                          : 'bg-white/[0.02] border-white/[0.06] text-zinc-400 hover:bg-white/[0.04]'
                      )}
                    >
                      <div
                        className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
                        style={{ backgroundColor: agent.color ? `${agent.color}15` : 'rgba(255,255,255,0.06)' }}
                      >
                        <AgentIcon className="w-3.5 h-3.5" style={{ color: agent.color || '#999' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-medium truncate">{agent.name}</p>
                        <p className="text-[11px] text-zinc-600 truncate">{agent.category || 'General'}</p>
                      </div>
                      {selected && <CheckCircle2 className="w-4 h-4 text-white shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <button
            onClick={handleCreate}
            disabled={!name.trim() || creating}
            className={cn(
              'w-full py-3 rounded-xl text-[15px] font-semibold transition-colors',
              name.trim() && !creating
                ? 'bg-white text-black hover:bg-zinc-200'
                : 'bg-white/[0.06] text-zinc-600 cursor-not-allowed'
            )}
          >
            {creating ? 'Creating...' : 'Create Goal'}
          </button>
        </div>
      </div>
    </div>
  )
}

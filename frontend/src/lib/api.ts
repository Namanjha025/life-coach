/** Dev: Vite proxy → backend :8000. Prod: set VITE_API_BASE_URL (e.g. https://api.example.com/api/v1). */
const API_BASE =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || '/api/v1'

function getToken(): string | null {
  return localStorage.getItem('token')
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(body.detail || `HTTP ${res.status}`)
  }

  return res.json()
}

// ── Auth ────────────────────────────────────────────────────────

export interface UserResponse {
  id: string
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
}

export interface LoginResponse {
  access_token: string
  token_type: string
}

export interface RegisterResponse {
  access_token: string
  token_type: string
  user: UserResponse
}

export const api = {
  register: (data: {
    email: string
    password: string
    first_name: string
    last_name: string
  }) => request<RegisterResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<LoginResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

  me: () => request<UserResponse>('/auth/me'),
}

// ── Cases & Issues ──────────────────────────────────────────────

export type CaseStatus = 'active' | 'in_progress' | 'completed' | 'paused'
export type IssueStatus = 'open' | 'in_progress' | 'blocked' | 'in_review' | 'done' | 'cancelled'
export type IssuePriority = 'low' | 'medium' | 'high' | 'urgent'

export interface AcceptanceCriterion {
  text: string
  is_met: boolean
}

export interface CaseSummary {
  id: string
  name: string
  case_status: CaseStatus
  goal: string | null
  icon: string | null
  agent_count: number
  issue_count: number
  issue_done_count: number
  created_at: string
}

export interface CaseAgentOut {
  id: string
  agent_id: string
  agent_name: string | null
  agent_slug: string | null
  agent_description: string | null
  agent_category: string | null
  agent_icon: string | null
  agent_color: string | null
  created_at: string
}

export interface CaseOut {
  id: string
  user_id: string
  name: string
  goal: string | null
  case_status: CaseStatus
  icon: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  agents: CaseAgentOut[]
  issue_count: number
  issue_done_count: number
}

export interface IssueSummary {
  id: string
  case_id: string | null
  title: string
  status: IssueStatus
  priority: IssuePriority
  assigned_agent_id: string | null
  assigned_agent_name: string | null
  assigned_agent_icon: string | null
  assigned_agent_color: string | null
  due_date: string | null
  comment_count: number
  criteria_total: number
  criteria_met: number
  created_at: string
}

export interface IssueOut {
  id: string
  user_id: string
  case_id: string | null
  assigned_agent_id: string | null
  created_by_agent_id: string | null
  parent_issue_id: string | null
  title: string
  description: string | null
  status: IssueStatus
  priority: IssuePriority
  acceptance_criteria: AcceptanceCriterion[] | null
  due_date: string | null
  created_at: string
  updated_at: string
  assigned_agent_name: string | null
  assigned_agent_icon: string | null
  assigned_agent_color: string | null
  case_name: string | null
  comment_count: number
  sub_issue_count: number
}

export interface IssueCommentOut {
  id: string
  issue_id: string
  user_id: string | null
  agent_id: string | null
  role: 'user' | 'agent' | 'system'
  content: string
  agent_name: string | null
  agent_icon: string | null
  agent_color: string | null
  created_at: string
}

export const cases = {
  list: () =>
    request<CaseSummary[]>('/cases/'),

  get: (id: string) =>
    request<CaseOut>(`/cases/${id}`),

  create: (data: { name: string; goal?: string; icon?: string }) =>
    request<CaseOut>('/cases/', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: Record<string, unknown>) =>
    request<CaseOut>(`/cases/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  addAgent: (caseId: string, agentId: string) =>
    request<CaseAgentOut>(`/cases/${caseId}/agents/${agentId}`, { method: 'POST' }),

  removeAgent: (caseId: string, agentId: string) =>
    request<void>(`/cases/${caseId}/agents/${agentId}`, { method: 'DELETE' }),
}

export const issues = {
  list: (params?: { case_id?: string; status?: string; priority?: string; assigned_agent_id?: string }) => {
    const q = new URLSearchParams()
    if (params?.case_id) q.set('case_id', params.case_id)
    if (params?.status) q.set('status', params.status)
    if (params?.priority) q.set('priority', params.priority)
    if (params?.assigned_agent_id) q.set('assigned_agent_id', params.assigned_agent_id)
    const qs = q.toString()
    return request<IssueSummary[]>(`/issues/${qs ? '?' + qs : ''}`)
  },

  get: (id: string) =>
    request<IssueOut>(`/issues/${id}`),

  create: (data: {
    title: string
    description?: string
    case_id?: string
    assigned_agent_id?: string
    parent_issue_id?: string
    priority?: IssuePriority
    acceptance_criteria?: AcceptanceCriterion[]
    due_date?: string
  }) =>
    request<IssueOut>('/issues/', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: Record<string, unknown>) =>
    request<IssueOut>(`/issues/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  toggleCriterion: (issueId: string, index: number) =>
    request<IssueOut>(`/issues/${issueId}/criteria/${index}`, { method: 'PUT' }),

  listComments: (issueId: string) =>
    request<IssueCommentOut[]>(`/issues/${issueId}/comments`),

  addComment: (issueId: string, content: string) =>
    request<IssueCommentOut>(`/issues/${issueId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
}

// ── Notifications ───────────────────────────────────────────────

export interface NotificationOut {
  id: string
  user_id: string
  case_id: string | null
  agent_id: string | null
  notification_type: 'approval' | 'report' | 'reminder' | 'goal_update' | 'advisor_message'
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string | null
  detail: string | null
  is_read: boolean
  action_buttons: Record<string, unknown> | null
  agent_name: string | null
  agent_icon: string | null
  agent_color: string | null
  case_name: string | null
  created_at: string
}

export const notifications = {
  list: (params?: { type?: string; unread_only?: boolean; limit?: number; offset?: number }) => {
    const q = new URLSearchParams()
    if (params?.type) q.set('type', params.type)
    if (params?.unread_only) q.set('unread_only', 'true')
    if (params?.limit) q.set('limit', String(params.limit))
    if (params?.offset) q.set('offset', String(params.offset))
    const qs = q.toString()
    return request<NotificationOut[]>(`/notifications/${qs ? '?' + qs : ''}`)
  },

  unreadCount: () =>
    request<{ unread_count: number }>('/notifications/count'),

  markRead: (id: string) =>
    request<NotificationOut>(`/notifications/${id}/read`, { method: 'PUT' }),

  markAllRead: () =>
    request<void>('/notifications/read-all', { method: 'PUT' }),
}

// ── Feed ────────────────────────────────────────────────────────

export interface FeedEventOut {
  id: string
  user_id: string
  case_id: string | null
  agent_id: string | null
  event_type: 'task_complete' | 'task_started' | 'file_created' | 'status_update' | 'approval_request' | 'goal_progress' | 'journal_entry' | 'habit_complete'
  title: string
  description: string | null
  agent_name: string | null
  agent_icon: string | null
  agent_color: string | null
  case_name: string | null
  created_at: string
}

export const feed = {
  list: (limit = 50, offset = 0) =>
    request<FeedEventOut[]>(`/feed/?limit=${limit}&offset=${offset}`),
}

// ── Agents (catalog) ────────────────────────────────────────────

export interface AgentOut {
  id: string
  name: string
  slug: string
  description: string | null
  agent_type: string
  endpoint_url: string | null
  agent_card: Record<string, unknown> | null
  category: string | null
  icon: string | null
  color: string | null
  capabilities: string[] | null
  instructions: string[] | null
  connections: { name: string; icon?: string }[] | null
  skills: string[] | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export const agents = {
  list: () =>
    request<AgentOut[]>('/agents/'),

  get: (id: string) =>
    request<AgentOut>(`/agents/${id}`),

  register: (agentUrl: string) =>
    request<AgentOut>('/agents/register', {
      method: 'POST',
      body: JSON.stringify({ agent_url: agentUrl }),
    }),
}

// ── Team ────────────────────────────────────────────────────────

export interface TeamAgentOut {
  id: string
  user_id: string
  agent_id: string
  role: string | null
  job_description: string | null
  agent_name: string | null
  agent_slug: string | null
  agent_description: string | null
  agent_category: string | null
  agent_icon: string | null
  agent_color: string | null
  agent_capabilities: string[] | null
  created_at: string
  updated_at: string
}

export const team = {
  list: () =>
    request<TeamAgentOut[]>('/team/'),

  hire: (data: { agent_id: string; role?: string; job_description?: string }) =>
    request<TeamAgentOut>('/team/', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: { role?: string; job_description?: string }) =>
    request<TeamAgentOut>(`/team/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  remove: (id: string) =>
    request<void>(`/team/${id}`, { method: 'DELETE' }),
}

// ── Chat (Life Manager) ────────────────────────────────────────

export interface MessageOut {
  id: string
  user_id: string
  agent_id: string | null
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string | null
  metadata_: Record<string, unknown> | null
  created_at: string
}

export const chat = {
  messages: () =>
    request<MessageOut[]>('/chat/messages'),

  invoke: (content: string) =>
    request<MessageOut>('/chat/invoke', { method: 'POST', body: JSON.stringify({ content }) }),
}

// ── Agent Chat (per-agent) ──────────────────────────────────────

export const agentChat = {
  messages: (agentId: string) =>
    request<MessageOut[]>(`/agents/${agentId}/chat/messages`),

  invoke: (agentId: string, content: string) =>
    request<MessageOut>(`/agents/${agentId}/chat/invoke`, { method: 'POST', body: JSON.stringify({ content }) }),
}

// ── Journal ─────────────────────────────────────────────────────

export type LifeArea = 'finance' | 'health' | 'work' | 'education' | 'personal' | 'relationships' | 'wellness' | 'other'
export type JournalMood = 'great' | 'good' | 'okay' | 'bad' | 'terrible'

export interface JournalEntryOut {
  id: string
  user_id: string
  mood: JournalMood | null
  title: string | null
  content: string
  life_area: LifeArea | null
  case_id: string | null
  agent_id: string | null
  created_at: string
  updated_at: string
}

export const journal = {
  list: (lifeArea?: LifeArea) => {
    const qs = lifeArea ? `?life_area=${lifeArea}` : ''
    return request<JournalEntryOut[]>(`/journal/${qs}`)
  },

  get: (id: string) => request<JournalEntryOut>(`/journal/${id}`),

  create: (data: { title?: string; content: string; mood?: JournalMood; life_area?: LifeArea; case_id?: string }) =>
    request<JournalEntryOut>('/journal/', { method: 'POST', body: JSON.stringify(data) }),

  update: (id: string, data: Record<string, unknown>) =>
    request<JournalEntryOut>(`/journal/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  delete: (id: string) =>
    request<void>(`/journal/${id}`, { method: 'DELETE' }),
}

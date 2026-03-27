import { Routes, Route, Navigate } from 'react-router-dom'

import { useAuth } from '@/lib/auth'
import { AppShell } from '@/components/layout/AppShell'
import { Calendar } from '@/pages/Calendar'
import { LoginPlaceholder } from '@/pages/LoginPlaceholder'
import { Manager } from '@/pages/Manager'
import { Agents } from '@/pages/Agents'
import { AgentProfile } from '@/pages/AgentProfile'
import { InboxPage } from '@/pages/InboxPage'
import { Feed } from '@/pages/Feed'
import { Team } from '@/pages/Team'
import { Cases } from '@/pages/Cases'
import { CaseDetail } from '@/pages/CaseDetail'
import { IssueDetail } from '@/pages/IssueDetail'
import { IssuesList } from '@/pages/IssuesList'
import { Journal } from '@/pages/Journal'

export default function App() {
  const { user, loading } = useAuth()

  return (
    <Routes>
      <Route path="/login" element={<LoginPlaceholder />} />

      <Route
        path="/*"
        element={
          loading ? null :
          !user ? <Navigate to="/login" replace /> :
          <AppShell>
            <Routes>
              <Route path="/" element={<Navigate to="/feed" replace />} />
              <Route path="/feed" element={<Feed />} />
              <Route path="/manager" element={<Manager />} />
              <Route path="/notifications" element={<InboxPage />} />
              <Route path="/team" element={<Team />} />
              <Route path="/goals" element={<Cases />} />
              <Route path="/goals/:caseId" element={<CaseDetail />} />
              <Route path="/issues" element={<IssuesList />} />
              <Route path="/issues/:issueId" element={<IssueDetail />} />
              <Route path="/agents" element={<Agents />} />
              <Route path="/agents/:agentId" element={<AgentProfile />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/journal" element={<Journal />} />
            </Routes>
          </AppShell>
        }
      />
    </Routes>
  )
}

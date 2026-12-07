import { apiFetch } from "./client"

export type Person = { id: string; name: string; username: string; avatarUrl: string | null }
export type Profile = Person & { stats: { tasks: number; goals: number; focusMinutes: number } | null }
export type Relation = { id: string; person: Person }
export type Friends = { friends: Relation[]; incoming: Relation[]; outgoing: Relation[]; blocked: Person[] }
export type SearchPerson = Person & { relationship: "NONE" | "FRIEND" | "INCOMING" | "OUTGOING" }
export type GroupRole = "OWNER" | "ADMIN" | "MEMBER"
export type GroupData = { name: string; description?: string; visibility: "PUBLIC" | "PRIVATE" }
export type Group = { id: string; name: string; description: string | null; visibility: GroupData["visibility"]; _count: { members: number } }
export type Membership = Group & { role: GroupRole }
export type GroupDetails = Membership & { members: { role: GroupRole; user: Person }[] }
export type Invitation = { id: string; group: { id: string; name: string }; creator: Person; expiresAt: string }

export const metricLabels = {
  TASKS: "Tarefas concluídas", HABITS: "Hábitos concluídos", FOCUS_MINUTES: "Minutos de foco",
  GOALS: "Metas concluídas", XP: "XP", ACTIVE_DAYS: "Dias ativos", CHECK_INS: "Check-ins",
}
export type Metric = keyof typeof metricLabels
export type Rule = { metric: Metric; pointsPerUnit: number; dailyCap?: number | null }
export const stakeTargets = { WINNER: "Primeiro lugar", LAST_PLACE: "Último lugar", NON_WINNERS: "Demais participantes", BELOW_TARGET: "Abaixo da meta" }
export type Stake = { type: "REWARD" | "PENALTY"; target: keyof typeof stakeTargets; description: string }
export type CompetitionData = {
  groupId: string; name: string; description?: string; startsAt: string; endsAt: string
  targetScore?: number; rules: Rule[]; stakes: Stake[]
}
export type Competition = {
  id: string; name: string; description: string | null; startsAt: string; endsAt: string
  status: "OPEN" | "ACTIVE" | "FINISHED" | "CANCELLED"; targetScore: number | null; group: { id: string; name: string }
}
export type CompetitionDetails = Competition & {
  canFinalize: boolean; provisionalLegacy: boolean; rules: Rule[]; stakes: (Stake & { id: string })[]; participating: boolean; checkedInToday: boolean; ownUserId: string
  ranking: { user: Person; score: number; rank: number; breakdown?: { metric: Metric; units: number; points: number }[] }[]
}

function write(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) {
  return apiFetch<{ id: string }>(`/social${path}`, { method, ...(body !== undefined && { body: JSON.stringify(body) }) })
}
export const socialApi = {
  friends: (section?: keyof Friends, after?: string) => {
    const query = new URLSearchParams()
    if (section) query.set("section", section)
    if (after) query.set("after", after)
    return apiFetch<Friends>(`/social/friends?${query}`)
  },
  people: (q: string) => apiFetch<SearchPerson[]>(`/social/people?q=${encodeURIComponent(q)}`),
  profile: (id: string) => apiFetch<Profile>(`/social/people/${id}`),
  request: (userId: string) => write("/friends/requests", "POST", { userId }),
  decideFriend: (id: string, accept: boolean) => write(`/friends/requests/${id}`, "PATCH", { accept }),
  removeFriend: (id: string) => write(`/friends/${id}`, "DELETE"),
  block: (id: string) => write(`/blocks/${id}`, "POST"),
  unblock: (id: string) => write(`/blocks/${id}`, "DELETE"),
  groups: (after?: string) => apiFetch<Membership[]>(`/social/groups${after ? `?after=${encodeURIComponent(after)}` : ""}`),
  publicGroups: (q: string) => apiFetch<Group[]>(`/social/groups/public?q=${encodeURIComponent(q)}`),
  group: (id: string) => apiFetch<GroupDetails>(`/social/groups/${id}`),
  createGroup: (data: GroupData) => write("/groups", "POST", data),
  editGroup: (id: string, data: GroupData) => write(`/groups/${id}`, "PATCH", data),
  removeGroup: (id: string) => write(`/groups/${id}`, "DELETE"),
  join: (id: string) => write(`/groups/${id}/membership`, "POST"),
  leave: (id: string) => write(`/groups/${id}/membership`, "DELETE"),
  role: (id: string, member: string, role: GroupRole) => write(`/groups/${id}/members/${member}`, "PATCH", { role }),
  removeMember: (id: string, member: string) => write(`/groups/${id}/members/${member}`, "DELETE"),
  invitations: () => apiFetch<Invitation[]>("/social/invitations"),
  invite: (id: string, userId: string) => write(`/groups/${id}/invitations`, "POST", { userId }),
  decideInvite: (id: string, accept: boolean) => write(`/invitations/${id}`, "PATCH", { accept }),
  competitions: (after?: string) => apiFetch<Competition[]>(`/social/competitions${after ? `?after=${encodeURIComponent(after)}` : ""}`),
  competition: (id: string) => apiFetch<CompetitionDetails>(`/social/competitions/${id}`),
  createCompetition: (data: CompetitionData) => write("/competitions", "POST", data),
  finalize: (id: string) => apiFetch<CompetitionDetails>(`/social/competitions/${id}/finalize`, { method: "POST" }),
  participate: (id: string) => write(`/competitions/${id}/participants`, "POST", { accepted: true }),
  checkIn: (id: string) => write(`/competitions/${id}/check-ins`, "POST"),
}

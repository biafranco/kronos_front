import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import { DateTime } from "luxon"
import { readFileSync } from "node:fs"
import { afterEach, describe, expect, it, vi } from "vitest"
import KronosApp from "@/app/page"
import { AppShell } from "../app-shell"

type Account = "owner" | "friend" | "guest"
type Identity = { id: string; name: string; username: string; email: string; timezone: string; onboardedAt?: string }
const state = vi.hoisted(() => ({ account: "owner" as Account, user: null as Identity | null, refreshUser: async () => {} }))
vi.mock("@/components/providers/auth-provider", () => ({ useAuth: () => ({ user: state.user, refreshUser: state.refreshUser, logout: vi.fn() }) }))
vi.mock("@/lib/api/client", async (original) => {
  const client = await original<typeof import("@/lib/api/client")>()
  return {
    ...client,
    apiFetch: client.createApiClient((path, options) => {
      const headers = new Headers(options.headers)
      headers.set("Authorization", `Bearer ${state.account}`)
      return fetch(`${fixture!.url}${path}`, { ...options, headers })
    }),
  }
})
vi.mock("@/hooks/use-gamification", () => ({ useGamification: () => ({ reload: vi.fn() }) }))
vi.mock("../dashboard", () => ({ Dashboard: () => <h1>Início</h1> }))

const fixtureFile = process.env.SOCIAL_TEST_FIXTURE
const fixture = fixtureFile ? JSON.parse(readFileSync(fixtureFile, "utf8")) as {
  url: string; people: Record<Account, Identity>; prefix: string
} : null

const button = (label: string) => screen.getByRole("button", { name: label })
const click = (label: string) => fireEvent.click(button(label))
const clickWhenReady = async (label: string) => {
  const action = await screen.findByRole<HTMLButtonElement>("button", { name: label })
  await waitFor(() => expect(action.disabled).toBe(false))
  fireEvent.click(action)
}
const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } })
const heading = (name: string) => screen.findByRole("heading", { name })
const region = (name: string) => within(screen.getByRole("heading", { name }).closest("section")!)

function login(account: Account) {
  cleanup()
  state.account = account
  state.user = fixture!.people[account]
  render(<AppShell />)
  click("Perfil")
  fireEvent.click(screen.getByRole("button", { name: /^Social\b/ }))
}

async function searchPerson(account: Account) {
  await clickWhenReady("Adicionar amigos")
  fill("Email", fixture!.people[account].email)
  click("Buscar pessoas")
  await screen.findByText(`@${fixture!.people[account].username}`)
}

async function sendFriend(account: Account) {
  await searchPerson(account)
  await clickWhenReady("Enviar solicitação")
  await screen.findByText("Solicitação enviada.")
}

async function createGroup(name: string, visibility: "PUBLIC" | "PRIVATE") {
  click("Grupos")
  await clickWhenReady("Criar grupo")
  fill("Nome do grupo", name)
  fill("Descrição do grupo", "Descrição de teste")
  fill("Privacidade", visibility)
  click("Confirmar criação do grupo")
  await screen.findByText("Grupo criado.")
  await heading(name)
}

async function openGroup(name: string) {
  await heading("Meus grupos")
  const list = region("Meus grupos")
  const row = (await list.findByText(name)).closest(".border-t")!
  fireEvent.click(within(row as HTMLElement).getByRole("button", { name: "Ver grupo" }))
  await heading(name)
}

async function invite(name: string) {
  await openGroup(name)
  fill("Escolher amigo para convidar", fixture!.people.friend.id)
  click("Convidar amigo")
  await screen.findByText("Convite enviado.")
}

async function checkDenied(path: string, account: Account, expected: number) {
  const response = await fetch(`${fixture!.url}${path}`, {
    headers: { Authorization: `Bearer ${account}` },
  })
  expect(response.status).toBe(expected)
}

async function actual(path: string, method: string, body?: unknown) {
  const result = await fetch(`${fixture!.url}${path}`, {
    method, headers: { Authorization: `Bearer ${state.account}`, ...(body !== undefined && { "Content-Type": "application/json" }) },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  })
  expect(result.ok).toBe(true)
  return result.json()
}

afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe.skipIf(!fixture)("Social pela navegação, com API HTTP e PostgreSQL", () => {
  it("percorre amizades, grupos, competições e histórico com contas novas", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true)
    const { prefix, people } = fixture!
    const publicName = `${prefix} público`
    const privateName = `${prefix} privado`
    const contest = `${prefix} competição`

    state.account = "owner"
    state.user = people.owner
    state.refreshUser = async () => {
      state.user = await actual("/users/me", "GET")
      view.rerender(<KronosApp />)
    }
    const view = render(<KronosApp />)
    click("Começar agora")
    click("Estudar")
    click("Continuar")
    click("Esqueço tarefas e prazos")
    click("Continuar")
    click("Simples e direto")
    click("Continuar")
    click("1 a 2 horas")
    click("Continuar")
    click("Concluir configuração")
    await clickWhenReady("Perfil")
    fireEvent.click(await screen.findByRole("button", { name: /^Social\b/ }))
    await screen.findByText("Busque uma pessoa em Adicionar amigos para começar.")
    click("Competições")
    await clickWhenReady("Criar competição")
    await screen.findByText("Crie ou administre um grupo para poder criar uma competição.")
    click("Abrir grupos")
    await screen.findByText("Crie um grupo ou entre em um grupo público para começar.")
    expect(button("Criar grupo")).toBeTruthy()

    click("Amigos")
    await searchPerson("friend")
    await clickWhenReady("Enviar solicitação")
    await screen.findByText("Solicitação enviada.")
    await clickWhenReady("Cancelar solicitação")
    await screen.findByText("Solicitação cancelada.")
    await clickWhenReady("Enviar solicitação")
    await screen.findByText("Solicitação enviada.")

    login("friend")
    await clickWhenReady("Recusar solicitação")
    await screen.findByText("Solicitação recusada.")
    login("owner")
    await sendFriend("friend")
    login("friend")
    await clickWhenReady("Aceitar solicitação")
    await screen.findByText("Solicitação aceita.")
    fireEvent.click(await region("Meus amigos").findByRole("button", { name: "Ver perfil" }))
    await heading(people.owner.name)
    expect(region(people.owner.name).getByText(`@${people.owner.username}`)).toBeTruthy()

    login("owner")
    await createGroup(publicName, "PUBLIC")
    click("Editar grupo")
    fill("Descrição do grupo", "Descrição editada")
    click("Salvar grupo")
    await screen.findByText("Grupo atualizado.")
    expect(region(publicName).getByText("Descrição editada")).toBeTruthy()

    login("guest")
    click("Grupos")
    click("Buscar grupos")
    await heading("Grupos públicos")
    fill("Buscar por nome do grupo", publicName)
    click("Buscar")
    const publicPanel = region("Grupos públicos")
    const publicRow = (await publicPanel.findByText(new RegExp(publicName))).closest(".border-t")!
    fireEvent.click(within(publicRow as HTMLElement).getByRole("button", { name: "Entrar no grupo" }))
    await screen.findByText("Você entrou no grupo.")
    await heading("Participantes")
    click("Sair do grupo")
    await screen.findByText("Você saiu do grupo.")

    login("owner")
    await createGroup(privateName, "PRIVATE")
    const privateGroupId = (await actual("/social/groups", "GET")).find((group: { name: string }) => group.name === privateName).id
    await checkDenied(`/social/groups/${privateGroupId}`, "guest", 404)
    fill("Escolher amigo para convidar", people.friend.id)
    click("Convidar amigo")
    await screen.findByText("Convite enviado.")

    login("friend")
    click("Grupos")
    await clickWhenReady("Recusar convite")
    await screen.findByText("Convite recusado.")
    login("owner")
    click("Grupos")
    await invite(privateName)
    login("friend")
    click("Grupos")
    await clickWhenReady("Aceitar convite")
    await screen.findByText("Convite aceito.")
    await heading("Participantes")
    expect(region(privateName).queryByRole("button", { name: "Editar grupo" })).toBeNull()

    login("owner")
    click("Grupos")
    await openGroup(privateName)
    click("Tornar admin")
    await screen.findByText("Função atualizada.")
    await clickWhenReady("Tornar membro")
    await clickWhenReady("Remover participante")
    await screen.findByText("Participante removido.")
    await waitFor(() => expect(region(privateName).queryByRole("button", { name: "Remover participante" })).toBeNull())
    fill("Escolher amigo para convidar", people.friend.id)
    click("Convidar amigo")
    await screen.findByText("Convite enviado.")

    login("friend")
    click("Grupos")
    await clickWhenReady("Aceitar convite")
    await screen.findByText("Convite aceito.")

    login("owner")
    click("Competições")
    await clickWhenReady("Criar competição")
    await heading("Nova competição")
    fill("Grupo da competição", (await actual("/social/groups", "GET")).find((group: { name: string }) => group.name === privateName).id)
    fill("Nome da competição", contest)
    const now = DateTime.now().setZone(people.owner.timezone)
    fill("Início", now.minus({ minutes: 2 }).toFormat("yyyy-MM-dd'T'HH:mm"))
    fill("Fim", now.plus({ hours: 2 }).toFormat("yyyy-MM-dd'T'HH:mm"))
    fill("Pontos por unidade · Tarefas concluídas", "5")
    fill("Limite diário · Tarefas concluídas", "1")
    fireEvent.click(screen.getByRole("checkbox", { name: "Check-ins" }))
    fill("Pontos por unidade · Check-ins", "2")
    fill("Premiação (opcional)", "Escolher o próximo desafio")
    fill("Prenda (opcional)", "Organizar a próxima sessão")
    fill("Destinatário da prenda", "BELOW_TARGET")
    click("Publicar competição")
    await screen.findByText("Defina uma meta de pontos para usar esse critério de premiação ou prenda.")
    fill("Meta de pontos (opcional)", "20")
    click("Publicar competição")
    await screen.findByText("Competição criada.")
    await heading(contest)
    await screen.findByText(/Escolher o próximo desafio/)
    await screen.findByText(/Organizar a próxima sessão/)

    login("friend")
    click("Competições")
    await clickWhenReady("Ver competição")
    await heading(contest)
    expect((button("Participar da competição") as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole("checkbox", { name: "Aceito as regras e a pontuação compartilhada" }))
    click("Participar da competição")
    await screen.findByText("Inscrição confirmada.")
    await clickWhenReady("Registrar check-in")
    await screen.findByText("Check-in registrado.")

    for (const index of [0, 1]) {
      const task = await actual("/tasks", "POST", { title: `${prefix} tarefa ${index}` })
      await actual(`/tasks/${task.id}/complete`, "PATCH", { completed: true })
    }
    click("Atualizar ranking")
    await screen.findByText("7 pontos de 20 · 1º lugar")
    expect(screen.getByRole("progressbar", { name: "Progresso até a meta" }).getAttribute("value")).toBe("7")

    login("guest")
    click("Competições")
    click("Histórico")
    await clickWhenReady("Ver resultados")
    await heading("Resultado histórico não consolidado")
    expect(await screen.findByText("3 pontos")).toBeTruthy()

    login("owner")
    click("Amigos")
    await clickWhenReady("Remover amigo")
    await screen.findByText("Amizade removida.")
    await searchPerson("friend")
    fireEvent.click(region("Buscar pessoas").getByRole("button", { name: "Ver perfil" }))
    await clickWhenReady("Bloquear pessoa")
    await screen.findByText("Pessoa bloqueada.")
    await checkDenied(`/social/people/${people.owner.id}`, "friend", 404)
    await clickWhenReady("Desbloquear")
    await screen.findByText("Pessoa desbloqueada.")

    login("guest")
    click("Grupos")
    click("Buscar grupos")
    await heading("Grupos públicos")
    fill("Buscar por nome do grupo", publicName)
    click("Buscar")
    const groupRow = (await region("Grupos públicos").findByText(new RegExp(publicName))).closest(".border-t")!
    fireEvent.click(within(groupRow as HTMLElement).getByRole("button", { name: "Entrar no grupo" }))
    await screen.findByText("Você entrou no grupo.")

    login("owner")
    click("Grupos")
    await openGroup(publicName)
    click("Transferir propriedade")
    await screen.findByText("Função atualizada.")
    click("Sair do grupo")
    await screen.findByText("Você saiu do grupo.")

    login("guest")
    click("Grupos")
    await openGroup(publicName)
    click("Arquivar grupo")
    await screen.findByText("Grupo arquivado.")
    expect(region("Meus grupos").queryByText(publicName)).toBeNull()
  }, 180_000)
})

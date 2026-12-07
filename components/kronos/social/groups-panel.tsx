"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { socialApi, type Group, type GroupData, type GroupDetails, type GroupRole } from "@/lib/api/social"
import { Actions, Empty, Feedback, Field, input, Panel, useSocial, appendPage } from "./social-ui"

const roleLabel = { OWNER: "Proprietário", ADMIN: "Admin", MEMBER: "Membro" }
const loadGroups = async () => {
  const [groups, invitations, friends] = await Promise.all([socialApi.groups(), socialApi.invitations(), socialApi.friends()])
  return { groups, invitations, friends: friends.friends }
}

function GroupForm({ editing, busy, cancel, submit }: {
  editing?: GroupDetails; busy: boolean; cancel: () => void; submit: (data: GroupData) => void
}) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    submit({
      name: String(fields.get("name")).trim(),
      description: String(fields.get("description")).trim(),
      visibility: fields.get("visibility") as GroupData["visibility"],
    })
  }
  return <Panel title={editing ? "Editar dados do grupo" : "Novo grupo"}>
    <form className="space-y-3" onSubmit={save}>
      <Field label="Nome do grupo"><input className={input} name="name" required maxLength={100} defaultValue={editing?.name} /></Field>
      <Field label="Descrição do grupo"><textarea className={input} name="description" maxLength={1000} rows={2} defaultValue={editing?.description ?? ""} /></Field>
      <Field label="Privacidade"><select className={input} name="visibility" defaultValue={editing?.visibility ?? "PRIVATE"}>
        <option value="PRIVATE">Privado · por convite</option><option value="PUBLIC">Público · aberto a entrada</option>
      </select></Field>
      <Actions>
        <Button type="submit" disabled={busy}>{editing ? "Salvar grupo" : "Confirmar criação do grupo"}</Button>
        <Button type="button" variant="outline" onClick={cancel}>Cancelar</Button>
      </Actions>
    </form>
  </Panel>
}

export function GroupsPanel({ userId }: { userId: string }) {
  const social = useSocial(loadGroups)
  const [group, setGroup] = useState<GroupDetails>()
  const [form, setForm] = useState<"create" | "edit" | null>(null)
  const [publicList, setPublicList] = useState<Group[] | null>(null)
  const [publicQuery, setPublicQuery] = useState("")
  const [searched, setSearched] = useState("")
  const [inviteId, setInviteId] = useState("")
  const [looking, setLooking] = useState(false)

  async function discover(query: string) {
    setLooking(true)
    setSearched(query)
    social.setError("")
    try { setPublicList(await socialApi.publicGroups(query)) }
    catch (error) { social.setError(error instanceof Error ? error.message : "Falha ao buscar grupos.") }
    finally { setLooking(false) }
  }

  async function open(id: string) {
    try {
      setGroup(await socialApi.group(id))
      setInviteId("")
    } catch (error) {
      social.setError(error instanceof Error ? error.message : "Grupo indisponível.")
    }
  }

  async function save(data: GroupData) {
    if (!data.name) { social.setError("Informe o nome do grupo."); return }
    const editing = form === "edit" ? group : undefined
    await social.mutate(async () => {
      const result = editing ? await socialApi.editGroup(editing.id, data) : await socialApi.createGroup(data)
      setForm(null)
      await open(result.id)
    }, editing ? "Grupo atualizado." : "Grupo criado.")
  }

  function manageRole(memberId: string, role: GroupRole) {
    if (!group) return
    if (role === "OWNER" && !window.confirm("Transferir a propriedade para este participante?")) return
    void social.mutate(() => socialApi.role(group.id, memberId, role), "Função atualizada.", () => open(group.id))
  }

  const canManage = group?.role === "OWNER" || group?.role === "ADMIN"
  const invitees = social.data?.friends.filter(({ person }) => !group?.members.some(member => member.user.id === person.id)) ?? []

  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2">
      <Button type="button" className="min-h-11" onClick={() => setForm("create")}>Criar grupo</Button>
      <Button type="button" className="min-h-11" variant="outline" onClick={() => void discover(publicQuery.trim())}>Buscar grupos</Button>
    </div>
    {form && <GroupForm key={form === "edit" ? group?.id : "new"} editing={form === "edit" ? group : undefined}
      busy={social.busy} cancel={() => setForm(null)} submit={value => void save(value)} />}
    <Feedback {...social} />
    {publicList !== null && <Panel title="Grupos públicos">
      <form className="space-y-2" onSubmit={event => { event.preventDefault(); void discover(publicQuery.trim()) }}>
        <Field label="Buscar por nome do grupo"><input className={input} maxLength={100} value={publicQuery} onChange={event => setPublicQuery(event.target.value)} /></Field>
        <Button type="submit" variant="outline" disabled={looking || social.busy}>Buscar</Button>
      </form>
      {!publicList.length && <Empty>Nenhum grupo público encontrado.</Empty>}
      {publicList.map(item => <div className="space-y-2 border-t border-border pt-3" key={item.id}>
        <p className="break-words text-sm">{item.name} · {item._count.members} participantes</p>
        {item.description && <Empty>{item.description}</Empty>}
        <Button type="button" disabled={social.busy} onClick={() => void social.mutate(
          () => socialApi.join(item.id), "Você entrou no grupo.", async () => { await discover(searched); await open(item.id) }
        )}>Entrar no grupo</Button>
      </div>)}
    </Panel>}
    {group && <Panel title={group.name}>
      <Empty>{group.visibility === "PUBLIC" ? "Público" : "Privado"} · {roleLabel[group.role]}</Empty>
      {group.description && <p className="break-words text-sm">{group.description}</p>}
      <Actions>
        <Button type="button" variant="outline" onClick={() => { setGroup(undefined); setForm(null) }}>Fechar grupo</Button>
        {canManage && <Button type="button" variant="outline" onClick={() => setForm("edit")}>Editar grupo</Button>}
        {group.role === "OWNER"
          ? <Button type="button" variant="destructive" disabled={social.busy} onClick={() => {
              if (window.confirm("Arquivar este grupo e preservar o histórico de competições?")) void social.mutate(
                () => socialApi.removeGroup(group.id), "Grupo arquivado.", () => { setGroup(undefined); setForm(null) },
              )
            }}>Arquivar grupo</Button>
          : <Button type="button" variant="destructive" disabled={social.busy} onClick={() => {
              if (window.confirm("Sair deste grupo?")) void social.mutate(
                () => socialApi.leave(group.id), "Você saiu do grupo.", async () => {
                  setGroup(undefined); setForm(null)
                  if (publicList !== null) await discover(searched)
                },
              )
            }}>Sair do grupo</Button>}
      </Actions>
      {canManage && <form className="space-y-2 border-t border-border pt-3" onSubmit={event => {
        event.preventDefault()
        if (inviteId) void social.mutate(() => socialApi.invite(group.id, inviteId), "Convite enviado.", () => setInviteId(""))
      }}>
        <Field label="Escolher amigo para convidar"><select className={input} value={inviteId} onChange={event => setInviteId(event.target.value)}>
          <option value="">Selecione um amigo</option>
          {invitees.map(({ person }) => <option value={person.id} key={person.id}>{person.name} · @{person.username}</option>)}
        </select></Field>
        {(social.data?.friends.length ?? 0) >= 50 && !social.end.includes("invitees") && (
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => {
            const last = social.data?.friends.at(-1)
            if (last) void social.next("invitees", last.id, async after => (await socialApi.friends("friends", after)).friends,
              (current, page) => ({ ...current, friends: appendPage(current.friends, page) }))
          }}>Carregar mais amigos</Button>
        )}
        <Button type="submit" disabled={!inviteId || social.busy}>Convidar amigo</Button>
        {!invitees.length && <Empty>Adicione amigos para convidá-los ao grupo.</Empty>}
      </form>}
      <h3 className="border-t border-border pt-3 text-sm font-semibold">Participantes</h3>
      {group.members.map(({ user, role }) => <div key={user.id} className="space-y-2 border-t border-border pt-2">
        <p className="break-words text-sm">{user.name} · @{user.username} <span className="text-xs text-muted-foreground">{roleLabel[role]}</span></p>
        {user.id !== userId && role !== "OWNER" && <Actions>
          {group.role === "OWNER" && <>
            <Button type="button" variant="outline" size="sm" disabled={social.busy} onClick={() => manageRole(user.id, role === "ADMIN" ? "MEMBER" : "ADMIN")}>
              {role === "ADMIN" ? "Tornar membro" : "Tornar admin"}
            </Button>
            <Button type="button" variant="outline" size="sm" disabled={social.busy} onClick={() => manageRole(user.id, "OWNER")}>Transferir propriedade</Button>
          </>}
          {(group.role === "OWNER" || (group.role === "ADMIN" && role === "MEMBER")) && <Button type="button" variant="destructive" size="sm" disabled={social.busy} onClick={() => {
            if (window.confirm("Remover este participante?")) void social.mutate(
              () => socialApi.removeMember(group.id, user.id), "Participante removido.", () => open(group.id),
            )
          }}>Remover participante</Button>}
        </Actions>}
      </div>)}
    </Panel>}
    {social.data && <>
      <Panel title="Meus grupos">
        {!social.data.groups.length && <Empty>Crie um grupo ou entre em um grupo público para começar.</Empty>}
        {social.data.groups.map(item => <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2" key={item.id}>
          <div className="min-w-0"><p className="break-words text-sm">{item.name}</p><Empty>{roleLabel[item.role]} · {item._count.members} participantes</Empty></div>
          <Button type="button" variant="outline" onClick={() => void open(item.id)}>Ver grupo</Button>
        </div>)}
        {social.data.groups.length >= 50 && !social.end.includes("groups") && (
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => {
            const last = social.data?.groups.at(-1)
            if (last) void social.next("groups", last.id, socialApi.groups, (current, page) => ({
              ...current, groups: appendPage(current.groups, page),
            }))
          }}>Carregar mais grupos</Button>
        )}
      </Panel>
      <Panel title="Convites de grupo">
        {!social.data.invitations.length && <Empty>Nenhum convite pendente.</Empty>}
        {social.data.invitations.map(invite => <div className="space-y-2 border-t border-border pt-2" key={invite.id}>
          <p className="text-sm">{invite.group.name} · convite de {invite.creator.name}</p>
          <Actions>
            <Button type="button" disabled={social.busy} onClick={() => void social.mutate(
              () => socialApi.decideInvite(invite.id, true), "Convite aceito.", () => open(invite.group.id),
            )}>Aceitar convite</Button>
            <Button type="button" variant="outline" disabled={social.busy} onClick={() => void social.mutate(
              () => socialApi.decideInvite(invite.id, false), "Convite recusado.",
            )}>Recusar convite</Button>
          </Actions>
        </div>)}
      </Panel>
    </>}
  </div>
}

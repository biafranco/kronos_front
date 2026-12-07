"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { socialApi, type Friends, type Profile, type SearchPerson } from "@/lib/api/social"
import { Actions, Empty, Feedback, Field, input, Panel, useSocial, appendPage } from "./social-ui"

export function FriendsPanel() {
  const social = useSocial(socialApi.friends)
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SearchPerson[] | null>(null)
  const [searched, setSearched] = useState("")
  const [searching, setSearching] = useState(false)
  const [profile, setProfile] = useState<Profile>()

  function loadMore(section: "friends" | "incoming" | "outgoing" | "blocked") {
    const last = social.data?.[section].at(-1)
    if (!last) return
    void social.next<Friends[keyof Friends][number]>(section, last.id, async after => (await socialApi.friends(section, after))[section], (current, page) => ({
      ...current,
      [section]: appendPage<Friends[keyof Friends][number]>(current[section], page),
    }))
  }

  async function search(value: string) {
    setSearching(true)
    social.setError("")
    try {
      const matches = await socialApi.people(value)
      setResults(matches)
      setSearched(value)
    } catch (error) {
      social.setError(error instanceof Error ? error.message : "Falha ao buscar pessoas.")
    } finally {
      setSearching(false)
    }
  }

  function refreshSearch() {
    if (searched) return search(searched)
  }

  async function view(id: string) {
    try {
      setProfile(await socialApi.profile(id))
    } catch (error) {
      social.setError(error instanceof Error ? error.message : "Perfil indisponível.")
    }
  }

  function block(id: string) {
    if (!window.confirm("Bloquear esta pessoa? A amizade ou solicitação atual será encerrada.")) return
    void social.mutate(() => socialApi.block(id), "Pessoa bloqueada.", async () => {
      setProfile(previous => previous?.id === id ? undefined : previous)
      await refreshSearch()
    })
  }

  return <div className="space-y-4">
    <Button type="button" className="min-h-11 w-full" aria-expanded={adding} onClick={() => setAdding(value => !value)}>Adicionar amigos</Button>
    {adding && <Panel title="Buscar pessoas">
      <form className="space-y-2" onSubmit={event => { event.preventDefault(); void search(query.trim()) }}>
        <Field label="Email"><input className={input} type="email" autoComplete="email" value={query} onChange={event => setQuery(event.target.value)} maxLength={254} required /></Field>
        <Button type="submit" variant="outline" disabled={!query.trim() || searching || social.busy}>Buscar pessoas</Button>
      </form>
      {results?.length === 0 && <Empty>Nenhuma pessoa encontrada.</Empty>}
      {results?.map(person => <div key={person.id} className="space-y-2 border-t border-border pt-3">
        <p className="break-words text-sm">{person.name} <span className="text-muted-foreground">@{person.username}</span></p>
        <Actions>
          {person.relationship === "NONE" ? <Button type="button" disabled={social.busy} onClick={() => void social.mutate(
            () => socialApi.request(person.id), "Solicitação enviada.", refreshSearch,
          )}>Enviar solicitação</Button> : <Empty>{{ FRIEND: "Já é amigo", INCOMING: "Solicitação recebida", OUTGOING: "Solicitação enviada" }[person.relationship]}</Empty>}
          <Button type="button" variant="outline" onClick={() => void view(person.id)}>Ver perfil</Button>
        </Actions>
      </div>)}
    </Panel>}
    <Feedback {...social} />
    {profile && <Panel title={profile.name}>
      <p className="text-xs text-muted-foreground">@{profile.username}</p>
      {profile.stats && <p className="text-xs">{profile.stats.tasks} tarefas · {profile.stats.goals} metas · {profile.stats.focusMinutes} min de foco</p>}
      <Actions>
        <Button type="button" variant="outline" onClick={() => setProfile(undefined)}>Fechar perfil</Button>
        <Button type="button" variant="destructive" disabled={social.busy} onClick={() => block(profile.id)}>Bloquear pessoa</Button>
      </Actions>
    </Panel>}
    {social.data && <>
      <Panel title="Meus amigos">
        {!social.data.friends.length && <Empty>Busque uma pessoa em Adicionar amigos para começar.</Empty>}
        {social.data.friends.map(({ id, person }) => <div key={id} className="space-y-2">
          <p className="break-words text-sm">{person.name} <span className="text-muted-foreground">@{person.username}</span></p>
          <Actions>
            <Button type="button" variant="outline" onClick={() => void view(person.id)}>Ver perfil</Button>
            <Button type="button" variant="outline" disabled={social.busy} onClick={() => {
              if (window.confirm("Remover esta amizade?")) void social.mutate(() => socialApi.removeFriend(id), "Amizade removida.", refreshSearch)
            }}>Remover amigo</Button>
            <Button type="button" variant="destructive" disabled={social.busy} onClick={() => block(person.id)}>Bloquear</Button>
          </Actions>
        </div>)}
        {social.data.friends.length >= 50 && !social.end.includes("friends") && (
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => loadMore("friends")}>Carregar mais</Button>
        )}
      </Panel>
      <Panel title="Solicitações recebidas">
        {!social.data.incoming.length && <Empty>Nenhuma solicitação recebida.</Empty>}
        {social.data.incoming.map(({ id, person }) => <div key={id} className="space-y-2">
          <p className="text-sm">{person.name} · @{person.username}</p>
          <Actions>
            <Button type="button" disabled={social.busy} onClick={() => void social.mutate(() => socialApi.decideFriend(id, true), "Solicitação aceita.", refreshSearch)}>Aceitar solicitação</Button>
            <Button type="button" variant="outline" disabled={social.busy} onClick={() => void social.mutate(() => socialApi.decideFriend(id, false), "Solicitação recusada.", refreshSearch)}>Recusar solicitação</Button>
          </Actions>
        </div>)}
        {social.data.incoming.length >= 50 && !social.end.includes("incoming") && (
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => loadMore("incoming")}>Carregar mais</Button>
        )}
      </Panel>
      <Panel title="Solicitações enviadas">
        {!social.data.outgoing.length && <Empty>Nenhuma solicitação enviada.</Empty>}
        {social.data.outgoing.map(({ id, person }) => <div key={id} className="space-y-2">
          <p className="text-sm">{person.name} · @{person.username}</p>
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => void social.mutate(() => socialApi.removeFriend(id), "Solicitação cancelada.", refreshSearch)}>Cancelar solicitação</Button>
        </div>)}
        {social.data.outgoing.length >= 50 && !social.end.includes("outgoing") && (
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => loadMore("outgoing")}>Carregar mais</Button>
        )}
      </Panel>
      <Panel title="Pessoas bloqueadas">
        {!social.data.blocked.length && <Empty>Nenhuma pessoa bloqueada.</Empty>}
        {social.data.blocked.map(person => <div key={person.id} className="space-y-2">
          <p className="text-sm">{person.name} · @{person.username}</p>
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => void social.mutate(() => socialApi.unblock(person.id), "Pessoa desbloqueada.", refreshSearch)}>Desbloquear</Button>
        </div>)}
        {social.data.blocked.length >= 50 && !social.end.includes("blocked") && (
          <Button type="button" variant="outline" disabled={social.busy} onClick={() => loadMore("blocked")}>Carregar mais</Button>
        )}
      </Panel>
    </>}
  </div>
}

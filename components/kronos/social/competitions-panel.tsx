"use client"

import { useState, type FormEvent } from "react"
import { DateTime } from "luxon"
import { Button } from "@/components/ui/button"
import { metricLabels, socialApi, stakeTargets, type Competition, type CompetitionData, type CompetitionDetails, type Membership, type Metric, type Stake } from "@/lib/api/social"
import { Actions, Empty, Feedback, Field, input, Panel, useSocial, appendPage } from "./social-ui"

const load = async () => {
  const [competitions, groups] = await Promise.all([socialApi.competitions(), socialApi.groups()])
  return { competitions, groups }
}
const statuses = { OPEN: "Inscrições abertas", ACTIVE: "Em andamento", FINISHED: "Encerrada", CANCELLED: "Cancelada" }
const metrics = Object.keys(metricLabels) as Metric[]

function CompetitionForm({ timezone, groups, busy, submit, cancel, error, toGroups }: {
  timezone: string; groups: Membership[]; busy: boolean; submit: (data: CompetitionData) => void
  cancel: () => void; error: (message: string) => void; toGroups: () => void
}) {
  const [checked, setChecked] = useState<Metric[]>(["TASKS"])
  if (!groups.length) return <Panel title="Nova competição">
    <Empty>Crie ou administre um grupo para poder criar uma competição.</Empty>
    <Actions><Button type="button" onClick={toGroups}>Abrir grupos</Button><Button type="button" variant="outline" onClick={cancel}>Cancelar</Button></Actions>
  </Panel>

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = (key: string) => String(fields.get(key) ?? "").trim()
    const date = (key: string) => {
      const text = value(key)
      const parsed = DateTime.fromISO(text, { zone: timezone })
      return parsed.isValid && parsed.getPossibleOffsets().length === 1 && parsed.toFormat("yyyy-MM-dd'T'HH:mm") === text ? parsed : null
    }
    const start = date("startsAt")
    const end = date("endsAt")
    if (!start || !end || end <= start) { error("Informe horários locais válidos, com fim posterior ao início."); return }
    if (!checked.length) { error("Selecione pelo menos um critério."); return }
    const stakes = (["REWARD", "PENALTY"] as const).flatMap(type => {
      const description = value(type)
      return description ? [{ type, target: value(`${type}-target`) as Stake["target"], description }] : []
    })
    submit({
      groupId: value("group"), name: value("name"), description: value("description"),
      startsAt: start.toISO()!, endsAt: end.toISO()!,
      ...(value("targetScore") && { targetScore: Number(value("targetScore")) }),
      rules: checked.map(metric => ({
        metric, pointsPerUnit: Number(value(`${metric}-weight`)),
        ...(value(`${metric}-cap`) && { dailyCap: Number(value(`${metric}-cap`)) }),
      })),
      stakes,
    })
  }

  return <Panel title="Nova competição">
    <form className="space-y-3" onSubmit={save}>
      <Field label="Grupo da competição"><select className={input} name="group" required>
        {groups.map(group => <option value={group.id} key={group.id}>{group.name}</option>)}
      </select></Field>
      <Field label="Nome da competição"><input className={input} name="name" required maxLength={100} /></Field>
      <Field label="Descrição da competição"><textarea className={input} name="description" maxLength={1000} rows={2} /></Field>
      <Empty>Horários em {timezone}. Os limites diários da pontuação usam UTC.</Empty>
      <Field label="Início"><input className={input} name="startsAt" type="datetime-local" required /></Field>
      <Field label="Fim"><input className={input} name="endsAt" type="datetime-local" required /></Field>
      <Field label="Meta de pontos (opcional)"><input className={input} name="targetScore" type="number" min={1} max={1000000} /></Field>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Critérios e pesos</legend>
        {metrics.map(metric => <div key={metric} className="space-y-2 rounded-xl border border-border p-2">
          <label className="flex min-h-8 items-center gap-2 text-sm"><input type="checkbox" checked={checked.includes(metric)}
            onChange={event => {
              const active = event.target.checked
              setChecked(values => active ? [...values, metric] : values.filter(value => value !== metric))
            }} />{metricLabels[metric]}</label>
          {checked.includes(metric) && <div className="grid grid-cols-2 gap-2">
            <Field label={`Pontos por unidade · ${metricLabels[metric]}`}><input className={input} name={`${metric}-weight`} type="number" min={1} max={1000} defaultValue={1} required /></Field>
            <Field label={`Limite diário · ${metricLabels[metric]}`}><input className={input} name={`${metric}-cap`} type="number" min={1} max={1000000} /></Field>
          </div>}
        </div>)}
      </fieldset>
      {(["REWARD", "PENALTY"] as const).map(type => {
        const label = type === "REWARD" ? "Premiação" : "Prenda"
        return <div key={type} className="space-y-2">
          <Field label={`${label} (opcional)`}><input className={input} name={type} maxLength={400} /></Field>
          <Field label={`Destinatário da ${label.toLowerCase()}`}><select className={input} name={`${type}-target`} defaultValue={type === "REWARD" ? "WINNER" : "LAST_PLACE"}>
            {Object.entries(stakeTargets).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select></Field>
        </div>
      })}
      <Actions>
        <Button type="submit" disabled={busy}>Publicar competição</Button>
        <Button type="button" variant="outline" onClick={cancel}>Cancelar</Button>
      </Actions>
    </form>
  </Panel>
}

export function CompetitionsPanel({ timezone, toGroups }: { timezone: string; toGroups: () => void }) {
  const social = useSocial(load)
  const [creating, setCreating] = useState(false)
  const [selected, setSelected] = useState<CompetitionDetails>()
  const [accepted, setAccepted] = useState(false)
  const [history, setHistory] = useState(false)
  const [rankingBusy, setRankingBusy] = useState(false)

  async function open(id: string) {
    setRankingBusy(true)
    social.setError("")
    try {
      const current = await socialApi.competition(id)
      setSelected(current.canFinalize ? await socialApi.finalize(id) : current)
    }
    catch (error) { social.setError(error instanceof Error ? error.message : "Competição indisponível.") }
    finally { setRankingBusy(false) }
  }

  function select(id: string) {
    setAccepted(false)
    void open(id)
  }

  function finish(data: CompetitionData) {
    if (!data.name) { social.setError("Informe o nome da competição."); return }
    void social.mutate(async () => {
      const result = await socialApi.createCompetition(data)
      setCreating(false)
      setAccepted(false)
      await open(result.id)
    }, "Competição criada.")
  }

  const date = (value: string) => DateTime.fromISO(value, { zone: timezone }).toFormat("dd/LL/yyyy HH:mm")
  const isHistory = (item: Competition) => item.status === "FINISHED" || item.status === "CANCELLED"
  const list = social.data?.competitions.filter(item => isHistory(item) === history) ?? []
  const own = selected?.ranking.find(item => item.user.id === selected.ownUserId)

  return <div className="space-y-4">
    <Button type="button" className="min-h-11 w-full" onClick={() => setCreating(value => !value)}>Criar competição</Button>
    {creating && social.data && <CompetitionForm groups={social.data.groups.filter(group => group.role !== "MEMBER")} timezone={timezone} busy={social.busy}
      submit={finish} cancel={() => setCreating(false)} error={social.setError} toGroups={toGroups} />}
    {creating && (social.data?.groups.length ?? 0) >= 50 && !social.end.includes("groups") && (
      <Button type="button" variant="outline" disabled={social.busy} onClick={() => {
        const last = social.data?.groups.at(-1)
        if (last) void social.next("groups", last.id, socialApi.groups, (current, page) => ({
          ...current, groups: appendPage(current.groups, page),
        }))
      }}>Carregar mais grupos</Button>
    )}
    <Feedback {...social} />
    {selected && <Panel title={selected.name}>
      <Empty>{selected.group.name} · {statuses[selected.status]}</Empty>
      {selected.description && <p className="break-words text-sm">{selected.description}</p>}
      <Empty>{date(selected.startsAt)} a {date(selected.endsAt)}</Empty>
      <h3 className="text-sm font-semibold">Regras</h3>
      <ul className="space-y-1 text-xs">
        {selected.rules.map(rule => <li key={rule.metric}>{metricLabels[rule.metric]} · {rule.pointsPerUnit} ponto(s) por unidade{rule.dailyCap ? ` · até ${rule.dailyCap} unidades/dia` : ""}</li>)}
      </ul>
      {selected.stakes.map(stake => <p key={stake.id} className="break-words text-xs"><strong>{stake.type === "REWARD" ? "Premiação" : "Prenda"}</strong> · {stakeTargets[stake.target]} · {stake.description}</p>)}
      {!selected.participating && (selected.status === "OPEN" || selected.status === "ACTIVE") && <div className="space-y-2">
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />Aceito as regras e a pontuação compartilhada</label>
        <Button type="button" disabled={!accepted || social.busy} onClick={() => void social.mutate(
          () => socialApi.participate(selected.id), "Inscrição confirmada.", () => open(selected.id),
        )}>Participar da competição</Button>
      </div>}
      {selected.participating && <p className="text-xs text-primary">Você está inscrito.</p>}
      {selected.participating && selected.status === "ACTIVE" && selected.rules.some(rule => rule.metric === "CHECK_INS") &&
        <Button type="button" variant="outline" disabled={selected.checkedInToday || social.busy} onClick={() => void social.mutate(
          () => socialApi.checkIn(selected.id), "Check-in registrado.", () => open(selected.id),
        )}>{selected.checkedInToday ? "Check-in registrado hoje" : "Registrar check-in"}</Button>}
      {own && <div className="space-y-1 rounded-xl border border-border p-2">
        <h3 className="text-sm font-semibold">Meu progresso</h3>
        <p className="text-xs">{own.score} pontos{selected.targetScore ? ` de ${selected.targetScore}` : ""} · {own.rank}º lugar</p>
        {selected.targetScore !== null && <progress aria-label="Progresso até a meta" className="w-full accent-primary" max={selected.targetScore} value={Math.min(own.score, selected.targetScore)} />}
        {own.breakdown?.map(rule => <p key={rule.metric} className="text-xs text-muted-foreground">{metricLabels[rule.metric]} · {rule.units} unidade(s) · {rule.points} pontos</p>)}
      </div>}
      <h3 className="text-sm font-semibold">{selected.provisionalLegacy ? "Resultado histórico não consolidado" : selected.status === "FINISHED" ? "Resultado final" : "Ranking"}</h3>
      {!selected.ranking.length && <Empty>Nenhum participante inscrito.</Empty>}
      <ol className="space-y-1 text-sm">
        {selected.ranking.map(({ user, score, rank }) => <li key={user.id} className="flex justify-between gap-2 border-b border-border py-1">
          <span className="break-words">{rank}º {user.name}</span><span className="shrink-0">{score} pontos</span>
        </li>)}
      </ol>
      <Actions>
        <Button type="button" variant="outline" disabled={rankingBusy || social.busy} onClick={() => void open(selected.id)}>Atualizar ranking</Button>
        <Button type="button" variant="outline" onClick={() => setSelected(undefined)}>Fechar competição</Button>
      </Actions>
    </Panel>}
    <Panel title={history ? "Histórico de competições" : "Competições abertas e ativas"}>
      <Actions>
        <Button type="button" variant={history ? "outline" : "secondary"} aria-pressed={!history} onClick={() => setHistory(false)}>Atuais</Button>
        <Button type="button" variant={history ? "secondary" : "outline"} aria-pressed={history} onClick={() => setHistory(true)}>Histórico</Button>
      </Actions>
      {!social.loading && !list.length && <Empty>{history ? "Nenhuma competição encerrada." : "Crie uma competição ou entre em um grupo para participar."}</Empty>}
      {list.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
        <div className="min-w-0"><p className="break-words text-sm">{item.name}</p><Empty>{item.group.name} · {statuses[item.status]}</Empty></div>
        <Button type="button" variant="outline" disabled={rankingBusy} onClick={() => select(item.id)}>{history ? "Ver resultados" : "Ver competição"}</Button>
      </div>)}
      {(social.data?.competitions.length ?? 0) >= 50 && !social.end.includes("competitions") && (
        <Button type="button" variant="outline" disabled={social.busy} onClick={() => {
          const last = social.data?.competitions.at(-1)
          if (last) void social.next("competitions", last.id, socialApi.competitions, (current, page) => ({
            ...current, competitions: appendPage(current.competitions, page),
          }))
        }}>Carregar mais competições</Button>
      )}
    </Panel>
  </div>
}

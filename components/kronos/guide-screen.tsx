"use client"

import { Button } from "@/components/ui/button"

const topics = [
  ["Tarefa e subtarefa", "Tarefa é uma entrega que você pode concluir, como entregar um resumo até sexta-feira. Subtarefa é uma parte dessa entrega, como revisar a introdução."],
  ["Hábito", "Uma prática que se repete, como ler dez minutos por dia. Registre cada ocorrência no dia em que ela acontecer."],
  ["Meta e etapa", "Meta é um resultado maior, como concluir a revisão bibliográfica do TCC. Uma etapa é um avanço verificável, como selecionar as referências. Ela pode ser independente ou ligada a uma tarefa."],
  ["Compromisso e bloco de planejamento", "Compromisso tem horário próprio, como uma reunião com a orientadora na terça às 14h. Um bloco reserva tempo para uma atividade que já existe, como 30 minutos para trabalhar no resumo. Os avisos de conflito e capacidade ajudam a decidir."],
  ["Modo Foco", "Inicie um período livre ou escolha uma tarefa ou subtarefa. Pause e retome pela sessão ativa. A atividade vinculada continua associada ao voltar à aplicação."],
  ["Assistente de IA", "Peça algo direto, como criar uma tarefa para amanhã. O assistente pede dados que faltarem. Planos e reagendamentos precisam de confirmação. Quando a IA externa é usada, a mensagem, um trecho da conversa e dados relevantes da agenda seguem pelo Router. Evite dados sensíveis."],
  ["WhatsApp", "A integração usa o número de teste oficial e os destinatários autorizados. Gere um código pela aba WhatsApp e use-o para vincular. As respostas dependem da janela de atendimento. Você pode desvincular pela aplicação."],
  ["XP, níveis e consistência", "Conclusões elegíveis dão XP e ajudam a avançar nos níveis. Conquistas ficam no seu perfil e a sequência mostra dias com atividade. Reabrir pode reverter a recompensa daquela conclusão."],
  ["Grupos e competições", "Grupos organizam a participação social. Em uma competição, confira as regras e inscreva-se por vontade própria. Nas novas competições, o resultado congela no prazo."],
] as const

export function GuideScreen({ onBack }: { onBack: () => void }) {
  return <div className="h-full overflow-y-auto p-4 sm:p-6">
    <Button variant="ghost" className="mb-3 min-h-11" onClick={onBack}>Voltar ao perfil</Button>
    <h1 className="text-xl font-semibold">Guia do Kronos</h1>
    <p className="mb-4 mt-1 text-sm text-muted-foreground">Escolha como organizar sua próxima atividade.</p>
    <div className="grid items-start gap-2 lg:grid-cols-2">
      {topics.map(([title, description]) => <details key={title} className="rounded-xl border border-border bg-card px-3">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold">{title}</summary>
        <p className="pb-3 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </details>)}
    </div>
  </div>
}

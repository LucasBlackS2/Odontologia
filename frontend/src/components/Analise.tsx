import type { Analise } from '../lib/sintomas'

/** Caixa da pré-análise. Não é diagnóstico. */
export function CaixaAnalise({ a, paciente }: { a: Analise; paciente?: boolean }) {
  if (!a.itens.length) return paciente ? <p className="hint" style={{ margin: 0 }}>Marque o que sente e toque no dente para ver uma pré-análise.</p> : null
  return <div className={'an n' + a.nivel}>
    <small>Pré-análise automática · {a.rotulo}</small>
    <ul>{a.itens.map(t => <li key={t}>{t}</li>)}</ul>
    {a.nivel === 3 && <p><strong>Inchaço no rosto com febre, ou dificuldade para engolir ou respirar: procure um pronto-socorro.</strong></p>}
    <p className="hint" style={{ fontSize: 13, margin: '4px 0 0' }}>Não é diagnóstico. {paciente ? 'O dentista confirma na consulta.' : 'Confirme no exame clínico.'}</p>
  </div>
}

export function BotaoWhatsApp({ link, rotulo = 'Avisar no WhatsApp' }: { link: string; rotulo?: string }) {
  return link ? <a className="btn sm wa" href={link} target="_blank" rel="noopener">{rotulo}</a> : null
}

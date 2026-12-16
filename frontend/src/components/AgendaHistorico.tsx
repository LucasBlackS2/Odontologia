import { useApp } from '../contexto'
import { carimbo, copia, diaSemana, fmt, hoje, pad } from '../lib/util'
import { linkWhatsApp, mensagemLembrete } from '../lib/whatsapp'
import { BotaoWhatsApp } from './Analise'

export function Agenda() {
  const { pacientes, clinica, setSel, salvarPaciente, toast } = useApp()
  const t = hoje()
  const todos = Object.values(pacientes).flatMap(p => (p.ap || []).filter(a => !a.done).map(a => ({ p, a })))
    .sort((x, y) => (x.a.d + x.a.h).localeCompare(y.a.d + y.a.h))
  if (!todos.length) return <p className="hint">Nenhum retorno agendado. Agende pela ficha do paciente ou por um dente.</p>
  const grupos: [string, typeof todos, string][] = [
    ['Atrasados', todos.filter(x => x.a.d < t), 'late'], ['Hoje', todos.filter(x => x.a.d === t), ''], ['Próximos', todos.filter(x => x.a.d > t), ''],
  ]
  const concluir = (pid: string, aid: string) => {
    const antes = pacientes[pid], n = copia(antes), a = n.ap.find(x => x.id === aid)
    if (!a) return
    a.done = true
    n.hi = n.hi || []
    n.hi.unshift({ t: carimbo(), n: a.n || '', a: 'Retorno concluído', c: a.c || '' })
    salvarPaciente(n)
    toast('Retorno concluído', () => salvarPaciente(antes))
  }
  return <>{grupos.filter(g => g[1].length).map(([nome, lista, c]) => <div key={nome}>
    <div className={'grp ' + c}>{nome}</div>
    <ul className="ag">{lista.map(({ p, a }) => {
      const [, m, d] = a.d.split('-').map(Number)
      return <li key={a.id} className={c}>
        <div className="dt">{pad(d)}/{pad(m)}<small>{diaSemana(a.d).slice(0, 3)} {a.h}</small></div>
        <div><strong>{p.nome}</strong>{a.n ? <> · <span className="chip">Dente {a.n}</span></> : null}<div className="hint">{a.c || 'Sem comentário'}</div></div>
        <div className="row">
          <button className="btn" type="button" onClick={() => { setSel(p.id, +a.n || null); document.getElementById('va')?.scrollIntoView({ block: 'start' }) }}>Abrir</button>
          <BotaoWhatsApp link={linkWhatsApp(p.tel, mensagemLembrete(p.nome, a.d, a.h, clinica))} rotulo="Lembrar" />
          <button className="btn pri" type="button" onClick={() => concluir(p.id, a.id)}>Concluir</button>
        </div>
      </li>
    })}</ul>
  </div>)}</>
}

export function Historico() {
  const { pacientes, sel } = useApp()
  const p = sel ? pacientes[sel] : null
  if (!p || !(p.hi || []).length) return <p className="hint">{p ? 'Nada registrado ainda. Cada marcação entra aqui com data e hora.' : 'Selecione um paciente.'}</p>
  return <div className="scroll"><table className="stack">
    <thead><tr><th>Data</th><th>Dente</th><th>Registro</th><th>Detalhe</th></tr></thead>
    <tbody>{p.hi.slice(0, 40).map((h, i) => <tr key={i}>
      <td data-l="Data">{fmt(h.t)} {String(h.t).slice(11)}</td><td data-l="Dente">{h.n || '—'}</td><td data-l="Registro">{h.a}</td><td data-l="Detalhe">{h.c}</td>
    </tr>)}</tbody>
  </table></div>
}

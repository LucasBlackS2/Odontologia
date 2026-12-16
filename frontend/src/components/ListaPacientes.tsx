import { useState } from 'react'
import { useApp } from '../contexto'
import type { Paciente } from '../data/types'
import { APARELHOS, GRAVIDADES, temBracket } from '../lib/dentes'
import { fmt, hoje, idade } from '../lib/util'
import { casa } from './Atendimento'
import { Odontograma } from './Odontograma'

const FILTROS: [string, string][] = [['todos', 'Todos'], ['rotina', 'Rotina'], ['atencao', 'Atenção'], ['complexo', 'Casos complexos'], ['aparelho', 'Com aparelho'], ['retorno', 'Com retorno']]
const grav = (p: Paciente) => p.grav && GRAVIDADES[p.grav] ? p.grav : 'rotina'
const temAparelho = (p: Paciente) => !!p.apar || Object.values(p.te || {}).some(temBracket)
const proximo = (p: Paciente) => (p.ap || []).filter(a => !a.done).sort((x, y) => (x.d + x.h).localeCompare(y.d + y.h))[0]

export function ListaPacientes() {
  const { pacientes, setSel, editarPaciente, exemplos } = useApp()
  const [q, setQ] = useState(''), [f, setF] = useState('todos')
  const todos = Object.values(pacientes), t = hoje(), busca = q.trim().toLowerCase()
  const ok = (p: Paciente) => f === 'todos' || (f === 'aparelho' ? temAparelho(p) : f === 'retorno' ? (p.ap || []).some(a => !a.done) : grav(p) === f)
  const rank = { complexo: 0, atencao: 1, rotina: 2 }
  const lista = todos.filter(p => ok(p) && casa(p, busca)).sort((a, b) => rank[grav(a)] - rank[grav(b)] || (a.nome || '').localeCompare(b.nome || '', 'pt'))
  return <section className="band" id="lv"><div className="in">
    <div className="bar"><h2 style={{ fontSize: 'clamp(28px,3.4vw,40px)' }}>Pacientes e diagnósticos</h2>
      <div className="row" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <input type="search" aria-label="Buscar na lista" placeholder="Buscar nome ou diagnóstico" value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn pri" type="button" onClick={() => editarPaciente(null)}>+ Novo paciente</button></div></div>
    <div className="stat">
      <div><b>{todos.length}</b>pacientes</div>
      <div className="r"><b>{todos.filter(p => grav(p) === 'complexo').length}</b>casos complexos</div>
      <div><b>{todos.filter(temAparelho).length}</b>com aparelho</div>
      <div className="r"><b>{todos.filter(p => (p.ap || []).some(a => !a.done && a.d < t)).length}</b>com retorno atrasado</div>
    </div>
    <div className="flt" role="group" aria-label="Filtrar">{FILTROS.map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)}>{l}</button>)}</div>
    <div className="cards">
      {!todos.length ? <div className="empty" style={{ gridColumn: '1/-1' }}><p>Nenhum paciente cadastrado ainda.</p>
        <div className="row" style={{ justifyContent: 'center' }}><button className="btn pri" type="button" onClick={() => editarPaciente(null)}>Cadastrar paciente</button>
          <button className="btn" type="button" onClick={exemplos}>Ver 3 pacientes de exemplo</button></div></div>
        : !lista.length ? <p className="hint" style={{ gridColumn: '1/-1' }}>Nenhum paciente neste filtro.</p>
          : lista.map(p => {
            const g = grav(p), nx = proximo(p), tratados = Object.values(p.te || {}).filter(x => x.s && x.s !== 'saudavel').length
            return <article className="pc" key={p.id}><Odontograma te={p.te} mini /><div>
              <h3>{p.nome}</h3>
              <div className="row" style={{ marginTop: 6 }}><span className={'badge ' + g}>{GRAVIDADES[g]}</span>{p.apar && <span className="badge">{APARELHOS[p.apar]}</span>}</div>
              <p className="dg">{p.diag || 'Sem diagnóstico registrado'}</p>
              <p className="meta">{[idade(p.nasc), tratados ? tratados + ' dentes tratados' : '', nx ? 'Retorno ' + fmt(nx.d) + (nx.d < t ? ' (atrasado)' : '') : ''].filter(Boolean).join(' · ')}</p>
              <button className="btn" type="button" onClick={() => { setSel(p.id); location.hash = '#atendimento' }}>Abrir atendimento</button>
            </div></article>
          })}
    </div>
  </div></section>
}

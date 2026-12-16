import { useEffect, useState } from 'react'
import { useApp } from '../contexto'
import type { Paciente, Situacao } from '../data/types'
import { APARELHOS, GEO, GRAVIDADES, SITUACOES, nomeDente, temBracket } from '../lib/dentes'
import { carimbo, fmt, hoje, idade, novoId, reduzMovimento } from '../lib/util'
import { jaPassou } from '../lib/agenda'
import { Amostra, Odontograma } from './Odontograma'
import { Boca3D } from './Boca3D'

const gravidade = (p: Paciente) => p.grav && GRAVIDADES[p.grav] ? p.grav : 'rotina'
const pendentes = (p: Paciente) => (p.ap || []).filter(a => !a.done).length
export const casa = (p: Paciente, q: string) => !q || [p.nome, p.tel, p.diag].some(v => (v || '').toLowerCase().includes(q))

// ---------------------------------------------------------------- lista lateral

export function ListaLateral() {
  const { pacientes, sel, setSel, editarPaciente } = useApp()
  const [q, setQ] = useState('')
  const busca = q.trim().toLowerCase()
  const lista = Object.values(pacientes).filter(p => casa(p, busca)).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt'))
  return <aside id="side">
    <div className="row" style={{ justifyContent: 'space-between' }}><h2>Pacientes</h2>
      <button className="btn pri" type="button" onClick={() => editarPaciente(null)}>+ Novo</button></div>
    <input type="search" aria-label="Buscar paciente" placeholder="Buscar nome ou diagnóstico" style={{ marginTop: 12 }} value={q} onChange={e => setQ(e.target.value)} />
    <ul id="pl">
      {lista.length ? lista.map(p => {
        const n = pendentes(p), g = gravidade(p)
        return <li key={p.id}><button type="button" aria-current={p.id === sel} onClick={() => setSel(p.id)}>
          <span><span className={'dot ' + g} aria-label={GRAVIDADES[g]} />{p.nome}<small>{p.diag || p.tel || 'Sem diagnóstico'}</small></span>
          {n > 0 && <span className="pill" title="Retornos pendentes">{n}</span>}
        </button></li>
      }) : <li className="hint" style={{ padding: '10px 4px' }}>{busca ? 'Nenhum paciente encontrado.' : 'Nenhum paciente ainda.'}</li>}
    </ul>
  </aside>
}

// ---------------------------------------------------------------- centro (boca)

export function Centro() {
  const { pacientes, sel, dente, setDente, editarPaciente, exemplos } = useApp()
  const p = sel ? pacientes[sel] : null
  const [modo, setModo] = useState<Record<string, '2d' | '3d'>>({})
  const tocar = (n: number) => {
    setDente(dente === n ? null : n)
    if (dente !== n && innerWidth < 1060) document.getElementById('panel')?.scrollIntoView({ behavior: reduzMovimento() ? 'auto' : 'smooth', block: 'start' })
  }
  if (!Object.keys(pacientes).length) return <section id="mid"><div className="empty"><h2>Seu consultório está pronto</h2>
    <p>Cadastre o primeiro paciente para abrir o odontograma dele. Cada dente pode ser marcado com o procedimento, sensibilidade, aparelho e um retorno agendado.</p>
    <div className="row" style={{ justifyContent: 'center' }}><button className="btn pri" type="button" onClick={() => editarPaciente(null)}>Cadastrar paciente</button>
      <button className="btn" type="button" onClick={exemplos}>Ver 3 pacientes de exemplo</button></div></div><Odontograma /></section>
  if (!p) return <section id="mid"><h2>Escolha um paciente</h2><p className="sub">Toque em um nome na lista.</p><Odontograma /></section>
  const g = gravidade(p), v = modo[p.id] || (g === 'complexo' ? '3d' : '2d')
  const retornos = new Set((p.ap || []).filter(a => !a.done && a.n).map(a => +a.n))
  const dica = (n: number) => { const t = p.te?.[n] || {}; return 'Dente ' + n + ' · ' + SITUACOES[t.s || 'saudavel'] + (t.sens ? ' · sensível' : '') + (t.br ? ' · aparelho' : '') }
  return <section id="mid">
    <h2>{p.nome}</h2>
    <p className="sub">{g !== 'rotina' && <><span className={'badge ' + g}>{GRAVIDADES[g]}</span> </>}{[idade(p.nasc), p.apar && APARELHOS[p.apar]].filter(Boolean).join(' · ')}</p>
    {p.diag && <p className="dg">{p.diag}</p>}
    <div className="seg" role="group" aria-label="Visualização">
      <button type="button" aria-pressed={v === '2d'} onClick={() => setModo({ ...modo, [p.id]: '2d' })}>Odontograma 2D</button>
      <button type="button" aria-pressed={v === '3d'} onClick={() => setModo({ ...modo, [p.id]: '3d' })}>Boca 3D com mandíbula</button>
    </div>
    {v === '2d'
      ? <Odontograma te={p.te} selecionado={dente} retornos={retornos} onToque={tocar} />
      : <Boca3D te={p.te || {}} chave={p.id + JSON.stringify(p.te || {})} selecionado={dente} onToque={tocar} dica={dica} />}
  </section>
}

// ---------------------------------------------------------------- painel direito

function FormRetorno({ dente }: { dente: number | null }) {
  const { alterar, toast, ocupados } = useApp()
  const [d, setD] = useState(hoje()), [h, setH] = useState('08:00'), [c, setC] = useState('')
  useEffect(() => { setC('') }, [dente])
  const agendar = () => {
    if (!d) { toast('Escolha a data do retorno'); return }
    if (jaPassou(d, h)) { toast('Esse horário já passou'); return }
    if (ocupados().has(d + ' ' + h)) { toast('Já existe consulta ou pedido nesse horário'); return }
    alterar(p => {
      p.ap.push({ id: novoId(), d, h, n: dente || '', c: c.trim(), done: false })
      p.hi.unshift({ t: carimbo(), n: dente || '', a: 'Retorno agendado', c: fmt(d) + ' ' + h + (c.trim() ? ' — ' + c.trim() : '') })
    }, `Retorno marcado para ${fmt(d)} às ${h}`)
    setC('')
  }
  return <>
    <h3 style={{ fontSize: 17, fontWeight: 800 }}>Agendar retorno{dente ? ' para este dente' : ''}</h3>
    <div className="two">
      <div><label htmlFor="ad">Data</label><input id="ad" type="date" value={d} onChange={e => setD(e.target.value)} /></div>
      <div><label htmlFor="ah">Hora</label><input id="ah" type="time" value={h} onChange={e => setH(e.target.value)} /></div>
    </div>
    <label htmlFor="ac">Comentário</label>
    <textarea id="ac" value={c} onChange={e => setC(e.target.value)} placeholder={dente ? 'Ex.: reavaliar sensibilidade ao frio' : 'Ex.: manutenção do aparelho'} />
    <button className="btn pri" type="button" style={{ marginTop: 10, width: '100%' }} onClick={agendar}>Agendar</button>
  </>
}

function Ficha({ p }: { p: Paciente }) {
  const { alterar, editarPaciente, excluirPaciente, confirmar } = useApp()
  const te = p.te || {}, cont: Record<string, number> = {}
  let sens = 0, br = 0
  Object.values(te).forEach(t => { if (t.s && t.s !== 'saudavel') cont[t.s] = (cont[t.s] || 0) + 1; if (t.sens) sens++; if (temBracket(t)) br++ })
  const aparelho = (onde: 'up' | 'lo' | 'off') => {
    const rotulo = { up: 'arcada superior', lo: 'arcada inferior', off: '' }[onde]
    alterar(x => {
      GEO.forEach(g => {
        const k = g.n % 10, t = x.te[g.n] || {}
        if (onde === 'off') { if (t.br) x.te[g.n] = { ...t, br: false }; return }
        if ((onde === 'up') !== !!g.up || k > 7 || t.s === 'extraido') return
        x.te[g.n] = { ...t, br: true }
      })
      x.apar = onde === 'off' ? '' : (x.apar || 'fixo')
      x.hi.unshift({ t: carimbo(), n: '', a: onde === 'off' ? 'Aparelho retirado' : 'Aparelho instalado', c: rotulo })
    }, onde === 'off' ? 'Aparelho retirado' : 'Aparelho colocado na ' + rotulo)
  }
  const excluir = async () => {
    if (await confirmar('Excluir paciente?', `A ficha de ${p.nome}, com odontograma, histórico e retornos, será apagada.`)) excluirPaciente(p.id)
  }
  return <>
    <h2>Ficha</h2>
    <p className="meta">{[p.nasc ? 'Nasc. ' + fmt(p.nasc) : '', p.tel].filter(Boolean).join(' · ') || 'Sem dados de contato'}</p>
    <div className="diag"><small>Diagnóstico · {GRAVIDADES[gravidade(p)]}</small>{p.diag || 'Ainda não informado'}</div>
    {p.obs && <p style={{ margin: '10px 0 0' }}><strong>Obs.:</strong> {p.obs}</p>}
    <div className="chips">
      {Object.entries(cont).map(([s, c]) => <span key={s} className="chip">{c} {SITUACOES[s as Situacao].toLowerCase()}</span>)}
      {sens > 0 && <span className="chip" style={{ borderColor: 'var(--acc)', color: 'var(--acc)' }}>{sens} com sensibilidade</span>}
      {br > 0 && <span className="chip">{br} com bracket</span>}
      {!Object.keys(cont).length && !sens && !br && <span className="hint">Nenhum dente marcado ainda.</span>}
    </div>
    <div className="row" style={{ marginTop: 12 }}>
      <button className="btn" type="button" onClick={() => editarPaciente(p)}>Editar ficha</button>
      <button className="btn danger" type="button" onClick={excluir}>Excluir</button>
    </div>
    <hr />
    <h3 style={{ fontSize: 17, fontWeight: 800 }}>Aparelho ortodôntico</h3>
    <p className="hint" style={{ margin: '4px 0 0' }}>{p.apar ? APARELHOS[p.apar] : 'Sem aparelho'}{br ? ` · brackets em ${br} dentes` : ''}</p>
    <div className="row" style={{ marginTop: 8 }}>
      <button className="btn sm" type="button" onClick={() => aparelho('up')}>Colocar na superior</button>
      <button className="btn sm" type="button" onClick={() => aparelho('lo')}>Colocar na inferior</button>
      {br > 0 && <button className="btn sm danger" type="button" onClick={() => aparelho('off')}>Retirar</button>}
    </div>
    <hr />
    <FormRetorno dente={null} />
  </>
}

function PainelDente({ p, n }: { p: Paciente; n: number }) {
  const { alterar, setDente } = useApp()
  const t = p.te?.[n] || {}, s = t.s || 'saudavel'
  const [nota, setNota] = useState(t.no || '')
  useEffect(() => { setNota(p.te?.[n]?.no || '') }, [n, p.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const hist = (p.hi || []).filter(h => +h.n === n).slice(0, 6)
  const marcar = (campo: 'sens' | 'br', v: boolean) => {
    const rot = campo === 'sens' ? ['Sensibilidade marcada', 'Sensibilidade removida'] : ['Bracket colocado', 'Bracket retirado']
    alterar(x => {
      x.te[n] = { ...x.te[n], [campo]: v }
      if (campo === 'br' && v && !x.apar) x.apar = 'fixo'
      x.hi.unshift({ t: carimbo(), n, a: v ? rot[0] : rot[1], c: '' })
    }, `Dente ${n}: ${(v ? rot[0] : rot[1]).toLowerCase()}`)
  }
  return <>
    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div><h2>Dente {n}</h2><p className="meta">{nomeDente(n)}</p></div>
      <button className="btn" type="button" onClick={() => setDente(null)}>Fechar</button>
    </div>
    <div className="sts" role="group" aria-label="Situação do dente">
      {(Object.keys(SITUACOES) as Situacao[]).map(k => <button key={k} type="button" aria-pressed={k === s} onClick={() => alterar(x => {
        x.te[n] = { ...x.te[n], s: k }
        if (k === 'extraido') x.te[n].br = false
        x.hi.unshift({ t: carimbo(), n, a: SITUACOES[k], c: '' })
      }, `Dente ${n}: ${SITUACOES[k].toLowerCase()}`)}><Amostra s={k} />{SITUACOES[k]}</button>)}
    </div>
    <label className="chk"><input type="checkbox" checked={!!t.sens} onChange={e => marcar('sens', e.target.checked)} /> Sensibilidade</label>
    <label className="chk"><input type="checkbox" checked={!!t.br} onChange={e => marcar('br', e.target.checked)} /> Aparelho (bracket neste dente)</label>
    <label htmlFor="tn">Anotação do dente</label>
    <textarea id="tn" value={nota} onChange={e => setNota(e.target.value)} placeholder="Ex.: resina classe II, face oclusal" />
    <button className="btn" type="button" style={{ marginTop: 8 }} onClick={() => alterar(x => {
      x.te[n] = { ...x.te[n], no: nota.trim() }
      x.hi.unshift({ t: carimbo(), n, a: 'Anotação', c: nota.trim() })
    }, 'Anotação salva')}>Salvar anotação</button>
    <hr />
    <FormRetorno dente={n} />
    {hist.length > 0 && <><hr /><h3 style={{ fontSize: 17, fontWeight: 800 }}>Histórico deste dente</h3>
      <ul className="mini">{hist.map((h, i) => <li key={i}><strong>{fmt(h.t)}</strong> · {h.a}{h.c ? ' — ' + h.c : ''}</li>)}</ul></>}
  </>
}

export function Painel() {
  const { pacientes, sel, dente } = useApp()
  const p = sel ? pacientes[sel] : null
  return <aside id="panel">
    {!p ? <p className="hint">{Object.keys(pacientes).length ? 'Selecione um paciente para ver os detalhes.' : 'Os detalhes do dente aparecem aqui.'}</p>
      : dente ? <PainelDente p={p} n={dente} /> : <Ficha p={p} />}
  </aside>
}

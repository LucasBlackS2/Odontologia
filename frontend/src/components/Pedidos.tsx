import { useState } from 'react'
import { useApp } from '../contexto'
import type { Paciente, Pedido } from '../data/types'
import { horariosLivres, jaPassou } from '../lib/agenda'
import { analisar } from '../lib/sintomas'
import { carimbo, copia, diaSemana, digitos, fmt, hoje, novoId } from '../lib/util'
import { linkWhatsApp, mensagemPedido } from '../lib/whatsapp'
import { BotaoWhatsApp, CaixaAnalise } from './Analise'
import { Odontograma } from './Odontograma'

export const ROTULO_STATUS: Record<string, string> = {
  pendente: 'Aguardando confirmação', confirmado: 'Confirmado', remarcar: 'Novo horário sugerido', recusado: 'Não foi possível atender',
}
const ATIVOS = ['pendente', 'remarcar', 'confirmado']

/** Monta a ficha (nova ou existente) com a consulta do pedido confirmado. */
function fichaDoPedido(r: Pedido, pacientes: Record<string, Paciente>): { p: Paciente; novo: boolean } {
  const tel = digitos(r.tel)
  let p = r.pid && pacientes[r.pid] ? copia(pacientes[r.pid]) : null
  if (!p) {
    const f = Object.values(pacientes).find(x => (tel && digitos(x.tel) === tel) || (x.nome || '').trim().toLowerCase() === (r.nome || '').trim().toLowerCase())
    if (f) p = copia(f)
  }
  const novo = !p
  if (!p) p = {
    id: novoId(), nome: r.nome, tel: r.tel, nasc: '', grav: (r.dentes || []).length ? 'atencao' : 'rotina', apar: '', diag: r.queixa || '',
    obs: r.idade ? 'Idade informada no agendamento: ' + r.idade + ' anos.' : '', te: {}, ap: [],
    hi: [{ t: carimbo(), n: '', a: 'Ficha criada pelo agendamento online', c: '' }], criado: carimbo(),
  }
  p.te = p.te || {}; p.ap = p.ap || []; p.hi = p.hi || []
  if (r.aparelho && !/aparelho/i.test(p.diag || '')) p.diag = (p.diag ? p.diag + ' · ' : '') + 'Quer colocar aparelho'
  ;(r.dentes || []).forEach(n => {
    const t = p!.te[n] || {}
    p!.te[n] = { ...t, sens: true, no: (t.no ? t.no + ' · ' : '') + 'Dor relatada no agendamento' }
  })
  p.ap.push({ id: novoId(), d: r.d, h: r.h, n: (r.dentes || [])[0] || '', c: 'Consulta agendada pelo paciente' + (r.queixa ? ': ' + r.queixa : '') + (r.aparelho ? ' (quer aparelho)' : ''), done: false })
  const an = analisar(r.sint, r.dentes, r.aparelho)
  if (an.itens.length) {
    p.hi.unshift({ t: carimbo(), n: '', a: 'Pré-análise (' + an.rotulo.toLowerCase() + ')', c: an.itens.join('; ') })
    if (an.nivel >= 2 && (!p.grav || p.grav === 'rotina')) p.grav = 'atencao'
  }
  p.hi.unshift({ t: carimbo(), n: '', a: 'Consulta confirmada', c: fmt(r.d) + ' ' + r.h + (r.queixa ? ' — ' + r.queixa : '') })
  return { p, novo }
}

function Sugestao({ r, onFim }: { r: Pedido; onFim(): void }) {
  const { ocupados, store, setPedidos, toast, recarregar } = useApp()
  const [d, setD] = useState(jaPassou(r.d, '23:59') ? hoje() : r.d)
  const livres = horariosLivres(d, ocupados([r.d + ' ' + r.h]))
  const [h, setH] = useState(livres.includes(r.h) ? r.h : livres[0] || '')
  const [m, setM] = useState('')
  const enviar = async () => {
    if (!d || !h) { toast('Escolha a nova data e o horário'); return }
    if (jaPassou(d, h)) { toast('Esse horário já passou'); return }
    try {
      const salvo = await store.responderPedido({ ...r, d, h, st: 'remarcar', resp: m.trim() })
      setPedidos(l => l.map(x => x.id === salvo.id ? salvo : x))
      toast('Sugestão enviada. Avise o paciente pelo botão do WhatsApp no cartão.')
      onFim()
    } catch (e) { toast((e as Error).message); recarregar() }
  }
  return <div className="sug">
    <div className="two">
      <div><label htmlFor="sd">Nova data</label><input type="date" id="sd" min={hoje()} value={d} onChange={e => { setD(e.target.value); const l = horariosLivres(e.target.value, ocupados([r.d + ' ' + r.h])); if (!l.includes(h)) setH(l[0] || '') }} /></div>
      <div><label htmlFor="sh">Horário</label><select id="sh" value={h} onChange={e => setH(e.target.value)}>
        {livres.length ? livres.map(s => <option key={s}>{s}</option>) : <option value="">Sem horários livres</option>}</select></div>
    </div>
    <label htmlFor="sm">Mensagem ao paciente</label><input id="sm" value={m} onChange={e => setM(e.target.value)} placeholder="Ex.: esse horário já está ocupado" />
    <div className="row" style={{ marginTop: 8 }}><button className="btn pri sm" type="button" onClick={enviar}>Enviar sugestão</button>
      <button className="btn sm" type="button" onClick={onFim}>Voltar</button></div>
  </div>
}

function Cartao({ r, conflito }: { r: Pedido; conflito: boolean }) {
  const { store, pacientes, clinica, setPedidos, setPacienteLocal, setSel, toast, confirmar, recarregar } = useApp()
  const [sugerindo, setSugerindo] = useState(false)
  const te = Object.fromEntries((r.dentes || []).map(n => [n, { dor: true }]))
  const cls = r.st === 'confirmado' ? 'ok' : r.st === 'recusado' ? '' : 'atencao'
  const wa = linkWhatsApp(r.tel, mensagemPedido(r, clinica))

  const atualizar = (salvo: Pedido) => setPedidos(l => l.map(x => x.id === salvo.id ? salvo : x))
  const confirmarPedido = async () => {
    if (conflito && !await confirmar('Horário ocupado', `Já existe outra consulta ou pedido em ${fmt(r.d)} às ${r.h}. Confirmar mesmo assim?`, 'Continuar')) return
    const { p, novo } = fichaDoPedido(r, pacientes)
    try {
      const res = await store.confirmarPedido(r.id, p)
      setPacienteLocal(res.paciente)
      atualizar(res.pedido)
      toast((novo ? 'Consulta confirmada e paciente cadastrado' : 'Consulta confirmada na ficha de ' + p.nome) + '. Avise pelo WhatsApp no cartão.')
    } catch (e) { toast((e as Error).message); recarregar() }
  }
  const recusar = async () => {
    if (!await confirmar('Recusar pedido?', `O pedido de ${r.nome} ficará como recusado e o paciente verá isso na tela dele.`, 'Recusar')) return
    try { atualizar(await store.responderPedido({ ...r, st: 'recusado', resp: r.resp || 'Entre em contato com a clínica para outro horário.' })) }
    catch (e) { toast((e as Error).message) }
  }
  const excluir = async () => {
    if (!await confirmar('Excluir pedido?', 'O pedido sai da lista. A ficha do paciente continua.')) return
    try { await store.excluirPedido(r.id); setPedidos(l => l.filter(x => x.id !== r.id)) }
    catch (e) { toast((e as Error).message) }
  }

  return <article className="pc">
    <div><Odontograma te={te} mini />
      <p className="hint" style={{ fontSize: 13, margin: '6px 0 0', textAlign: 'center' }}>{(r.dentes || []).length ? 'Dói: ' + r.dentes.join(', ') : 'Dente não indicado'}</p></div>
    <div>
      <h3>{r.nome}</h3>
      <p className="meta" style={{ marginTop: 2 }}>{[r.idade ? r.idade + ' anos' : '', r.tel].filter(Boolean).join(' · ')}</p>
      <div className="row" style={{ marginTop: 6 }}><span className={'badge ' + cls}>{ROTULO_STATUS[r.st] || r.st}</span>{r.aparelho && <span className="badge">Quer colocar aparelho</span>}</div>
      <p className="dg">{r.queixa || 'Sem queixa descrita'}</p>
      <CaixaAnalise a={analisar(r.sint, r.dentes, r.aparelho)} />
      <p className="meta"><strong style={{ color: 'var(--ink)' }}>{diaSemana(r.d)}, {fmt(r.d)} às {r.h}</strong>
        {jaPassou(r.d, r.h) && r.st !== 'confirmado' && <> · <span className="cf">horário já passou</span></>}
        {(r.st === 'pendente' || r.st === 'remarcar') && conflito && <> · <span className="cf">conflito: horário já ocupado</span></>}</p>
      {r.resp && <p className="meta">Resposta: {r.resp}</p>}
      {sugerindo ? <Sugestao r={r} onFim={() => setSugerindo(false)} /> :
        <div className="row" style={{ marginTop: 10 }}>
          {r.st === 'confirmado' ? <>
            {r.pid && pacientes[r.pid] && <button className="btn sm" type="button" onClick={() => { setSel(r.pid); location.hash = '#atendimento' }}>Abrir paciente</button>}
            <BotaoWhatsApp link={wa} /><button className="btn sm danger" type="button" onClick={excluir}>Excluir pedido</button>
          </> : r.st === 'recusado' ? <>
            <BotaoWhatsApp link={wa} /><button className="btn sm danger" type="button" onClick={excluir}>Excluir pedido</button>
          </> : <>
            {r.st === 'remarcar' && <BotaoWhatsApp link={wa} />}
            <button className="btn pri sm" type="button" onClick={confirmarPedido}>Confirmar horário</button>
            <button className="btn sm" type="button" onClick={() => setSugerindo(true)}>Sugerir outro horário</button>
            <button className="btn sm danger" type="button" onClick={recusar}>Recusar</button>
          </>}
        </div>}
    </div>
  </article>
}

export function Pedidos() {
  const { pedidos, pacientes } = useApp()
  const ordem: Record<string, number> = { pendente: 0, remarcar: 1, confirmado: 2, recusado: 3 }
  const lista = [...pedidos].sort((a, b) => (ordem[a.st] ?? 4) - (ordem[b.st] ?? 4)
    || analisar(b.sint, b.dentes).nivel - analisar(a.sint, a.dentes).nivel || (a.d + a.h).localeCompare(b.d + b.h))
  const conflito = (r: Pedido) => {
    const k = r.d + ' ' + r.h
    return Object.values(pacientes).some(p => (p.ap || []).some(a => !a.done && a.d + ' ' + a.h === k))
      || pedidos.some(x => x.id !== r.id && ATIVOS.includes(x.st) && x.d + ' ' + x.h === k)
  }
  return <section className="band" id="rv"><div className="in">
    <div className="bar" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 style={{ fontSize: 'clamp(28px,3.4vw,40px)' }}>Pedidos de agendamento</h2>
      <a className="btn" href="#agendar" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Abrir tela do paciente</a></div>
    <p className="hint" style={{ maxWidth: '70ch' }}>Os pacientes usam uma tela separada, só de agendamento, sem acesso às fichas (o link termina em #agendar). Ao confirmar um pedido, a ficha é criada ou atualizada na lista de pacientes e a consulta entra na agenda, com os dentes que doem marcados.</p>
    <div className="cards" id="rq">
      {lista.length ? lista.map(r => <Cartao key={r.id} r={r} conflito={conflito(r)} />)
        : <p className="hint">Nenhum pedido ainda. Quando um paciente agendar pela tela dele, o pedido aparece aqui.</p>}
    </div>
  </div></section>
}

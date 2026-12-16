import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useApp } from '../contexto'
import type { Pedido } from '../data/types'
import { horariosLivres, jaPassou } from '../lib/agenda'
import { nomeDente } from '../lib/dentes'
import { SINTOMAS, analisar, queixaDe } from '../lib/sintomas'
import { carimbo, diaSemana, fmt, hoje, novoId, reduzMovimento } from '../lib/util'
import { CaixaAnalise } from './Analise'
import { Odontograma } from './Odontograma'
import { ROTULO_STATUS } from './Pedidos'

const vazio = { nome: '', idade: '', tel: '', sint: [] as string[], outro: '', aparelho: false, d: '', h: '' }

/** Tela do paciente: pedir horário, marcar onde dói e acompanhar os pedidos. */
export function Agendar() {
  const { store, clinica, toast, confirmar } = useApp()
  const [meus, setMeus] = useState<Pedido[] | null>(null)
  const [ocup, setOcup] = useState<string[]>([])
  const [editando, setEditando] = useState<string | null>(null) // null = lista, 'novo' ou id
  const [f, setF] = useState(vazio)
  const [dor, setDor] = useState<number[]>([])
  const [enviando, setEnviando] = useState(false)

  const carregar = useCallback(async () => {
    try {
      const [l, o] = await Promise.all([store.meusPedidos(), store.ocupados()])
      setMeus(l)
      setOcup(o)
    } catch (e) { setMeus(m => m || []); toast((e as Error).message) }
  }, [store, toast])
  useEffect(() => { carregar(); const t = setInterval(() => { if (!document.hidden) carregar() }, 20000); return () => clearInterval(t) }, [carregar])
  useEffect(() => { if (meus && !meus.length && editando === null) novo() }, [meus]) // eslint-disable-line react-hooks/exhaustive-deps

  const atual = editando && editando !== 'novo' ? meus?.find(x => x.id === editando) : undefined
  const ocupados = new Set(ocup)
  if (atual) ocupados.delete(atual.d + ' ' + atual.h)
  const livres = horariosLivres(f.d, ocupados)

  function novo() { setEditando('novo'); setF({ ...vazio, h: '' }); setDor([]) }
  function editar(r: Pedido) {
    setEditando(r.id)
    setF({ nome: r.nome, idade: r.idade, tel: r.tel, sint: r.sint || [], outro: r.outro || '', aparelho: r.aparelho, d: jaPassou(r.d, '23:59') ? '' : r.d, h: r.h })
    setDor(r.dentes || [])
  }
  const mudaData = (d: string) => { const l = horariosLivres(d, ocupados); setF({ ...f, d, h: l.includes(f.h) ? f.h : l[0] || '' }) }
  const alternaSintoma = (id: string) => setF({ ...f, sint: f.sint.includes(id) ? f.sint.filter(x => x !== id) : [...f.sint, id] })
  const alternaDente = (n: number) => setDor(dor.includes(n) ? dor.filter(x => x !== n) : [...dor, n])

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (!f.sint.length) { toast('Marque pelo menos um sintoma, ou "Outros" para escrever'); return }
    if (!f.d || f.d < hoje()) { toast('Escolha uma data a partir de hoje'); return }
    if (diaSemana(f.d) === 'domingo') { toast('A clínica não atende aos domingos'); return }
    if (!f.h || jaPassou(f.d, f.h)) { toast('Esse horário já passou. Escolha outro horário ou outro dia.'); return }
    if (ocupados.has(f.d + ' ' + f.h)) { toast('Esse horário acabou de ser ocupado. Escolha outro.'); return }
    const outro = f.sint.includes('outros') ? f.outro.trim() : ''
    const pedido: Pedido = {
      id: atual?.id || (store.modo === 'local' ? novoId() : ''), codigo: atual?.codigo || '',
      nome: f.nome.trim(), idade: f.idade.trim(), tel: f.tel.trim(), sint: f.sint, outro, queixa: queixaDe(f.sint, outro),
      dentes: [...dor].sort((a, b) => a - b), aparelho: f.aparelho, d: f.d, h: f.h, st: 'pendente', resp: '',
      criado: atual?.criado || carimbo(), atual: carimbo(), pid: atual?.pid || '',
    }
    setEnviando(true)
    try {
      await store.enviarPedido(pedido)
      setEditando(null); setDor([])
      toast('Pedido enviado para a clínica')
      scrollTo({ top: 0, behavior: reduzMovimento() ? 'auto' : 'smooth' })
    } catch (err) { toast((err as Error).message) }
    finally { setEnviando(false); carregar() }
  }
  const cancelar = async (r: Pedido) => {
    if (!await confirmar('Cancelar pedido?', 'Este pedido de horário será apagado.', 'Cancelar pedido')) return
    try { await store.cancelarPedido(r); toast('Pedido cancelado') } catch (e) { toast((e as Error).message) }
    carregar()
  }

  const te = Object.fromEntries(dor.map(n => [n, { dor: true }]))
  const lista = [...(meus || [])].reverse()
  return <section className="band" id="bk"><div className="in">
    <div className="bkg" style={editando ? undefined : { gridTemplateColumns: 'minmax(0,720px)' }}>
      <div>
        <h2 style={{ fontSize: 'clamp(30px,4vw,46px)', fontWeight: 800 }}>Agende sua consulta</h2>
        <p className="hint" style={{ margin: '6px 0 0' }}>{clinica ? [clinica.nome, clinica.clinica].filter(Boolean).join(' · ') : ''}</p>
        {!editando ? <div id="bks">
          <div className="row" style={{ marginTop: 18 }}><button className="btn pri" type="button" onClick={novo}>+ Agendar outra consulta</button></div>
          {meus === null && <p className="hint">Carregando…</p>}
          {lista.map(r => <div key={r.id} className={'stc ' + (r.st === 'confirmado' ? 'ok' : r.st === 'pendente' ? '' : 'warn')}>
            <small>{r.nome} · {ROTULO_STATUS[r.st] || r.st}</small>
            <b>{diaSemana(r.d)}, {fmt(r.d)} às {r.h}</b>
            <p>{r.st === 'pendente' ? 'A clínica vai confirmar o horário. Esta tela atualiza sozinha.' : r.st === 'confirmado' ? 'Horário confirmado. Chegue 10 minutos antes.'
              : r.st === 'remarcar' ? 'A clínica sugeriu este novo horário. Se não puder, edite o pedido.' : 'A clínica não conseguiu atender este pedido.'}</p>
            {r.resp && <p><strong>Mensagem da clínica:</strong> {r.resp}</p>}
            {r.st !== 'confirmado' && <div className="row">
              {r.st !== 'recusado' && <button className="btn sm" type="button" onClick={() => editar(r)}>Editar</button>}
              <button className="btn sm danger" type="button" onClick={() => cancelar(r)}>Cancelar pedido</button></div>}
          </div>)}
        </div> :
          <form onSubmit={enviar}>
            <h3 style={{ fontSize: 20, fontWeight: 800, marginTop: 20 }}>{atual ? 'Editar pedido' : 'Novo agendamento'}</h3>
            <label htmlFor="bn">Nome completo</label><input id="bn" required autoComplete="name" value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} />
            <div className="two">
              <div><label htmlFor="bi">Idade</label><input id="bi" type="number" min={0} max={120} inputMode="numeric" required value={f.idade} onChange={e => setF({ ...f, idade: e.target.value })} /></div>
              <div><label htmlFor="bt">Telefone / WhatsApp</label><input id="bt" type="tel" inputMode="tel" required autoComplete="tel" value={f.tel} onChange={e => setF({ ...f, tel: e.target.value })} /></div>
            </div>
            <fieldset className="sx"><legend>O que você está sentindo? <span className="hint" style={{ fontWeight: 500 }}>Marque tudo o que acontece.</span></legend>
              <div id="bsx">{SINTOMAS.map(([id, rot]) => <label key={id}><input type="checkbox" checked={f.sint.includes(id)} onChange={() => alternaSintoma(id)} />{rot}</label>)}</div>
            </fieldset>
            {f.sint.includes('outros') && <><label htmlFor="bo">Descreva o que sente</label>
              <textarea id="bo" required value={f.outro} onChange={e => setF({ ...f, outro: e.target.value })} placeholder="Escreva com suas palavras" /></>}
            <label className="chk" style={{ fontWeight: 700 }}><input type="checkbox" checked={f.aparelho} onChange={e => setF({ ...f, aparelho: e.target.checked })} /> Quero colocar aparelho</label>
            <CaixaAnalise a={analisar(f.sint, dor, f.aparelho)} paciente />
            <div className="two">
              <div><label htmlFor="bd">Data</label><input id="bd" type="date" required min={hoje()} value={f.d} onChange={e => mudaData(e.target.value)} /></div>
              <div><label htmlFor="bh">Horário</label><select id="bh" value={f.h} onChange={e => setF({ ...f, h: e.target.value })}>
                {!f.d ? <option value="">Escolha a data</option> : livres.length ? livres.map(s => <option key={s}>{s}</option>) : <option value="">Sem horários livres neste dia</option>}
              </select></div>
            </div>
            <p className="hint" style={{ fontSize: 14, margin: '8px 0 0' }}>Atendimento de segunda a sábado. Horários já ocupados não aparecem. A clínica confirma o horário.</p>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="btn pri" type="submit" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar pedido'}</button>
              {!!meus?.length && <button className="btn" type="button" onClick={() => { setEditando(null); setDor([]) }}>Voltar</button>}
            </div>
          </form>}
      </div>
      {editando && <div className="bkm">
        <h3 style={{ fontSize: 20, fontWeight: 800 }}>Onde está doendo?</h3>
        <p className="hint" style={{ margin: '4px 0 0' }}>Toque nos dentes que doem. Pode marcar mais de um.</p>
        <Odontograma te={te} onToque={alternaDente} />
        <div className="chips">{dor.length ? [...dor].sort((a, b) => a - b).map(n => <span key={n} className="chip" style={{ borderColor: 'var(--acc)' }}>Dente {n} · {nomeDente(n)}</span>)
          : <span className="hint">Nenhum dente marcado. Se não souber qual é, tudo bem.</span>}</div>
      </div>}
    </div>
  </div></section>
}

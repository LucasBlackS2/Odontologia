import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppCtx, type Ctx } from './contexto'
import { ApiStore, detectarStore, type Store } from './data/store'
import type { Clinica, Paciente, Pedido } from './data/types'
import { carimbo, copia, novoId } from './lib/util'
import { pacientesExemplo } from './lib/exemplos'
import { Centro, ListaLateral, Painel } from './components/Atendimento'
import { Agenda, Historico } from './components/AgendaHistorico'
import { ListaPacientes } from './components/ListaPacientes'
import { Pedidos } from './components/Pedidos'
import { Agendar } from './components/Agendar'
import { Login } from './components/Login'
import { DialogoConfirmar, DialogoPaciente, DialogoPerfil, type Pergunta } from './components/Dialogos'

type Rota = 'atendimento' | 'pacientes' | 'pedidos' | 'agendar'
const lerRota = (): Rota => { const h = location.hash.slice(1); return (['pacientes', 'pedidos', 'agendar'] as Rota[]).includes(h as Rota) ? h as Rota : 'atendimento' }
const ATIVOS = ['pendente', 'remarcar', 'confirmado']
const INATIVIDADE = 15 * 60 * 1000

export default function App() {
  const [store, setStore] = useState<Store | null>(null)
  const [rota, setRota] = useState<Rota>(lerRota)
  const [configurado, setConfigurado] = useState<boolean | null>(null)
  const [logado, setLogado] = useState(false)
  const [pacientes, setPacientes] = useState<Record<string, Paciente>>({})
  const [pedidos, setPedidosEstado] = useState<Pedido[]>([])
  const [clinica, setClinica] = useState<Clinica | null>(null)
  const [sel, setSelEstado] = useState<string | null>(null)
  const [dente, setDente] = useState<number | null>(null)
  const [aviso, setAviso] = useState<{ msg: string; desfazer?: () => void } | null>(null)
  const [pergunta, setPergunta] = useState<Pergunta | null>(null)
  const [editando, setEditando] = useState<{ p: Paciente | null } | null>(null)
  const [perfil, setPerfil] = useState(false)
  const filas = useRef<Record<string, Promise<unknown>>>({})
  const pendentes = useRef(0)

  // ---------- início: servidor ou navegador
  useEffect(() => {
    detectarStore().then(async s => {
      if (s instanceof ApiStore) s.onExpirou = () => { setLogado(false); setPacientes({}); setPedidosEstado([]) }
      setStore(s)
      setLogado(s.logado())
      setConfigurado(await s.configurado().catch(() => true))
      s.clinicaPublica().then(setClinica).catch(() => {})
    })
    const h = () => setRota(lerRota())
    addEventListener('hashchange', h)
    return () => removeEventListener('hashchange', h)
  }, [])

  const toast = useCallback((msg: string, desfazer?: () => void) => setAviso({ msg, desfazer }), [])
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(null), aviso.desfazer ? 6000 : 3500); return () => clearTimeout(t) }, [aviso])

  const recarregar = useCallback(async () => {
    if (!store || !store.logado()) return
    try {
      const d = await store.carregar()
      if (pendentes.current) return // não sobrescreve uma gravação em andamento
      setPacientes(Object.fromEntries(d.pacientes.map(p => [p.id, p])))
      setPedidosEstado(d.pedidos)
      if (d.clinica) setClinica(d.clinica)
    } catch (e) { toast((e as Error).message) }
  }, [store, toast])

  useEffect(() => { if (logado) recarregar() }, [logado, recarregar])
  // No servidor, atualiza a cada 20 s para ver pedidos novos.
  useEffect(() => {
    if (!store || store.modo !== 'api' || !logado) return
    const t = setInterval(() => { if (!document.hidden && rota !== 'agendar') recarregar() }, 20000)
    return () => clearInterval(t)
  }, [store, logado, rota, recarregar])
  // Sai sozinho depois de 15 minutos sem uso.
  useEffect(() => {
    if (!logado || !store) return
    let t = setTimeout(sair, INATIVIDADE)
    const mexeu = () => { clearTimeout(t); t = setTimeout(sair, INATIVIDADE) }
    function sair() { if (lerRota() === 'agendar') return; store!.sair(); setLogado(false); toast('Saiu após 15 minutos sem uso') }
    addEventListener('pointerdown', mexeu); addEventListener('keydown', mexeu)
    return () => { clearTimeout(t); removeEventListener('pointerdown', mexeu); removeEventListener('keydown', mexeu) }
  }, [logado, store, toast])
  // Sem servidor, pede o perfil na primeira vez.
  useEffect(() => { if (logado && store?.modo === 'local' && !clinica && rota !== 'agendar') setPerfil(true) }, [logado]) // eslint-disable-line react-hooks/exhaustive-deps

  const ctx: Ctx | null = useMemo(() => {
    if (!store) return null
    const salvarPaciente = (p: Paciente) => {
      setPacientes(prev => ({ ...prev, [p.id]: p }))
      pendentes.current++
      filas.current[p.id] = (filas.current[p.id] || Promise.resolve()).then(() => store.salvarPaciente(p))
        .catch(e => { toast((e as Error).message); if ((e as { status?: number }).status === 409) setTimeout(recarregar, 0) })
        .finally(() => { pendentes.current-- })
    }
    return {
      store, pacientes, pedidos, clinica, sel, dente, toast, recarregar, salvarPaciente,
      setSel: (id, d = null) => { setSelEstado(id); setDente(d) },
      setDente,
      confirmar: (titulo, msg, rotulo = 'Excluir') => new Promise<boolean>(res => setPergunta({ titulo, msg, rotulo, responder: sim => { setPergunta(null); res(sim) } })),
      alterar: (fn, msg) => {
        const p = sel ? pacientes[sel] : null
        if (!p) return
        const antes = copia(p), n = copia(p)
        n.te = n.te || {}; n.hi = n.hi || []; n.ap = n.ap || []
        fn(n)
        salvarPaciente(n)
        toast(msg, () => { salvarPaciente(antes); toast('Alteração desfeita') })
      },
      excluirPaciente: id => {
        setPacientes(prev => { const n = { ...prev }; delete n[id]; return n })
        if (sel === id) { setSelEstado(null); setDente(null) }
        store.excluirPaciente(id).catch(e => { toast((e as Error).message); recarregar() })
      },
      setPedidos: fn => setPedidosEstado(fn),
      setPacienteLocal: p => setPacientes(prev => ({ ...prev, [p.id]: p })),
      ocupados: (skip = []) => {
        const s = new Set<string>()
        Object.values(pacientes).forEach(p => (p.ap || []).forEach(a => { if (!a.done && a.d && a.h) s.add(a.d + ' ' + a.h) }))
        pedidos.forEach(r => { if (ATIVOS.includes(r.st)) s.add(r.d + ' ' + r.h) })
        skip.forEach(k => s.delete(k))
        return s
      },
      editarPaciente: p => setEditando({ p }),
      exemplos: () => { const ps = pacientesExemplo(); ps.forEach(salvarPaciente); setSelEstado(ps[2].id); setDente(null); toast('3 pacientes de exemplo criados') },
    }
  }, [store, pacientes, pedidos, clinica, sel, dente, toast, recarregar])

  if (!store || !ctx) return <p className="hint" style={{ padding: 40 }}>Carregando…</p>

  const paciente = rota === 'agendar'
  const bloqueado = !paciente && !logado
  const pend = pedidos.filter(r => r.st === 'pendente').length
  const salvarFicha = (dados: Partial<Paciente>) => {
    const atual = editando?.p ? pacientes[editando.p.id] : null
    const base: Paciente = atual ? copia(atual) : { id: novoId(), nome: '', te: {}, ap: [], hi: [{ t: carimbo(), n: '', a: 'Ficha criada', c: '' }], criado: carimbo() }
    if (atual && (dados.diag || '') !== (atual.diag || '')) base.hi.unshift({ t: carimbo(), n: '', a: 'Diagnóstico atualizado', c: dados.diag || '' })
    Object.assign(base, dados)
    setEditando(null)
    ctx.salvarPaciente(base)
    setSelEstado(base.id)
    if (!atual) setDente(null)
    if (rota !== 'atendimento') location.hash = '#atendimento'
    toast(atual ? 'Ficha atualizada' : 'Paciente cadastrado')
  }
  const salvarPerfil = (c: Clinica) => {
    setClinica(c); setPerfil(false)
    store.salvarClinica(c).catch(e => toast((e as Error).message))
  }
  const sair = () => { store.sair(); setLogado(false); setPacientes({}); setPedidosEstado([]); setSelEstado(null); toast(store.modo === 'api' ? 'Você saiu da área do dentista' : 'Área do dentista bloqueada') }

  return <AppCtx.Provider value={ctx}>
    <div className={paciente || bloqueado ? 'pm' : ''}>
      <header className="band"><div className="in">
        <div className="top">
          <div className="brand">
            <svg width="44" height="48" viewBox="0 0 44 48" aria-hidden="true"><path d="M22 7C15 1 3 3 3 15c0 8 4 12 5 20 1 7 3 11 6 11s4-6 5-11c1-4 2-6 3-6s2 2 3 6c1 5 2 11 5 11s5-4 6-11c1-8 5-12 5-20C41 3 29 1 22 7z" fill="#fff" /></svg>
            <div><h1>{clinica?.nome || 'Consultório'}</h1>
              <p>{paciente ? [clinica?.clinica, 'Agendamento online'].filter(Boolean).join(' · ') : [clinica?.cro, clinica?.clinica].filter(Boolean).join(' · ') || 'Odontograma e agenda'}</p></div>
          </div>
          {!paciente && !bloqueado && <div className="row">
            <button className="btn" type="button" onClick={sair}>{store.modo === 'api' ? 'Sair' : 'Bloquear'}</button>
            <button className="btn" type="button" onClick={() => setPerfil(true)}>Perfil do dentista</button></div>}
        </div>
        {!paciente && !bloqueado && <nav aria-label="Telas">
          <a href="#atendimento" aria-current={rota === 'atendimento' ? 'page' : undefined}>Atendimento</a>
          <a href="#pacientes" aria-current={rota === 'pacientes' ? 'page' : undefined}>Lista de pacientes</a>
          <a href="#pedidos" aria-current={rota === 'pedidos' ? 'page' : undefined}>Agendamentos {pend > 0 && <span className="pill">{pend}</span>}</a>
        </nav>}
      </div></header>

      {bloqueado ? <Login store={store} configurado={configurado} toast={toast} onEntrou={() => { setConfigurado(true); setLogado(true) }} />
        : paciente ? <>
          <Agendar />
          {logado && <p className="band" style={{ textAlign: 'center', paddingBlock: '8px 28px', margin: 0 }}><a href="#pedidos" style={{ color: 'var(--mute)', fontSize: 14 }}>Área do dentista</a></p>}
        </> : <>
          {rota === 'atendimento' && <div className="band" id="va"><main className="in"><ListaLateral /><Centro /><Painel /></main></div>}
          {rota === 'pacientes' && <ListaPacientes />}
          {rota === 'pedidos' && <Pedidos />}
          {(rota === 'atendimento' || rota === 'pacientes') && <section className="band sec"><div className="in">
            <div><h2>Próximos retornos</h2><Agenda /></div>
            {rota === 'atendimento' && <div><h2>{sel && pacientes[sel] ? 'Histórico de ' + pacientes[sel].nome.split(' ')[0] : 'Histórico do paciente'}</h2><Historico /></div>}
          </div></section>}
        </>}

      <DialogoPaciente aberto={!!editando} paciente={editando?.p || null} onSalvar={salvarFicha} onFechar={() => setEditando(null)} />
      <DialogoPerfil aberto={perfil} clinica={clinica} onSalvar={salvarPerfil} onFechar={() => setPerfil(false)} />
      <DialogoConfirmar pergunta={pergunta} />
      <div id="toast" role="status" className={aviso ? 'on' : ''}>
        <span>{aviso?.msg}</span>
        {aviso?.desfazer && <button type="button" onClick={() => { const f = aviso.desfazer!; setAviso(null); f() }}>Desfazer</button>}
      </div>
    </div>
  </AppCtx.Provider>
}

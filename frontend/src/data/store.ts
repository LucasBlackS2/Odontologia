import type { Clinica, Paciente, Pedido } from './types'
import { copia, novoId } from '../lib/util'
import { jaPassou } from '../lib/agenda'

/** Erro com status HTTP (0 = sem conexão). A mensagem pode ir direto para a tela. */
export class ErroApi extends Error {
  status: number
  constructor(msg: string, status: number) {
    super(msg)
    this.status = status
  }
}

export interface Credenciais {
  nome?: string
  email?: string
  senha?: string
  pin?: string
}

/**
 * Onde os dados ficam. "api" fala com o back-end Spring Boot; "local" guarda tudo no
 * navegador (para demonstração, sem servidor). As telas só conhecem esta interface.
 */
export interface Store {
  modo: 'api' | 'local'
  configurado(): Promise<boolean>
  logado(): boolean
  entrar(c: Credenciais): Promise<void>
  criarConta(c: Credenciais): Promise<void>
  sair(): void

  carregar(): Promise<{ pacientes: Paciente[]; pedidos: Pedido[]; clinica: Clinica | null }>
  salvarPaciente(p: Paciente): Promise<Paciente>
  excluirPaciente(id: string): Promise<void>
  salvarClinica(c: Clinica): Promise<Clinica>
  responderPedido(r: Pedido): Promise<Pedido>
  excluirPedido(id: string): Promise<void>
  confirmarPedido(id: string, p: Paciente): Promise<{ pedido: Pedido; paciente: Paciente }>

  clinicaPublica(): Promise<Clinica | null>
  ocupados(): Promise<string[]>
  meusPedidos(): Promise<Pedido[]>
  enviarPedido(r: Pedido): Promise<Pedido>
  cancelarPedido(r: Pedido): Promise<void>
}

const ATIVOS = ['pendente', 'remarcar', 'confirmado']
const ler = <T,>(k: string, padrao: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') ?? padrao } catch { return padrao } }
const gravar = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* cheio ou bloqueado */ } }
const sessao = {
  get: (k: string) => { try { return sessionStorage.getItem(k) || '' } catch { return '' } },
  set: (k: string, v: string) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k) } catch { /* sem sessão */ } },
}

// ---------------------------------------------------------------- servidor

export class ApiStore implements Store {
  modo = 'api' as const
  private token = sessao.get('odonto-tok')
  /** Chamado quando o token expira, para a tela voltar ao login. */
  onExpirou: () => void = () => {}

  private async req<T>(metodo: string, caminho: string, corpo?: unknown, publico = false): Promise<T> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' }
    if (!publico && this.token) h.Authorization = 'Bearer ' + this.token
    let r: Response
    try {
      r = await fetch('/api' + caminho, { method: metodo, headers: h, body: corpo === undefined ? undefined : JSON.stringify(corpo) })
    } catch {
      throw new ErroApi('Sem conexão com o servidor', 0)
    }
    const texto = await r.text()
    let json: any = null
    try { json = texto ? JSON.parse(texto) : null } catch { /* resposta sem JSON */ }
    if (r.status === 401 && !publico) {
      this.sair()
      this.onExpirou()
      throw new ErroApi('Sua sessão expirou. Entre de novo.', 401)
    }
    if (!r.ok) throw new ErroApi(json?.erro || 'Erro ' + r.status, r.status)
    return json as T
  }

  async configurado() { return (await this.req<{ configurado: boolean }>('GET', '/auth/status', undefined, true)).configurado }
  logado() { return !!this.token }
  private guardar(t: string) { this.token = t; sessao.set('odonto-tok', t) }
  async entrar(c: Credenciais) {
    const r = await this.req<{ token: string }>('POST', '/auth/login', { email: c.email, senha: c.senha }, true)
    this.guardar(r.token)
  }
  async criarConta(c: Credenciais) {
    const r = await this.req<{ token: string }>('POST', '/auth/primeiro-acesso', { nome: c.nome, email: c.email, senha: c.senha }, true)
    this.guardar(r.token)
  }
  sair() { this.guardar('') }

  async carregar() {
    const [pacientes, pedidos, clinica] = await Promise.all([
      this.req<Paciente[]>('GET', '/pacientes'),
      this.req<Pedido[]>('GET', '/pedidos'),
      this.req<Clinica>('GET', '/clinica'),
    ])
    return { pacientes: pacientes || [], pedidos: pedidos || [], clinica: clinica?.nome ? clinica : null }
  }
  salvarPaciente(p: Paciente) { return this.req<Paciente>('PUT', '/pacientes/' + encodeURIComponent(p.id), p) }
  async excluirPaciente(id: string) { await this.req('DELETE', '/pacientes/' + encodeURIComponent(id)) }
  salvarClinica(c: Clinica) { return this.req<Clinica>('PUT', '/clinica', c) }
  responderPedido(r: Pedido) {
    return this.req<Pedido>('PUT', '/pedidos/' + encodeURIComponent(r.id), { st: r.st, d: r.d, h: r.h, resp: r.resp || '' })
  }
  async excluirPedido(id: string) { await this.req('DELETE', '/pedidos/' + encodeURIComponent(id)) }
  confirmarPedido(id: string, paciente: Paciente) {
    return this.req<{ pedido: Pedido; paciente: Paciente }>('POST', '/pedidos/' + encodeURIComponent(id) + '/confirmar', { paciente })
  }

  async clinicaPublica() {
    const c = await this.req<Clinica>('GET', '/public/clinica', undefined, true)
    return c?.nome ? c : null
  }
  async ocupados() { return (await this.req<{ ocupados: string[] }>('GET', '/public/agenda', undefined, true)).ocupados || [] }

  private codigos(): string[] { return ler('odonto-meus-pedidos', []) }
  private setCodigos(c: string[]) { gravar('odonto-meus-pedidos', [...new Set(c)]) }
  async meusPedidos() {
    const cods = this.codigos()
    if (!cods.length) return []
    const lista = await this.req<Pedido[]>('POST', '/public/pedidos/consulta', cods, true)
    this.setCodigos(lista.map(x => x.codigo!))
    return lista
  }
  async enviarPedido(r: Pedido) {
    const salvo = r.codigo
      ? await this.req<Pedido>('PUT', '/public/pedidos/' + encodeURIComponent(r.codigo), r, true)
      : await this.req<Pedido>('POST', '/public/pedidos', r, true)
    this.setCodigos([...this.codigos(), salvo.codigo!])
    return salvo
  }
  async cancelarPedido(r: Pedido) {
    await this.req('DELETE', '/public/pedidos/' + encodeURIComponent(r.codigo || ''), undefined, true)
    this.setCodigos(this.codigos().filter(c => c !== r.codigo))
  }
}

// ---------------------------------------------------------------- navegador

const LS = 'odonto-mvp-v1'
const LSR = 'odonto-pedidos-v2'

async function sha(t: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('odonto-pin:' + t))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}

export class LocalStore implements Store {
  modo = 'local' as const
  private falhas = 0
  private esperaAte = 0

  private dados() { return ler<{ p?: Record<string, Paciente>; cfg?: Clinica | null }>(LS, {}) }
  private salvarDados(p: Record<string, Paciente>, cfg: Clinica | null) { gravar(LS, { p, cfg }) }
  private pedidos(): Pedido[] {
    const docs = ler<Record<string, { lista?: Pedido[] }>>(LSR, {})
    return Object.values(docs).flatMap(d => d.lista || [])
  }
  private salvarPedidos(l: Pedido[]) { gravar(LSR, { local: { lista: l } }) }

  async configurado() { try { return !!localStorage.getItem('odonto-pin') } catch { return false } }
  logado() { return sessao.get('odonto-ok') === '1' }
  async entrar(c: Credenciais) {
    if (Date.now() < this.esperaAte) throw new ErroApi('Muitas tentativas. Aguarde alguns segundos.', 429)
    const salvo = localStorage.getItem('odonto-pin')
    if (salvo && (await sha(c.pin || '')) === salvo) { this.falhas = 0; sessao.set('odonto-ok', '1'); return }
    if (++this.falhas >= 5) { this.falhas = 0; this.esperaAte = Date.now() + 30000; throw new ErroApi('PIN incorreto. Tente de novo em 30 segundos.', 429) }
    throw new ErroApi('PIN incorreto', 401)
  }
  async criarConta(c: Credenciais) {
    if (!/^\d{4,6}$/.test(c.pin || '')) throw new ErroApi('O PIN tem de 4 a 6 números', 400)
    localStorage.setItem('odonto-pin', await sha(c.pin!))
    sessao.set('odonto-ok', '1')
  }
  sair() { sessao.set('odonto-ok', '') }

  async carregar() {
    const d = this.dados()
    return { pacientes: Object.values(d.p || {}), pedidos: this.pedidos(), clinica: d.cfg || null }
  }
  async salvarPaciente(p: Paciente) {
    const d = this.dados(), todos = { ...(d.p || {}), [p.id]: copia(p) }
    this.salvarDados(todos, d.cfg || null)
    return p
  }
  async excluirPaciente(id: string) {
    const d = this.dados(), todos = { ...(d.p || {}) }
    delete todos[id]
    this.salvarDados(todos, d.cfg || null)
  }
  async salvarClinica(c: Clinica) { const d = this.dados(); this.salvarDados(d.p || {}, c); return c }
  async responderPedido(r: Pedido) {
    this.salvarPedidos(this.pedidos().map(x => x.id === r.id ? r : x))
    return r
  }
  async excluirPedido(id: string) { this.salvarPedidos(this.pedidos().filter(x => x.id !== id)) }
  async confirmarPedido(id: string, paciente: Paciente) {
    await this.salvarPaciente(paciente)
    const pedido = { ...this.pedidos().find(x => x.id === id)!, st: 'confirmado' as const, pid: paciente.id }
    await this.responderPedido(pedido)
    return { pedido, paciente }
  }

  async clinicaPublica() { return this.dados().cfg || null }
  async ocupados() {
    const s = new Set<string>()
    Object.values(this.dados().p || {}).forEach(p => (p.ap || []).forEach(a => { if (!a.done && a.d && a.h) s.add(a.d + ' ' + a.h) }))
    this.pedidos().forEach(r => { if (ATIVOS.includes(r.st)) s.add(r.d + ' ' + r.h) })
    return [...s]
  }
  async meusPedidos() { return this.pedidos() }
  async enviarPedido(r: Pedido) {
    const antigo = this.pedidos().find(x => x.id === r.id)
    const ocupados = new Set(await this.ocupados())
    if (antigo) ocupados.delete(antigo.d + ' ' + antigo.h)
    if (ocupados.has(r.d + ' ' + r.h)) throw new ErroApi('Esse horário acabou de ser ocupado. Escolha outro.', 409)
    if (jaPassou(r.d, r.h)) throw new ErroApi('Esse horário já passou. Escolha outro.', 400)
    const salvo = { ...r, id: r.id || novoId() }
    this.salvarPedidos([...this.pedidos().filter(x => x.id !== salvo.id), salvo])
    return salvo
  }
  async cancelarPedido(r: Pedido) { await this.excluirPedido(r.id) }
}

/** Usa o servidor se a página foi aberta por ele; senão, guarda no navegador. */
export async function detectarStore(): Promise<Store> {
  if (/^https?:$/.test(location.protocol)) {
    try {
      const ac = new AbortController()
      const t = setTimeout(() => ac.abort(), 4000)
      const r = await fetch('/api/auth/status', { signal: ac.signal })
      clearTimeout(t)
      const j = r.ok ? await r.json().catch(() => null) : null
      if (j && typeof j.configurado === 'boolean') return new ApiStore()
    } catch { /* sem servidor */ }
  }
  return new LocalStore()
}

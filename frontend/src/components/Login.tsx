import { useState, type FormEvent } from 'react'
import type { Store } from '../data/store'

/** Entrada da área do dentista: e-mail e senha no servidor, ou PIN sem servidor. */
export function Login({ store, configurado, onEntrou, toast }: { store: Store; configurado: boolean | null; onEntrou(): void; toast(m: string): void }) {
  const [nome, setNome] = useState(''), [email, setEmail] = useState(''), [senha, setSenha] = useState('')
  const [pin, setPin] = useState(''), [pin2, setPin2] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const api = store.modo === 'api', criar = configurado === false

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (api) {
      if (!email || !senha) { toast('Preencha e-mail e senha'); return }
      if (criar && !nome.trim()) { toast('Informe seu nome'); return }
      if (criar && senha.length < 8) { toast('A senha precisa ter pelo menos 8 caracteres'); return }
    } else {
      if (!/^\d{4,6}$/.test(pin)) { toast('O PIN tem de 4 a 6 números'); return }
      if (criar && pin !== pin2) { toast('Os dois PINs não são iguais'); return }
    }
    setOcupado(true)
    try {
      const c = { nome: nome.trim(), email: email.trim(), senha, pin }
      await (criar ? store.criarConta(c) : store.entrar(c))
      setSenha(''); setPin(''); setPin2('')
      onEntrou()
    } catch (err) { toast((err as Error).message); setPin('') }
    finally { setOcupado(false) }
  }

  return <section className="band" id="lock">
    <form className="in lk" onSubmit={enviar}>
      <h2 style={{ fontSize: 'clamp(28px,3.4vw,40px)', fontWeight: 800 }}>
        {configurado === null ? 'Área do dentista' : criar ? (api ? 'Criar a conta do dentista' : 'Crie o PIN do dentista') : 'Área do dentista'}</h2>
      <p className="hint" style={{ margin: '8px 0 0' }}>
        {configurado === null ? 'Carregando…' : api
          ? (criar ? 'Primeiro acesso: crie o login do dentista. Este sistema tem uma única conta.' : 'Entre com seu e-mail e senha.')
          : (criar ? 'Escolha um PIN de 4 a 6 números. Ele protege as fichas e a agenda neste navegador.' : 'Digite seu PIN para ver as fichas e a agenda.')}</p>
      {configurado !== null && (api ? <>
        {criar && <><label htmlFor="ln">Seu nome</label><input id="ln" autoComplete="name" placeholder="Dra. Ana Souza" value={nome} onChange={e => setNome(e.target.value)} /></>}
        <label htmlFor="le">E-mail</label><input id="le" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} />
        <label htmlFor="ls">Senha</label><input id="ls" type="password" autoComplete={criar ? 'new-password' : 'current-password'} value={senha} onChange={e => setSenha(e.target.value)} />
      </> : <>
        <label htmlFor="lp">PIN</label><input id="lp" type="password" inputMode="numeric" maxLength={6} autoComplete="current-password" value={pin} onChange={e => setPin(e.target.value)} />
        {criar && <><label htmlFor="lp2">Repita o PIN</label><input id="lp2" type="password" inputMode="numeric" maxLength={6} autoComplete="new-password" value={pin2} onChange={e => setPin2(e.target.value)} /></>}
      </>)}
      <div className="row" style={{ marginTop: 16 }}>
        <button className="btn pri" type="submit" id="lkb" disabled={ocupado || configurado === null}>{criar ? (api ? 'Criar conta e entrar' : 'Criar PIN e entrar') : 'Entrar'}</button>
      </div>
      <p style={{ marginTop: 22 }}><a href="#agendar">Sou paciente: quero agendar uma consulta</a></p>
    </form>
  </section>
}

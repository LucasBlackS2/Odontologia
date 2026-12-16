import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { Clinica, Gravidade, Paciente } from '../data/types'
import { APARELHOS, GRAVIDADES } from '../lib/dentes'

/** <dialog> nativo aberto como modal enquanto "aberto" for true. */
function Modal({ aberto, onFechar, children }: { aberto: boolean; onFechar(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])
  return <dialog ref={ref} onClose={onFechar} onCancel={onFechar}>{children}</dialog>
}

export function DialogoPaciente({ paciente, aberto, onSalvar, onFechar }: { paciente: Paciente | null; aberto: boolean; onSalvar(dados: Partial<Paciente>): void; onFechar(): void }) {
  const [f, setF] = useState({ nome: '', tel: '', nasc: '', diag: '', grav: 'rotina' as Gravidade, apar: '', obs: '' })
  useEffect(() => {
    if (aberto) setF({ nome: paciente?.nome || '', tel: paciente?.tel || '', nasc: paciente?.nasc || '', diag: paciente?.diag || '',
      grav: paciente?.grav || 'rotina', apar: paciente?.apar || '', obs: paciente?.obs || '' })
  }, [aberto, paciente])
  const salvar = (e: FormEvent) => { e.preventDefault(); if (!f.nome.trim()) return; onSalvar({ ...f, nome: f.nome.trim(), tel: f.tel.trim(), diag: f.diag.trim(), obs: f.obs.trim() }) }
  return <Modal aberto={aberto} onFechar={onFechar}><form onSubmit={salvar}>
    <h3>{paciente ? 'Editar paciente' : 'Novo paciente'}</h3>
    <label htmlFor="pn">Nome completo</label><input id="pn" required autoComplete="off" autoFocus value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} />
    <div className="two">
      <div><label htmlFor="pt">Telefone</label><input id="pt" inputMode="tel" autoComplete="off" value={f.tel} onChange={e => setF({ ...f, tel: e.target.value })} /></div>
      <div><label htmlFor="pb">Nascimento</label><input id="pb" type="date" value={f.nasc} onChange={e => setF({ ...f, nasc: e.target.value })} /></div>
    </div>
    <label htmlFor="pd">Diagnóstico</label><textarea id="pd" placeholder="Ex.: cárie no 36 e sensibilidade no 24" value={f.diag} onChange={e => setF({ ...f, diag: e.target.value })} />
    <div className="two">
      <div><label htmlFor="pg">Gravidade</label><select id="pg" value={f.grav} onChange={e => setF({ ...f, grav: e.target.value as Gravidade })}>
        {Object.entries(GRAVIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <div><label htmlFor="pa">Aparelho</label><select id="pa" value={f.apar} onChange={e => setF({ ...f, apar: e.target.value })}>
        <option value="">Nenhum</option>{Object.entries(APARELHOS).map(([k, v]) => <option key={k} value={k}>{v.replace('Aparelho ', '')}</option>)}</select></div>
    </div>
    <label htmlFor="po">Observações (alergias, medicamentos…)</label><textarea id="po" value={f.obs} onChange={e => setF({ ...f, obs: e.target.value })} />
    <div className="row"><button className="btn" type="button" onClick={onFechar}>Cancelar</button><button className="btn pri" type="submit">Salvar</button></div>
  </form></Modal>
}

export function DialogoPerfil({ clinica, aberto, onSalvar, onFechar }: { clinica: Clinica | null; aberto: boolean; onSalvar(c: Clinica): void; onFechar(): void }) {
  const [f, setF] = useState<Clinica>({ nome: '', cro: '', clinica: '' })
  useEffect(() => { if (aberto) setF({ nome: clinica?.nome || '', cro: clinica?.cro || '', clinica: clinica?.clinica || '' }) }, [aberto, clinica])
  const salvar = (e: FormEvent) => { e.preventDefault(); if (!f.nome.trim()) return; onSalvar({ nome: f.nome.trim(), cro: f.cro?.trim(), clinica: f.clinica?.trim() }) }
  return <Modal aberto={aberto} onFechar={onFechar}><form onSubmit={salvar}>
    <h3>Perfil do dentista</h3>
    <p className="hint" style={{ margin: '6px 0 0' }}>Aparece no topo e na tela de agendamento do paciente.</p>
    <label htmlFor="cn">Nome</label><input id="cn" required placeholder="Dra. Ana Souza" autoComplete="off" value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} />
    <label htmlFor="cc">CRO</label><input id="cc" placeholder="CRO-PE 12345" autoComplete="off" value={f.cro} onChange={e => setF({ ...f, cro: e.target.value })} />
    <label htmlFor="ck">Clínica / endereço</label><input id="ck" placeholder="Consultório Sorriso, Caruaru" autoComplete="off" value={f.clinica} onChange={e => setF({ ...f, clinica: e.target.value })} />
    <div className="row"><button className="btn" type="button" onClick={onFechar}>Cancelar</button><button className="btn pri" type="submit">Salvar</button></div>
  </form></Modal>
}

export interface Pergunta { titulo: string; msg: string; rotulo: string; responder(sim: boolean): void }

export function DialogoConfirmar({ pergunta }: { pergunta: Pergunta | null }) {
  return <Modal aberto={!!pergunta} onFechar={() => pergunta?.responder(false)}>
    {pergunta && <>
      <h3>{pergunta.titulo}</h3><p className="hint">{pergunta.msg}</p>
      <div className="row"><button className="btn" type="button" onClick={() => pergunta.responder(false)}>Voltar</button>
        <button className="btn danger" type="button" onClick={() => pergunta.responder(true)}>{pergunta.rotulo}</button></div>
    </>}
  </Modal>
}

import { createContext, useContext } from 'react'
import type { Store } from './data/store'
import type { Clinica, Paciente, Pedido } from './data/types'

export interface Ctx {
  store: Store
  pacientes: Record<string, Paciente>
  pedidos: Pedido[]
  clinica: Clinica | null
  sel: string | null
  dente: number | null
  setSel(id: string | null, dente?: number | null): void
  setDente(n: number | null): void
  toast(msg: string, desfazer?: () => void): void
  confirmar(titulo: string, msg: string, rotulo?: string): Promise<boolean>
  /** Salva a ficha na hora na tela e depois no servidor ou navegador. */
  salvarPaciente(p: Paciente): void
  /** Altera o paciente selecionado com "Desfazer". */
  alterar(fn: (p: Paciente) => void, msg: string): void
  excluirPaciente(id: string): void
  setPedidos(fn: (l: Pedido[]) => Pedido[]): void
  setPacienteLocal(p: Paciente): void
  recarregar(): void
  /** Horários ocupados ("aaaa-mm-dd hh:mm"), tirando os de skip. */
  ocupados(skip?: string[]): Set<string>
  editarPaciente(p: Paciente | null): void
  exemplos(): void
}

export const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => useContext(AppCtx)!

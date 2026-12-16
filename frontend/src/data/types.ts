export type Situacao = 'saudavel' | 'carie' | 'obturado' | 'canal' | 'coroa' | 'implante' | 'extraido'
export type Gravidade = 'rotina' | 'atencao' | 'complexo'
export type StatusPedido = 'pendente' | 'remarcar' | 'confirmado' | 'recusado'

/** Marcações de um dente. "dor" só aparece na tela do paciente. */
export interface Dente {
  s?: Situacao
  sens?: boolean
  br?: boolean
  no?: string
  dor?: boolean
}

export interface Retorno {
  id: string
  d: string
  h: string
  n: number | string
  c: string
  done: boolean
}

export interface Registro {
  t: string
  n: number | string
  a: string
  c: string
}

export interface Paciente {
  id: string
  nome: string
  tel?: string
  nasc?: string
  diag?: string
  grav?: Gravidade
  apar?: string
  obs?: string
  te: Record<string, Dente>
  ap: Retorno[]
  hi: Registro[]
  criado?: string
}

export interface Pedido {
  id: string
  codigo?: string
  nome: string
  idade: string
  tel: string
  sint: string[]
  outro: string
  queixa: string
  dentes: number[]
  aparelho: boolean
  d: string
  h: string
  st: StatusPedido
  resp: string
  pid: string
  criado: string
  atual: string
}

export interface Clinica {
  nome: string
  cro?: string
  clinica?: string
}

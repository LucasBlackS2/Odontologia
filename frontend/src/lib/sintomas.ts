/** Sintomas que o paciente marca e a pré-análise que cada um sugere. */
export const SINTOMAS: [id: string, rotulo: string, nivel: number, sugestao: string][] = [
  ['frio', 'Dói com gelado', 1, 'Sensibilidade ou cárie inicial: indicativo de obturação ou dessensibilização'],
  ['doce', 'Dói com doce', 1, 'Possível cárie: indicativo de obturação'],
  ['buraco', 'Buraco ou mancha escura no dente', 1, 'Possível cárie: indicativo de obturação'],
  ['caiu', 'Obturação caiu ou quebrou', 1, 'Restauração com problema: indicativo de nova obturação'],
  ['mastigar', 'Dói ao mastigar', 1, 'Dor ao mastigar: possível cárie profunda ou trinca; avaliar obturação'],
  ['quente', 'Dói com quente', 2, 'Possível pulpite: indicativo de tratamento de canal'],
  ['lateja', 'Dor latejante que não passa', 2, 'Possível pulpite: indicativo de tratamento de canal'],
  ['noite', 'Dói à noite ou sem motivo', 2, 'Possível pulpite: indicativo de tratamento de canal'],
  ['quebrou', 'Dente quebrado ou lascado', 2, 'Dente fraturado: indicativo de restauração ou coroa'],
  ['mole', 'Dente mole', 2, 'Dente com mobilidade: avaliação da gengiva e do osso'],
  ['sangra', 'Gengiva sangra', 1, 'Gengiva inflamada: indicativo de limpeza e avaliação periodontal'],
  ['inchaco', 'Inchaço no rosto ou na gengiva', 3, 'Possível abscesso: avaliar tratamento de canal ou extração'],
  ['febre', 'Febre', 3, 'Possível infecção: atendimento urgente'],
  ['outros', 'Outros', 0, ''],
]
export const SINTOMA = Object.fromEntries(SINTOMAS.map(x => [x[0], x]))
const NIVEIS = ['Rotina', 'Rotina', 'Prioritário', 'Urgente']

export interface Analise { itens: string[]; nivel: number; rotulo: string }

export function analisar(sint?: string[], dentes?: (number | string)[], aparelho?: boolean): Analise {
  const itens: string[] = []
  let nivel = 0
  ;(sint || []).forEach(id => {
    const x = SINTOMA[id]
    if (x && x[3] && !itens.includes(x[3])) { itens.push(x[3]); nivel = Math.max(nivel, x[2]) }
  })
  const siso = (dentes || []).map(Number).filter(n => n % 10 === 8)
  if (siso.length) { itens.push('Dor no siso (' + siso.join(', ') + '): avaliar extração do 3º molar'); nivel = Math.max(nivel, 2) }
  if (aparelho) itens.push('Avaliação ortodôntica para aparelho')
  return { itens, nivel, rotulo: NIVEIS[nivel] }
}

export const queixaDe = (sint: string[], outro: string) =>
  [...sint.filter(x => x !== 'outros').map(x => SINTOMA[x][1]), outro ? 'Outros: ' + outro : ''].filter(Boolean).join(' · ')

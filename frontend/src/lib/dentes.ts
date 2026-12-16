import type { Dente, Situacao, Gravidade } from '../data/types'

export const SITUACOES: Record<Situacao, string> = {
  saudavel: 'Saudável', carie: 'Cárie', obturado: 'Obturado', canal: 'Canal',
  coroa: 'Coroa', implante: 'Implante', extraido: 'Extraído',
}
export const GRAVIDADES: Record<Gravidade, string> = { rotina: 'Rotina', atencao: 'Atenção', complexo: 'Caso complexo' }
export const APARELHOS: Record<string, string> = {
  fixo: 'Aparelho fixo metálico', estetico: 'Aparelho fixo estético', movel: 'Aparelho móvel', alinhador: 'Alinhador',
}

const TIPO: Record<number, string> = {
  1: 'incisivo central', 2: 'incisivo lateral', 3: 'canino', 4: '1º pré-molar', 5: '2º pré-molar',
  6: '1º molar', 7: '2º molar', 8: '3º molar (siso)',
}
const QUADRANTE: Record<number, string> = { 1: 'superior direito', 2: 'superior esquerdo', 3: 'inferior esquerdo', 4: 'inferior direito' }
export const nomeDente = (n: number) => TIPO[n % 10] + ' ' + QUADRANTE[Math.floor(n / 10)]

/** Largura e altura do desenho 2D por tipo de dente (último dígito). */
export const DIM: Record<number, [number, number]> = {
  1: [22, 13], 2: [18, 12], 3: [19, 16], 4: [20, 18], 5: [20, 18], 6: [28, 26], 7: [26, 25], 8: [24, 23],
}
export const UP = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28]
export const LO = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]

export interface Geo {
  n: number; i: number; up: number; a: number; cy: number; off: number
  x: number; y: number; r: number; lx: number; ly: number; bx: number; by: number
}

/** Posição de cada dente nas duas arcadas (vista de cima). */
export const GEO: Geo[] = [
  ...UP.map((n, i) => ({ n, i, up: 1, a: (192 + (i + .5) / 16 * 156) * Math.PI / 180, cy: 250, off: 270 })),
  ...LO.map((n, i) => ({ n, i, up: 0, a: (168 - (i + .5) / 16 * 156) * Math.PI / 180, cy: 270, off: 90 })),
].map(g => ({
  ...g,
  x: 200 + 150 * Math.cos(g.a), y: g.cy + 190 * Math.sin(g.a), r: g.a * 180 / Math.PI - g.off,
  lx: 200 + 184 * Math.cos(g.a), ly: g.cy + 224 * Math.sin(g.a),
  bx: 200 + 163 * Math.cos(g.a), by: g.cy + 203 * Math.sin(g.a),
}))

export const temBracket = (t?: Dente) => !!(t && t.br && t.s !== 'extraido')

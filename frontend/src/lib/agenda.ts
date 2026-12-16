import { hoje, pad } from './util'

/** Horários de atendimento: 8h às 17h30, de 30 em 30 minutos, sem o almoço (12h às 13h30). */
export const HORARIOS: string[] = []
for (let m = 8 * 60; m <= 17 * 60 + 30; m += 30) {
  if (m >= 12 * 60 && m < 13 * 60 + 30) continue
  HORARIOS.push(pad(Math.floor(m / 60)) + ':' + pad(m % 60))
}

const agoraMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes() }
const emMin = (h: string) => { const [a, b] = String(h || '0:0').split(':').map(Number); return a * 60 + b }

export const jaPassou = (d: string, h: string) => d < hoje() || (d === hoje() && emMin(h) <= agoraMin())

/** Horários livres de um dia: tira os que já passaram (com 30 min de folga) e os ocupados. */
export function horariosLivres(d: string, ocupados: Set<string>) {
  const base = d === hoje() ? HORARIOS.filter(s => emMin(s) >= agoraMin() + 30) : HORARIOS
  return base.filter(s => !d || !ocupados.has(d + ' ' + s))
}

export const pad = (n: number) => String(n).padStart(2, '0')
export const dstr = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
export const hoje = () => dstr(new Date())
export const maisDias = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return dstr(d) }
export const carimbo = () => { const d = new Date(); return hoje() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) }
export const fmt = (s?: string) => s ? String(s).slice(0, 10).split('-').reverse().join('/') : ''
export const novoId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const copia = <T,>(o: T): T => JSON.parse(JSON.stringify(o))
export const reduzMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const digitos = (s?: string) => String(s || '').replace(/\D/g, '')

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export const diaSemana = (d?: string) => {
  if (!/^\d{4}-\d\d-\d\d$/.test(d || '')) return ''
  const [y, m, x] = d!.split('-').map(Number)
  return DIAS[new Date(y, m - 1, x).getDay()]
}

export function idade(nasc?: string) {
  if (!nasc) return ''
  const [y, m, d] = nasc.split('-').map(Number)
  const [ty, tm, td] = hoje().split('-').map(Number)
  let a = ty - y
  if (tm < m || (tm === m && td < d)) a--
  return a >= 0 ? a + ' anos' : ''
}

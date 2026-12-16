import type { Paciente } from '../data/types'
import { carimbo, fmt, maisDias, novoId } from './util'

/** Três pacientes de exemplo, cada um com um diagnóstico diferente. */
export function pacientesExemplo(): Paciente[] {
  const s = carimbo(), a1 = maisDias(7), a2 = maisDias(30), a3 = maisDias(1)
  const brackets: Paciente['te'] = {}
  ;[17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37].forEach(n => { brackets[n] = { br: true } })
  return [
    { id: novoId(), nome: 'Carla Mendes (exemplo)', tel: '(81) 5555-0123', nasc: '1991-04-18', grav: 'atencao', apar: '', diag: 'Cárie no 36 e sensibilidade ao frio no 24', obs: 'Alergia a dipirona.', criado: s,
      te: { 16: { s: 'obturado', no: 'Resina oclusal' }, 26: { s: 'canal' }, 36: { s: 'carie' }, 46: { s: 'extraido' }, 11: { s: 'coroa' }, 24: { sens: true, no: 'Dor ao frio' } },
      ap: [{ id: novoId(), d: a1, h: '09:30', n: 24, c: 'Reavaliar sensibilidade ao frio', done: false }],
      hi: [{ t: s, n: 24, a: 'Retorno agendado', c: fmt(a1) + ' 09:30' }, { t: s, n: 16, a: 'Obturado', c: 'Resina oclusal' }, { t: s, n: '', a: 'Ficha criada', c: '' }] },
    { id: novoId(), nome: 'Pedro Albuquerque (exemplo)', tel: '(81) 5555-0456', nasc: '2011-09-02', grav: 'rotina', apar: 'fixo', diag: 'Má oclusão classe II com apinhamento anterior — tratamento ortodôntico', obs: '', criado: s,
      te: { ...brackets, 18: { s: 'extraido' }, 28: { s: 'extraido' } },
      ap: [{ id: novoId(), d: a2, h: '14:00', n: '', c: 'Manutenção mensal do aparelho', done: false }],
      hi: [{ t: s, n: '', a: 'Aparelho instalado', c: 'arcadas superior e inferior' }, { t: s, n: '', a: 'Ficha criada', c: '' }] },
    { id: novoId(), nome: 'Antônio Ferreira (exemplo)', tel: '(81) 5555-0789', nasc: '1958-01-27', grav: 'complexo', apar: '', diag: 'Periodontite avançada com perda dentária múltipla — reabilitação com implantes', obs: 'Hipertenso, usa losartana.', criado: s,
      te: { 36: { s: 'extraido' }, 37: { s: 'extraido' }, 46: { s: 'extraido' }, 47: { s: 'extraido' }, 16: { s: 'implante' }, 26: { s: 'implante' }, 11: { s: 'coroa' }, 21: { s: 'coroa' }, 14: { s: 'canal' }, 45: { s: 'carie' }, 31: { sens: true }, 41: { sens: true }, 25: { s: 'obturado' } },
      ap: [{ id: novoId(), d: a3, h: '10:00', n: 46, c: 'Avaliar osso para implante no 46', done: false }],
      hi: [{ t: s, n: 46, a: 'Retorno agendado', c: fmt(a3) + ' 10:00' }, { t: s, n: '', a: 'Ficha criada', c: '' }] },
  ]
}

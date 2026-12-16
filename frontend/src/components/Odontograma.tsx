import type { KeyboardEvent, ReactNode } from 'react'
import type { Dente, Situacao } from '../data/types'
import { DIM, GEO, SITUACOES, nomeDente, temBracket, type Geo } from '../lib/dentes'

const ret = (w: number, h: number, r: number, cls: string) =>
  <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={r} className={cls} />

/** Desenho de um dente visto de cima, com a marcação da situação. */
export function CorpoDente({ w, h, s, k }: { w: number; h: number; s: Situacao; k: number }) {
  const r = Math.min(w, h) * .42, m = Math.min(w, h)
  if (s === 'extraido') return <>{ret(w, h, r, 'ex')}<path d={`M${-w / 3} ${-h / 3}L${w / 3} ${h / 3}M${w / 3} ${-h / 3}L${-w / 3} ${h / 3}`} className="exx" /></>
  return <>
    {ret(w, h, r, 'tt ' + s)}
    {s !== 'coroa' && s !== 'implante' && k >= 6 && <path d={`M${-w * .3} 0H${w * .3}M0 ${-h * .3}V${h * .3}`} className="gv" />}
    {s !== 'coroa' && s !== 'implante' && k >= 4 && k < 6 && <path d={`M${-w * .28} 0H${w * .28}`} className="gv" />}
    {s === 'carie' && <circle r={m * .2} cx={w * .14} cy={-h * .1} className="cr" />}
    {s === 'obturado' && ret(w * .58, h * .5, 3, 'ob')}
    {s === 'canal' && <><circle r={m * .24} className="cn" /><circle r={m * .08} className="cn2" /></>}
    {s === 'implante' && <><circle r={m * .26} className="im" /><path d={`M${-m * .18} 0H${m * .18}`} className="im" /></>}
  </>
}

export const Amostra = ({ s }: { s: Situacao }) =>
  <svg width="30" height="26" viewBox="-15 -13 30 26" aria-hidden="true"><CorpoDente w={24} h={20} s={s} k={6} /></svg>

const transf = (g: Geo) => `translate(${g.x.toFixed(1)} ${g.y.toFixed(1)}) rotate(${g.r.toFixed(1)})`

function Arco({ cy, a1, a2, sweep }: { cy: number; a1: number; a2: number; sweep: 0 | 1 }) {
  const p = (a: number) => [(200 + 150 * Math.cos(a * Math.PI / 180)).toFixed(1), (cy + 190 * Math.sin(a * Math.PI / 180)).toFixed(1)]
  const [s, e] = [p(a1), p(a2)]
  return <path className="gum" d={`M${s[0]} ${s[1]}A150 190 0 0 ${sweep} ${e[0]} ${e[1]}`} />
}

function Aparelho({ te }: { te: Record<string, Dente> }) {
  const fios = [1, 0].map(up => GEO.filter(g => g.up === up && temBracket(te[g.n])))
  return <>
    {fios.map((gs, i) => gs.length > 1 && <polyline key={i} className="wire" points={gs.map(g => g.bx.toFixed(1) + ',' + g.by.toFixed(1)).join(' ')} />)}
    {GEO.filter(g => temBracket(te[g.n])).map(g =>
      <rect key={g.n} className="bk" x={-4} y={-4} width={8} height={8} rx={1.5} transform={`translate(${g.bx.toFixed(1)} ${g.by.toFixed(1)}) rotate(${g.r.toFixed(1)})`} />)}
  </>
}

interface Props {
  te?: Record<string, Dente>
  selecionado?: number | null
  retornos?: Set<number>
  mini?: boolean
  onToque?: (n: number) => void
}

/** Odontograma 2D: as duas arcadas sobre a gengiva, com os 32 dentes (FDI). */
export function Odontograma({ te = {}, selecionado, retornos, mini, onToque }: Props) {
  const dente = (g: Geo): ReactNode => {
    const k = g.n % 10, [w, h] = DIM[k], r = Math.min(w, h) * .42, t = te[g.n]
    const corpo = <>
      <CorpoDente w={w} h={h} s={t?.s || 'saudavel'} k={k} />
      {t?.dor && ret(w, h, r, 'dr')}
      {t?.sens && <rect x={-w / 2 - 4} y={-h / 2 - 4} width={w + 8} height={h + 8} rx={r + 4} className="sn" />}
      {selecionado === g.n && <rect x={-w / 2 - 7} y={-h / 2 - 7} width={w + 14} height={h + 14} rx={r + 7} className="sl" />}
    </>
    if (mini || !onToque) return <g key={g.n} transform={transf(g)}>{corpo}</g>
    const rotulo = `Dente ${g.n}, ${nomeDente(g.n)}${t?.s && t.s !== 'saudavel' ? ', ' + SITUACOES[t.s] : ''}${t?.sens ? ', sensível' : ''}${t?.br ? ', com aparelho' : ''}${t?.dor ? ', dói' : ''}`
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToque(g.n) } }
    return <g key={g.n} className="th" tabIndex={0} role="button" aria-label={rotulo} aria-pressed={selecionado === g.n || !!t?.dor}
      transform={transf(g)} onClick={() => onToque(g.n)} onKeyDown={tecla}>{corpo}</g>
  }
  if (mini) return <svg viewBox="20 30 360 460" aria-hidden="true"><Arco cy={250} a1={186} a2={354} sweep={1} /><Arco cy={270} a1={174} a2={6} sweep={0} />{GEO.map(dente)}<Aparelho te={te} /></svg>
  return <svg className="boca2d" viewBox="0 0 400 520" role="group" aria-label="Odontograma">
    <Arco cy={250} a1={186} a2={354} sweep={1} /><Arco cy={270} a1={174} a2={6} sweep={0} />
    <text className="cap" x="200" y="205" textAnchor="middle">Arcada superior</text>
    <text className="cap" x="200" y="322" textAnchor="middle">Arcada inferior</text>
    <text className="cap" x="8" y="264">Direito</text><text className="cap" x="392" y="264" textAnchor="end">Esquerdo</text>
    {GEO.map(dente)}
    {GEO.map(g => <text key={'l' + g.n} className={'lb' + (retornos?.has(g.n) ? ' ap' : '')} x={g.lx.toFixed(1)} y={g.ly.toFixed(1)}>{g.n}</text>)}
    <Aparelho te={te} />
  </svg>
}

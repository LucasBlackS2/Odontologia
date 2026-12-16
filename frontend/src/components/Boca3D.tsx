import { useEffect, useRef, useState } from 'react'
import type { Dente } from '../data/types'
import { CAMS, criarBoca3D, type Boca3DApi } from '../lib/boca3d'

interface Props {
  te: Record<string, Dente>
  chave: string
  selecionado: number | null
  onToque: (n: number) => void
  dica: (n: number) => string
}

/** Boca 3D com mandíbula. Arraste para girar, roda ou pinça para zoom, toque num dente. */
export function Boca3D({ te, chave, selecionado, onToque, dica }: Props) {
  const cv = useRef<HTMLCanvasElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const api = useRef<Boca3DApi | null>(null)
  const cb = useRef({ onToque, dica })
  cb.current = { onToque, dica }
  const [ok, setOk] = useState(true)
  const [abertura, setAbertura] = useState(20)

  useEffect(() => {
    const a = criarBoca3D(cv.current!, { onPick: n => cb.current.onToque(n), dica: n => cb.current.dica(n), tip: () => tip.current })
    api.current = a
    setOk(a.ok)
    return () => { a.destruir(); api.current = null }
  }, [])
  useEffect(() => { api.current?.dados(te, chave) }, [chave]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.current?.selecionar(selecionado || 0) }, [selecionado])

  const camera = (nome: string) => { api.current?.camera(nome); setAbertura(CAMS[nome][2]) }

  return <div id="v3">
    {!ok && <p className="hint" style={{ padding: '40px 20px' }}>Este aparelho não conseguiu abrir a visão 3D. Use o odontograma 2D.</p>}
    <canvas ref={cv} id="cv" role="img" aria-label="Boca 3D com mandíbula; use a visão 2D para navegar por teclado" hidden={!ok} />
    <div className="hint3">Arraste para girar · pinça ou roda para zoom · toque num dente</div>
    <div id="tip" ref={tip} />
    <div className="ctl">
      <button className="btn sm" type="button" onClick={() => camera('frente')}>Frente</button>
      <button className="btn sm" type="button" onClick={() => camera('lado')}>Lado</button>
      <button className="btn sm" type="button" onClick={() => camera('oclusal')}>Arcada inferior</button>
      <button className="btn sm" type="button" onClick={() => camera('cima')}>Arcada superior</button>
      <label htmlFor="op">Abrir boca <input type="range" id="op" min={0} max={32} value={abertura}
        onChange={e => { const v = +e.target.value; setAbertura(v); api.current?.abrir(v) }} /></label>
      <button className="btn sm" type="button" aria-label="Aproximar" onClick={() => api.current?.zoom(1.15)}>+</button>
      <button className="btn sm" type="button" aria-label="Afastar" onClick={() => api.current?.zoom(0.87)}>−</button>
    </div>
  </div>
}

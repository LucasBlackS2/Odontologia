import type { Clinica, Pedido } from '../data/types'
import { diaSemana, digitos, fmt } from './util'

export function linkWhatsApp(tel: string | undefined, msg: string) {
  let d = digitos(tel)
  if (d.length < 10) return ''
  if (d.length <= 11) d = '55' + d
  return 'https://wa.me/' + d + '?text=' + encodeURIComponent(msg)
}

export function mensagemPedido(r: Pedido, cfg: Clinica | null) {
  const n = (r.nome || '').split(' ')[0]
  const q = cfg?.nome ? ' com ' + cfg.nome : ''
  const l = cfg?.clinica ? ' Local: ' + cfg.clinica + '.' : ''
  const w = `${diaSemana(r.d)}, ${fmt(r.d)} às ${r.h}`
  if (r.st === 'confirmado') return `Olá, ${n}! Sua consulta${q} está confirmada para ${w}.${l} Chegue 10 minutos antes. Se precisar remarcar, responda esta mensagem.`
  if (r.st === 'remarcar') return `Olá, ${n}! O horário que você pediu não está disponível. Podemos atender${q} em ${w}?${r.resp ? ' ' + r.resp : ''} Responda para confirmar.`
  if (r.st === 'recusado') return `Olá, ${n}! Não conseguimos atender seu pedido de horário.${r.resp ? ' ' + r.resp : ''}`
  return `Olá, ${n}! Recebemos seu pedido de consulta para ${w}. Em breve confirmamos.`
}

export function mensagemLembrete(nome: string, d: string, h: string, cfg: Clinica | null) {
  return `Olá, ${nome.split(' ')[0]}! Lembrete da sua consulta${cfg?.nome ? ' com ' + cfg.nome : ''} em ${diaSemana(d)}, ${fmt(d)} às ${h}.${cfg?.clinica ? ' Local: ' + cfg.clinica + '.' : ''} Se precisar remarcar, responda esta mensagem.`
}

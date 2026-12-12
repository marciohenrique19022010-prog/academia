// Formatação de valores, datas e meses usada por toda a interface.
// Valores em reais, datas em dd/mm/aaaa e "hoje" no fuso da academia.

const MOEDA = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

export function formatarReais(valor) {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return 'R$ 0,00'
  return MOEDA.format(numero)
}

// Converte "1.234,56", "1234,56" ou "1234.56" em número.
// Devolve NaN quando o texto não é um valor válido.
export function lerValor(texto) {
  if (typeof texto === 'number') return texto

  const limpo = String(texto ?? '')
    .replace(/R\$/g, '')
    .replace(/\s/g, '')

  if (!limpo) return NaN

  const normal = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : limpo

  const numero = Number(normal)
  return Number.isFinite(numero) ? numero : NaN
}

// Valor pronto para editar num campo de texto.
export function valorParaCampo(valor) {
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return ''
  return numero.toFixed(2).replace('.', ',')
}

// Data de hoje no fuso America/Sao_Paulo, no formato aaaa-mm-dd.
export function hoje() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

// "2026-12-05" -> "05/12/2026". Não passa por fuso horário.
export function formatarData(valor) {
  if (!valor) return '—'

  const [ano, mes, dia] = String(valor).slice(0, 10).split('-')
  if (!ano || !mes || !dia) return '—'

  return `${dia}/${mes}/${ano}`
}

// Mês atual no formato aaaa-mm (para o seletor de mês).
export function mesDeHoje() {
  return hoje().slice(0, 7)
}

// "2026-12" -> "dezembro de 2026".
export function nomeDoMes(mesChave) {
  const [ano, mes] = String(mesChave ?? '').split('-')
  const indice = Number(mes) - 1

  if (!ano || !MESES[indice]) return '—'

  return `${MESES[indice]} de ${ano}`
}

// Primeiro e último dia do mês aaaa-mm, no formato aaaa-mm-dd.
export function primeiroDiaDoMes(mesChave) {
  return `${mesChave}-01`
}

export function ultimoDiaDoMes(mesChave) {
  const [ano, mes] = String(mesChave ?? '').split('-').map(Number)

  if (!ano || !mes) return `${mesChave}-31`

  const ultimo = new Date(Date.UTC(ano, mes, 0))
  return ultimo.toISOString().slice(0, 10)
}

// Soma dias a uma data aaaa-mm-dd e devolve aaaa-mm-dd.
export function somarDias(data, dias) {
  const [ano, mes, dia] = String(data ?? '').slice(0, 10).split('-').map(Number)

  if (!ano || !mes || !dia) return ''

  const base = new Date(Date.UTC(ano, mes - 1, dia))
  base.setUTCDate(base.getUTCDate() + dias)

  return base.toISOString().slice(0, 10)
}

// Dia do mês (1 a 31) de uma data aaaa-mm-dd.
export function diaDoMes(data) {
  const dia = Number(String(data ?? '').slice(8, 10))
  return Number.isFinite(dia) && dia > 0 ? dia : 1
}

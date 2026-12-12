// Listas em português da biblioteca de exercícios.
// Os valores são os que ficam gravados no banco (musculos_principais,
// equipamento e nivel). Use sempre estas listas na interface.

export const MUSCULOS = [
  { valor: 'abdômen', rotulo: 'Abdômen' },
  { valor: 'abdutores', rotulo: 'Abdutores' },
  { valor: 'adutores', rotulo: 'Adutores' },
  { valor: 'antebraços', rotulo: 'Antebraços' },
  { valor: 'bíceps', rotulo: 'Bíceps' },
  { valor: 'dorsais', rotulo: 'Dorsais' },
  { valor: 'glúteos', rotulo: 'Glúteos' },
  { valor: 'lombar', rotulo: 'Lombar' },
  { valor: 'meio das costas', rotulo: 'Meio das costas' },
  { valor: 'ombros', rotulo: 'Ombros' },
  { valor: 'panturrilhas', rotulo: 'Panturrilhas' },
  { valor: 'peitoral', rotulo: 'Peitoral' },
  { valor: 'pescoço', rotulo: 'Pescoço' },
  { valor: 'posteriores da coxa', rotulo: 'Posteriores da coxa' },
  { valor: 'quadríceps', rotulo: 'Quadríceps' },
  { valor: 'trapézio', rotulo: 'Trapézio' },
  { valor: 'tríceps', rotulo: 'Tríceps' },
]

export const EQUIPAMENTOS = [
  { valor: 'peso do corpo', rotulo: 'Peso do corpo' },
  { valor: 'barra', rotulo: 'Barra' },
  { valor: 'halteres', rotulo: 'Halteres' },
  { valor: 'polia', rotulo: 'Polia' },
  { valor: 'máquina', rotulo: 'Máquina' },
  { valor: 'kettlebell', rotulo: 'Kettlebell' },
  { valor: 'elásticos', rotulo: 'Elásticos' },
  { valor: 'bola suíça', rotulo: 'Bola suíça' },
  { valor: 'medicine ball', rotulo: 'Medicine ball' },
  { valor: 'barra W', rotulo: 'Barra W' },
  { valor: 'rolo de espuma', rotulo: 'Rolo de espuma' },
  { valor: 'outro', rotulo: 'Outro' },
  { valor: 'não informado', rotulo: 'Não informado' },
]

export const NIVEIS = [
  { valor: 'iniciante', rotulo: 'Iniciante' },
  { valor: 'intermediário', rotulo: 'Intermediário' },
  { valor: 'avançado', rotulo: 'Avançado' },
]

// tira acentos e deixa tudo em minúsculas (para busca e comparação)
export function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function rotuloDaLista(lista, valor, padrao) {
  const achado = lista.find((item) => item.valor === valor)

  if (achado) return achado.rotulo

  return valor ? String(valor) : padrao
}

export function rotuloMusculo(valor) {
  return rotuloDaLista(MUSCULOS, valor, '—')
}

export function rotuloEquipamento(valor) {
  return rotuloDaLista(EQUIPAMENTOS, valor, 'Não informado')
}

export function rotuloNivel(valor) {
  return rotuloDaLista(NIVEIS, valor, '—')
}

// Extrai o código do vídeo do YouTube. Devolve null quando não é YouTube.
export function codigoDoYoutube(url) {
  const texto = String(url ?? '').trim()

  const achado = texto.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/,
  )

  return achado ? achado[1] : null
}

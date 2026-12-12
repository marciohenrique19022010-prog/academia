// Monta a biblioteca em português a partir da base baixada e das traduções.
// Uso: node scripts/montar-exercicios.mjs
//
// Entrada:
//   scripts/dados/exercises-original.json
//   scripts/traducao/dicionarios.json
//   scripts/traducao/nomes-*.json  ({ "codigo": "nome em português" })
// Saída:
//   public/dados/exercicios-ptbr.json

import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const PASTA = join(RAIZ, 'scripts', 'traducao')

async function lerJson(caminho) {
  return JSON.parse(await readFile(caminho, 'utf8'))
}

// Traduz um valor pelo dicionário. Quando não acha, mantém o original.
function traduzir(dicionario, valor) {
  const chave = String(valor ?? '').trim().toLowerCase()

  if (chave in dicionario) return dicionario[chave]
  if (!chave) return null

  return String(valor).trim()
}

function traduzirLista(dicionario, lista) {
  if (!Array.isArray(lista)) return []

  return lista
    .map((item) => traduzir(dicionario, item))
    .filter((item) => item !== null)
}

async function main() {
  const exercicios = await lerJson(join(RAIZ, 'scripts', 'dados', 'exercises-original.json'))
  const dicionarios = await lerJson(join(PASTA, 'dicionarios.json'))

  // Junta todos os lotes de nomes.
  const nomes = {}
  const arquivos = (await readdir(PASTA))
    .filter((nome) => /^nomes-\d+\.json$/.test(nome))
    .sort()

  for (const arquivo of arquivos) {
    Object.assign(nomes, await lerJson(join(PASTA, arquivo)))
  }

  console.log(`${exercicios.length} exercícios na base.`)
  console.log(`${arquivos.length} lotes de nomes, ${Object.keys(nomes).length} nomes traduzidos.`)

  const saida = []
  const semTraducao = []
  const semMusculo = []

  for (const item of exercicios) {
    const nome = nomes[item.id]

    if (!nome) semTraducao.push(item.name)

    const principal = traduzirLista(dicionarios.musculos, item.primaryMuscles)

    if (principal.length === 0) semMusculo.push(item.name)

    saida.push({
      codigo_origem: item.id,
      nome: nome || item.name,
      musculos_principais: principal,
      musculos_secundarios: traduzirLista(dicionarios.musculos, item.secondaryMuscles),
      equipamento: traduzir(dicionarios.equipamento, item.equipment) || 'não informado',
      nivel: traduzir(dicionarios.nivel, item.level),
      categoria: traduzir(dicionarios.categoria, item.category),
      // Uma frase por linha. As instruções seguem em inglês por enquanto.
      instrucoes: (item.instructions || []).join('\n'),
      imagens: (item.images || []).map((caminho) => `/exercicios/${caminho}`),
    })
  }

  const destino = join(RAIZ, 'public', 'dados', 'exercicios-ptbr.json')
  await mkdir(dirname(destino), { recursive: true })
  await writeFile(destino, `${JSON.stringify(saida, null, 2)}\n`)

  console.log(`\nGerados ${saida.length} exercícios em public/dados/exercicios-ptbr.json.`)
  console.log(`Nomes sem tradução: ${semTraducao.length}`)
  if (semTraducao.length > 0) {
    console.log(semTraducao.map((nome) => `  - ${nome}`).join('\n'))
  }
  console.log(`Sem músculo principal: ${semMusculo.length}`)
}

main().catch((erro) => {
  console.error('Erro ao montar a biblioteca:', erro)
  process.exitCode = 1
})

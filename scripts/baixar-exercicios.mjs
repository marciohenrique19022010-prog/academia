// Baixa a base pública de exercícios (free-exercise-db) e as imagens.
// Uso: node scripts/baixar-exercicios.mjs
//
// - JSON: scripts/dados/exercises-original.json
// - Imagens: public/exercicios/<pasta>/<arquivo> (caminho igual ao da base)
// - No máximo 5 downloads ao mesmo tempo.
// - Pula arquivos que já existem.
// - Tenta de novo 2 vezes quando falha.

import { mkdir, writeFile, access, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/'
const ARQUIVO_JSON = join(RAIZ, 'scripts', 'dados', 'exercises-original.json')
const PASTA_IMAGENS = join(RAIZ, 'public', 'exercicios')

const LIMITE = 5
const TENTATIVAS = 3 // primeira + 2 novas tentativas

async function existe(caminho) {
  try {
    await access(caminho)
    return true
  } catch {
    return false
  }
}

async function baixarTexto(url) {
  let ultimoErro

  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa += 1) {
    try {
      const resposta = await fetch(url)

      if (!resposta.ok) {
        throw new Error(`HTTP ${resposta.status}`)
      }

      return await resposta.text()
    } catch (erro) {
      ultimoErro = erro
      if (tentativa < TENTATIVAS) {
        await new Promise((resolver) => setTimeout(resolver, 400 * tentativa))
      }
    }
  }

  throw ultimoErro
}

async function baixarArquivo(url, destino) {
  let ultimoErro

  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa += 1) {
    try {
      const resposta = await fetch(url)

      if (!resposta.ok) {
        throw new Error(`HTTP ${resposta.status}`)
      }

      const dados = Buffer.from(await resposta.arrayBuffer())

      await mkdir(dirname(destino), { recursive: true })
      await writeFile(destino, dados)
      return
    } catch (erro) {
      ultimoErro = erro
      if (tentativa < TENTATIVAS) {
        await new Promise((resolver) => setTimeout(resolver, 400 * tentativa))
      }
    }
  }

  throw ultimoErro
}

async function main() {
  console.log('Baixando a lista de exercícios…')

  const texto = await baixarTexto(`${BASE}dist/exercises.json`)
  const exercicios = JSON.parse(texto)

  await mkdir(dirname(ARQUIVO_JSON), { recursive: true })
  await writeFile(ARQUIVO_JSON, `${JSON.stringify(exercicios, null, 2)}\n`)

  console.log(
    `${exercicios.length} exercícios salvos em scripts/dados/exercises-original.json`,
  )

  // Cada imagem vem como "<pasta>/<arquivo>" no campo images.
  const imagens = []

  for (const exercicio of exercicios) {
    for (const caminho of exercicio.images || []) {
      imagens.push(caminho)
    }
  }

  const unicas = [...new Set(imagens)]
  console.log(`${unicas.length} imagens para baixar (${LIMITE} ao mesmo tempo).`)

  let baixadas = 0
  let puladas = 0
  let falhas = 0
  let proxima = 0
  let concluidas = 0

  async function trabalhar() {
    while (proxima < unicas.length) {
      const caminho = unicas[proxima]
      proxima += 1

      const destino = join(PASTA_IMAGENS, caminho)

      try {
        if (await existe(destino)) {
          puladas += 1
        } else {
          await baixarArquivo(`${BASE}exercises/${caminho}`, destino)
          baixadas += 1
        }
      } catch (erro) {
        falhas += 1
        console.warn(`\nFalhou: ${caminho} (${erro.message})`)
      }

      concluidas += 1

      if (concluidas % 50 === 0 || concluidas === unicas.length) {
        const porcento = Math.round((concluidas / unicas.length) * 100)
        console.log(
          `Progresso: ${concluidas}/${unicas.length} (${porcento}%) — ` +
            `baixadas ${baixadas}, puladas ${puladas}, falhas ${falhas}`,
        )
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(LIMITE, unicas.length) }, trabalhar),
  )

  // Resumo final.
  if (await existe(ARQUIVO_JSON)) {
    const conferido = JSON.parse(await readFile(ARQUIVO_JSON, 'utf8'))
    console.log(`\nJSON: ${conferido.length} exercícios.`)
  }

  console.log('Resumo dos downloads:')
  console.log(`  imagens baixadas: ${baixadas}`)
  console.log(`  imagens que já existiam: ${puladas}`)
  console.log(`  falhas: ${falhas}`)
  console.log(`  total de imagens: ${unicas.length}`)

  if (falhas > 0) {
    console.log('Rode o script de novo para tentar as que falharam.')
    process.exitCode = 1
  }
}

main().catch((erro) => {
  console.error('Erro ao baixar os exercícios:', erro)
  process.exitCode = 1
})

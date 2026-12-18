import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

type Item = {
  pergunta: string
  resposta?: string
  fontes?: string[]
  erro?: boolean
}

const SUGESTOES = [
  'Como eu declaro parâmetros de query?',
  'Como funciona a validação de dados com Pydantic?',
  'Como configuro o CORS no FastAPI?',
]

function linkDaFonte(arquivo: string) {
  const caminho = arquivo
    .replace(/\\/g, '/')
    .replace(/\.md$/, '')
    .replace(/\/?index$/, '')
  return `https://fastapi.tiangolo.com/${caminho}/`
}

function App() {
  const [texto, setTexto] = useState('')
  const [itens, setItens] = useState<Item[]>([])
  const [carregando, setCarregando] = useState(false)
  const ultima = useRef<HTMLElement>(null)

  useEffect(() => {
    if (itens.length > 0) {
      ultima.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [itens.length])

  async function perguntar(pergunta: string) {
    const p = pergunta.trim()
    if (p.length < 3 || carregando) return

    setTexto('')
    setCarregando(true)
    setItens((prev) => [...prev, { pergunta: p }])

    const atualizarUltimo = (dados: Partial<Item>) =>
      setItens((prev) =>
        prev.map((item, i) => (i === prev.length - 1 ? { ...item, ...dados } : item))
      )

    try {
      const res = await fetch(`${API_URL}/perguntar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pergunta: p }),
      })

      if (res.status === 429) {
        atualizarUltimo({
          erro: true,
          resposta:
            'Você atingiu o limite de perguntas por enquanto. Tente novamente mais tarde.',
        })
        return
      }

      if (!res.ok) throw new Error('erro')
      const dados = await res.json()
      atualizarUltimo({ resposta: dados.resposta, fontes: dados.fontes })
    } catch {
      atualizarUltimo({
        erro: true,
        resposta: 'Não consegui responder agora. Tente de novo em instantes.',
      })
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="pagina">
      <header className="cabecalho">
        <span className="selo">Documentação · FastAPI</span>
        <h1>
          Pergunte à <em>documentação</em>
        </h1>
        <p>
          Respostas em português, escritas apenas a partir dos trechos oficiais e sempre
          com a fonte.
        </p>
      </header>

      <main>
        {itens.length === 0 && (
          <section className="sugestoes">
            <h2 className="rotulo">Comece por aqui</h2>
            <ul>
              {SUGESTOES.map((s) => (
                <li key={s}>
                  <button onClick={() => perguntar(s)}>
                    <span>{s}</span>
                    <span className="seta">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {itens.map((item, i) => (
          <article
            key={i}
            className="entrada"
            ref={i === itens.length - 1 ? ultima : undefined}
          >
            <div className="pergunta">
              <span className="rotulo">Pergunta {String(i + 1).padStart(2, '0')}</span>
              <h2>{item.pergunta}</h2>
            </div>

            {item.resposta ? (
              <>
                <div className={`resposta ${item.erro ? 'erro' : ''}`}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.resposta}</ReactMarkdown>
                </div>
                {item.fontes && item.fontes.length > 0 && (
                  <div className="fontes">
                    <span className="rotulo">Fontes</span>
                    {item.fontes.map((f) => (
                      <a key={f} href={linkDaFonte(f)} target="_blank" rel="noreferrer">
                        {f.replace(/\\/g, '/')}
                      </a>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="pensando">Consultando a documentação</p>
            )}
          </article>
        ))}
      </main>

      <form
        className="barra"
        onSubmit={(e) => {
          e.preventDefault()
          perguntar(texto)
        }}
      >
        <div className="barra-interna">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ex.: Como eu valido um corpo de requisição?"
            maxLength={500}
            disabled={carregando}
          />
          <button type="submit" disabled={carregando || texto.trim().length < 3}>
            Perguntar →
          </button>
        </div>
        <p className="aviso">
          Baseado na documentação oficial do FastAPI. Pode errar: confira as fontes.
        </p>
      </form>
    </div>
  )
}

export default App
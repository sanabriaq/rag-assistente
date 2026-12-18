# Assistente FastAPI (RAG)

Assistente que responde dúvidas sobre o FastAPI **em português**, usando apenas a documentação oficial como base e citando as fontes de cada resposta.

**Demo:** https://rag-assistente.vercel.app/

> O back-end roda no plano gratuito do Render e dorme após 15 minutos sem uso. A primeira pergunta pode demorar cerca de 1 minuto.

## Como funciona

RAG (Retrieval-Augmented Generation): em vez de deixar o modelo responder de memória, ele só vê os trechos da documentação que combinam com a pergunta.

1. **Indexação:** a documentação do FastAPI (markdown) é dividida em ~1.500 trechos de até 1.000 caracteres.
2. **Tradução da busca:** a pergunta em português vira uma consulta curta em inglês (Claude Haiku), porque a documentação está em inglês.
3. **Recuperação:** busca por palavras-chave com BM25 retorna os 8 trechos mais relevantes.
4. **Geração:** Claude responde em português **somente** com esses trechos e diz quando não encontra a resposta.
5. **Fontes:** a API devolve os arquivos usados, e o front-end os exibe como links para a documentação.

## Tecnologias

- **Back-end:** Python, FastAPI, Pydantic, `rank-bm25`, API da Anthropic (Claude Haiku 4.5)
- **Front-end:** React, TypeScript, Vite, react-markdown
- **Deploy:** Render (API) e Vercel (site)

## Rodando localmente

Back-end:

```bash
cd back-end
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

# baixa só a documentação do FastAPI
git clone --depth 1 --filter=blob:none --sparse https://github.com/fastapi/fastapi.git dados
cd dados && git sparse-checkout set docs/en/docs && cd ..
```

Crie `back-end/.env` com sua chave (nunca suba esse arquivo):

```
ANTHROPIC_API_KEY=sua-chave-aqui
```

```bash
uvicorn main:app --reload
```

Front-end (em outro terminal):

```bash
cd front-end
npm install
npm run dev
```

Abra http://localhost:5173.

## Abrindo o projeto no dia a dia

Depois da primeira instalação, são só dois terminais abertos na pasta do projeto.

**Terminal 1 (back-end):**

```bash
cd back-end
.venv\Scripts\activate
uvicorn main:app --reload
```

Quando aparecer `Application startup complete`, o back-end está no ar em http://127.0.0.1:8000. A tela de testes fica em http://127.0.0.1:8000/docs.

**Terminal 2 (front-end):**

```bash
cd front-end
npm run dev
```

Abra http://localhost:5173 no navegador.

Para encerrar, aperte `Ctrl + C` em cada terminal.

**Se algo der errado:**

- `uvicorn` não é reconhecido: o ambiente virtual não está ativo. Rode `.venv\Scripts\activate` e confira o `(.venv)` no início da linha.
- Erro `401` ao perguntar: a chave no `back-end/.env` está errada. Ela deve começar com `sk-ant-` e não ter aspas nem espaços. Depois de editar o `.env`, reinicie o `uvicorn`.
- Erro ao carregar os trechos: a pasta `back-end/dados` não existe. Rode de novo o `git clone` com o `sparse-checkout` da seção anterior.
- O site abre, mas as perguntas falham: o back-end não está rodando, ou o front-end não consegue alcançá-lo.

## Variáveis de ambiente

| Variável | Onde | Para quê |
|---|---|---|
| `ANTHROPIC_API_KEY` | Render / `.env` | Chave da API (segredo, nunca no front-end) |
| `ORIGENS_PERMITIDAS` | Render | Domínios liberados no CORS, separados por vírgula |
| `VITE_API_URL` | Vercel | Endereço público da API |

## Limitações e próximos passos

- A busca por palavras-chave (BM25) não entende sinônimos; busca semântica com embeddings deve melhorar a qualidade.
- Cada pergunta usa duas chamadas ao modelo (tradução da busca + resposta).
- Há limite de perguntas por pessoa e por dia, para controlar custos.
- Sem memória de conversa: cada pergunta é independente.
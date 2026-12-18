import os
import time
from collections import defaultdict, deque

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import anthropic

from rag import buscar

load_dotenv()

app = FastAPI()

origens = os.getenv("ORIGENS_PERMITIDAS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origens,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = anthropic.Anthropic()
MODELO = "claude-haiku-4-5-20251001"

LIMITE_POR_HORA = 15
LIMITE_POR_DIA = 300
historico_ip = defaultdict(deque)
historico_global = deque()


def checar_limite(request: Request):
    agora = time.time()
    encaminhado = request.headers.get("x-forwarded-for")
    ip = encaminhado.split(",")[0].strip() if encaminhado else request.client.host

    fila = historico_ip[ip]
    while fila and agora - fila[0] > 3600:
        fila.popleft()
    while historico_global and agora - historico_global[0] > 86400:
        historico_global.popleft()

    if len(fila) >= LIMITE_POR_HORA or len(historico_global) >= LIMITE_POR_DIA:
        raise HTTPException(
            status_code=429,
            detail="Limite de perguntas atingido. Tente novamente mais tarde.",
        )

    fila.append(agora)
    historico_global.append(agora)


class Pergunta(BaseModel):
    pergunta: str = Field(min_length=3, max_length=500)


def gerar_consulta_em_ingles(pergunta: str) -> str:
    resposta = client.messages.create(
        model=MODELO,
        max_tokens=100,
        system=(
            "Convert the user's question into a short English search query "
            "with the key technical terms. Reply with the query only."
        ),
        messages=[{"role": "user", "content": pergunta}],
    )
    return resposta.content[0].text.strip()


@app.get("/")
def raiz():
    return {"status": "ok"}


@app.post("/perguntar")
def perguntar(req: Pergunta, request: Request):
    checar_limite(request)

    consulta = gerar_consulta_em_ingles(req.pergunta)
    achados = buscar(consulta, k=8)
    contexto = "\n\n---\n\n".join(f"[{t['arquivo']}]\n{t['texto']}" for t in achados)

    resposta = client.messages.create(
        model=MODELO,
        max_tokens=1024,
        system=(
            "Você é um assistente que responde dúvidas sobre o FastAPI usando "
            "APENAS os trechos da documentação fornecidos. Responda em português "
            "do Brasil. Se os trechos não trazem a resposta, diga que não "
            "encontrou na documentação. Não invente."
        ),
        messages=[
            {
                "role": "user",
                "content": f"Trechos da documentação:\n\n{contexto}\n\nPergunta: {req.pergunta}",
            }
        ],
    )

    fontes = sorted({t["arquivo"] for t in achados})
    return {"resposta": resposta.content[0].text, "fontes": fontes}
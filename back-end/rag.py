import re
from pathlib import Path

from rank_bm25 import BM25Okapi

PASTA_DOCS = Path(__file__).parent / "dados" / "docs" / "en" / "docs"


def tokenizar(texto: str) -> list[str]:
    return re.findall(r"\w+", texto.lower())


def dividir_em_trechos(texto: str, limite: int = 1000) -> list[str]:
    trechos = []
    atual = ""
    for paragrafo in texto.split("\n\n"):
        if len(atual) + len(paragrafo) > limite and atual:
            trechos.append(atual.strip())
            atual = ""
        atual += paragrafo + "\n\n"
    if atual.strip():
        trechos.append(atual.strip())
    return trechos


trechos = []
for arquivo in PASTA_DOCS.rglob("*.md"):
    if arquivo.name == "release-notes.md":
        continue
    texto = arquivo.read_text(encoding="utf-8")
    for pedaco in dividir_em_trechos(texto):
        trechos.append({
            "arquivo": str(arquivo.relative_to(PASTA_DOCS)),
            "texto": pedaco,
        })

indice = BM25Okapi([tokenizar(t["texto"]) for t in trechos])


def buscar(pergunta: str, k: int = 4) -> list[dict]:
    pontuacoes = indice.get_scores(tokenizar(pergunta))
    melhores = sorted(range(len(trechos)), key=lambda i: pontuacoes[i], reverse=True)[:k]
    return [trechos[i] for i in melhores]


if __name__ == "__main__":
    print(len(trechos), "trechos carregados")
    for r in buscar("How do I declare query parameters?"):
        print(r["arquivo"])
        print(r["texto"][:200])
        print("---")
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
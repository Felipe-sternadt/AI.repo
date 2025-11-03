# Repo Insight AI

Plataforma SaaS com frontend em React + TailwindCSS e backend em Node.js/Express integrada a modelos da OpenAI para gerar relatórios técnicos rigorosos sobre repositórios GitHub.

## Como o projeto está estruturado

- `client/` — Aplicação React construída com Vite e TailwindCSS.
- `server/` — API Express responsável por clonar repositórios, extrair arquivos relevantes e solicitar o relatório técnico à IA.

## Pré-requisitos

- Node.js 18 ou superior
- npm ou pnpm
- Git instalado e disponível no `PATH`
- Chave válida da OpenAI para habilitar a geração de relatórios

## Passos para iniciar em desenvolvimento

1. Instale as dependências:

   ```bash
   cd client && npm install
   cd ../server && npm install
   ```

2. Configure as variáveis de ambiente:

   ```bash
   cp server/.env.example server/.env
   # edite server/.env e informe OPENAI_API_KEY
   ```

3. Inicie o backend:

   ```bash
   cd server
   npm run dev
   ```

4. Inicie o frontend em outro terminal:

   ```bash
   cd client
   npm run dev
   ```

5. Acesse `http://localhost:5173` e informe a URL pública de um repositório GitHub.

## Fluxo da análise

1. O frontend envia `repoUrl` para `POST /api/analyze`.
2. O backend clona o repositório para um diretório temporário, coleta arquivos-chave e detecta tecnologias.
3. Os arquivos são enviados ao modelo da OpenAI (quando configurado) que responde um relatório estruturado.
4. O relatório é retornado ao frontend e exibido em seções (Resumo, Feedbacks, Riscos, Diagnóstico e Nota Final).

## Próximos passos sugeridos

- Persistir histórico das análises (ex.: PostgreSQL, MongoDB).
- Adicionar autenticação e diferentes planos de uso.
- Exportar relatório em PDF e envio de notificações por e-mail.
- Implementar fila/background jobs para análises pesadas.
- Expandir heurísticas de detecção da stack e análise estática.

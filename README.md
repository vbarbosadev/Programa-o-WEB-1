# StudyHub

StudyHub é um sistema web para organização de materiais de estudo, com frontend em HTML/CSS/JS puros e backend em Node.js + Express com PostgreSQL.

## Requisitos

- Node.js 22+
- Docker Desktop

## Como rodar

1. Suba o banco:

```bash
docker compose up -d
```

2. Instale as dependências:

```bash
npm install
```

3. Inicie o servidor:

```bash
npm run dev
```

4. Abra `http://localhost:3000`.

## Usuários de demonstração

O backend faz seed automático na primeira execução se o banco estiver vazio.

- `ana@studyhub.dev` / `study123`
- `bruno@studyhub.dev` / `study123`
- `clara@studyhub.dev` / `study123`

Cada usuário recebe disciplinas e materiais próprios.

## Funcionalidades

- Landing page com navegação para login e cadastro
- Cadastro de usuários
- Login funcional
- Dashboard por usuário
- Busca por título processada no backend
- Filtro por tipo processado no backend
- Filtro por disciplina processado no backend
- Adição, edição e remoção de materiais
- Cadastro e remoção de disciplinas
- Marcação de concluído
- Persistência de dados no PostgreSQL
- Links externos, inclusive links do Google Drive, salvos como URL

## Estrutura

- `frontend/`: páginas estáticas e assets
- `backend/`: API Express, conexão com banco, seed e servidor

## Configuração padrão

- Aplicação: `http://localhost:3000`
- PostgreSQL em Docker: `localhost:5433`

## Google Drive

A integração direta com Google Drive usa OAuth 2.0 e a Google Drive API com permissão limitada aos arquivos criados/selecionados pelo StudyHub.

Para rodar localmente, mantenha o arquivo de credenciais OAuth na raiz do projeto:

```text
client_secret_658133140502-p9ksvlml34g7s6ca5dj54pr36t5plitp.apps.googleusercontent.com.json
```

Esse arquivo é ignorado pelo Git e não deve ser publicado no repositório. Se quiser usar outro caminho, defina:

```bash
GOOGLE_CREDENTIALS_PATH=C:\caminho\para\client_secret.json
```

No Google Cloud Console, a credencial OAuth precisa ter este redirect URI autorizado:

```text
http://localhost:3000/api/google/callback
```

Depois de fazer login no StudyHub, use o painel "Google Drive" no dashboard para conectar a conta, buscar arquivos, enviar arquivos locais para o Drive e salvar uma pasta da disciplina.

Ao enviar um arquivo local, o StudyHub cria ou reutiliza uma pasta no Google Drive com o formato:

```text
SH - Nome da Disciplina
```

O arquivo enviado é salvo nessa pasta e também cadastrado como material no StudyHub. O botão "Salvar pasta da disciplina" cria a mesma pasta e salva um resumo Markdown com todos os materiais da disciplina.

Se a conta já estava conectada antes da funcionalidade de upload, clique em "Reconectar" para autorizar o novo escopo.

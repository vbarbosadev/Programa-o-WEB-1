# StudyHub

StudyHub e um prototipo web para organizacao de materiais de estudo, com frontend em HTML/CSS/JS puros e backend simples em Node.js + Express com PostgreSQL.

## Requisitos

- Node.js 22+
- Docker Desktop

## Como rodar

1. Suba o banco:

```bash
docker compose up -d
```

2. Instale as dependencias:

```bash
npm install
```

3. Inicie o servidor:

```bash
npm run dev
```

4. Abra `http://localhost:3000`.

## Usuarios mockados

O backend faz seed automatico na primeira execucao se o banco estiver vazio.

- `ana@studyhub.dev` / `study123`
- `bruno@studyhub.dev` / `study123`
- `clara@studyhub.dev` / `study123`

Cada usuario recebe disciplinas e materiais proprios.

## Funcionalidades

- Landing page com navegacao para login e cadastro
- Cadastro de usuarios
- Login funcional
- Dashboard por usuario
- Busca por titulo
- Filtro por tipo
- Adicao de materiais
- Marcacao de concluido
- Remocao de materiais

## Estrutura

- `frontend/`: paginas estaticas e assets
- `backend/`: API Express, conexao com banco, seed e servidor

## Configuracao padrao

- Aplicacao: `http://localhost:3000`
- PostgreSQL em Docker: `localhost:5433`

# Backend - Criador de Ebooks

API Express.js para orquestração de squads IA e automação de tarefas para geração de ebooks.

## 🚀 Quick Start

### 1. Instalar Dependências
```bash
npm install
```

### 2. Configurar Ambiente
```bash
cp .env.example .env
# Edite .env com suas configurações
```

### 3. Rodar em Desenvolvimento
```bash
npm run dev
```

O servidor estará disponível em `http://localhost:5000`

## 📡 Endpoints Disponíveis

### Squads
- `GET /api/squads` - Listar todos os squads
- `GET /api/squads/:id` - Obter detalhes de um squad
- `POST /api/squads` - Criar novo squad
- `PATCH /api/squads/:id` - Atualizar squad

### Tarefas
- `GET /api/tasks` - Listar todas as tarefas
- `GET /api/tasks?squadId=1` - Filtrar tarefas por squad
- `GET /api/tasks/:id` - Obter detalhes de uma tarefa
- `POST /api/tasks` - Criar nova tarefa
- `PATCH /api/tasks/:id` - Atualizar tarefa

### Skills
- `GET /api/skills` - Listar todas as skills
- `GET /api/skills/:id` - Obter detalhes de uma skill
- `POST /api/skills/:id/execute` - Executar uma skill

### Health Check
- `GET /api/health` - Verificar status do servidor

## 🏗️ Arquitetura

```
src/
├── index.ts          # Servidor principal
├── routes/           # Rotas da API
│   ├── squads.ts
│   ├── tasks.ts
│   └── skills.ts
├── controllers/      # Controllers (a implementar)
├── services/         # Services (a implementar)
└── models/          # Models Prisma (a implementar)
```

## 🔧 Scripts

- `npm run dev` - Rodar em desenvolvimento (ts-node)
- `npm run build` - Compilar TypeScript
- `npm start` - Rodar build compilado
- `npm run lint` - Executar ESLint

## 📦 Stack

- **Node.js** 20+
- **Express.js** 4.18
- **TypeScript** 5.3
- **Prisma ORM** (para integração com PostgreSQL)
- **CORS** para integração com frontend

## 🔗 Integração

O backend está pronto para integração com:
- Dashboard Next.js em `http://localhost:3000`
- PostgreSQL database
- Websocket (próxima fase)
- Skills opensquad

---

**Status**: 🚀 Pronto para desenvolvimento

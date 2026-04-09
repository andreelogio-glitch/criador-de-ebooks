# Documentação Unificada do Projeto 03_Criador-de-Ebooks

---

## README PRINCIPAL

# 📚 Criador de Ebooks — Geração Automática de Ebooks

## Descrição
Ferramenta/plataforma para criação e geração automatizada de ebooks. Pode ser utilizada para infoprodutos, marketing de conteúdo ou venda direta.

## Stack
- A definir conforme desenvolvimento

## Estrutura de Pastas
```
03_Criador-de-Ebooks/
├── docs/        → documentação, fluxo de geração, exemplos
├── assets/      → templates de capa, ícones, fontes
├── notas/       → ideias, roteiros, referências
└── deploy/      → configs de deploy e infraestrutura
```

## Status
🟡 Em planejamento

---
*Última atualização: Março 2026*

---

## README OPENSQUAD

# opensquad

Crie squads de agentes de IA que trabalham juntos — direto da sua IDE.

opensquad é um framework de orquestração multi-agente. Descreva o que você precisa em linguagem natural, e o opensquad cria uma equipe de agentes especializados que trabalham juntos automaticamente.

### O que é um Squad?
Um squad é uma equipe de agentes de IA que colaboram em uma tarefa. Cada agente tem um papel específico. Eles executam em pipeline com checkpoints onde o agente pausa e pede sua aprovação antes de continuar.

### Exemplos de uso
- Produção de conteúdo
- Refatoração de conteúdo
- Criação e edição de vídeos
- Análise de dados
- Planejamento de campanhas
- Roteiros de vídeos longos
- Radar de tendências
- Tutoriais e manuais

### Instalação
Pré-requisito: Node.js 20+
```bash
npx opensquad init
```

### IDEs Suportadas
- Claude Code
- Cursor
- VS Code + Copilot
- Codex (OpenAI)
- Open Code
- Antigravity

### Escritório Virtual
Gere o dashboard e sirva localmente para visualizar seus agentes em tempo real.

### Criando e Executando Squads
Use `/opensquad` para criar, rodar, editar e listar squads.

### Licença
MIT — use como quiser.

---

## README SKILLS

# Opensquad Skill Catalog

Catálogo de skills disponíveis para squads. Instale qualquer skill com:
```bash
npx opensquad install <skill-name>
```

### Exemplo de skills:
- apify: Web scraping e automação
- canva: Design automatizado
- instagram-publisher: Publicação de carrosséis no Instagram
- blotato: Agendamento de posts em múltiplas redes
- resend: Envio de emails
- image-fetcher: Busca de imagens
- image-creator: Renderização de imagens
- image-ai-generator: Geração de imagens por IA

Cada skill possui um arquivo SKILL.md com instruções e configurações.

---

## Observação
O arquivo README do dashboard não foi encontrado.

---

*Documentação unificada gerada automaticamente em 04/04/2026.*
### Dashboard Premium Dark Mode
O dashboard foi atualizado para um visual Premium Dark Mode moderno, com sidebar glass, cards premium, header e footer estilizados. Para rodar localmente:

1. Instale as dependências:
	```bash
	cd opensquad/dashboard
	npm install
	```
2. Rode o servidor de desenvolvimento:
	```bash
	npm run dev
	```
3. Acesse http://localhost:5173 para visualizar o painel premium.

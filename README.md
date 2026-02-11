# Portfolio - Vinicius Guislande

Portfolio pessoal desenvolvido com React, TypeScript, Vite e Client First (Tailwind CSS).

## Stack Tecnológica

- **Vite** - Build tool e dev server
- **React 18** + **TypeScript**
- **Client First** (Tailwind CSS framework)
- **React Router** - Roteamento para múltiplas páginas
- **React Hook Form** - Gerenciamento de formulários

## Estrutura do Projeto

```
Portfolio/
├── src/
│   ├── components/          # Componentes organizados por feature
│   │   ├── Header/
│   │   ├── Hero/
│   │   ├── Projects/
│   │   ├── About/
│   │   ├── Services/
│   │   ├── Manifesto/
│   │   ├── Contact/
│   │   └── Footer/
│   ├── pages/
│   │   ├── Home.tsx
│   │   └── Project.tsx
│   ├── assets/              # Assets de imagem/vídeo
│   ├── fonts/               # Arquivos de fonte Overused Grotesk
│   ├── styles/
│   │   └── globals.css      # Estilos globais + Client First
│   ├── App.tsx
│   └── main.tsx
├── public/
├── package.json
├── vite.config.ts
├── tailwind.config.js
└── postcss.config.js
```

## Configurações

### Container Responsivo

- **Desktop**: Container máximo 1440px com 64px de padding lateral
- **Escala até 1920px**: Container cresce proporcionalmente
- **Mobile**: Breakpoint em 768px, padding lateral reduzido para 16px

### Cores

- Background: `#00803A` (verde)
- Texto padrão: `#000` (preto)
- Texto branco: `#fff`

### Tipografia

- Fonte: Overused Grotesk
- Arquivos de fonte devem ser colocados em `src/fonts/`
- Configurar `@font-face` em `src/styles/globals.css`

## Instalação

```bash
npm install
```

## Desenvolvimento

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Preview

```bash
npm run preview
```

## Formulário de orçamento (Supabase + Telegram)

Este projeto inclui um backend alternativo (recomendado) usando **Supabase Edge Functions** + Postgres para:

- Persistir leads/orçamentos em `budget_submissions`
- Anti-spam: Turnstile (server-side) + honeypot + rate limit
- Notificação imediata via **Telegram**

### Variáveis de ambiente (local)

Crie um `.env.local` (não commitar) com:

- `VITE_TURNSTILE_SITE_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Veja `.env.example` para a lista completa.

### Motion+ (token privado)

Este repositório é público. **Não commite tokens** no código. Para instalar os pacotes Motion+ localmente/CI:

- Defina `MOTION_PLUS_TOKEN` no ambiente (não usar `VITE_*`).
- Rode `npm install` (o `postinstall` vai buscar `motion-plus` via registry privada).

Sem `MOTION_PLUS_TOKEN`, o `npm install` não falha e o projeto usa um **shim** (fallback) para `motion-plus`/`motion-plus-dom` com split básico de texto (suficiente para rodar/buildar, mas não equivale ao Motion+).

### Supabase (schema + Edge Function)

- Migração SQL: `supabase/migrations/001_create_budget_submissions.sql`
- Edge Function: `supabase/functions/submit-budget/index.ts`

Segredos da Edge Function (configurar no Supabase):

- `TURNSTILE_SECRET_KEY`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `ALLOWED_ORIGINS` (CSV; ex.: `http://localhost:5173,https://seu-dominio.com`)

O `Contact.tsx` envia diretamente para a Edge Function do Supabase. Não há endpoint Vercel (`/api/contact`) neste projeto.

## Integração com Figma

O projeto utiliza MCP do Figma para extrair especificações precisas do design:

- **Desktop Home**: node-id 89-3
- **Mobile Home**: node-id 90-242
- **File Key**: `3rfEkwiLVU6CwJMFoy4Qz0`

Durante o desenvolvimento, cada componente consulta o Figma via MCP para extrair medidas, cores e tipografia exatas.

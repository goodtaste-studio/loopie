# Loopie

App para tejedoras de crochet y knitting. React + Vite, Tailwind CSS y Supabase.

## Setup

```bash
npm install
cp .env.example .env   # y completa con tus credenciales de Supabase
npm run dev
```

## Stack

- **React + Vite** — UI y bundler
- **Tailwind CSS v4** — estilos
- **Supabase** — base de datos y autenticación (cliente en [`src/lib/supabaseClient.js`](src/lib/supabaseClient.js))

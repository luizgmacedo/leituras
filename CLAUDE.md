# Leituras

PWA pessoal (React 19 + Vite + Dexie/IndexedDB) para acompanhar leituras e metas. Código em `app/`, deploy na Vercel (conta pessoal `luizgmacedos-projects`, root `app`) a cada push na `main`.

## Estrutura (`app/src`)

Organizado **por funcionalidade**: tudo de uma funcionalidade fica na pasta dela.

| Pasta | O que tem |
|---|---|
| `app/` | `App.tsx` (navegação entre telas) e `rotas.ts` (tipos `Route`/`Go`) |
| `db/` | esquema Dexie e tipos (`db.ts`), backup JSON (`backup.ts`) |
| `features/livros/` | estante, formulário, ações do livro, releitura, unidade (páginas/pontos/capítulos); `livro/` = tela do livro dividida em partes |
| `features/catalogo/` | adicionar livro: busca por ISBN/título, capas, leitor de código de barras |
| `features/leituras/` | registrar leitura, anotações, cronômetro “Ler agora” |
| `features/metas/` | meta geral, estatísticas (totais, sequência, previsão de término) |
| `features/hoje/`, `historico/`, `ajustes/` | telas da barra de abas |
| `shared/` | datas (`dayKey`, `addDays`…), componentes visuais genéricos (`ui/`), utilitários sem regra de negócio |

## Convenções

- **Tela fina, regra fora dela.** Cada tela usa um hook de dados (`useHoje`, `useLivro`, `useHistorico`) e funções puras (`painelHoje`, `resumoLivro`, `resumoMes`) que têm testes. Regra nova vai na função pura + teste, não no JSX.
- **Escrita no banco só pelas ações** (`livros.ts`, `releitura.ts`, `leituras/leituras.ts`, `metas/meta.ts`) — testadas com `fake-indexeddb` em `livros/acoes.db.test.ts`.
- Imports com `@/` (alias para `src/`); dentro da mesma funcionalidade, caminho relativo `./`. Sem arquivos `index.ts` (barrel).
- `shared/` não importa de `features/`.
- Textos da interface em português.

## Comandos (em `app/`)

```
npm test          # vitest
npx tsc -b        # tipos
npm run build
```

## Skills de referência

Em `.claude/skills/`: `react-refactor` (pproenca/dot-skills) e `vercel-composition-patterns` (vercel-labs/agent-skills). Consulte ao reorganizar componentes ou estado.

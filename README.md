# Leituras

App pessoal (PWA para iPhone) para acompanhar leituras de livros físicos com meta diária em páginas ou minutos.

- Adicionar livro escaneando o código de barras (ISBN) — dados via CBL/BrasilAPI, Open Library e Google Books
- Registro de página atual e tempo (com cronômetro “Ler agora”)
- Meta diária, sequência de dias, calendário mensal e livros lidos no ano
- Dados ficam no aparelho (IndexedDB), com backup em JSON

```
cd app && npm install && npm run dev
npm test  # vitest
```

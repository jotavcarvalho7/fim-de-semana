# Nosso fim de semana

Joguinho 2D em pixel art que acompanha o roteiro de um fim de semana a dois.

## Rodar localmente

```
npm install
npm run dev
```

Abre em `http://localhost:5173`. Com `--host`, dá pra abrir no celular pelo IP da máquina na mesma rede.

## Publicar

Cada push na `main` publica sozinho no GitHub Pages (`.github/workflows/deploy.yml`).

## Onde mexer

- `src/config.js`: data e hora de início da aventura, resolução do jogo.
- `src/art/palette.js`: cores.
- `src/art/sprites.js`: sprites desenhados como texto (placeholders, dá pra trocar por PNG).
- `src/scenes/HomeScene.js`: a cena da tela inicial.
- `index.html` + `src/style.css` + `src/ui.js`: título, botões e contagem regressiva (HTML por cima do jogo, pra texto ficar nítido).
- `npm run icons`: regera os ícones do app em `public/icons/`.

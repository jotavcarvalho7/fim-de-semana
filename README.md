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

## Álbum online (Supabase)

As fotos ficam salvas no celular e, se o Supabase estiver configurado, também sobem para um bucket público. O álbum fica em `album.html`, ao lado do jogo.

1. Crie uma conta e um projeto grátis em https://supabase.com.
2. No projeto, abra **SQL Editor** e rode:

   ```sql
   insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
   values ('album', 'album', true, 5242880, array['image/jpeg']);

   create policy "album: enviar foto" on storage.objects
     for insert to anon with check (bucket_id = 'album');

   create policy "album: listar fotos" on storage.objects
     for select to anon using (bucket_id = 'album');
   ```

   Ninguém consegue apagar nem trocar foto: não há política de update nem delete.
3. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / publishable** para `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `src/config.js`. Essa chave é pública por natureza; nunca use a `service_role`.

Sem isso, o jogo funciona igual e o álbum fica só no celular.

## Mapa (geografia real)

O mapa é Salvador de verdade: costa e avenidas do OpenStreetMap, e o trajeto por rua entre as fases (OSRM). Tudo fica pronto em `src/data/geo.js`. Para regerar (por exemplo, depois de trocar uma fase de lugar):

1. Baixe do Overpass, numa pasta qualquer, `coast.json` (`way["natural"="coastline"]`) e `roads.json` (`way["highway"~"^(trunk|primary|secondary)$"]`), no recorte `(-13.030,-38.560,-12.945,-38.440)`, com `out geom;`.
2. Copie `scripts/coords.json` para essa pasta e ajuste a coordenada da fase que mudou.
3. `node scripts/build-geo.mjs <pasta>`

Dados © colaboradores do OpenStreetMap (ODbL).

## Onde mexer

- `src/config.js`: data e hora de início da aventura, resolução do jogo.
- `src/art/palette.js`: cores.
- `src/art/sprites.js`: sprites desenhados como texto (placeholders, dá pra trocar por PNG).
- `src/scenes/HomeScene.js`: a cena da tela inicial.
- `index.html` + `src/style.css` + `src/ui.js`: título, botões e contagem regressiva (HTML por cima do jogo, pra texto ficar nítido).
- `npm run icons`: regera os ícones do app em `public/icons/`.

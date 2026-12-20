# Conversor de vídeos Facebook / Instagram

React (Vite) + backend Node (Express), no mesmo repositório.

## Funções

- Colar link de reel/vídeo do Facebook.
- **Baixar MP4**: botão separado, só baixa o vídeo.
- **Pesquisar relacionados**: botão separado, só procura vídeos parecidos no Instagram.
- Sugestões com **% de similaridade**, barra proporcional e a conta por trás: mesmo criador, colaboração ou conta do mesmo tema + palavras do título encontradas na legenda.
- Lista ordenada do mais parecido para o menos parecido. Acima de 85%: “Pode ser o mesmo vídeo”.
- Sem busca automática ao colar o link. Um botão não dispara o outro.

## Requisitos

- Node.js 18+
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) instalado e no `PATH`
- ffmpeg (para juntar áudio/vídeo em MP4 quando necessário)

## Instalação

```bash
npm install
cp .env.example .env
npm run dev
```

Frontend: http://localhost:5173 · Backend: http://localhost:3001

Produção:

```bash
npm run build
npm start
```

Testes da similaridade:

```bash
npm test
```

## Variáveis de ambiente

Veja `.env.example`: `PORT`, `YTDLP_PATH` e `YTDLP_COOKIES_FILE` (opcional).

## Limitações honestas

- Download e busca dependem do yt-dlp e do acesso público às plataformas.
- Facebook/Instagram podem exigir login, bloquear automação ou mostrar CAPTCHA. Este projeto **não** promete bypass de login/CAPTCHA.
- Se a plataforma exigir login, o próprio usuário pode exportar seus cookies e apontar `YTDLP_COOKIES_FILE` para o arquivo local. Nunca commite cookies, tokens ou senhas.
- A busca de relacionados usa hashtags/palavras do título e descrição do vídeo do Facebook contra páginas de hashtag do Instagram; pode voltar vazia.
- A porcentagem é uma estimativa heurística, não prova de que é o mesmo vídeo.
- Use apenas com vídeos que você tem direito de baixar/reutilizar, respeitando direitos autorais e os termos das plataformas.

## Frontend GitHub Pages + API GCP via Cloudflare (grátis, sem domínio)

- Frontend: https://silveriohiago.github.io/conversor-mp4/ (workflow `.github/workflows/pages.yml`, build `VITE_BASE=/conversor-mp4/`)
- Backend REST: GCP `http://34.55.82.56:3001` (`POST /api/download`, `POST /api/related`, `GET /health`)
- Mixed content: Pages é HTTPS e não chama HTTP. Ponte HTTPS grátis = Cloudflare Worker
  `cloudflare/worker.js` em `https://conversor-mp4-api.<subdominio>.workers.dev` (sem domínio pago),
  proxy p/ o GCP com CORS p/ `https://silveriohiago.github.io`.
  Deploy: conectar Cloudflare, `npx wrangler deploy` em `cloudflare/`, depois criar a variável
  `VITE_API_URL` do repo (Settings > Secrets and variables > Actions > Variables) com a URL do Worker
  e rodar o workflow Pages de novo.
- Alternativa sem conta: Quick Tunnel na VM (`deploy/cloudflared-quick.service`),
  URL `*.trycloudflare.com` muda a cada restart.
- Limite honesto: proxy Cloudflare grátis pode cortar download que passar de ~100s.

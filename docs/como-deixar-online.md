# 🌐 Como Deixar o UFSCGuessr Online Grátis (para jogar com amigos!)

O **UFSCGuessr** foi projetado para ser 100% estático no frontend com **Multiplayer Online em Tempo Real via WebRTC (PeerJS)** — ou seja, **você não precisa pagar servidor, banco de dados nem hospedagem**!

Assim que você publicar o app em um endereço `https://...` usando qualquer uma das 3 opções gratuitas abaixo:
- ✅ **Salas Multiplayer em Tempo Real (com Código ou Link `?room=XXXX`)** funcionam automaticamente entre amigos no celular (4G/5G) e PC (Wi-Fi) de qualquer lugar!
- ✅ **Links de Desafio (`?seed=...`)** podem ser compartilhados direto no WhatsApp, Discord ou Telegram!
- ✅ **Street View 360° da UFSC** funciona sem configuração extra!

---

## ⚡ Opção 1: Netlify Drop (MAIS RÁPIDO — 30 segundos, sem Git!)

Ideal se você quer colocar o jogo no ar **agora mesmo** direto do seu computador, sem instalar Git nem configurar conta avançada.

1. Abra o terminal (PowerShell) na pasta do projeto e gere a pasta de produção `dist`:
   ```powershell
   npm.cmd run build
   ```
   *(Se estiver no Mac/Linux, use `npm run build`.)*
2. Abra **[https://app.netlify.com/drop](https://app.netlify.com/drop)** no navegador.
3. Arraste a pasta **`dist`** (criada dentro do projeto) para dentro da página do Netlify Drop.
4. Em poucos segundos, o Netlify gera um link público `https://seu-jogo.netlify.app`!
5. *(Opcional)* Crie uma conta gratuita no Netlify para reivindicar o site, mudar o nome (ex: `ufscguessr.netlify.app`) e mantê-lo online para sempre.

> 💡 O arquivo `netlify.toml` já está configurado no projeto para que links compartilhados (`?room=XXXX` e `?seed=...`) funcionem perfeitamente.

---

## ▲ Opção 2: Vercel (CLI em 1 comando ou via GitHub — domínio `.vercel.app` grátis)

A Vercel oferece hospedagem gratuita vitalícia com HTTPS automático e deploy super rápido.

### A) Pelo terminal (Vercel CLI — sem precisar de GitHub)
1. No PowerShell, dentro da pasta do projeto, execute:
   ```powershell
   npx.cmd vercel --prod
   ```
2. Faça login gratuito no navegador quando solicitado e confirme as opções padrão (o Vite e `vercel.json` são detectados automaticamente).
3. Ao final, o terminal mostra o link pronto: `https://ufscguessr.vercel.app`!

### B) Via GitHub (atualização automática a cada push)
1. Suba o projeto para um repositório no GitHub (público ou privado).
2. Acesse **[https://vercel.com/new](https://vercel.com/new)** e importe o repositório.
3. Deixe as configurações padrão (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`) e clique em **Deploy**.

> 💡 O arquivo `vercel.json` já inclui o rewrite SPA para `/index.html`.

---

## ☁️ Opção 3: Cloudflare Pages ou GitHub Pages (100% Gratuito)

### Cloudflare Pages (também aceita arrastar pasta `dist`!)
1. Gere o build com `npm.cmd run build`.
2. Acesse **[https://dash.cloudflare.com](https://dash.cloudflare.com)** → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
3. Dê um nome (ex: `ufscguessr`), arraste a pasta `dist` e clique em **Deploy site**.
4. Seu jogo fica disponível em `https://ufscguessr.pages.dev` com largura de banda ilimitada grátis.

### GitHub Pages
1. Suba o projeto para o GitHub.
2. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions** e escolha o workflow oficial para **Vite / Static HTML** (ou configure `base: './'` no `vite.config.ts` caso publique em subcaminho `/nome-do-repo/`).
3. Após o build automático, o link `https://seu-usuario.github.io/ufscguessr/` estará no ar.

---

## 🎮 Como funciona o Multiplayer depois de publicado?

1. **Quem cria a sala (Host):**
   - Abre o link público do jogo (`https://...`), clica em **Jogar com Amigos (Sala Online)** e cria uma sala.
   - Escolhe a dificuldade (**Todas / Fácil / Médio / Difícil / Impossível**), regra (**Move / No Move / NMPZ**) e tempo.
   - Clica em **Copiar Link de Convite** e manda no grupo do WhatsApp/Discord.
2. **Os amigos (Convidados):**
   - Abrem o link no celular ou computador — o código da sala já vem preenchido!
   - Digitam seu apelido e entram na sala ao vivo.
3. **Na partida:**
   - Todos jogam os **mesmos 5 locais simultaneamente**.
   - Ao final de cada rodada, o mapa mostra o **pin colorido de cada jogador** + distância e placar em tempo real!
   - No fim, todos veem o **Pódio Final** e podem jogar revanche com 1 clique.

> ⚠️ **Nota sobre `localhost`:** Se você abrir o jogo em `http://localhost:5173`, o multiplayer funciona entre abas do mesmo computador para testes, mas amigos em outros celulares/redes precisam acessar pelo link público `https://...` gerado em uma das opções acima!

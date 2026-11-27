# Estudo de Caso: GeoGuessr e Arquitetura UX/Técnica do UFSCGuessr

> **Projeto:** UFSCGuessr — Paródia fiel do GeoGuessr limitada ao Campus Universitário Reitor João David Ferreira Lima (**Campus Trindade — UFSC**, Florianópolis/SC)  
> **Stack:** React + TypeScript + Vite + Tailwind CSS v4 + Leaflet  
> **Restrição Central:** 100% gratuito, zero API Key, zero conta de faturamento (*billing*), executável direto no navegador.

---

## Sumário

1. [Visão Geral do Produto](#1-visão-geral-do-produto)
2. [Anatomia da Interface do GeoGuessr (e Adaptação UFSCGuessr)](#2-anatomia-da-interface-do-geoguessr-e-adaptação-ufscguessr)
   - [2.1 Identidade Visual Dark-Cosmic & Tokens](#21-identidade-visual-dark-cosmic--tokens)
   - [2.2 Tela Inicial / Lobby](#22-tela-inicial--lobby)
   - [2.3 HUD em Jogo (Gameplay)](#23-hud-em-jogo-gameplay)
   - [2.4 Minimapa Interativo (Canto Inferior Direito)](#24-minimapa-interativo-canto-inferior-direito)
   - [2.5 Tela de Resultado da Rodada](#25-tela-de-resultado-da-rodada)
   - [2.6 Tela de Resumo Final (5 Rodadas)](#26-tela-de-resumo-final-5-rodadas)
   - [2.7 Atalhos de Teclado e Microinterações](#27-atalhos-de-teclado-e-microinterações)
3. [Fórmula de Pontuação Calibrada para o Campus Trindade (UFSC)](#3-fórmula-de-pontuação-calibrada-para-o-campus-trindade-ufsc)
   - [3.1 Dimensões Geográficas do Campus Trindade](#31-dimensões-geográficas-do-campus-trindade)
   - [3.2 Distância Geodésica (Haversine em Metros)](#32-distância-geodésica-haversine-em-metros)
   - [3.3 Curva Exponencial Oficial vs. Calibração Micro-Campus](#33-curva-exponencial-oficial-vs-calibração-micro-campus)
   - [3.4 Tabela de Referência de Pontuação](#34-tabela-de-referência-de-pontuação)
   - [3.5 Implementação de Referência em TypeScript](#35-implementação-de-referência-em-typescript)
   - [3.6 Patentes e Medalhas de Fim de Jogo (0–25.000 pts)](#36-patentes-e-medalhas-de-fim-de-jogo-025000-pts)
4. [Integração com Mapas e Street View (Estudo Técnico)](#4-integração-com-mapas-e-street-view-estudo-técnico)
   - [4.1 Por que NÃO usar Google Maps / Street View API](#41-por-que-não-usar-google-maps--street-view-api)
   - [4.2 Arquitetura Gratuita Escolhida (Zero API Key)](#42-arquitetura-gratuita-escolhida-zero-api-key)
   - [4.3 Visualizador de Cenas e Enforçamento de Move / No Move / NMPZ](#43-visualizador-de-cenas-e-enforçamento-de-move--no-move--nmpz)
   - [4.4 Matriz Comparativa Técnica](#44-matriz-comparativa-técnica)
5. [Diretrizes de UX e Contratos para Implementação](#5-diretrizes-de-ux-e-contratos-para-implementação)

---

## 1. Visão Geral do Produto

O **GeoGuessr** consolidou uma linguagem de interface imediatamente reconhecível: imersão em tela cheia (*viewport* 100% dedicada à cena fotográfica), HUD enxuta ancorada nos cantos para maximizar a leitura visual de pistas ambientais, minimapa recolhido no canto inferior direito que se expande sob demanda, feedback imediato de precisão geográfica ao final de cada rodada e alta rejogabilidade via desafios diários e links com *seed* fixa.

O **UFSCGuessr** transporta integralmente esse loop central para a escala hiperlocal do **Campus Trindade da UFSC** (~1,6 km de extensão). Essa mudança de escala exige três adaptações fundamentais de produto:

1. **Precisão em metros (não em quilômetros):** na UFSC, distinguir a fachada do CTC da cantina do CTC ou o prédio do CCE do CFH envolve dezenas de metros; o mapa precisa iniciar já centralizado e travado no campus, com opção de alternar entre mapa de ruas/prédios (OSM) e imagem de satélite (Esri) para reconhecimento de telhados, praças e passarelas.
2. **Curva de pontuação recalibrada:** a fórmula padrão de mapas mundiais penalizaria ou perdoaria demais na escala de 1,6 km; precisamos de uma janela de 5K justa (≤ 15 m) e decaimento exponencial suave calibrado para distâncias reais entre centros de ensino.
3. **Experiência Street View sem dependência de API paga:** uso de fotos reais curadas (e panoramas 360° quando disponíveis) com pan/zoom sincronizados à bússola e grafo de vizinhança para navegação por setas no modo **Move**.

---

## 2. Anatomia da Interface do GeoGuessr (e Adaptação UFSCGuessr)

### 2.1 Identidade Visual Dark-Cosmic & Tokens

A estética moderna do GeoGuessr (2024–2026) utiliza fundos espaciais azul-violeta escuros (*dark-cosmic*), cartões translúcidos com bordas sutis, tipografia geométrica forte em caixa alta (*uppercase* + *italic* leve em chamadas principais) e alto contraste para ações primárias.

| Papel Visual | Token / Cor Hex | Uso Principal |
| :--- | :--- | :--- |
| Fundo Primário (*Deep Space*) | `#0d0c1d` | Fundo do lobby, telas de resultado e overlays |
| Superfície Elevada | `#16142c` | Cartões de modo, painel inferior de resultado, tabela resumo |
| Superfície Interativa / Borda | `#1f1c3a` | Hover de botões, seletores de regras, divisórias |
| Ação Primária (*Guess Green*) | `#56b949` → `#6cd42a` | Botão **CHUTAR / GUESS**, **JOGAR**, **PRÓXIMA RODADA** |
| Pontuação & Destaque (*Gold*) | `#feca57` | Contadores de pontos, barra de 5.000 pts, medalhas e recordes |
| Acento de Marca (*Cosmic Purple*) | `#7c5cff` | Estados ativos de regras, badges de modo, foco de teclado |
| Alerta / Timer Crítico / Norte | `#ff5252` | Últimos 10s do cronômetro, agulha Norte da bússola, distância alta |

**Tipografia:**
- **Display / Títulos / Botões:** `Montserrat` (pesos 700–900, *tracking* compacto)
- **UI / Corpo / Descrições:** `Plus Jakarta Sans` (pesos 400–700)
- **Dados Numéricos (Timer, Pontos, Coordenadas, Distância):** `JetBrains Mono` (pesos 500–700, `tabular-nums` obrigatório para evitar saltos horizontais durante animações de contagem)

---

### 2.2 Tela Inicial / Lobby

A tela inicial apresenta o universo do jogo sem poluição, combinando atmosfera cósmica (gradiente radial escuro com sutil padrão topográfico/estelar) e acesso rápido em até 2 cliques a qualquer partida.

```text
+-------------------------------------------------------------------------+
|  [LOGO UFSCGuessr]                      [Recorde Pessoal] [Como Jogar]  |
+-------------------------------------------------------------------------+
|                                                                         |
|              DESCUBRA ONDE VOCÊ ESTÁ NA UFSC TRINDADE                   |
|        5 rodadas • Fotos reais do campus • Até 25.000 pontos            |
|                                                                         |
|  +-----------------------+  +-----------------------+  +--------------+ |
|  |   CLÁSSICO (5 ROD.)   |  |   DESAFIO DIÁRIO      |  |  DESAFIAR    | |
|  |  Partida aleatória    |  |  Seed única de hoje   |  |  COM SEED    | |
|  |  pelo Campus Trindade |  |  [Status: Disponível] |  |  Link/Código | |
|  +-----------------------+  +-----------------------+  +--------------+ |
|                                                                         |
|  +-------------------------------------------------------------------+  |
|  | CONFIGURAÇÕES DA PARTIDA                                          |  |
|  | Regra:  [ Move ]  [ No Move ]  [ NMPZ ]                           |  |
|  | Tempo:  [ Sem limite ]  [ 30s ]  [ 60s ]  [ 120s ]                |  |
|  | Setor:  [ Todo o Campus ] (ou filtro opcional por categoria)      |  |
|  +-------------------------------------------------------------------+  |
|                                                                         |
|                      [  ▶  JOGAR AGORA  ]                               |
|                                                                         |
|  Últimas melhores pontuações (localStorage) • Atribuído a OSM & Esri    |
+-------------------------------------------------------------------------+
```

**Elementos obrigatórios do Lobby:**
1. **Cartões de Modo de Jogo:**
   - **Clássico (`classic`):** sorteia 5 locais únicos do catálogo via PRNG com *seed* aleatória (permitindo compartilhar depois a mesma partida).
   - **Desafio Diário (`daily`):** usa *seed* determinística derivada da data local (`UFSC-YYYY-MM-DD`). Todos os jogadores enfrentam exatamente os mesmos 5 locais na mesma ordem no dia. Exibe status ("Disponível hoje" ou "Concluído: XX.XXX / 25.000") persistido em `localStorage`.
   - **Desafio com Link / Seed (`challenge`):** permite colar um código/seed ou abrir diretamente uma URL compartilhada (ex.: `?seed=UFSC-8K3P&rule=no-move&time=60`), exibindo um banner contextual *"Você foi desafiado! Mesmos 5 locais • Regra: No Move • 60s"* com botão imediato para iniciar.
2. **Seletor de Regras de Movimento (estilo GeoGuessr competitivo):**
   - **Move:** permite arrastar a cena (pan), dar zoom e clicar nas setas de navegação para caminhar entre pontos adjacentes do campus.
   - **No Move:** permite olhar ao redor (pan) e dar zoom, mas oculta/bloqueia as setas de deslocamento.
   - **NMPZ (*No Move, Pan or Zoom*):** bloqueia totalmente deslocamento, arrasto e zoom; o jogador precisa identificar o local a partir de um único enquadramento congelado.
3. **Seletor de Cronômetro por Rodada:** `Sem limite (0)`, `30s`, `60s` e `120s`.
4. **Filtro Opcional de Categoria (modo Clássico):** Todo o Campus, Centros de Ensino, Alimentação, Esporte & Lazer, Cultura & Serviços, Marcos Icônicos (quando houver locais suficientes para 5 rodadas).

---

### 2.3 HUD em Jogo (Gameplay)

Durante a rodada, a fotografia/panorama ocupa **100% da viewport** (`100vw × 100vh`, `overflow: hidden`). Todos os elementos de interface flutuam com `pointer-events-none` nos contêineres vazios e `pointer-events-auto` apenas nos controles reais, garantindo que o arrasto da cena nunca seja bloqueado.

```text
+-------------------------------------------------------------------------+
| [← Lobby]         |  NW · · N · · NE · · E  |    +-------------------+  |
|                   +-------------------------+    | UFSC TRINDADE     |  |
| +-----+               ▲ (Bússola)                | RODADA  2 / 5     |  |
| |  +  |                                          | PONTOS  8.450     |  |
| |  -  |                                          | TEMPO   00:42     |  |
| |  ⚑  |                                          +-------------------+  |
| |  💡 |                                                                 |
| +-----+                                                                 |
|                                                                         |
|                     [ CENA INTERATIVA 360° / PAN ]                      |
|                        (Setas Move no rodapé)                           |
|                                               +-----------------------+ |
|                                               | [⤢] [📌] [🛰️] [⌖]    | |
|                                               |    MINIMAPA LEAFLET   | |
|                                               |       (Campus)        | |
|                                               +-----------------------+ |
|                                               |    CHUTAR (Espaço)    | |
+-------------------------------------------------------------------------+
```

#### A) Bússola Interativa (Topo Central)
- Fita horizontal translúcida (`backdrop-filter: blur(8px)`, largura ~240–300 px) com marcações contínuas a cada 15° e pontos cardeais/colaterais (`N`, `NE`, `E`, `SE`, `S`, `SW`, `W`, `NW`).
- Acompanhar o ângulo de visão (`yaw` em `[0°, 360°)`) em tempo real conforme o jogador arrasta a imagem horizontalmente; o ponto `N` (Norte) recebe destaque visual em vermelho/coral (`#ff5252`) para orientação instantânea com o minimapa (que tem o Norte sempre para cima).
- Um pequeno triângulo/ponteiro fixo no centro superior indica a direção exata para onde a câmera aponta (exibindo opcionalmente os graus discretamente no hover).
- No modo **NMPZ**, a bússola permanece visível apontando o `heading` fixo da foto, porém travada (sem movimento).

#### B) Pill / Bloco de Status (Canto Superior Direito)
Inspirado na clássica barra inclinada/pílula do GeoGuessr:
- **Mapa / Regra:** `"UFSC — Trindade"` + badge compacta da regra ativa (`MOVE`, `NO MOVE` ou `NMPZ`) e indicador de modo (`DIÁRIO` / `SEED`).
- **Rodada:** `X / 5`.
- **Pontuação:** soma acumulada em `JetBrains Mono` (`tabular-nums`).
- **Timer:** visível quando `timerSeconds > 0`, em contagem regressiva `MM:SS`. Abaixo de 10 segundos, assume cor `#ff5252` com pulso sutil. Ao chegar a `00:00`:
  - Se o jogador já marcou um pin no minimapa, o palpite é submetido automaticamente (comportamento fiel ao GeoGuessr moderno).
  - Se não houver pin marcado, a rodada encerra como *Tempo Esgotado* com `0 pts`.

#### C) Barra Lateral Esquerda (Controles Flutuantes)
Empilhados verticalmente em botões circulares/arredondados escuros (`rgba(13, 12, 29, 0.78)` com borda sutil):
- **Voltar ao Lobby (`←`):** abre modal curto de confirmação para não perder o progresso acidentalmente.
- **Zoom `+` e Zoom `-`:** aumentam/reduzem o fator de ampliação da cena (desabilitados visualmente com tooltip *"Bloqueado no modo NMPZ"* quando em NMPZ).
- **Voltar ao Ponto Inicial (`⚑` / Reset):** no modo **Move**, após o jogador caminhar pelas setas para pontos vizinhos, retorna imediatamente à foto e ao ângulo originais da rodada (onde está a coordenada-alvo real!). Exibe contador discreto de passos quando deslocado.
- **Dica / Sinalização (`💡`):** exibe uma pista sutil curada (`hints`) sobre o local (ex.: *"Próximo ao eixo esportivo"* ou *"Um dos maiores centros de engenharia"*) — pode ser usada livremente como recurso de acessibilidade/estudo ou marcada no resumo como *"Dica usada"*.

---

### 2.4 Minimapa Interativo (Canto Inferior Direito)

O minimapa é o componente de interação mais crítico do GeoGuessr. Sua ergonomia precisa equilibrar **visibilidade da cena** e **precisão de clique em metros**.

- **Estado Padrão (Compacto):**
  - Dimensões iniciais: ~`300px × 210px` (desktop), `opacity: 0.78`, bordas arredondadas (`12px`), sombra profunda.
  - Travado geograficamente no Campus Trindade (`maxBounds`), com centro inicial na região central do campus e zoom inicial mostrando todo o perímetro (~zoom `15.5`–`16`).
- **Expansão Inteligente no Hover:**
  - Ao passar o mouse sobre o contêiner do minimapa, ele cresce suavemente (`transition: width 220ms ease, height 220ms ease, opacity 150ms`) para o tamanho selecionado pelo usuário, com `opacity: 1`.
  - **Delay de recolhimento (~300 ms):** evita que o minimapa encolha bruscamente caso o cursor escape 2 pixels pela borda durante um clique preciso.
  - **Call obrigatório ao Leaflet:** disparar `map.invalidateSize()` durante/ao final da transição de tamanho para que novos tiles sejam carregados sem faixas cinzas.
- **Barra de Controles Integrada (topo do minimapa):**
  - **Aumentar (`↗`) / Diminuir (`↙`) tamanho:** alterna entre 3 presets de tamanho expandido:
    - *Pequeno:* `360 × 260 px`
    - *Médio (padrão expandido):* `480 × 340 px`
    - *Grande:* `640 × 460 px` (respeitando `max-width: calc(100vw - 32px)` e `max-height: calc(100vh - 160px)`)
  - **Fixar / Pin (`📌`):** trava o minimapa no estado expandido mesmo quando o mouse sai da área (muito usado por jogadores competitivos).
  - **Alternar Camada (`🗺️` Mapa / `🛰️` Satélite):** troca instantaneamente entre **OpenStreetMap** (excelente para ler nomes de blocos e ruas) e **Esri World Imagery** (excelente para identificar telhados, quadras do CDS, Praça da Cidadania e vegetação do Bosque).
  - **Recentrar (`⌖`):** reseta a câmera do minimapa para enquadrar todo o Campus Trindade.
- **Comportamento em Mobile / Telas Pequenas:**
  - Como não há `hover`, exibe um botão flutuante **"Abrir Mapa"** no canto inferior direito que abre o minimapa em gaveta/overlay (~70% da tela) com botão de recolher.
- **Marcador do Jogador & Botão "CHUTAR":**
  - Clicar em qualquer ponto do minimapa posiciona (ou reposiciona) um pin customizado de alto contraste com anel de pulso suave.
  - Logo abaixo do minimapa fica o botão full-width **"CHUTAR"** (ou **"COLOQUE SEU PIN NO MAPA"** quando inativo):
    - **Sem pin:** desabilitado (`opacity: 0.5`, fundo `#2b2847`, `cursor-not-allowed`).
    - **Com pin:** verde vibrante (`#56b949`, hover `#6cd42a`, glow suave), exibindo a dica do atalho **`ESPAÇO`**.

---

### 2.5 Tela de Resultado da Rodada

Imediatamente após confirmar o palpite (ou esgotar o tempo), a interface transita para a tela de resultado da rodada, dividida em duas zonas claras:

1. **Mapa em Destaque (~62% da altura da tela):**
   - Mapa Leaflet em largura total exibindo:
     - **Pin do Palpite** (avatar/marcador do jogador em roxo/azul).
     - **Marcador do Local Real** (bandeira quadriculada preto-e-branco/dourada estilo GeoGuessr).
     - **Linha Tracejada (`dashArray: '8, 8'`)** conectando os dois pontos, com tooltip/label centralizado mostrando a distância exata (ex.: **`38 m`** ou **`1,14 km`**).
   - Enquadramento automático suave via `map.fitBounds([guess, actual], { padding: [70, 70], maxZoom: 18 })`.
   - Mantém o seletor discreto de alternância **OSM / Satélite** para o jogador conferir o prédio real.
2. **Painel Inferior Dark-Cosmic (~38% da altura):**
   - **Contador animado de pontuação:** sobe rapidamente de `0` até a pontuação obtida (ex.: **`4.482 pontos`**), acompanhado por uma **barra de progresso horizontal `0 – 5.000`** com gradiente (vermelho → laranja → amarelo → verde/dourado).
   - **Celebração de 5K:** pontuações `= 5.000` (ou `≥ 4.900`) disparam confete discreto (`canvas-confetti`) e badge **"ACERTO PERFEITO!"**.
   - **Card de Descoberta da UFSC:** nome oficial do local (ex.: *Centro Tecnológico — CTC*), categoria, distância formatada, tempo gasto na rodada e `funFact` (curiosidade cultural/histórica sobre aquele ponto do campus).
   - **Ação Principal:** botão verde destacado **"PRÓXIMA RODADA →"** (ou **"VER RESUMO FINAL →"** na rodada 5), acionável via **`Espaço`** ou **`Enter`**.

---

### 2.6 Tela de Resumo Final (5 Rodadas)

Ao concluir a 5ª rodada, o jogador visualiza o relatório consolidado da partida:

- **Hero de Pontuação:**
  - Pontuação total em destaque gigante: **`XX.XXX / 25.000`** com barra de progresso total.
  - **Patente Temática UFSC** (ver seção 3.6), badge de novo recorde pessoal (quando aplicável), regra jogada, tempo total e distância média/total.
- **Mapa Consolidado das 5 Rodadas:**
  - Exibe todos os **5 pares de pins** numerados (`1` a `5`), suas 5 linhas tracejadas coloridas por faixa de pontuação e popups rápidos com nome do local e pontos.
  - **Interatividade cruzada:** passar o mouse ou clicar em qualquer linha da tabela destaca o par de pins correspondente no mapa e faz zoom suave até ele.
- **Tabela de Rodadas:**
  - Colunas: `#` | `Local na UFSC` | `Distância` | `Tempo` | `Pontuação` (com miniatura da barra proporcional 0–5000).
- **Ações de Compartilhamento e Rejogabilidade:**
  - **Copiar Resultado:** gera texto pronto para WhatsApp/Discord/X no formato compacto com emojis de desempenho por rodada + pontuação final + link da seed:
    ```text
    🗺️ UFSCGuessr — Campus Trindade (No Move)
    🏆 21.430 / 25.000 pts
    1️⃣ 🟩 5.000 pts (9 m) — Praça da Cidadania
    2️⃣ 🟩 4.612 pts (41 m) — Biblioteca Universitária (BU)
    3️⃣ 🟨 3.834 pts (100 m) — Lanchonete do CTC
    4️⃣ 🟩 4.705 pts (34 m) — Centro de Desportos (CDS)
    5️⃣ 🟨 3.279 pts (150 m) — Planetário da UFSC
    🔗 Jogue a mesma partida: https://.../?seed=UFSC-7X9K&rule=no-move
    ```
  - **Desafiar Amigo:** copia diretamente a URL parametrizada com a `seed`, `moveRule` e `timerSeconds`.
  - **Jogar Novamente** (nova seed aleatória mantendo preferências) e **Voltar ao Lobby**.

---

### 2.7 Atalhos de Teclado e Microinterações

| Tecla | Contexto | Ação |
| :--- | :--- | :--- |
| `Espaço` | Em jogo (com pin colocado) | Confirmar palpite (**CHUTAR**) |
| `Espaço` / `Enter` | Tela de resultado da rodada | Avançar para **Próxima Rodada** / **Resumo Final** |
| `+` / `=` e `-` | Em jogo (Move / No Move) | Zoom In / Zoom Out na cena |
| `←` / `→` | Em jogo (Move / No Move) | Girar câmera horizontalmente (atualiza bússola) |
| `R` | Em jogo (Move) | Voltar ao ponto inicial da rodada |
| `M` | Em jogo | Fixar/desafixar (pin) o minimapa expandido |
| `S` | Em jogo / Resultado | Alternar camada do mapa (OSM ↔ Satélite) |

> **Regra de segurança de foco:** todos os atalhos devem ignorar eventos quando `document.activeElement` for um `<input>`, `<textarea>` ou `<select>` (por exemplo, ao digitar uma seed no lobby).

---

## 3. Fórmula de Pontuação Calibrada para o Campus Trindade (UFSC)

### 3.1 Dimensões Geográficas do Campus Trindade

O Campus Universitário Reitor João David Ferreira Lima (Trindade, Florianópolis) possui área territorial superior a **1.000.000 m²** (~114 hectares) e mais de 411.000 m² de área construída, concentrando a Reitoria, 10 centros de ensino, BU, RU, HU, CDS e espaços culturais.

- **Bounding Box Operacional (Campus Trindade):**
  - Sul (Lat mín.): `-27.6055°` | Norte (Lat máx.): `-27.5945°`
  - Oeste (Lng mín.): `-48.5265°` | Leste (Lng máx.): `-48.5135°`
- **Extensão útil entre marcos extremos:** ~**1.600 m** (ex.: extremo do HU/CCS até extremo leste do CDS/CTC).
- **Diagonal geodésica do bounding box:** ~**1.771 m**.

---

### 3.2 Distância Geodésica (Haversine em Metros)

Para medir com exatidão a distância $d$ (em metros) entre o palpite $(\phi_1, \lambda_1)$ e o local real $(\phi_2, \lambda_2)$, utiliza-se a **fórmula de Haversine** sobre a esfera média da Terra ($R = 6.371.000\text{ m}$):

$$\Delta\phi = \phi_2 - \phi_1, \qquad \Delta\lambda = \lambda_2 - \lambda_1$$

$$a = \sin^2\!\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\!\left(\frac{\Delta\lambda}{2}\right)$$

$$c = 2 \cdot \operatorname{atan2}\!\left(\sqrt{a},\,\sqrt{1 - a}\right)$$

$$d = R \cdot c$$

*(com $\phi_1, \phi_2, \lambda_1, \lambda_2$ convertidos de graus para radianos via $\text{rad} = \text{deg} \cdot \frac{\pi}{180}$).*

Na latitude de Florianópolis ($\approx -27{,}60^\circ$), a precisão da fórmula de Haversine em distâncias de até 2 km tem erro inferior a **0,3%** (~0,5 m em 200 m), sendo instantânea e livre de dependências externas.

---

### 3.3 Curva Exponencial Oficial vs. Calibração Micro-Campus

O GeoGuessr oficial utiliza uma curva de decaimento exponencial parametrizada pela diagonal $D$ do mapa:

$$\text{Score}_{\text{GeoGuessr}}(d) = \operatorname{round}\!\left(5000 \cdot e^{-10 \cdot \frac{d}{D}}\right)$$

**Por que não aplicar $k = 10$ diretamente sobre $D = 1600\text{ m}$?**
- Com $k = 10$ e $D = 1600\text{ m}$, a constante de escala cairia para $S = D/10 = 160\text{ m}$. Um erro de apenas `50 m` (clicar na ala oposta do mesmo bloco do CTC ou da BU) já derrubaria a nota para `3.658 pts`, e `250 m` despencaria para `1.048 pts` — excessivamente punitivo para um campus universitário onde um único centro de ensino mede 100 a 180 metros de comprimento.
- Além disso, cortar abruptamente para `5.000 pts` em $d \le 15\text{ m}$ sem deslocar a exponencial criaria um "degrau" artificial de quase 450 pontos entre `15 m` (5.000 pts) e `16 m` (4.552 pts).

**Solução Calibrada para o UFSCGuessr:**
Mantemos a estrutura exponencial autêntica do GeoGuessr, com **duas melhorias de design**:
1. **Zona de Perfeição (5K) contínua em $d_0 = 15\text{ m}$:** qualquer palpite a até 15 metros do ponto exato recebe **5.000 pontos**, absorvendo a largura natural de fachadas, praças e imprecisão de clique no zoom 16–18.
2. **Constante de decaimento calibrada $S = 320\text{ m}$** (equivalente a $k = 5$ sobre a extensão do campus $D = 1.600\text{ m}$, ou $D_{\text{efetivo}} = 3.200\text{ m}$ na notação $10/D$), aplicada sobre a distância excedente $(d - 15)$ para garantir continuidade perfeita em $d = 15\text{ m}$:

$$\text{Score}(d) = \begin{cases} 5000, & \text{se } d \le 15\text{ m} \\[6pt] \operatorname{round}\!\left(5000 \cdot e^{-\frac{d - 15}{320}}\right) = \operatorname{round}\!\left(5000 \cdot e^{-5 \cdot \frac{d - 15}{1600}}\right), & \text{se } d > 15\text{ m} \end{cases}$$

**Regras de borda:**
- Tempo esgotado sem pin marcado $\Rightarrow$ `score = 0`, `distanceMeters = null`.
- Resultado sempre limitado ao intervalo fechado `[0, 5000]`.

---

### 3.4 Tabela de Referência de Pontuação

Valores exatos produzidos por $\text{Score}(d)$ com $d_0 = 15\text{ m}$ e $S = 320\text{ m}$:

| Distância ($d$) | Pontuação (0–5000) | % do Máximo | Indicador Visual | Referência Prática no Campus Trindade |
| ---: | ---: | ---: | :---: | :--- |
| **0 m** | **5.000** | 100,0% | 🟩 5K | Em cima da coordenada exata |
| **15 m** | **5.000** | 100,0% | 🟩 5K | Mesma fachada / entrada do prédio (limiar 5K) |
| **25 m** | **4.846** | 96,9% | 🟩 Excelente | Lado oposto da mesma entrada / pátio imediato |
| **50 m** | **4.482** | 89,6% | 🟩 Muito perto | Outra ala do mesmo bloco (ex.: CTC ou BU) |
| **100 m** | **3.834** | 76,7% | 🟨 Bom | Prédio vizinho ou praça contígua (ex.: Reitoria ↔ Praça da Cidadania) |
| **150 m** | **3.279** | 65,6% | 🟨 Razoável | Mesmo setor acadêmico (ex.: INE ↔ CFM) |
| **250 m** | **2.399** | 48,0% | 🟧 Médio | Centro de ensino adjacente (ex.: CCE ↔ CFH) |
| **400 m** | **1.501** | 30,0% | 🟧 Longe | Outro quadrante do campus (ex.: BU ↔ RU) |
| **500 m** | **1.098** | 22,0% | 🟧 Distante | Aproximadamente metade da extensão do campus (ex.: CTC ↔ CDS) |
| **750 m** | **503** | 10,1% | 🟥 Muito longe | Setores opostos (ex.: HU ↔ Praça da Cidadania) |
| **1.000 m** | **230** | 4,6% | 🟥 Extremo | Quase de ponta a ponta (ex.: HU ↔ CDS) |
| **1.600 m** | **35** | 0,7% | 🟥 Diagonal | Limite máximo de extensão do Campus Trindade |

---

### 3.5 Implementação de Referência em TypeScript

```ts
const EARTH_RADIUS_METERS = 6_371_000;
export const PERFECT_DISTANCE_METERS = 15;
export const SCORE_DECAY_SCALE_METERS = 320; // D = 1600m, k = 5 => D / k = 320m
export const MAX_ROUND_SCORE = 5_000;

export function haversineDistanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function calculateUfscScore(distanceMeters: number | null): number {
  if (distanceMeters === null || !Number.isFinite(distanceMeters) || distanceMeters < 0) {
    return 0;
  }
  if (distanceMeters <= PERFECT_DISTANCE_METERS) {
    return MAX_ROUND_SCORE;
  }
  const raw =
    MAX_ROUND_SCORE *
    Math.exp(-(distanceMeters - PERFECT_DISTANCE_METERS) / SCORE_DECAY_SCALE_METERS);
  return Math.max(0, Math.min(MAX_ROUND_SCORE, Math.round(raw)));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2).replace('.', ',')} km`;
}
```

---

### 3.6 Patentes e Medalhas de Fim de Jogo (0–25.000 pts)

| Faixa Total (`/ 25.000`) | Medalha | Patente Temática UFSC |
| :--- | :---: | :--- |
| **24.500 – 25.000** | 👑 Platina | **Lenda do Campus Trindade** |
| **21.000 – 24.499** | 🥇 Ouro | **Veterano de Todos os Centros** |
| **16.500 – 20.999** | 🥈 Prata | **Sobrevivente da Fila do RU** |
| **11.000 – 16.499** | 🥉 Bronze | **Frequentador da BU** |
| **0 – 10.999** | 🧭 Calouro | **Calouro Perdido no CTC** |

---

## 4. Integração com Mapas e Street View (Estudo Técnico)

### 4.1 Por que NÃO usar Google Maps / Street View API

Embora o GeoGuessr original seja construído sobre a **Google Maps Platform** (*Maps JavaScript API* + *Dynamic Street View*), adotá-la em um projeto gratuito e aberto sem API Key viola os requisitos fundamentais do UFSCGuessr por quatro razões práticas:

1. **Obrigatoriedade de API Key e Cartão de Crédito (Billing):** mesmo permanecendo dentro da cota gratuita mensal, o Google Cloud exige a criação de uma conta de faturamento ativa vinculada a cartão de crédito para liberar a chave; sem *billing*, o mapa exibe a marca d'água *"For development purposes only"* e o Street View falha.
2. **Novo modelo de cobrança pós-março de 2025:** o Google aposentou o antigo crédito universal de US$ 200/mês e passou a aplicar cotas individuais por SKU. O **Dynamic Street View** (categoria *Pro*) oferece apenas **5.000 inicializações gratuitas/mês**, passando a custar **US$ 14,00 por 1.000 panoramas** acima disso — em um jogo de 5 rodadas, 1.000 partidas já estouram a cota mensal.
3. **Exposição de chave em SPA estático:** sem um backend proxy dedicado, a chave fica exposta no código cliente, exigindo manutenção constante de restrições de *HTTP Referrer* e cotas de emergência para evitar cobranças inesperadas.
4. **Cobertura limitada em áreas de pedestres da UFSC:** o carro do Street View percorre apenas as vias asfaltadas externas/principais; pontos icônicos internos de pedestres (corredores do CTC, Lanchonete do CTC, Praça da Cidadania, Bosque do CFH, entrada interna da BU e passarelas) têm cobertura fragmentada ou desatualizada.

---

### 4.2 Arquitetura Gratuita Escolhida (Zero API Key)

Para entregar fidelidade visual e funcional com **custo zero e zero configuração**, o UFSCGuessr combina:

#### 1) Motor Cartográfico: **Leaflet** (`leaflet`)
- Biblioteca open-source leve (~42 KB gzipped), madura, compatível com React/TS sem dependências proprietárias.
- Permite marcadores HTML/SVG customizados (`L.divIcon`), linhas tracejadas nativas (`L.polyline` com `dashArray`), animações suaves de `flyTo` / `fitBounds` e controle fino de limites geográficos.

#### 2) Camadas de Mapa Gratuitas (com Alternância em 1 Clique)
- **Camada Padrão — OpenStreetMap (OSM):**
  - Endpoint: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
  - Atribuição obrigatória: `© OpenStreetMap contributors`
  - **Vantagem na UFSC:** mapeamento comunitário excepcionalmente rico do Campus Trindade, com silhuetas exatas de prédios, siglas de centros (`CTC`, `CCE`, `CFM`, `CFH`, `CSE`, `CCJ`, `CCS`, `CDS`, `HU`, `BU`, `RU`), passarelas de pedestres e praças.
- **Camada Alternativa — Satélite (Esri World Imagery):**
  - Endpoint: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
  - Atribuição obrigatória: `Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community`
  - **Vantagem na UFSC:** alta nitidez aérea sem API Key; permite reconhecer telhados característicos (ex.: Planetário, Concha Acústica, quadras/pista do CDS, estacionamentos e arborização do Bosque).

#### 3) Travamento Geográfico no Campus Trindade (`maxBounds`)
O mapa é inicializado e bloqueado estritamente na região do Campus Trindade para manter o foco do jogador e evitar carregamento desnecessário de tiles fora da UFSC:

```ts
const CAMPUS_BOUNDS: [[number, number], [number, number]] = [
  [-27.6065, -48.5275], // Sudoeste (SW) com margem confortável
  [-27.5935, -48.5125], // Nordeste (NE) com margem confortável
];

const map = L.map(container, {
  center: [-27.6008, -48.5196],
  zoom: 16,
  minZoom: 15,
  maxZoom: 19,
  maxBounds: CAMPUS_BOUNDS,
  maxBoundsViscosity: 1.0, // Parede elástica firme nos limites da UFSC
});
```

*(As coordenadas exatas de `campusBounds` devem consumir o catálogo verificado pelo pesquisador geográfico em `docs/ufsc-locations-research.json`.)*

---

### 4.3 Visualizador de Cenas e Enforçamento de Move / No Move / NMPZ

Em vez de depender da API paga do Street View, o UFSCGuessr implementa um **Visualizador Interativo de Cenas** nativo em React/CSS/Pointer Events com suporte híbrido:

1. **Modo Panorâmico / 360° (`is360: true`):**
   - Renderiza imagens panorâmicas largas ou equiretangulares com rotação horizontal contínua (`yaw` de `0°` a `360°`, com wrap suave), inclinação vertical limitada (`pitch`) e zoom óptico/digital controlado.
2. **Modo Foto Real Curada (`is360: false`):**
   - Exibe fotografias reais de alta resolução da UFSC (Wikimedia Commons / fontes abertas verificadas com HTTP 200) em um *viewport* imersivo (`object-cover` com margem de *overscan* para pan suave horizontal/vertical + zoom até `2.8×` via roda do mouse, pinch-to-zoom ou botões `+/-`).
   - O arrasto horizontal aplica deslocamento angular proporcional (`deltaYaw`) sobre o `heading` original da foto (ex.: ±45° a ±60° conforme a razão de aspecto e zoom), atualizando a **bússola em tempo real** para preservar a sensação tátil de orientação espacial.
3. **Navegação por Setas no Modo `Move` (Grafo de Vizinhança):**
   - Cada local no catálogo define `neighbors: Array<{ targetId: string; bearing: number; label: string }>` conectando pontos próximos do campus (ex.: *CTC* → *Lanchonete do CTC* → *INE* → *CFM* → *BU*).
   - No modo **Move**, setas direcionais translúcidas em perspectiva (estilo *chevrons* do Street View) aparecem na base da cena indicando para qual direção o jogador pode "caminhar".
   - Ao clicar em uma seta, o visualizador faz transição suave (crossfade + leve zoom-in simulando avanço) para a cena vizinha, atualiza a bússola para o `heading` correspondente e incrementa o contador de passos.
   - **Regra crucial de pontuação:** mesmo que o jogador caminhe 2 ou 3 pontos adiante para coletar pistas (como uma placa de centro ou prédio famoso), o alvo correto da rodada continua sendo **sempre o ponto inicial onde a rodada começou**, exatamente como no GeoGuessr! O botão **"Voltar ao início (`⚑`)"** permite retornar instantaneamente à posição de spawn.
4. **Matriz de Enforçamento por Regra:**

| Capacidade do Visualizador | `move` | `no-move` | `nmpz` |
| :--- | :---: | :---: | :---: |
| Arrastar / Pan horizontal e vertical | ✅ Liberado | ✅ Liberado | ❌ Bloqueado |
| Zoom (`+/-`, roda do mouse, pinch) | ✅ Liberado | ✅ Liberado | ❌ Bloqueado |
| Bússola dinâmica acompanhando câmera | ✅ Dinâmica | ✅ Dinâmica | 🔒 Travada no `heading` inicial |
| Setas de navegação para vizinhos | ✅ Visíveis e clicáveis | ❌ Ocultas/Desativadas | ❌ Ocultas/Desativadas |
| Botão "Voltar ao ponto inicial (`⚑`)" | ✅ Ativo quando deslocado | ➖ Oculto | ➖ Oculto |

5. **Resiliência de Mídia e Créditos:**
   - Pré-carregamento (*preload*) da imagem da próxima rodada e dos vizinhos imediatos para transições instantâneas.
   - Estado de carregamento elegante (*skeleton* escuro com bússola pulsante) e *fallback* seguro caso alguma requisição externa oscile.
   - Exibição discreta de crédito/licença da foto (`credit`) no rodapé ou na tela de resultado da rodada, respeitando licenças Creative Commons.

---

### 4.4 Matriz Comparativa Técnica

| Critério | Google Maps + Dynamic Street View | Leaflet + OSM/Esri + Visualizador Curado (UFSCGuessr) |
| :--- | :--- | :--- |
| **Custo Mensal** | Gratuito só até 5.000 panoramas/mês; depois US$ 14/1k | **R$ 0,00 permanente** |
| **API Key / Cartão de Crédito** | Obrigatórios (Google Cloud Billing) | **Zero API Key, zero cadastro** |
| **Cobertura Interna da UFSC** | Limitada a vias de carro; fraca em pátios/cantinas | **100% focada em marcos reais e áreas de pedestres** |
| **Controle de Move / No Move / NMPZ** | Via flags da API (sujeito a quebras de DOM) | **Controle nativo total em estado React/TS** |
| **Camada Satélite + Ruas** | Integrada (paga por carregamento) | **OSM + Esri World Imagery gratuitas em 1 clique** |
| **Travamento no Campus** | `restriction.latLngBounds` | **`maxBounds` + `maxBoundsViscosity: 1.0` nativos** |
| **Tamanho e Simplicidade** | SDK externo pesado + risco de cota | **~42 KB gzipped (Leaflet), build estático portátil** |
| **Requisitos Legais** | Termos comerciais Google Maps | **Atribuição visível OSM, Esri e autores CC das fotos** |

---

## 5. Diretrizes de UX e Contratos para Implementação

Para alinhamento direto com o restante do time (scaffold, catálogo geográfico e componentes de UI):

1. **Determinismo de Seeds:** usar PRNG determinístico (ex.: `Mulberry32` alimentado por hash de string da `seed`) para embaralhar o catálogo de locais. Assim, tanto o **Desafio Diário** (`UFSC-YYYY-MM-DD`) quanto os **Links de Desafio** (`?seed=...`) garantem exatamente as mesmas 5 rodadas em qualquer navegador.
2. **Persistência Local (`localStorage`):** armazenar histórico de recordes (`HighScoreEntry`), status do Desafio Diário por data (`DailyStatus`) e preferências do minimapa (tamanho preferido, camada OSM/Satélite, estado de pin).
3. **Semântica de Erro Zero-Frustração:**
   - Em caso de tempo esgotado com pin posicionado, submeter o pin automaticamente.
   - Em caso de clique acidental no botão "Voltar ao Lobby" durante uma partida ativa, exigir confirmação.
   - Sempre exibir distância em metros exatos na tela de resultado e no resumo final (lição aprendida do feedback da comunidade do GeoGuessr em 2024–2025, que criticou telas que escondiam distâncias exatas).
4. **Acessibilidade e Responsividade:**
   - Contraste WCAG AA em todos os rótulos sobre o visualizador (usando fundo escurecido translúcido + `backdrop-filter: blur`).
   - Layout desktop-first fiel ao GeoGuessr, com degradação limpa para telas menores (minimapa em gaveta expansível por botão em mobile).

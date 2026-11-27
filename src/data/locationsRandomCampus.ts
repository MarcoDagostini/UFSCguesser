import type { UfscLocation } from '../types/game';

/**
 * 80 locais aleatórios adicionais do Campus Trindade da UFSC (20 easy, 20 medium, 20 hard, 20 impossible).
 * Descobertos a partir de vias, alamedas, calçadas Trekker, estacionamentos e bordas reais no OpenStreetMap
 * e validados individualmente no Google Street View oficial caminhável (output=svembed via Chrome Headless CDP).
 * Em TODOS os 80 pontos, lat === svLat e lng === svLng correspondem à coordenada GPS exata do panorama
 * (0,0 m de desvio entre o boneco do Street View e a bandeira do alvo, 80 panoIds únicos, >= 22 m entre si e dos 120 existentes).
 */
export const RANDOM_CAMPUS_LOCATIONS: UfscLocation[] = [
  {
    id: 'rnd-easy-calcadao-reitoria-monumento',
    name: 'Calçadão da Reitoria I e Monumento do Fundador',
    shortName: 'Calçadão Reitoria I',
    description:
      'Trecho aberto do calçadão central diante da fachada modernista da Reitoria I e do monumento em homenagem ao reitor fundador João David Ferreira Lima.',
    lat: -27.601098,
    lng: -48.519917,
    svLat: -27.601098,
    svLng: -48.519917,
    svHeading: 144,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/ac/Pr%C3%A9dio_da_Reitoria_-_Universidade_Federal_de_Santa_Catarina_%28UFSC%29.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 144,
    credit: 'Airtonjordani / Wikimedia Commons (CC BY-SA 4.0)',
    hints: [
      'Calçadão de pedestres amplo no eixo cívico mais fotografado da UFSC.',
      'Você enxerga diretamente o prédio da administração central e o monumento do fundador.',
      'Fica na borda leste da Praça da Cidadania, a poucos passos da Reitoria I.',
    ],
    funFact:
      'O monumento na Praça da Cidadania homenageia o professor João David Ferreira Lima, primeiro reitor e principal articulador da criação da UFSC em 1960.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-alameda-sul-praca-reitoria',
    name: 'Alameda Sul da Praça da Cidadania (Vista Reitoria–Eventos)',
    shortName: 'Praça Sul / Reitoria',
    description:
      'Passagem aberta na porção sul da Praça da Cidadania com vista desimpedida para a Reitoria I, os gramados centrais e o acesso ao Centro de Cultura e Eventos.',
    lat: -27.601567,
    lng: -48.519977,
    svLat: -27.601567,
    svLng: -48.519977,
    svHeading: 37,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 37,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Espaço aberto de pedestres com piso claro e visão direta para grandes prédios institucionais.',
      'Fica entre o prédio das formaturas e o edifício horizontal da Reitoria.',
      'Localizado no quadrante sul da Praça da Cidadania, no coração do campus.',
    ],
    funFact:
      'Durante a SEPEX (Semana de Ensino, Pesquisa, Extensão e Inovação), toda esta alameda sul da Praça da Cidadania recebe grandes tendas interativas abertas ao público.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-relogio-solar-feirinha',
    name: 'Relógio Solar e Calçadão da Feirinha da UFSC',
    shortName: 'Relógio Solar',
    description:
      'Ponto central de pedestres junto ao tradicional Relógio Solar e ao espaço aberto onde acontece a Feirinha da UFSC todas as quartas-feiras.',
    lat: -27.600775,
    lng: -48.520466,
    svLat: -27.600775,
    svLng: -48.520466,
    svHeading: 210,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 210,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Ponto de encontro cercado por bancos, árvores e calçadão largo no miolo do campus.',
      'Às quartas-feiras este exato trecho fica lotado de barracas de artesanato, comida e brechós.',
      'Fica na porção norte da Praça da Cidadania, entre o Templo Ecumênico e a Concha Acústica.',
    ],
    funFact:
      'O Relógio Solar da Praça da Cidadania é um marco clássico de encontro estudantil e marca a transição entre o eixo da Biblioteca Central e a área aberta da Feirinha.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-passarela-templo-ecumenico',
    name: 'Alameda do Templo Ecumênico (Eixo BU–Praça)',
    shortName: 'Alameda Templo',
    description:
      'Caminho arborizado de pedestres com vista aberta para o Templo Ecumênico da UFSC no eixo direto que liga a Biblioteca Universitária à Praça da Cidadania.',
    lat: -27.600352,
    lng: -48.520173,
    svLat: -27.600352,
    svLng: -48.520173,
    svHeading: 52,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/2e/UFSC_templo_ecum%C3%AAnico_.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d0/Caminho_Biblioteca_central_UFSC.jpg',
    is360: false,
    heading: 52,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Passagem de pedestres muito movimentada com vista direta para uma construção geométrica singular.',
      'Liga o principal prédio de estudos da UFSC à grande praça central.',
      'Fica imediatamente a sudoeste do Templo Ecumênico e ao sul da Biblioteca Universitária.',
    ],
    funFact:
      'Este trecho do calçadão central concentra um dos maiores fluxos de pedestres da UFSC nos horários de troca de aula entre a BU, o CSE e o centro cívico.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-entrada-norte-praca-cidadania',
    name: 'Entrada Norte da Praça da Cidadania (Eixo CCE–BU)',
    shortName: 'Praça Norte / CCE',
    description:
      'Acesso aberto na extremidade noroeste da Praça da Cidadania com vista panorâmica para a área da Feirinha, o Relógio Solar e os blocos do CCE.',
    lat: -27.600538,
    lng: -48.520684,
    svLat: -27.600538,
    svLng: -48.520684,
    svHeading: 164,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 164,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Calçadão de pedestres em um cruzamento muito conhecido entre áreas abertas e prédios de artes.',
      'Olhando para o sul você avista a Praça da Cidadania e a área da Feirinha.',
      'Situa-se entre a Rua Roberto Sampaio Gonzaga, o CCE e o Relógio Solar.',
    ],
    funFact:
      'É por esta entrada norte que a maioria dos estudantes vindos do CSE, do CCJ e da Biblioteca Universitária chega à Praça da Cidadania.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-roberto-sampaio-concha',
    name: 'Rua Roberto Sampaio Gonzaga (Frente à Concha Acústica)',
    shortName: 'R. Roberto Sampaio / Concha',
    description:
      'Trecho central da Rua Roberto Sampaio Gonzaga com vista direta para o gramado da Concha Acústica, a Praça da Cidadania e o corredor do CCE.',
    lat: -27.601325,
    lng: -48.520744,
    svLat: -27.601325,
    svLng: -48.520744,
    svHeading: 275,
    imageUrl:
      'https://noticias.ufsc.br/files/2013/10/cce_concha_acustica.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    is360: false,
    heading: 275,
    credit: 'Agecom UFSC',
    hints: [
      'Via interna asfaltada muito conhecida que atravessa o coração do campus no sentido norte-sul.',
      'A vista aponta para um famoso gramado de shows universitários gratuitos às quartas-feiras.',
      'Fica na Rua Roberto Sampaio Gonzaga, exatamente entre a Concha Acústica (a oeste) e a Praça da Cidadania (a leste).',
    ],
    funFact:
      'A Rua Roberto Sampaio Gonzaga liga a Praça Santos Dumont ao miolo da Praça da Cidadania, sendo a espinha dorsal viária do eixo central da UFSC.',
    category: 'Esporte & Lazer',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-cruzamento-roberto-sampaio-andrey',
    name: 'Cruzamento R. Roberto Sampaio Gonzaga × R. Andrey Cristian Ferreira',
    shortName: 'Cruzamento Central UFSC',
    description:
      'Principal cruzamento interno do coração do Campus Trindade, onde a Rua Roberto Sampaio Gonzaga encontra a Rua Eng. Agr. Andrey Cristian Ferreira diante da Praça e da Concha.',
    lat: -27.601611,
    lng: -48.520767,
    svLat: -27.601611,
    svLng: -48.520767,
    svHeading: 313,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 313,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Um dos cruzamentos viários mais movimentados de todo o campus, com faixas de pedestres em todas as direções.',
      'Conecta diretamente a rota da Praça Santos Dumont ao corredor do RU e do Centro de Eventos.',
      'Fica no vértice entre a Concha Acústica, a Praça da Cidadania, o Centro de Eventos e o Centro de Convivência.',
    ],
    funFact:
      'Este entroncamento central serve de ponto de referência para quase todas as linhas internas de ônibus e ciclistas que cruzam o Campus Trindade.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-esplanada-praca-cidadania',
    name: 'Esplanada da Praça da Cidadania (Entre Concha e Reitoria)',
    shortName: 'Esplanada da Praça',
    description:
      'Trecho amplo e ensolarado na esplanada sul-oeste da Praça da Cidadania com visão aberta para o monumento do fundador, a Reitoria I e o gramado da Concha Acústica.',
    lat: -27.601509,
    lng: -48.520528,
    svLat: -27.601509,
    svLng: -48.520528,
    svHeading: 32,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 32,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Grande área aberta de convivência no miolo do campus com ampla visão do céu e das fachadas centrais.',
      'Permite avistar simultaneamente a administração central e o espaço de shows culturais.',
      'Localizada no centro da Praça da Cidadania, ao norte do Centro de Cultura e Eventos.',
    ],
    funFact:
      'Além da Feirinha de quarta-feira, esta esplanada recebe formaturas ao ar livre, manifestações estudantis e encontros de calouros no início de cada semestre.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-roberto-sampaio-bu-cse',
    name: 'Rua Roberto Sampaio Gonzaga (Trecho BU–CSE)',
    shortName: 'R. Roberto Sampaio / BU',
    description:
      'Segmento arborizado da Rua Roberto Sampaio Gonzaga entre o complexo do Centro Socioeconômico (CSE) e os jardins da Biblioteca Universitária (BU).',
    lat: -27.599835,
    lng: -48.520599,
    svLat: -27.599835,
    svLng: -48.520599,
    svHeading: 75,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d0/Caminho_Biblioteca_central_UFSC.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c8/Biblioteca_UFSC_.jpg',
    is360: false,
    heading: 75,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Via asfaltada central que desce da Trindade rumo à Praça da Cidadania.',
      'De um lado ficam os blocos de Economia e Administração; do outro, o caminho para a Biblioteca Central.',
      'Fica na Rua Roberto Sampaio Gonzaga, a oeste da BU e a leste do Container do CSE.',
    ],
    funFact:
      'Neste ponto a Rua Roberto Sampaio Gonzaga cruza o eixo do antigo canal do Rio da Carvoeira, conectando o setor socioeconômico ao coração acadêmico da UFSC.',
    category: 'Cultura & Serviços',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-acesso-frontal-centro-eventos',
    name: 'Rua Andrey Cristian Ferreira (Em Frente ao Centro de Eventos)',
    shortName: 'Frente Centro de Eventos',
    description:
      'Trecho aberto da Rua Engenheiro Agrônomo Andrey Cristian Ferreira diretamente voltado para a entrada principal do Centro de Cultura e Eventos (Auditório Garapuvu).',
    lat: -27.601937,
    lng: -48.519859,
    svLat: -27.601937,
    svLng: -48.519859,
    svHeading: 226,
    imageUrl:
      'https://noticias.ufsc.br/files/2026/10/Fachada-CCEVEN.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/11/UFSC_centro_de_eventos.jpg',
    is360: false,
    heading: 226,
    credit: 'Agecom UFSC',
    hints: [
      'Via interna larga passando bem diante da maior casa de eventos e formaturas da universidade.',
      'A fachada clara com pastilhas e letreiro institucional domina o lado sul da pista.',
      'Fica na R. Andrey Cristian Ferreira, entre a Reitoria I (ao norte) e o Centro de Eventos (a sudoeste).',
    ],
    funFact:
      'Em dias de colação de grau no Auditório Garapuvu, este trecho da Rua Andrey Cristian Ferreira fica tomado por formandos, familiares e fotógrafos.',
    category: 'Cultura & Serviços',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-calcadao-eventos-boitata',
    name: 'Calçadão do Centro de Cultura e Eventos (Praça do Boitatá)',
    shortName: 'Calçadão Eventos',
    description:
      'Ampla calçada de pedestres em frente ao Centro de Cultura e Eventos e ao espaço cultural próximo à escultura do Boitatá Incandescente e ao posto bancário.',
    lat: -27.601858,
    lng: -48.520582,
    svLat: -27.601858,
    svLng: -48.520582,
    svHeading: 129,
    imageUrl:
      'https://noticias.ufsc.br/files/2026/10/Fachada-CCEVEN.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/11/UFSC_centro_de_eventos.jpg',
    is360: false,
    heading: 129,
    credit: 'Agecom UFSC',
    hints: [
      'Piso largo de pedestres com boa visibilidade da fachada do principal auditório da UFSC.',
      'Fica logo ao sul da Praça da Cidadania e a poucos metros do Centro de Convivência.',
      'Situa-se na frente norte-oeste do Centro de Cultura e Eventos (Auditório Garapuvu).',
    ],
    funFact:
      'A escultura metálica do Boitatá Incandescente, vizinha a este calçadão, dialoga com o folclore da Ilha de Santa Catarina em pleno coração da universidade.',
    category: 'Cultura & Serviços',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-edu-vieira-frente-ctc',
    name: 'Avenida Edu Vieira / Cancellier em Frente ao CTC (EEL)',
    shortName: 'Av. Edu Vieira / CTC',
    description:
      'Grande avenida duplicada com ciclovia na borda leste do Centro Tecnológico, com vista clara para os blocos de Engenharia Elétrica e a chegada da Rua Delfino Conti.',
    lat: -27.600484,
    lng: -48.516936,
    svLat: -27.600484,
    svLng: -48.516936,
    svHeading: 280,
    imageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/47/Florianopolis_UFSC_CTC.JPG',
    is360: false,
    heading: 280,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'Avenida movimentada com faixas largas e ciclovia margeando o lado leste do campus principal.',
      'Do lado oeste erguem-se os prédios de Engenharia Elétrica e o complexo do CTC.',
      'Fica na Av. Reitor Luiz Carlos Cancellier (corredor Edu Vieira), logo ao sul da entrada da Delfino Conti.',
    ],
    funFact:
      'O trecho leste da antiga Rua Edu Vieira junto à UFSC recebeu a denominação oficial de Avenida Reitor Luiz Carlos Cancellier de Olivo em homenagem ao ex-reitor.',
    category: 'Centro de Ensino',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-portal-delfino-conti-ctc',
    name: 'Portal Leste da Rua Delfino Conti (Acesso CTC / CCS)',
    shortName: 'Portal Delfino Conti',
    description:
      'Chegada da Rua Delfino Conti junto à avenida leste, principal portal viário de acesso ao Centro Tecnológico (CTC) e ao Centro de Ciências da Saúde (CCS).',
    lat: -27.60021,
    lng: -48.516882,
    svLat: -27.60021,
    svLng: -48.516882,
    svHeading: 295,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/47/Florianopolis_UFSC_CTC.JPG',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 295,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Importante entrada viária interna do campus com grande fluxo de carros, ônibus e ciclistas.',
      'Conecta diretamente o corredor do Córrego Grande aos blocos do CTC e do CCS.',
      'Localizada no encontro da Rua Delfino Conti com a Av. Henrique da Silva Fontes / Edu Vieira.',
    ],
    funFact:
      'É por este portal da Rua Delfino Conti que milhares de estudantes vindos do Córrego Grande e do Itacorubi acessam o CTC e a Biblioteca Universitária todos os dias.',
    category: 'Centro de Ensino',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-entroncamento-delfino-fontes',
    name: 'Entroncamento R. Delfino Conti × Av. Henrique da Silva Fontes',
    shortName: 'Entroncamento CCS–CTC',
    description:
      'Grande cruzamento semaforizado que articula o miolo do campus (CTC/CCS) com o setor Córrego Grande (ECV, Prefeitura Universitária e Rua João Pio Duarte Silva).',
    lat: -27.600018,
    lng: -48.516705,
    svLat: -27.600018,
    svLng: -48.516705,
    svHeading: 250,
    imageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/47/Florianopolis_UFSC_CTC.JPG',
    is360: false,
    heading: 250,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'Um dos maiores cruzamentos viários da região da UFSC, com travessia intensa de pedestres entre dois setores do campus.',
      'Separa fisicamente o complexo central do CTC/CCS do braço leste onde ficam ECV, EQA e CCB Novo.',
      'Fica na junção da Av. Henrique da Silva Fontes com a Rua Delfino Conti e a Rua João Pio Duarte Silva.',
    ],
    funFact:
      'Este entroncamento funciona como a dobradiça urbana entre os bairros Trindade, Córrego Grande e Pantanal, concentrando enorme movimento nos horários de pico.',
    category: 'Marco Icônico',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-joao-pio-engenharia-civil',
    name: 'Rua João Pio Duarte Silva (Em Frente à Engenharia Civil)',
    shortName: 'R. João Pio / ECV',
    description:
      'Trecho aberto da Rua João Pio Duarte Silva em frente ao acesso sul do Departamento de Engenharia Civil (ECV) e ao corredor comercial universitário do Córrego Grande.',
    lat: -27.600166,
    lng: -48.515488,
    svLat: -27.600166,
    svLng: -48.515488,
    svHeading: 35,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 35,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Via de mão dupla com intenso comércio universitário de um lado e blocos de engenharia do outro.',
      'Leva diretamente do grande cruzamento do CTC/CCS em direção ao bairro Córrego Grande.',
      'Fica na Rua João Pio Duarte Silva, exatamente em frente ao complexo da Engenharia Civil (ECV).',
    ],
    funFact:
      'A Rua João Pio Duarte Silva concentra cafés, restaurantes por quilo e serviços muito frequentados por estudantes de Engenharia Civil, Engenharia Química e Biologia.',
    category: 'Centro de Ensino',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-pausewang-acesso-hu-trindade',
    name: 'Rua Maria Flora Pausewang (Acesso Trindade–HU)',
    shortName: 'R. Pausewang / Trindade',
    description:
      'Trecho aberto da Rua Professora Maria Flora Pausewang na chegada pelo bairro Trindade, com vista franca para o complexo do Hospital Universitário e o comércio da avenida.',
    lat: -27.597164,
    lng: -48.519307,
    svLat: -27.597164,
    svLng: -48.519307,
    svHeading: 110,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 110,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Corredor viário muito movimentado na borda norte do campus com faixas largas e pontos de ônibus.',
      'Fica entre o comércio tradicional da Trindade e o estacionamento norte da UFSC.',
      'Localizada na Rua Professora Maria Flora Pausewang, a oeste da entrada principal do HU-UFSC.',
    ],
    funFact:
      'Por este trecho da Rua Maria Flora Pausewang passam diariamente as principais linhas que ligam o Terminal da Trindade (TITRI) ao Hospital Universitário e ao Córrego Grande.',
    category: 'Cultura & Serviços',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-pausewang-vista-norte-hu',
    name: 'Rua Maria Flora Pausewang (Vista Norte do HU-UFSC)',
    shortName: 'Vista Norte do HU',
    description:
      'Segmento amplo da Rua Professora Maria Flora Pausewang com visão aberta para o bloco principal e a rampa de acesso do Hospital Universitário da UFSC.',
    lat: -27.596327,
    lng: -48.518531,
    svLat: -27.596327,
    svLng: -48.518531,
    svHeading: 145,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 145,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Avenida na borda norte da UFSC com visão clara de um grande edifício hospitalar público.',
      'Possui ciclofaixa e circulação constante de ambulâncias e ônibus do transporte coletivo.',
      'Fica na Rua Professora Maria Flora Pausewang, logo ao norte do Hospital Universitário (HU-UFSC).',
    ],
    funFact:
      'O Hospital Universitário Professor Polydoro Ernani de São Thiago é referência em toda Santa Catarina e forma centenas de médicos, enfermeiros e profissionais de saúde da UFSC.',
    category: 'Cultura & Serviços',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-esquina-sul-cds-pantanal',
    name: 'Esquina Sul do CDS (Av. Edu Vieira × Av. César Seara)',
    shortName: 'Esquina Sul CDS',
    description:
      'Entroncamento marcante no vértice sul do Campus Trindade onde a Avenida Edu Vieira encontra a Avenida César Seara em frente à sede do CDS e ao Ginásio de Alumínio.',
    lat: -27.606434,
    lng: -48.519296,
    svLat: -27.606434,
    svLng: -48.519296,
    svHeading: 31,
    imageUrl:
      'https://noticias.ufsc.br/files/2020/03/Nova-Pista-de-Atletismo-2015-Foto-Henrique-Almeida-7.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Basketball-Feld_der_UFSC_%2822090113946%29.jpg',
    is360: false,
    heading: 31,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'Grande cruzamento viário no extremo sul do campus, ponto de entrada para quem vem do Pantanal.',
      'A vista aponta para as estruturas metálicas e prédios do centro de Educação Física.',
      'Fica na esquina da Av. Reitor Luiz Carlos Cancellier (Edu Vieira) com a Av. César Seara, junto ao CDS.',
    ],
    funFact:
      'Esta esquina marca o vértice sul do grande triângulo urbano ocupado pelo Campus Reitor João David Ferreira Lima entre Trindade, Pantanal e Córrego Grande.',
    category: 'Esporte & Lazer',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-edu-vieira-arquitetura-cds',
    name: 'Avenida Edu Vieira em Frente à Arquitetura e CDS Norte',
    shortName: 'Av. Edu Vieira / ARQ',
    description:
      'Trecho aberto e arborizado da Avenida Reitor Luiz Carlos Cancellier (Edu Vieira) diante da fachada leste do Departamento de Arquitetura e da entrada do Setor C.',
    lat: -27.602801,
    lng: -48.517512,
    svLat: -27.602801,
    svLng: -48.517512,
    svHeading: 260,
    imageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/47/Florianopolis_UFSC_CTC.JPG',
    is360: false,
    heading: 260,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'Avenida duplicada com ciclovia na borda leste-sudeste do campus.',
      'Fica na altura da transição entre o Centro Tecnológico (ao norte) e o Centro de Desportos (ao sul).',
      'Localizada na Av. Edu Vieira, em frente ao Departamento de Arquitetura e Urbanismo (ARQ).',
    ],
    funFact:
      'A ciclovia bidirecional deste trecho da Edu Vieira integra a rota diária de ciclistas que vêm do Pantanal, Carvoeira e Santa Mônica até o CTC e o CDS.',
    category: 'Centro de Ensino',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-easy-vitor-lima-cfm-trindade',
    name: 'Av. Desembargador Vítor Lima (Altura do CFM / Trindade)',
    shortName: 'Av. Vítor Lima / CFM',
    description:
      'Trecho urbano movimentado da Avenida Desembargador Vítor Lima na borda noroeste do campus, em frente aos blocos do CFM e ao comércio estudantil da Trindade.',
    lat: -27.597661,
    lng: -48.52415,
    svLat: -27.597661,
    svLng: -48.52415,
    svHeading: 150,
    imageUrl:
      'https://noticias.ufsc.br/files/2017/02/CFM-e1593103874314.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 150,
    credit: 'Agecom UFSC',
    hints: [
      'Avenida movimentada com bares, cafés e prédios residenciais universitários de um lado e o campus do outro.',
      'Você está na borda noroeste, colado aos blocos de Química e Física do Setor A.',
      'Fica na Av. Desembargador Vítor Lima, descendo da Trindade em direção à Serrinha.',
    ],
    funFact:
      'A Avenida Desembargador Vítor Lima é famosa entre os estudantes da UFSC por concentrar repúblicas, bares universitários e o principal acesso noroeste ao CFM e ao CCJ.',
    category: 'Centro de Ensino',
    difficulty: 'easy',
    neighbors: [],
  },
  {
    id: 'rnd-med-cruzamento-roberto-sampaio-cce-bu',
    name: 'Cruzamento R. Roberto Sampaio Gonzaga (Passagem CCE–BU)',
    shortName: 'Passagem CCE–BU',
    description:
      'Entroncamento interno da Rua Roberto Sampaio Gonzaga onde calçadas e faixas de pedestres conectam o bloco do CCE, o gramado do Templo Ecumênico e o eixo da BU.',
    lat: -27.600302,
    lng: -48.520816,
    svLat: -27.600302,
    svLng: -48.520816,
    svHeading: 215,
    imageUrl:
      'https://noticias.ufsc.br/files/2026/03/CCE-05.03.2026-9.jpeg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    is360: false,
    heading: 215,
    credit: 'Agecom UFSC',
    hints: [
      'Trecho interno com intenso cruzamento de estudantes entre a área de comunicação e a biblioteca.',
      'Fica logo ao norte da Praça da Cidadania e a poucos metros do canal do Rio da Carvoeira.',
      'Localizado na Rua Roberto Sampaio Gonzaga, entre o CCE (a oeste) e o Templo Ecumênico (a leste).',
    ],
    funFact:
      'Nos intervalos das 10h e das 16h, a travessia de pedestres neste cruzamento reúne alunos de quase todos os centros seguindo entre a BU, o CCE e a Praça.',
    category: 'Marco Icônico',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-passarela-encontro-cce-praca',
    name: 'Passarela de Encontro CCE–Praça da Cidadania',
    shortName: 'Passarela CCE–Praça',
    description:
      'Ponto de convergência de calçadões de pedestres entre o Bloco B do CCE, a lanchonete Assim Assado e a extremidade oeste da Feirinha da UFSC.',
    lat: -27.600621,
    lng: -48.520984,
    svLat: -27.600621,
    svLng: -48.520984,
    svHeading: 247,
    imageUrl:
      'https://noticias.ufsc.br/files/2026/03/CCE-05.03.2026-9.jpeg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    is360: false,
    heading: 247,
    credit: 'Agecom UFSC',
    hints: [
      'Cruzamento de quatro caminhos de pedestres cercado por árvores e mesas externas.',
      'Fica a poucos metros dos pilotis grafitados e de uma cantina tradicional do centro de letras e artes.',
      'Situa-se imediatamente a leste do CCE e a noroeste da Concha Acústica.',
    ],
    funFact:
      'O trecho ao lado do CCE e do Assim Assado é ponto tradicional de cartazes de cineclubes, saraus de poesia e apresentações estudantis de cinema e teatro.',
    category: 'Centro de Ensino',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-calcada-andrey-convivencia',
    name: 'Calçada da R. Andrey Cristian Ferreira (Centro de Convivência)',
    shortName: 'Calçada Convivência',
    description:
      'Calçadão lateral junto à Rua Eng. Agr. Andrey Cristian Ferreira na altura do Centro de Convivência, corredor constante entre o Centro de Eventos e o RU.',
    lat: -27.601827,
    lng: -48.520997,
    svLat: -27.601827,
    svLng: -48.520997,
    svHeading: 225,
    imageUrl:
      'https://noticias.ufsc.br/files/2026/10/Fachada-CCEVEN.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/1/11/UFSC_centro_de_eventos.jpg',
    is360: false,
    heading: 225,
    credit: 'Agecom UFSC',
    hints: [
      'Passagem de pedestres paralela à via interna de ônibus no eixo leste-oeste do campus.',
      'Fica bem no caminho de quem sai da Praça da Cidadania rumo ao Restaurante Universitário.',
      'Localizada ao norte do Centro de Convivência e a oeste do Centro de Cultura e Eventos.',
    ],
    funFact:
      'No horário do almoço, este calçadão vira uma verdadeira avenida de pedestres com centenas de alunos descendo da Praça e do CCE em direção à fila do RU.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-corredor-onibus-andrey-ru-cce',
    name: 'Corredor de Ônibus R. Andrey Cristian Ferreira (Trecho RU–CCE)',
    shortName: 'Corredor RU–CCE',
    description:
      'Trecho central da Rua Engenheiro Agrônomo Andrey Cristian Ferreira entre os fundos do CCE, o Centro de Convivência e o acesso principal ao Restaurante Universitário.',
    lat: -27.601758,
    lng: -48.521939,
    svLat: -27.601758,
    svLng: -48.521939,
    svHeading: 100,
    imageUrl:
      'https://noticias.ufsc.br/files/2026/03/CCE-05.03.2026-9.jpeg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    is360: false,
    heading: 100,
    credit: 'Agecom UFSC',
    hints: [
      'Via interna asfaltada muito utilizada por ônibus universitários e linhas do transporte coletivo.',
      'Liga o cruzamento central da Praça da Cidadania ao setor sudoeste do CED e do CFH.',
      'Situa-se na R. Andrey Cristian Ferreira, entre o Centro de Convivência (a sudeste) e a APUFSC/CED (a oeste).',
    ],
    funFact:
      'A Rua Engenheiro Agrônomo Andrey Cristian Ferreira atravessa o campus inteiro de oeste a leste, conectando a Carvoeira diretamente à Avenida Edu Vieira.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-passagem-container-cse-cce',
    name: 'Passagem Entre o Container do CSE e o CCE',
    shortName: 'Passagem CSE–CCE',
    description:
      'Via interna e estacionamento de ligação entre o espaço do Container do CSE, a redação do Jornal-Laboratório ZERO e os blocos de Jornalismo e Letras do CCE.',
    lat: -27.599774,
    lng: -48.521401,
    svLat: -27.599774,
    svLng: -48.521401,
    svHeading: 190,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/2a/Centro_S%C3%B3cio_Econ%C3%B4mico_%28UFSC%29.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 190,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Passagem interna sombreada que une o centro de economia e administração ao centro de comunicação.',
      'Fica a poucos metros de um famoso ponto de lanches em contêiner e da redação de jornalismo.',
      'Localizada entre os fundos sul do CSE (ao norte) e o Bloco A/B do CCE (ao sul).',
    ],
    funFact:
      'O Jornal-Laboratório ZERO, produzido pelos estudantes de Jornalismo do CCE ali ao lado, circula na UFSC desde os anos 1980 cobrindo o cotidiano do campus.',
    category: 'Centro de Ensino',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-estacionamento-cce-bloco-d-cfm',
    name: 'Estacionamento Intermediário CCE Bloco D / CFM',
    shortName: 'Estac. CCE Bloco D',
    description:
      'Bolsão de estacionamento e via de ligação no setor oeste-central, articulando o Bloco D do CCE (Design/Cinema), o canal do Rio da Carvoeira e o acesso ao CFM.',
    lat: -27.599951,
    lng: -48.522276,
    svLat: -27.599951,
    svLng: -48.522276,
    svHeading: 230,
    imageUrl:
      'https://noticias.ufsc.br/files/2026/03/CCE-05.03.2026-9.jpeg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    is360: false,
    heading: 230,
    credit: 'Agecom UFSC',
    hints: [
      'Estacionamento interno cercado por prédios de ensino e árvores no setor oeste do miolo do campus.',
      'Conecta estudantes de Design e Artes aos blocos de Física e Matemática.',
      'Fica a noroeste do CCE Bloco D e a sudeste do complexo do CFM.',
    ],
    funFact:
      'O Bloco D do CCE abriga ateliês de Design, estúdios de áudio e salas do curso de Cinema, ficando estrategicamente na fronteira entre o CCE e o Setor A.',
    category: 'Centro de Ensino',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-via-interna-setor-a-cfm-efi',
    name: 'Via Interna do Setor A (Entre CFM e CCE Bloco D)',
    shortName: 'Via Setor A / CFM',
    description:
      'Trecho interno do Setor A ligando os blocos do CFM (Física e Matemática) ao grande estacionamento do EFI e à lateral oeste do CCE.',
    lat: -27.599811,
    lng: -48.522523,
    svLat: -27.599811,
    svLng: -48.522523,
    svHeading: 294,
    imageUrl:
      'https://noticias.ufsc.br/files/2017/02/CFM-e1593103874314.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 294,
    credit: 'Agecom UFSC',
    hints: [
      'Via interna asfaltada cercada por estacionamentos e prédios de ciências exatas.',
      'Fica muito próxima ao estacionamento principal que atende as turmas do EFI.',
      'Localizada no Setor A, a sudeste do CFM e ao norte do Espaço Físico Integrado (EFI).',
    ],
    funFact:
      'O Setor A concentra os edifícios mais antigos do complexo de Ciências Exatas e recebe diariamente calouros de quase todas as engenharias para aulas de Cálculo e Física.',
    category: 'Centro de Ensino',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-acesso-interno-setor-d-bu-ctc',
    name: 'Acesso Interno Setor D (Entre BU e Ponte do CTC)',
    shortName: 'Setor D / BU–CTC',
    description:
      'Entroncamento interno no Setor D ao lado do canal do Rio Sertão, conectando a Rua Delfino Conti, os fundos da Biblioteca Universitária e o acesso à FEESC/CTC.',
    lat: -27.59965,
    lng: -48.518802,
    svLat: -27.59965,
    svLng: -48.518802,
    svHeading: 158,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d0/Caminho_Biblioteca_central_UFSC.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c8/Biblioteca_UFSC_.jpg',
    is360: false,
    heading: 158,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Bifurcação de via interna com árvores e estacionamentos bem no eixo central-leste do campus.',
      'Fica a poucos passos do córrego central e do ponto de ônibus da Rua Delfino Conti.',
      'Situa-se entre a Biblioteca Universitária (a oeste), a FEESC (a sudeste) e o estacionamento do CCS (ao norte).',
    ],
    funFact:
      'Este trecho do Setor D marca o ponto onde o fluxo de pedestres da Biblioteca Universitária cruza o Córrego do Meio em direção ao Centro Tecnológico.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-estacionamento-fapeu-bu-ctc',
    name: 'Estacionamento da FAPEU (Ligação BU–CTC)',
    shortName: 'Estac. FAPEU',
    description:
      'Bolsão de estacionamento e acesso viário em frente à Fundação de Amparo à Pesquisa e Extensão Universitária (FAPEU), entre o Templo Ecumênico e o complexo do CTC.',
    lat: -27.599914,
    lng: -48.519072,
    svLat: -27.599914,
    svLng: -48.519072,
    svHeading: 46,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d0/Caminho_Biblioteca_central_UFSC.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c8/Biblioteca_UFSC_.jpg',
    is360: false,
    heading: 46,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Estacionamento interno arborizado próximo a uma fundação de apoio à pesquisa universitária.',
      'Fica em uma posição central estratégica entre a biblioteca, a reitoria e as engenharias.',
      'Localizado a leste do Templo Ecumênico, ao sul da BU e a oeste do INE/FEESC.',
    ],
    funFact:
      'Fundada em 1977, a FAPEU administra centenas de convênios e projetos de pesquisa, ensino e extensão desenvolvidos por professores e laboratórios da UFSC.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-cruzamento-estac-norte-bancos',
    name: 'Cruzamento do Estacionamento Norte (Bancos / Farmácia Escola)',
    shortName: 'Estac. Norte / Bancos',
    description:
      'Entroncamento de quatro braços no amplo estacionamento norte da UFSC, articulando a saída para a Rua Maria Flora Pausewang, a Caixa, o Banco do Brasil e a Farmácia Escola.',
    lat: -27.597786,
    lng: -48.519122,
    svLat: -27.597786,
    svLng: -48.519122,
    svHeading: 215,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/ac/Pr%C3%A9dio_da_Reitoria_-_Universidade_Federal_de_Santa_Catarina_%28UFSC%29.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 215,
    credit: 'Airtonjordani / Wikimedia Commons (CC BY-SA 4.0)',
    hints: [
      'Cruzamento interno em meio a um grande estacionamento arborizado na metade norte do campus.',
      'Dá acesso imediato às agências bancárias universitárias e à unidade de farmácia do SUS.',
      'Fica entre a Rua Maria Flora Pausewang (ao norte) e o eixo da BU/Delfino Conti (ao sul).',
    ],
    funFact:
      'Este grande bolsão norte é um dos estacionamentos mais movimentados do campus por servir simultaneamente visitantes do HU, usuários dos bancos e estudantes da BU.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-estacionamento-bb-ccs-norte',
    name: 'Estacionamento Entre Banco do Brasil e CCS Norte',
    shortName: 'Estac. BB / CCS',
    description:
      'Entroncamento interno de estacionamento arborizado ligando a agência do Banco do Brasil ao Edifício Voluntária Dona Cora e aos acessos do CCS e HU.',
    lat: -27.59802,
    lng: -48.518817,
    svLat: -27.59802,
    svLng: -48.518817,
    svHeading: 168,
    imageUrl:
      'https://cotidiano.sites.ufsc.br/wp-content/uploads/2022/10/DSC_9295-1536x1020.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    is360: false,
    heading: 168,
    credit: 'Clara Spessatto / Cotidiano UFSC',
    hints: [
      'Trecho de estacionamento com três ramais internos na zona norte-central da UFSC.',
      'Fica muito próximo a uma agência bancária amarela e aos blocos da área da saúde.',
      'Situa-se a leste da Farmácia Escola e a noroeste do estacionamento principal do CCS.',
    ],
    funFact:
      'Por conectar diretamente o polo bancário ao complexo da saúde, este trecho mistura durante todo o dia servidores administrativos, pacientes do HU e estudantes.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-acesso-norte-caixa-ufsc',
    name: 'Acesso Norte da Caixa Econômica Federal (UFSC)',
    shortName: 'Acesso Caixa UFSC',
    description:
      'Via interna de chegada pela borda norte do campus junto à agência da Caixa Econômica Federal e ao bolsão de estacionamento que desce para o CSE e a BU.',
    lat: -27.597646,
    lng: -48.519392,
    svLat: -27.597646,
    svLng: -48.519392,
    svHeading: 225,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/ac/Pr%C3%A9dio_da_Reitoria_-_Universidade_Federal_de_Santa_Catarina_%28UFSC%29.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 225,
    credit: 'Airtonjordani / Wikimedia Commons (CC BY-SA 4.0)',
    hints: [
      'Acesso interno arborizado logo abaixo da via perimetral norte da Trindade.',
      'Fica a poucos metros da agência da Caixa Econômica dentro do campus.',
      'Localizado entre a Rua Maria Flora Pausewang (ao norte) e a Praça da Farmácia Escola (ao sul).',
    ],
    funFact:
      'Este acesso norte funciona como atalho estratégico para motoristas e pedestres que entram na UFSC vindos do eixo da Trindade sem precisar dar a volta pela Praça Santos Dumont.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-corredor-onibus-pausewang-trindade',
    name: 'Corredor de Ônibus R. Maria Flora Pausewang (Trindade)',
    shortName: 'Corredor Pausewang',
    description:
      'Trecho intermediário da Rua Professora Maria Flora Pausewang entre a chegada da Trindade e o ponto de ônibus principal do Hospital Universitário.',
    lat: -27.59695,
    lng: -48.51917,
    svLat: -27.59695,
    svLng: -48.51917,
    svHeading: 52,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 52,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Via arterial de mão dupla na fronteira norte da UFSC, com grande fluxo de transporte coletivo.',
      'Do lado norte há supermercado e comércio do bairro; do lado sul, o estacionamento e acesso ao campus.',
      'Fica na Rua Maria Flora Pausewang, logo a oeste do ponto de ônibus do Hospital Universitário.',
    ],
    funFact:
      'A proximidade entre o supermercado, os pontos de ônibus e a entrada norte do campus faz deste trecho um dos mais movimentados da Trindade do amanhecer até a noite.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-inicio-joao-pio-corrego-grande',
    name: 'Início da Rua João Pio Duarte Silva (Acesso Córrego Grande)',
    shortName: 'Início R. João Pio',
    description:
      'Ponto de saída leste do grande entroncamento da UFSC onde a Rua João Pio Duarte Silva segue entre os blocos técnicos da Prefeitura Universitária, a ECV e o comércio do Córrego Grande.',
    lat: -27.600111,
    lng: -48.516409,
    svLat: -27.600111,
    svLng: -48.516409,
    svHeading: 85,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 85,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Trecho de transição com fluxo intenso de pedestres, cafeterias e acesso a um setor leste da UFSC.',
      'Fica imediatamente a leste do grande cruzamento da Avenida Henrique da Silva Fontes.',
      'Situa-se no início da Rua João Pio Duarte Silva, entre o DMPI/PU (ao norte) e a Engenharia Civil (a leste).',
    ],
    funFact:
      'Na hora do almoço, centenas de estudantes do CTC e do CCS atravessam a avenida exatamente neste ponto para almoçar nos restaurantes e cafés da Rua João Pio Duarte Silva.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-estacionamento-arquitetura-arq',
    name: 'Estacionamento da Arquitetura e Urbanismo (ARQ / Setor C)',
    shortName: 'Estac. Arquitetura',
    description:
      'Bolsão de estacionamento e acesso interno diante do prédio principal do Departamento de Arquitetura e Urbanismo (ARQ) e do caminho para o Pavilhinho e o CDS.',
    lat: -27.602964,
    lng: -48.518446,
    svLat: -27.602964,
    svLng: -48.518446,
    svHeading: 37,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/47/Florianopolis_UFSC_CTC.JPG',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 37,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Estacionamento arborizado cercado por blocos de ateliês, salas de desenho e prédios esportivos.',
      'Fica na fronteira exata entre o complexo das engenharias/arquitetura e o Centro de Desportos.',
      'Localizado ao sul do Pavilhinho da Arquitetura e a leste do Bloco Didático do CDS.',
    ],
    funFact:
      'O prédio de Arquitetura e Urbanismo da UFSC marca a transição sul do CTC e abriga laboratórios de conforto ambiental, maquetaria e planejamento urbano.',
    category: 'Centro de Ensino',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-alameda-ginasios-2-3-cds',
    name: 'Alameda Interna dos Ginásios 2 e 3 do CDS',
    shortName: 'Ginásios 2 e 3 CDS',
    description:
      'Passagem de pedestres no coração do Centro de Desportos entre os Ginásios poliesportivos 2 e 3, as quadras externas e o acesso lateral à pista azul de atletismo.',
    lat: -27.604427,
    lng: -48.519446,
    svLat: -27.604427,
    svLng: -48.519446,
    svHeading: 8,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Basketball-Feld_der_UFSC_%2822090113946%29.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2020/03/Nova-Pista-de-Atletismo-2015-Foto-Henrique-Almeida-7.jpg',
    is360: false,
    heading: 8,
    credit: 'Wikimedia Commons (CC BY-SA)',
    hints: [
      'Alameda cercada por grandes estruturas esportivas cobertas e quadras ao ar livre.',
      'É o corredor mais movimentado durante os Jogos Internos da UFSC (JIUFSC).',
      'Fica no miolo do Setor C (CDS), entre as quadras abertas (a oeste) e a pista de atletismo (a leste).',
    ],
    funFact:
      'Os ginásios numerados do CDS recebem semanalmente aulas práticas de handebol, basquete, futsal, vôlei e ginástica, além de projetos sociais gratuitos para crianças da ilha.',
    category: 'Esporte & Lazer',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-cesar-seara-planetario-elase',
    name: 'Avenida César Seara (Altura do Planetário e ELASE)',
    shortName: 'Av. César Seara / ELASE',
    description:
      'Trecho da Avenida César Seara na borda sul do campus, entre o acesso ao clube ELASE, o muro do Bosque do CFH e a descida para o Planetário e o RU.',
    lat: -27.604331,
    lng: -48.522582,
    svLat: -27.604331,
    svLng: -48.522582,
    svHeading: 355,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/0b/Planetarioufsc.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Bosque_da_UFSC.jpg',
    is360: false,
    heading: 355,
    credit: 'Stella Dauer / Wikimedia Commons (CC BY-SA 2.0)',
    hints: [
      'Avenida movimentada com ciclovia que contorna toda a borda sul do Campus Trindade.',
      'Do lado sul fica um tradicional clube esportivo do Pantanal; do lado norte, a mata do Bosque.',
      'Localizada na Avenida César Seara, na altura do Planetário e do acesso sul do Bosque do CFH.',
    ],
    funFact:
      'A Avenida César Seara liga diretamente o Pantanal à Carvoeira e delimita toda a fronteira sul da UFSC, margeando o CDS, o Bosque do CFH e o Horto Botânico.',
    category: 'Esporte & Lazer',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-cesar-seara-complexo-aquatico-cds',
    name: 'Avenida César Seara (Frente ao Complexo Aquático do CDS)',
    shortName: 'César Seara / Piscinas',
    description:
      'Segmento da Avenida César Seara na altura do Complexo Aquático do Centro de Desportos (CDS), próximo à Casa Eficiente e ao entroncamento do Pantanal.',
    lat: -27.606028,
    lng: -48.52051,
    svLat: -27.606028,
    svLng: -48.52051,
    svHeading: 35,
    imageUrl:
      'https://noticias.ufsc.br/files/2020/03/Nova-Pista-de-Atletismo-2015-Foto-Henrique-Almeida-7.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Basketball-Feld_der_UFSC_%2822090113946%29.jpg',
    is360: false,
    heading: 35,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'Avenida larga com calçada e ciclovia na borda sul-sudeste da universidade.',
      'Logo atrás do gradil ficam as piscinas e os fundos do centro de Educação Física.',
      'Fica na Avenida César Seara, entre a Casa Eficiente (a noroeste) e a esquina com a Edu Vieira (a leste).',
    ],
    funFact:
      'Neste trecho da Avenida César Seara, os ônibus que vêm do Sul da Ilha e do Pantanal contornam o extremo sul do CDS antes de seguir para a Carvoeira ou a Trindade.',
    category: 'Esporte & Lazer',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-edu-vieira-ginasio-aluminio',
    name: 'Faixa Sul da Av. Edu Vieira (Frente ao Ginásio de Alumínio)',
    shortName: 'Edu Vieira / Ginásio Alumínio',
    description:
      'Trecho sul da Avenida Reitor Luiz Carlos Cancellier (Edu Vieira) colado ao histórico Ginásio de Alumínio do CDS, junto ao acesso para o bairro Pantanal.',
    lat: -27.606305,
    lng: -48.519026,
    svLat: -27.606305,
    svLng: -48.519026,
    svHeading: 310,
    imageUrl:
      'https://noticias.ufsc.br/files/2020/03/Nova-Pista-de-Atletismo-2015-Foto-Henrique-Almeida-7.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Basketball-Feld_der_UFSC_%2822090113946%29.jpg',
    is360: false,
    heading: 310,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'Avenida perimetral bem no extremo sudeste do campus, colada a um ginásio esportivo metálico.',
      'Fica a poucos metros da grande esquina que conecta Edu Vieira e César Seara.',
      'Localizada na Av. Edu Vieira, na altura do Ginásio de Alumínio e da Sede Administrativa do CDS.',
    ],
    funFact:
      'O Ginásio de Alumínio recebeu esse apelido popular por sua cobertura metálica inconfundível, visível de longe para quem chega à UFSC pelo Pantanal.',
    category: 'Esporte & Lazer',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-med-vitor-lima-casa-estudante',
    name: 'Av. Desembargador Vítor Lima (Altura da Casa do Estudante)',
    shortName: 'Vítor Lima / CEU',
    description:
      'Trecho da Avenida Desembargador Vítor Lima na borda oeste do campus, na altura do acesso à Casa do Estudante Universitário (CEU) e da descida da Serrinha.',
    lat: -27.59896,
    lng: -48.525001,
    svLat: -27.59896,
    svLng: -48.525001,
    svHeading: 120,
    imageUrl:
      'https://noticias.ufsc.br/files/2017/02/CFM-e1593103874314.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 120,
    credit: 'Agecom UFSC',
    hints: [
      'Avenida perimetral inclinada na divisa oeste da UFSC com um bairro estudantil em encosta.',
      'Fica muito próxima à Moradia Estudantil da UFSC e aos fundos do CFM.',
      'Situa-se na Av. Desembargador Vítor Lima, entre o Departamento de Química (ao norte) e o Colégio de Aplicação (ao sul).',
    ],
    funFact:
      'Este trecho da Avenida Vítor Lima recebe o fluxo diário de moradores da Serrinha que descem a pé até os portões oeste da UFSC.',
    category: 'Cultura & Serviços',
    difficulty: 'medium',
    neighbors: [],
  },
  {
    id: 'rnd-hard-via-tecnica-fundos-leste-hu',
    name: 'Via Técnica Atrás do Bloco Leste do HU-UFSC',
    shortName: 'Via Técnica HU',
    description:
      'Rua interna de apoio logístico e abastecimento nos fundos leste do Hospital Universitário, entre a ala hospitalar e o canal arborizado do Rio Sertão.',
    lat: -27.597153,
    lng: -48.517076,
    svLat: -27.597153,
    svLng: -48.517076,
    svHeading: 270,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 270,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Via de serviço tranquila voltada para os fundos de um grande complexo hospitalar.',
      'Fica no quadrante nordeste do campus, distante dos centros de aula da graduação.',
      'Localizada nos fundos leste do Hospital Universitário (HU-UFSC), a oeste da Av. Henrique da Silva Fontes.',
    ],
    funFact:
      'As vias técnicas ao redor do HU permitem a circulação separada de ambulâncias, oxigênio hospitalar e insumos sem interferir no acesso principal de pacientes.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-acesso-lateral-dona-cora-ccs',
    name: 'Acesso Lateral ao Edifício Voluntária Dona Cora (CCS)',
    shortName: 'Lateral Dona Cora',
    description:
      'Passagem interna e estacionamento discreto diante do Edifício Voluntária Dona Cora, encravado entre os fundos do CCS, o Banco do Brasil e a Rua Delfino Conti.',
    lat: -27.598679,
    lng: -48.518819,
    svLat: -27.598679,
    svLng: -48.518819,
    svHeading: 40,
    imageUrl:
      'https://cotidiano.sites.ufsc.br/wp-content/uploads/2022/10/DSC_9295-1536x1020.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    is360: false,
    heading: 40,
    credit: 'Clara Spessatto / Cotidiano UFSC',
    hints: [
      'Via de serviço interna no setor de saúde com pouco trânsito de passagem.',
      'Fica colada a um prédio de apoio ligado ao voluntariado do Hospital Universitário.',
      'Situa-se logo ao norte da Rua Delfino Conti e a noroeste do estacionamento principal do CCS.',
    ],
    funFact:
      'O Edifício Voluntária Dona Cora integra o conjunto de estruturas de apoio construídas entre o CCS e o HU para dar suporte às atividades assistenciais e acadêmicas da saúde.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-patio-interno-ccs-rio-sertao',
    name: 'Pátio Interno Atrás do CCS (Margem do Córrego do Meio)',
    shortName: 'Fundos CCS / Córrego',
    description:
      'Via interna de estacionamento e serviço nos fundos do Centro de Ciências da Saúde, acompanhando a faixa arborizada próxima ao curso canalizado do Rio Sertão.',
    lat: -27.598606,
    lng: -48.51799,
    svLat: -27.598606,
    svLng: -48.51799,
    svHeading: 276,
    imageUrl:
      'https://cotidiano.sites.ufsc.br/wp-content/uploads/2022/10/DSC_9295-1536x1020.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    is360: false,
    heading: 276,
    credit: 'Clara Spessatto / Cotidiano UFSC',
    hints: [
      'Pátio interno pouco óbvio entre prédios de saúde e um corredor verde de drenagem.',
      'Não aparece nas rotas principais de ônibus, mas fica bem perto do estacionamento do CCS.',
      'Localizado a leste do Edifício Dona Cora e ao sul da ligação interna com o HU.',
    ],
    funFact:
      'O Rio Sertão (Córrego do Meio) atravessa discretamente todo o quadrante entre o CTC, o CCS e o HU antes de seguir em direção ao Manguezal do Itacorubi.',
    category: 'Centro de Ensino',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-passagem-lateral-ccs-delfino',
    name: 'Passagem Lateral do Estacionamento CCS–Delfino Conti',
    shortName: 'Passagem CCS–Delfino',
    description:
      'Ramal interno secundário que conecta os fundos do estacionamento do CCS à Rua Delfino Conti, próximo à ponte sobre o Córrego do Meio.',
    lat: -27.598941,
    lng: -48.518355,
    svLat: -27.598941,
    svLng: -48.518355,
    svHeading: 323,
    imageUrl:
      'https://cotidiano.sites.ufsc.br/wp-content/uploads/2022/10/DSC_9295-1536x1020.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    is360: false,
    heading: 323,
    credit: 'Clara Spessatto / Cotidiano UFSC',
    hints: [
      'Via estreita de estacionamento cercada por árvores e fundos de blocos no setor nordeste.',
      'Fica a poucos metros da ponte da Rua Delfino Conti sobre o córrego interno.',
      'Situa-se entre o estacionamento principal do HU/CCS e o acesso ao Edifício Dona Cora.',
    ],
    funFact:
      'Muitos estudantes de Medicina, Farmácia e Odontologia usam estas passagens internas de estacionamento como atalho sombreado entre o CCS e o ponto de ônibus da Delfino Conti.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-entroncamento-servico-hu-ccs',
    name: 'Entroncamento Interno de Serviço (Setor HU–CCS)',
    shortName: 'Entroncamento HU–CCS',
    description:
      'Bifurcação interna pouco movimentada entre os fundos do Hospital Universitário, o Edifício Dona Cora e o setor norte dos blocos de aulas do CCS.',
    lat: -27.598334,
    lng: -48.518222,
    svLat: -27.598334,
    svLng: -48.518222,
    svHeading: 243,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 243,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Encontro de três vias internas de serviço no quadrante de saúde do campus.',
      'Cercado por árvores, carros de servidores e fachadas laterais sem grandes letreiros.',
      'Localizado entre o lado sul do HU-UFSC e a parte norte do Centro de Ciências da Saúde.',
    ],
    funFact:
      'A integração física entre o Hospital Universitário e o CCS permite que alunos do internato médico e da enfermagem caminhem em menos de cinco minutos da sala de aula às enfermarias.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-via-lateral-sul-hu-rio-sertao',
    name: 'Via Lateral Sul do Hospital Universitário (Rio Sertão)',
    shortName: 'Lateral Sul HU',
    description:
      'Trecho interno tranquilo margeando o canal do Rio Sertão atrás da ala sul-leste do Hospital Universitário, ligando o setor hospitalar aos fundos do CCS.',
    lat: -27.597884,
    lng: -48.517451,
    svLat: -27.597884,
    svLng: -48.517451,
    svHeading: 150,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 150,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Via interna discreta ao lado de vegetação úmida e de um pequeno córrego canalizado.',
      'Passa pelos bastidores do complexo hospitalar universitário, longe das fachadas principais.',
      'Fica a sudeste do prédio principal do HU-UFSC e ao norte do CCS.',
    ],
    funFact:
      'Ao longo das margens internas do Rio Sertão atrás do HU, ainda é comum observar garças-brancas e aves migratórias que vêm do manguezal vizinho.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-acesso-secundario-ieb-hu',
    name: 'Acesso Secundário Norte ao IEB e Fundos do HU',
    shortName: 'Acesso IEB / HU',
    description:
      'Rua técnica interna nos fundos nordeste do Hospital Universitário que dá acesso lateral ao Instituto de Engenharia Biomédica (IEB) e às áreas de manutenção hospitalar.',
    lat: -27.596508,
    lng: -48.516733,
    svLat: -27.596508,
    svLng: -48.516733,
    svHeading: 42,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 42,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Trecho pouco conhecido no extremo norte-leste do campus, cercado por laboratórios e árvores.',
      'Fica bem próximo a um instituto que combina engenharia elétrica com equipamentos médicos.',
      'Situa-se entre o bloco nordeste do HU-UFSC (a sudoeste) e o prédio do IEB (a nordeste).',
    ],
    funFact:
      'O Instituto de Engenharia Biomédica (IEB-UFSC) foi um dos primeiros centros do Brasil dedicados à pesquisa e certificação de equipamentos médico-hospitalares.',
    category: 'Centro de Ensino',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-rua-servico-ieb-gremio-hu',
    name: 'Rua de Serviço Entre o IEB e o Grêmio do HU',
    shortName: 'IEB–Grêmio HU',
    description:
      'Passagem interna tranquila no extremo norte do campus entre a sede do Instituto de Engenharia Biomédica (IEB) e o espaço recreativo do Grêmio do HU.',
    lat: -27.5958,
    lng: -48.516317,
    svLat: -27.5958,
    svLng: -48.516317,
    svHeading: 155,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 155,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Via de serviço calma em uma das pontas mais ao norte de toda a universidade.',
      'Conecta um instituto de tecnologia biomédica à área associativa dos servidores da saúde.',
      'Fica a poucos metros do Lago do HU e da Ciclovia Beira Mangue.',
    ],
    funFact:
      'Esta ponta norte do campus abriga o conjunto mais afastado das grandes praças da UFSC, misturando laboratórios especializados com áreas de lazer dos servidores.',
    category: 'Esporte & Lazer',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-via-interna-ecv-pos-alimentos',
    name: 'Via Interna Entre Engenharia Civil e Pós de Alimentos (EQA)',
    shortName: 'Via ECV–EQA',
    description:
      'Passagem técnica interna no setor Córrego Grande entre o Bloco de Ligação da Engenharia Civil (ECV) e os laboratórios de Pós-Graduação em Engenharia de Alimentos (EQA).',
    lat: -27.599763,
    lng: -48.51433,
    svLat: -27.599763,
    svLng: -48.51433,
    svHeading: 25,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 25,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Via interna discreta no braço leste do campus, cercada por blocos de laboratórios de engenharia.',
      'Fica do outro lado da grande avenida em relação ao miolo tradicional do CTC.',
      'Localizada entre a Engenharia Civil (a oeste) e os blocos da EQA/Alimentos (a nordeste).',
    ],
    funFact:
      'Embora pertençam ao CTC, os departamentos de Engenharia Civil (ECV) e Engenharia Química/Alimentos (EQA) ocupam este enclave próprio no lado do Córrego Grande.',
    category: 'Centro de Ensino',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-passagem-tecnica-ccb-eqa',
    name: 'Passagem Técnica Entre CCB Novo e Engenharia Química',
    shortName: 'Passagem CCB–EQA',
    description:
      'Trecho interno de serviço conectando os fundos dos blocos novos do Centro de Ciências Biológicas (próximo ao Café B.Min) aos laboratórios da Engenharia Química (EQA).',
    lat: -27.598782,
    lng: -48.514286,
    svLat: -27.598782,
    svLng: -48.514286,
    svHeading: 312,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 312,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Rua interna silenciosa no setor extremo nordeste do campus, fora das rotas de ônibus.',
      'Fica exatamente na fronteira entre laboratórios de biologia e de processos químicos.',
      'Situa-se a sudeste do CCB Novo (Blocos E/F/G) e imediatamente ao norte da EQA.',
    ],
    funFact:
      'A proximidade física entre o CCB Novo e o EQA favorece pesquisas conjuntas em biotecnologia, microbiologia industrial e bioprocessos na UFSC.',
    category: 'Centro de Ensino',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-calcada-ligacao-fontes-pu',
    name: 'Calçada de Ligação Entre Av. Henrique da Silva Fontes e PU',
    shortName: 'Acesso Pedestres PU',
    description:
      'Passagem de pedestres e acesso lateral que liga o corredor da Avenida Professor Henrique da Silva Fontes aos prédios da Prefeitura Universitária (PU) e do DPAE.',
    lat: -27.598784,
    lng: -48.516068,
    svLat: -27.598784,
    svLng: -48.516068,
    svHeading: 150,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 150,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Caminho de pedestres lateral na borda do setor Córrego Grande, próximo a prédios administrativos técnicos.',
      'Dá acesso ao departamento que projeta reformas e obras em todos os campi da UFSC.',
      'Fica a noroeste da Prefeitura Universitária (PU) e ao sul do CCB Novo.',
    ],
    funFact:
      'No DPAE (Departamento de Projetos de Arquitetura e Engenharia), arquitetos e engenheiros da UFSC planejam desde novas salas de aula até a acessibilidade das calçadas do campus.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-acesso-tecnico-dmpi-obras',
    name: 'Acesso Técnico à Fiscalização de Obras e DMPI',
    shortName: 'Acesso DMPI / Obras',
    description:
      'Entrada de serviço discreta para o pátio da Fiscalização de Obras, DPAE e Departamento de Manutenção Predial (DMPI), logo ao norte da Rua João Pio Duarte Silva.',
    lat: -27.599757,
    lng: -48.516135,
    svLat: -27.599757,
    svLng: -48.516135,
    svHeading: 76,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 76,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Via de serviço com galpões, veículos oficiais e escritórios técnicos de engenharia da UFSC.',
      'Fica encravada logo a leste da Avenida Henrique da Silva Fontes, perto do Córrego Grande.',
      'Situa-se entre a Prefeitura Universitária (ao norte) e o início da Rua João Pio Duarte Silva (ao sul).',
    ],
    funFact:
      'Os galpões do DMPI guardam oficinas próprias de serralheria, elétrica e manutenção hidráulica que atendem emergências prediais em todo o Campus Trindade.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-alca-viaria-inep-eletrica',
    name: 'Alça Viária Lateral do INEP e Engenharia Elétrica',
    shortName: 'Alça INEP / EEL',
    description:
      'Trecho lateral de acesso e retorno junto à Avenida Edu Vieira colado aos laboratórios do Instituto de Eletrônica de Potência (INEP) e da Engenharia Elétrica.',
    lat: -27.601329,
    lng: -48.517284,
    svLat: -27.601329,
    svLng: -48.517284,
    svHeading: 290,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/4/47/Florianopolis_UFSC_CTC.JPG',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 290,
    credit: 'Lionel Baur / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Alça lateral de avenida movimentada margeando o muro e laboratórios do setor tecnológico.',
      'Fica muito próxima à SeTIC e aos blocos de Engenharia Elétrica.',
      'Localizada na borda leste do CTC, entre a Engenharia Elétrica (ao norte) e o acesso da Engenharia Mecânica (ao sul).',
    ],
    funFact:
      'O INEP (Instituto de Eletrônica de Potência), logo ao lado desta alça, é referência internacional em pesquisas de inversores fotovoltaicos e conversores de energia.',
    category: 'Centro de Ensino',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-passarela-corrego-reitoria-eventos',
    name: 'Passarela Sobre o Córrego do Meio (Reitoria–Eventos)',
    shortName: 'Passarela Reitoria–Eventos',
    description:
      'Trecho de passarela de pedestres cruzando o canal arborizado do Rio Sertão (Córrego do Meio) entre os fundos sul da Reitoria I e a lateral leste do Centro de Eventos.',
    lat: -27.601801,
    lng: -48.519581,
    svLat: -27.601801,
    svLng: -48.519581,
    svHeading: 138,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/d/d0/Caminho_Biblioteca_central_UFSC.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c8/Biblioteca_UFSC_.jpg',
    is360: false,
    heading: 138,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Passagem de pedestres sobre um pequeno curso d’água cercado por árvores no miolo do campus.',
      'Liga discretamente a área da administração central ao setor da Fundação CERTI e da Mecânica.',
      'Fica a sudeste da Reitoria I e a nordeste do Centro de Cultura e Eventos.',
    ],
    funFact:
      'As diversas pequenas pontes e passarelas sobre o Rio Sertão são parte essencial da malha de pedestres do Campus Trindade, vencendo o córrego que corta o terreno de sul a norte.',
    category: 'Esporte & Lazer',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-acesso-servico-reitoria-corrego',
    name: 'Acesso Lateral de Serviço da Reitoria I (Margem do Córrego)',
    shortName: 'Fundos Reitoria I',
    description:
      'Via interna de serviço nos fundos leste da Reitoria I acompanhando a margem arborizada do Rio Sertão em direção aos laboratórios da Engenharia Mecânica.',
    lat: -27.601559,
    lng: -48.519469,
    svLat: -27.601559,
    svLng: -48.519469,
    svHeading: 316,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/a/ac/Pr%C3%A9dio_da_Reitoria_-_Universidade_Federal_de_Santa_Catarina_%28UFSC%29.JPG',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/3/3c/Reitoria_UFSC.jpg',
    is360: false,
    heading: 316,
    credit: 'Airtonjordani / Wikimedia Commons (CC BY-SA 4.0)',
    hints: [
      'Estacionamento e passagem de serviço pouco óbvios atrás de um dos prédios mais famosos da UFSC.',
      'Fica espremido entre um grande edifício administrativo modernista e um córrego arborizado.',
      'Localizado no lado leste-sul da Reitoria I, a oeste do Bloco B da Engenharia Mecânica.',
    ],
    funFact:
      'A maioria dos estudantes conhece a fachada frontal da Reitoria voltada para a Praça da Cidadania, mas poucos reparam nesta via técnica tranquila nos fundos voltada para o córrego.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-fundos-cce-lateral-concha',
    name: 'Fundos do CCE e Passagem Lateral da Concha Acústica',
    shortName: 'Lateral CCE–Concha',
    description:
      'Via interna de acesso discreto entre a lateral sul do CCE, a lanchonete Assim Assado e a borda oeste do gramado da Concha Acústica.',
    lat: -27.601296,
    lng: -48.521678,
    svLat: -27.601296,
    svLng: -48.521678,
    svHeading: 90,
    imageUrl:
      'https://noticias.ufsc.br/files/2013/10/cce_concha_acustica.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/e/e5/Florianopolis_UFSC_pra%C3%A7a.JPG',
    is360: false,
    heading: 90,
    credit: 'Agecom UFSC',
    hints: [
      'Beco de serviço arborizado escondido atrás de um famoso ponto de encontro cultural e gastronômico.',
      'Fica muito próximo ao gramado de shows do Projeto 12:30 e aos blocos de Artes e Letras.',
      'Situa-se a oeste da Concha Acústica e ao sul do Bloco A/B do CCE.',
    ],
    funFact:
      'Durante os shows do Projeto 12:30 na Concha Acústica, esta via lateral serve de acesso de carga para caixas de som, instrumentos e equipamentos das bandas.',
    category: 'Centro de Ensino',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-via-lateral-oeste-guarita-carvoeira',
    name: 'Via Lateral Oeste Próxima à Guarita da Carvoeira e CA',
    shortName: 'Via Lateral CA',
    description:
      'Trecho de via interna silenciosa na borda oeste do campus entre os fundos do Colégio de Aplicação (CA), o canal do Rio da Carvoeira e a guarita da Segurança Universitária.',
    lat: -27.601106,
    lng: -48.52469,
    svLat: -27.601106,
    svLng: -48.52469,
    svHeading: 220,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/08/Passarela_no_CFH.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Bosque_da_UFSC.jpg',
    is360: false,
    heading: 220,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Via de serviço tranquila com vegetação densa no quadrante oeste do campus.',
      'Fica perto da escola de educação básica federal e da portaria que liga à Carvoeira.',
      'Localizada ao norte da Rua Andrey Cristian Ferreira, entre o Colégio de Aplicação e a Guarita Carvoeira.',
    ],
    funFact:
      'O Colégio de Aplicação (CA/UFSC), fundado em 1961, ocupa esta ampla área arborizada a oeste do campus e atende do ensino fundamental ao ensino médio.',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-passagem-interna-marque-ndi',
    name: 'Passagem Interna Entre o Museu MArquE e o NDI',
    shortName: 'Passagem MArquE–NDI',
    description:
      'Via interna sombreada por árvores altas no quadrante sudoeste da UFSC, ligando os jardins do Museu de Arqueologia e Etnologia (MArquE) ao Núcleo de Desenvolvimento Infantil (NDI).',
    lat: -27.602763,
    lng: -48.524136,
    svLat: -27.602763,
    svLng: -48.524136,
    svHeading: 18,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/08/Passarela_no_CFH.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Bosque_da_UFSC.jpg',
    is360: false,
    heading: 18,
    credit: 'Boaventuravinicius / Wikimedia Commons (CC BY-SA 3.0)',
    hints: [
      'Trecho muito calmo e verde, quase sem fluxo de universitários fora do horário de saída escolar.',
      'Conecta um museu gratuito de arqueologia a uma escola pública federal de educação infantil.',
      'Fica no extremo sudoeste do campus, atrás dos blocos do CFH e a oeste do Bosque.',
    ],
    funFact:
      'Esta passagem liga dois equipamentos culturais e educativos únicos dentro da UFSC: o museu dos sambaquis catarinenses (MArquE) e a creche-escola universitária (NDI).',
    category: 'Cultura & Serviços',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-ponte-corrego-bosque-editora',
    name: 'Ponte Interna do Córrego do Bosque (Fundos da Editora)',
    shortName: 'Ponte Córrego Bosque',
    description:
      'Pequena travessia interna sobre o Córrego do Bosque do CFH nos fundos sul da Editora da UFSC, ligando a região do RU ao setor sul do CDS.',
    lat: -27.603701,
    lng: -48.520968,
    svLat: -27.603701,
    svLng: -48.520968,
    svHeading: 55,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Bosque_da_UFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2018/08/bosque-3.png',
    is360: false,
    heading: 55,
    credit: 'Wikimedia Commons (CC BY-SA)',
    hints: [
      'Passagem de serviço tranquila cercada por vegetação densa e um pequeno riacho na zona sul.',
      'Liga discretamente a área da livraria universitária ao complexo esportivo.',
      'Fica ao sul da Editora da UFSC e a sudeste do Restaurante Universitário (RU).',
    ],
    funFact:
      'O pequeno córrego que nasce próximo ao Bosque do CFH deságua no Rio Sertão bem nesta região entre a Editora da UFSC e os ginásios do CDS.',
    category: 'Esporte & Lazer',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-hard-travessia-rio-sertao-editora-cds',
    name: 'Travessia Sobre o Rio Sertão (Entre Editora UFSC e CDS)',
    shortName: 'Ponte Editora–CDS',
    description:
      'Ponte de serviço sobre o canal do Rio Sertão separando a área da Editora da UFSC e Imprensa Universitária das quadras e ginásios do Centro de Desportos.',
    lat: -27.603714,
    lng: -48.520053,
    svLat: -27.603714,
    svLng: -48.520053,
    svHeading: 256,
    imageUrl:
      'https://noticias.ufsc.br/files/2020/03/Nova-Pista-de-Atletismo-2015-Foto-Henrique-Almeida-7.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Basketball-Feld_der_UFSC_%2822090113946%29.jpg',
    is360: false,
    heading: 256,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'Pequena ponte interna de trânsito local sobre um canal cercado de árvores na metade sul do campus.',
      'De um lado ficam prédios editoriais e o RU; do outro, os ginásios esportivos do Setor C.',
      'Localizada entre a Editora da UFSC (a noroeste) e as quadras/ginásios do CDS (a sudeste).',
    ],
    funFact:
      'Esta pequena ponte sobre o Rio Sertão é a principal passagem de pedestres e bicicletas entre o complexo do RU/Editora e o parque esportivo do CDS.',
    category: 'Esporte & Lazer',
    difficulty: 'hard',
    neighbors: [],
  },
  {
    id: 'rnd-imp-calcada-sombreada-borda-norte',
    name: 'Calçada Sombreada na Borda Norte (Pausewang–Estacionamento)',
    shortName: 'Borda Norte Sombreada',
    description:
      'Trecho de calçada sob árvores densas na divisa norte do campus, com câmera apontada para a folhagem e a mureta do estacionamento longe de qualquer placa.',
    lat: -27.597371,
    lng: -48.519518,
    svLat: -27.597371,
    svLng: -48.519518,
    svHeading: 185,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 185,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Enquadramento fechado em calçada, sombras de árvores e borda de estacionamento sem letreiros.',
      'Você está na fronteira norte da UFSC, bem próximo à avenida que liga a Trindade ao HU.',
      'Fica na margem sul da Rua Maria Flora Pausewang, acima da agência da Caixa Econômica.',
    ],
    funFact:
      'A cortina de árvores antigas plantadas na borda norte do campus ajuda a suavizar o ruído urbano da Trindade nos estacionamentos internos da UFSC.',
    category: 'Cultura & Serviços',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-via-sem-saida-fundos-leste-ccb',
    name: 'Via Interna Sem Saída nos Fundos Leste do CCB',
    shortName: 'Fundos Leste CCB',
    description:
      'Segmento remoto de via de serviço nos fundos orientais do CCB Novo, com ângulo voltado diretamente para o muro de divisa e a vegetação sem sinalização.',
    lat: -27.597935,
    lng: -48.513933,
    svLat: -27.597935,
    svLng: -48.513933,
    svHeading: 105,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 105,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Canto muito silencioso e periférico com muros, árvores e nenhum fluxo de pedestres.',
      'Você está no braço leste do campus, já encostado no bairro Córrego Grande.',
      'Localizado nos fundos leste do Centro de Ciências Biológicas (CCB Novo), abaixo do Biotério.',
    ],
    funFact:
      'Esta extremidade leste da UFSC faz divisa direta com empresas de tecnologia e ruas residenciais tranquilas do Córrego Grande.',
    category: 'Centro de Ensino',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-muro-vegetacao-borda-leste-ccb',
    name: 'Muro e Vegetação na Borda Leste (Atrás do CCB / B.Min)',
    shortName: 'Muro Leste CCB',
    description:
      'Trecho genérico de asfalto, gradil e mata na extremidade leste do setor Córrego Grande, com visão inicial voltada para fora dos prédios universitários.',
    lat: -27.598294,
    lng: -48.514013,
    svLat: -27.598294,
    svLng: -48.514013,
    svHeading: 80,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 80,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'A câmera foca apenas na grade perimetral e na vegetação, escondendo os blocos acadêmicos atrás.',
      'Fica no extremo leste da UFSC, bem distante da Praça da Cidadania e do RU.',
      'Situa-se atrás do CCB Novo e do Café B.Min, próximo aos fundos da EQA.',
    ],
    funFact:
      'Mesmo quem estuda anos no campus central raramente conhece esta rua perimetral de serviço atrás do CCB Novo e da Engenharia Química.',
    category: 'Centro de Ensino',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-curva-arborizada-casa-eficiente',
    name: 'Curva Arborizada Interna Próxima à Casa Eficiente',
    shortName: 'Curva Casa Eficiente',
    description:
      'Bifurcação interna sombreada por árvores altas na borda sul-sudoeste do Setor C, com enquadramento voltado para a vegetação fechada sem placas visíveis.',
    lat: -27.604983,
    lng: -48.521377,
    svLat: -27.604983,
    svLng: -48.521377,
    svHeading: 330,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Bosque_da_UFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2018/08/bosque-3.png',
    is360: false,
    heading: 330,
    credit: 'Wikimedia Commons (CC BY-SA)',
    hints: [
      'A vista inicial mostra apenas asfalto, galhos baixos e área verde densa no setor sul.',
      'Fica em uma região de transição pouco movimentada entre o CDS e a divisa do Pantanal.',
      'Localizada logo ao norte da Casa Eficiente e da Avenida César Seara.',
    ],
    funFact:
      'Esta faixa arborizada na extremidade sul do campus funciona como barreira acústica natural entre o tráfego da Avenida César Seara e as áreas internas do CDS.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-trilha-talude-beira-mangue-ne',
    name: 'Trilha e Talude da Ciclovia Beira Mangue (Extremo Nordeste)',
    shortName: 'Talude Beira Mangue',
    description:
      'Segmento isolado junto à Ciclovia Beira Mangue no extremo nordeste do campus, com câmera apontada para o talude arborizado que oculta os fundos do IEB e do HU.',
    lat: -27.595807,
    lng: -48.515642,
    svLat: -27.595807,
    svLng: -48.515642,
    svHeading: 265,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 265,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Um dos pontos mais afastados do centro acadêmico, dominado por vegetação e ciclovia.',
      'A câmera olha para oeste direto na barreira verde de um talude sem prédios visíveis.',
      'Fica no extremo nordeste, entre a Av. Henrique da Silva Fontes e os fundos do IEB/Grêmio do HU.',
    ],
    funFact:
      'A vegetação úmida desta extremidade nordeste marca a transição imediata entre o terreno da UFSC e a planície do Manguezal do Itacorubi.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-alameda-arborizada-ca-efi',
    name: 'Alameda Arborizada Sem Placas (Entre CA e EFI)',
    shortName: 'Alameda CA–EFI',
    description:
      'Passagem de pedestres sombreada por grandes copas de árvores entre os fundos do Colégio de Aplicação e o entorno do EFI, sem fachadas óbvias no ângulo inicial.',
    lat: -27.600665,
    lng: -48.524196,
    svLat: -27.600665,
    svLng: -48.524196,
    svHeading: 35,
    imageUrl:
      'https://noticias.ufsc.br/files/2017/02/CFM-e1593103874314.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 35,
    credit: 'Agecom UFSC',
    hints: [
      'Caminho de pedestres coberto por sombras e cercas verdes no setor oeste do campus.',
      'Não revela nenhuma placa de centro nem o movimento das grandes avenidas.',
      'Situa-se entre o Colégio de Aplicação (a oeste) e o Espaço Físico Integrado (a leste).',
    ],
    funFact:
      'Os caminhos internos arborizados no setor oeste formam um corredor tranquilo muito usado por pais e alunos do Colégio de Aplicação para evitar o trânsito de carros.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-canto-sombreado-margem-corrego',
    name: 'Canto Sombreado de Serviço (Margem Norte do Córrego do Meio)',
    shortName: 'Canto Córrego Norte',
    description:
      'Recanto de via de serviço sem saída junto às árvores que acompanham o canal do Rio Sertão atrás do Centro de Ciências da Saúde, sem sinalização aparente.',
    lat: -27.598404,
    lng: -48.517769,
    svLat: -27.598404,
    svLng: -48.517769,
    svHeading: 125,
    imageUrl:
      'https://cotidiano.sites.ufsc.br/wp-content/uploads/2022/10/DSC_9295-1536x1020.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    is360: false,
    heading: 125,
    credit: 'Clara Spessatto / Cotidiano UFSC',
    hints: [
      'Beco técnico cercado por vegetação densa e fundos anônimos de edifícios.',
      'Fica ao lado do curso d’água interno que corta o campus de sul a norte.',
      'Localizado nos fundos norte-leste do CCS, a sudeste do Edifício Dona Cora.',
    ],
    funFact:
      'Ao longo de seu percurso dentro da UFSC, o Rio Sertão cria diversos bolsões sombreados e silenciosos escondidos a poucos metros dos prédios mais movimentados.',
    category: 'Cultura & Serviços',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-gradil-arvores-borda-leste-cds',
    name: 'Gradil e Árvores da Borda Leste do CDS (Av. Edu Vieira)',
    shortName: 'Gradil Edu Vieira / CDS',
    description:
      'Trecho perimetral na Avenida Reitor Luiz Carlos Cancellier (Edu Vieira) com visão apontada diretamente para o gradil metálico e a copa das árvores do CDS.',
    lat: -27.603898,
    lng: -48.517397,
    svLat: -27.603898,
    svLng: -48.517397,
    svHeading: 270,
    imageUrl:
      'https://noticias.ufsc.br/files/2020/03/Nova-Pista-de-Atletismo-2015-Foto-Henrique-Almeida-7.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Basketball-Feld_der_UFSC_%2822090113946%29.jpg',
    is360: false,
    heading: 270,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'A câmera encara perpendicularmente a grade e o paredão de árvores sem mostrar placas ou ginásios.',
      'Você está na grande avenida duplicada que acompanha toda a face leste do Setor C.',
      'Fica na Av. Edu Vieira, na altura da lateral leste da pista de atletismo do CDS.',
    ],
    funFact:
      'A densa arborização plantada junto ao gradil do CDS na Edu Vieira cria sombra constante na calçada e oculta quase toda a pista de atletismo vista da rua.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-calcada-arborizada-fronteira-norte',
    name: 'Calçada Arborizada na Fronteira Norte (R. Pausewang)',
    shortName: 'Fronteira Norte HU',
    description:
      'Segmento genérico de calçada, meio-fio e árvores fechadas na Rua Professora Maria Flora Pausewang, apontando para a borda verde do complexo hospitalar.',
    lat: -27.596067,
    lng: -48.518262,
    svLat: -27.596067,
    svLng: -48.518262,
    svHeading: 145,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 145,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Enquadramento fechado na folhagem e na grade perimetral de uma avenida na borda do campus.',
      'Você está bem ao norte, longe do eixo Reitoria–BU–RU.',
      'Localizada na Rua Professora Maria Flora Pausewang, a nordeste do prédio principal do HU.',
    ],
    funFact:
      'Este trecho da fronteira norte fica quase no ponto de inflexão onde a Rua Maria Flora Pausewang contorna o Lago do HU rumo à saída do Itacorubi.',
    category: 'Cultura & Serviços',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-passagem-arborizada-margem-nordeste',
    name: 'Passagem Arborizada na Margem Nordeste (Fundos do HU)',
    shortName: 'Margem Nordeste HU',
    description:
      'Calçada e faixa verde na borda nordeste do campus junto ao Rio Sertão e à Ciclovia Beira Mangue, com visão inicial tomada apenas por vegetação.',
    lat: -27.596622,
    lng: -48.51585,
    svLat: -27.596622,
    svLng: -48.51585,
    svHeading: 260,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 260,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Nenhuma placa ou fachada aparece no primeiro olhar — apenas árvores, grama alta e calçamento.',
      'Você está na borda nordeste da universidade, próximo à saída do córrego interno para o mangue.',
      'Fica entre a Av. Henrique da Silva Fontes e os fundos leste do Hospital Universitário / IEB.',
    ],
    funFact:
      'É neste setor nordeste que as águas do Córrego do Meio deixam o Campus Trindade em direção à bacia do Manguezal do Itacorubi.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-muro-perimetral-noroeste-serrinha',
    name: 'Muro Perimetral e Vegetação (Borda Noroeste / Serrinha)',
    shortName: 'Muro Noroeste Serrinha',
    description:
      'Trecho perimetral na Avenida Desembargador Vítor Lima voltado diretamente para o muro de divisa e a vegetação densa dos fundos do CFM.',
    lat: -27.598627,
    lng: -48.524772,
    svLat: -27.598627,
    svLng: -48.524772,
    svHeading: 120,
    imageUrl:
      'https://noticias.ufsc.br/files/2017/02/CFM-e1593103874314.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 120,
    credit: 'Agecom UFSC',
    hints: [
      'O ângulo inicial mira direto no muro e nas copas das árvores, escondendo a avenida atrás.',
      'Você está na borda noroeste do campus, na divisa com a subida da Serrinha.',
      'Fica na Av. Desembargador Vítor Lima, entre os fundos da Química (CFM) e a Casa do Estudante.',
    ],
    funFact:
      'Ao longo de toda a encosta noroeste da UFSC, muros e jardins elevados acompanham o desnível natural entre a planície do campus e o morro da Serrinha.',
    category: 'Centro de Ensino',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-talude-verde-fontes-pu',
    name: 'Talude Verde da Av. Henrique da Silva Fontes (Trecho PU)',
    shortName: 'Talude Av. Fontes',
    description:
      'Trecho da avenida expressa leste com câmera virada perpendicularmente para o talude arborizado que separa a pista dos blocos do CCS e do CTC.',
    lat: -27.599571,
    lng: -48.516335,
    svLat: -27.599571,
    svLng: -48.516335,
    svHeading: 270,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 270,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Paredão de árvores e grama na margem oeste de uma via de múltiplas faixas sem placas de centro.',
      'Essa avenida divide o miolo principal da UFSC do setor Córrego Grande.',
      'Localizado na Av. Prof. Henrique da Silva Fontes, na altura da Prefeitura Universitária e do DMPI.',
    ],
    funFact:
      'Quem passa em alta velocidade por este corredor da Beira-Mangue quase não percebe que o talude verde esconde de um lado o CCS e do outro a Prefeitura Universitária.',
    category: 'Cultura & Serviços',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-paredao-mata-cesar-seara-bosque',
    name: 'Paredão de Mata Atlântica na Av. César Seara (Sul do Bosque)',
    shortName: 'Mata Sul do Bosque',
    description:
      'Segmento perimetral da Avenida César Seara com enquadramento apontado diretamente para a parede fechada de Mata Atlântica da borda sul do Bosque do CFH.',
    lat: -27.604508,
    lng: -48.523509,
    svLat: -27.604508,
    svLng: -48.523509,
    svHeading: 15,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Bosque_da_UFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2018/08/bosque-3.png',
    is360: false,
    heading: 15,
    credit: 'Wikimedia Commons (CC BY-SA)',
    hints: [
      'A vista inicial parece uma estrada de floresta: só árvores nativas, folhagem fechada e calçada.',
      'Você está na fronteira sul-sudoeste do campus, abaixo do CFH e do Planetário.',
      'Fica na Avenida César Seara, exatamente na face sul do Bosque do CFH.',
    ],
    funFact:
      'O Bosque do CFH é uma das maiores manchas verdes contínuas da planície da Trindade e abriga dezenas de espécies nativas de árvores da Mata Atlântica.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-muro-extremo-oeste-vitor-lima-ca',
    name: 'Muro Perimetral Extremo Oeste (Av. Vítor Lima / CA)',
    shortName: 'Muro Extremo Oeste',
    description:
      'Trecho na extremidade mais ocidental do campus pela Avenida Desembargador Vítor Lima, mirando o muro e as árvores fechadas dos fundos do Colégio de Aplicação.',
    lat: -27.601598,
    lng: -48.526484,
    svLat: -27.601598,
    svLng: -48.526484,
    svHeading: 90,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Bosque_da_UFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2018/08/bosque-3.png',
    is360: false,
    heading: 90,
    credit: 'Wikimedia Commons (CC BY-SA)',
    hints: [
      'Um dos pontos mais a oeste possíveis dentro dos limites do mapa da UFSC.',
      'A câmera encara o muro e a folhagem sem qualquer pista óbvia de centro acadêmico.',
      'Situa-se na Av. Desembargador Vítor Lima, nos fundos sudoeste do Colégio de Aplicação rumo à Carvoeira.',
    ],
    funFact:
      'Neste limite extremo oeste, o campus encosta na divisa entre a Serrinha e a Carvoeira, a poucas dezenas de metros da saída da Rua Andrey Cristian Ferreira.',
    category: 'Cultura & Serviços',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-calcada-muro-borda-oeste-serrinha',
    name: 'Trecho Genérico de Calçada e Muro (Borda Oeste Serrinha)',
    shortName: 'Calçada Oeste Serrinha',
    description:
      'Calçada inclinada e muro arborizado na Avenida Desembargador Vítor Lima, voltado para dentro da faixa verde entre a Casa do Estudante e o Colégio de Aplicação.',
    lat: -27.599454,
    lng: -48.525335,
    svLat: -27.599454,
    svLng: -48.525335,
    svHeading: 115,
    imageUrl:
      'https://noticias.ufsc.br/files/2017/02/CFM-e1593103874314.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 115,
    credit: 'Agecom UFSC',
    hints: [
      'Calçada perimetral estreita voltada para árvores e muro, sem placas universitárias no quadro.',
      'Você está na borda oeste do campus, subindo ou descendo pela avenida que margeia a Serrinha.',
      'Fica na Av. Desembargador Vítor Lima, logo ao sul da Casa do Estudante (CEU).',
    ],
    funFact:
      'A longa faixa arborizada entre a Casa do Estudante e o Colégio de Aplicação isola os fundos do Setor A do trânsito constante da Avenida Vítor Lima.',
    category: 'Cultura & Serviços',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-calcada-sombreada-noroeste-cfm',
    name: 'Calçada Sombreada na Divisa Noroeste (Vítor Lima / CFM)',
    shortName: 'Divisa Noroeste CFM',
    description:
      'Trecho sombreado de calçada e arvoredo na ponta noroeste do campus pela Avenida Desembargador Vítor Lima, ocultando os blocos do CFM logo atrás.',
    lat: -27.597333,
    lng: -48.523966,
    svLat: -27.597333,
    svLng: -48.523966,
    svHeading: 155,
    imageUrl:
      'https://noticias.ufsc.br/files/2017/02/CFM-e1593103874314.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/f/f9/Geb%C3%A4ude_von_UFSC_%2822116196385%29.jpg',
    is360: false,
    heading: 155,
    credit: 'Agecom UFSC',
    hints: [
      'Árvores densas, sombra e grade na margem sul de uma avenida urbana movimentada.',
      'Fica no quadrante noroeste da UFSC, perto da transição entre Trindade e Serrinha.',
      'Localizada na Av. Desembargador Vítor Lima, ao norte do Departamento de Química do CFM.',
    ],
    funFact:
      'Esta extremidade noroeste da UFSC fica a poucos passos da famosa concentração de bares e pontos de encontro universitários da Avenida Vítor Lima.',
    category: 'Centro de Ensino',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-passarela-arborizada-encosta-ccs-ccb',
    name: 'Passarela Arborizada na Encosta Leste (Entre CCS e CCB)',
    shortName: 'Encosta CCS–CCB',
    description:
      'Trecho de calçada e vegetação alta na margem da Avenida Henrique da Silva Fontes entre os fundos do CCS e o Edifício Fritz Müller do CCB, sem placas à vista.',
    lat: -27.59814,
    lng: -48.516243,
    svLat: -27.59814,
    svLng: -48.516243,
    svHeading: 260,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 260,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Apenas vegetação densa, poste e calçada no primeiro enquadramento, escondendo a avenida e os blocos.',
      'Fica na divisória leste entre a área da saúde e o setor de biologia.',
      'Situa-se junto à Av. Henrique da Silva Fontes, a oeste do CCB Novo e a leste do CCS.',
    ],
    funFact:
      'O Edifício Fritz Müller do CCB, escondido atrás das árvores a leste deste trecho, homenageia o célebre naturalista alemão-catarinense correspondente de Charles Darwin.',
    category: 'Centro de Ensino',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-calcada-ciclovia-leste-rio-sertao',
    name: 'Calçada da Ciclovia Leste Sem Placas (Canal do Rio Sertão)',
    shortName: 'Ciclovia Leste / Sertão',
    description:
      'Trecho genérico de calçada e ciclovia junto ao talude verde no setor nordeste do campus, próximo à travessia do Rio Sertão e aos blocos de Neurociências do CCB.',
    lat: -27.597508,
    lng: -48.515674,
    svLat: -27.597508,
    svLng: -48.515674,
    svHeading: 275,
    imageUrl:
      'https://noticias.ufsc.br/files/2025/03/CCB-IMG_9811_GustavoDiehl-900px.jpg',
    fallbackImageUrl:
      'https://portal.ctc.ufsc.br/files/2025/10/Centro-Tecnol__gico-Foto-Henrique-Almeida.jpg',
    is360: false,
    heading: 275,
    credit: 'Gustavo Diehl / Agecom UFSC',
    hints: [
      'Enquadramento neutro voltado para árvores e vegetação ripária, longe de qualquer fachada icônica.',
      'Você está na margem leste-nordeste da UFSC, perto de uma longa ciclovia paralela à avenida.',
      'Fica junto à Av. Henrique da Silva Fontes, entre os fundos do HU (a oeste) e o CCB/Neurociências (a leste).',
    ],
    funFact:
      'Esta ciclovia na borda nordeste é usada diariamente por ciclistas que fazem o trajeto entre o Itacorubi, o Córrego Grande e o Campus Trindade.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-passagem-arborizada-sul-cds-pantanal',
    name: 'Passagem Arborizada na Extremidade Sul do CDS (Pantanal)',
    shortName: 'Extremo Sul CDS',
    description:
      'Trecho de calçada cercado por árvores e gradil na ponta sul do Centro de Desportos, com câmera voltada para o verde ocultando os ginásios e a avenida.',
    lat: -27.605668,
    lng: -48.518734,
    svLat: -27.605668,
    svLng: -48.518734,
    svHeading: 300,
    imageUrl:
      'https://noticias.ufsc.br/files/2020/03/Nova-Pista-de-Atletismo-2015-Foto-Henrique-Almeida-7.jpg',
    fallbackImageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Basketball-Feld_der_UFSC_%2822090113946%29.jpg',
    is360: false,
    heading: 300,
    credit: 'Henrique Almeida / Agecom UFSC',
    hints: [
      'A câmera foca apenas na vegetação fechada e na grade da borda do campus.',
      'Você está bem próximo ao limite sudeste absoluto da UFSC, já encostado no bairro Pantanal.',
      'Localizada logo ao norte do Ginásio de Alumínio e a oeste da Av. Edu Vieira, no extremo sul do CDS.',
    ],
    funFact:
      'Mesmo sendo uma das pontas mais estreitas do terreno do Campus Trindade, este canto sul do CDS preserva árvores frondosas que garantem sombra durante o verão.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
  {
    id: 'rnd-imp-curva-sombreada-extremo-norte-lago-hu',
    name: 'Curva Sombreada do Extremo Norte (Margem do Lago do HU)',
    shortName: 'Curva Lago do HU',
    description:
      'Curva arborizada na extremidade norte absoluta do campus pela Rua Professora Maria Flora Pausewang, com visão voltada para a vegetação que cerca o Lago do HU.',
    lat: -27.595398,
    lng: -48.517479,
    svLat: -27.595398,
    svLng: -48.517479,
    svHeading: 135,
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/0/03/HUUFSC.jpg',
    fallbackImageUrl:
      'https://noticias.ufsc.br/files/2021/02/HU-UFSC.jpeg',
    is360: false,
    heading: 135,
    credit: 'Arcadiuš / Wikimedia Commons (CC BY 2.0)',
    hints: [
      'Enquadramento fechado em árvores e mata baixa sem nenhum edifício universitário aparente.',
      'Você está na ponta mais ao norte de todo o mapa do Campus Trindade.',
      'Fica na curva nordeste da Rua Professora Maria Flora Pausewang, colada às margens do Lago do HU.',
    ],
    funFact:
      'O Lago do HU, escondido logo atrás desta cortina de árvores, atua como área de amortecimento de cheias e pequeno refúgio de fauna aquática no extremo norte da UFSC.',
    category: 'Esporte & Lazer',
    difficulty: 'impossible',
    neighbors: [],
  },
];

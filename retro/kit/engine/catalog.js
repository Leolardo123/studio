// Dependency-free catalog of the kit's built-in models (names/descriptions for the Assets tab and bible/retro-* files).
// props.js / vortex.js hold the code; scripts/retro_bible.mjs turns this into bible/retro-props/*.json and retro-scenarios/*.json.
export const PROP_INFO = {
  tree: ['Árvore', 'Árvore low poly com copa de folhas em pixel art.'], pine: ['Pinheiro', 'Pinheiro de cones empilhados.'], snowpine: ['Pinheiro nevado', 'Pinheiro com neve nos galhos.'],
  rock: ['Pedra', 'Rocha facetada com textura de pedra pixelada.'], bush: ['Arbusto', 'Arbusto redondo de folhas.'], flower: ['Flor', 'Flor pequena de pétalas coloridas.'], mushroom: ['Cogumelo', 'Cogumelo vermelho clássico.'],
  cactus: ['Cacto', 'Cacto de braços para cenários de deserto.'], house: ['Casa', 'Casa de tijolos com telhado e janelas acesas.'], tower: ['Torre', 'Torre de pedra com telhado cônico.'], crate: ['Caixote', 'Caixa de madeira.'],
  pillar: ['Pilar', 'Coluna de pedra com capitel.'], lamp: ['Poste', 'Poste de luz com lâmpada acesa.'], fence: ['Cerca', 'Trecho de cerca de madeira.'], coin: ['Moeda', 'Moeda dourada que gira.'],
  cloud: ['Nuvem', 'Nuvem fofa de esferas facetadas.'], crystal: ['Cristal', 'Cristal brilhante (cor configurável).'], stalagmite: ['Estalagmite', 'Pico de rocha para cavernas.'], building: ['Prédio', 'Prédio com janelas acesas (cidade neon).'],
  sign: ['Placa', 'Placa de madeira.'], map: ['Mapa pixelado', 'Mapa-múndi estilizado em pixel art, deitado no chão (continentes verde e amarelo sobre o mar).'], thermo: ['Termômetro', 'Termômetro gigante cujo nível sobe (parâmetro fill, cor configurável).'],
  mapBR: ['Mapa da América do Sul (Brasil)', 'Mapa pixelado detalhado da América do Sul com o Brasil em destaque, rios, plataforma continental e espiral onde o Catarina nasceu (marker:false remove a espiral).'],
  mapBRplain: ['Mapa do Brasil (limpo)', 'O mesmo mapa sem a espiral, com mar extenso em volta; use junto de um furacão.'],
  server: ['Servidor (rack)', 'Racks de data center com gavetas de disco, switch, LEDs que piscam e cabos coloridos (n = nº de racks, 1–3).'], smartphone: ['Smartphone', 'Celular de tela cheia com relógio, notificações e apps, flutuando sobre uma base de holograma.'],
  laptop: ['Notebook', 'Notebook aberto com teclado e chamada de vídeo na tela.'], phone: ['Telefone de disco', 'Telefone vermelho com disco de furos, fone no gancho e fio espiral.'], tv: ['TV de tubo', 'Televisor de madeira com antena em V; h=0 chuvisco animado, h=1 transmissão ao vivo.'],
  radio: ['Rádio antigo', 'Rádio de madeira com alto-falante, mostrador de sintonia e botões.'], tablet: ['Tábua de argila', 'Tábua de argila com escrita cuneiforme.'],
  wall: ['Parede de tijolos', 'Parede/bloqueio de tijolos para diagramas.'],
  tornado: ['Tornado (partículas)', 'Funil de partículas com nuvem-mãe, poeira no chão, destroços girando, chuva e raios. Parâmetros: grow (desce da nuvem), power, dir, flash.'],
  hurricane: ['Furacão (partículas)', 'Ciclone tropical em espiral com olho e parede do olho, visto melhor de cima. Parâmetros: power, dir (-1 = horário, hemisfério sul), tilt, lift.'],
  storm: ['Tempestade', 'Apelido de furacão (hurricane).'], dustdevil: ['Redemoinho de poeira', 'Pequeno redemoinho de poeira, sem nuvem.'],
};
export const ENV_INFO = {
  meadow: ['Campina', 'Gramado verde, árvores, arbustos, flores e nuvens sob céu azul.'], desert: ['Deserto', 'Areia dourada, cactos e rochas sob céu alaranjado.'], snow: ['Neve', 'Planície nevada com pinheiros e céu azulado.'],
  cave: ['Caverna', 'Rocha escura com estalagmites e cristais coloridos.'], night: ['Cidade à noite', 'Prédios com janelas acesas, postes e céu estrelado.'], arcade: ['Arcade neon', 'Grade neon roxa, cristais, moedas e pilares.'],
};

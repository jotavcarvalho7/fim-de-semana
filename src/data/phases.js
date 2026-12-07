// As fases do mapa, na ordem do roteiro. x/y são a posição no mapa (fração da tela).
// Textos e missões são editáveis à vontade: a lógica do jogo não depende deles.

export const DAYS = {
  sab: { label: 'sábado, 12', short: 'sábado', opensAt: new Date('2026-12-12T00:00:00-03:00') },
  dom: { label: 'domingo, 13', short: 'domingo', opensAt: new Date('2026-12-13T00:00:00-03:00') },
};

export const PHASES = [
  // ── sábado ──
  {
    id: 'cafe', day: 'sab', time: '8h30', icon: 'cup', x: 0.84, y: 0.25,
    title: 'Café da manhã',
    place: 'Puro Saudável · Pituba',
    address: 'Rua das Hortênsias, 522, Pituba, Salvador - BA',
    text: 'Primeira fase: preparar sua barra de HP com um café da manhã reforçado.',
    mission: 'Uma foto do primeiro café do fim de semana.',
  },
  {
    id: 'mac', day: 'sab', time: '10h', icon: 'frame', x: 0.66, y: 0.34,
    title: 'Arte logo cedo',
    place: 'MAC_Bahia · Graça',
    address: 'Rua da Graça, 284, Graça, Salvador - BA',
    text: 'Fase 2: explorar o museu e escolher sua obra favorita. Vale defender a escolha.',
    mission: 'Vocês dois na frente da obra favorita.',
  },
  {
    id: 'almoco-sab', day: 'sab', time: '12h', icon: 'plate', x: 0.52, y: 0.45,
    title: 'Almoço suíço no Porto',
    place: 'Tudo Azul · Porto da Barra',
    address: 'Avenida Sete de Setembro, 3701, Barra, Salvador - BA',
    text: 'Hora de recuperar a energia: rösti suíço de frente pro mar do Porto.',
    mission: 'Os dois röstis na mesa, antes da primeira garfada.',
  },
  {
    id: 'fortes', day: 'sab', time: '14h', icon: 'fort', x: 0.4, y: 0.54,
    title: 'Dois fortinhos de arte',
    place: 'Espaços Carybé e Pierre Verger · Porto da Barra',
    address: 'Forte de Santa Maria, Porto da Barra, Salvador - BA',
    text: 'Dois castelos, duas galerias: os desenhos do Carybé num forte, as fotos do Verger no outro.',
    mission: 'Imitem a pose de alguém de uma das fotos.',
  },
  {
    id: 'farol', day: 'sab', time: '15h45', icon: 'lighthouse', x: 0.26, y: 0.64,
    title: 'Pôr do sol no Farol',
    place: 'Farol da Barra · Museu Náutico',
    address: 'Farol da Barra, Salvador - BA',
    text: 'Chefão do dia: subir a torre do Farol e ver o sol se pôr às 17h54.',
    mission: 'O sol encostando na água, ou quase.',
  },
  {
    id: 'almalea', day: 'sab', time: '18h30', icon: 'icecream', x: 0.62, y: 0.76,
    title: 'Sorvete com vista',
    place: 'Almaléa · Rio Vermelho',
    address: 'Rua da Paciência, 233, Rio Vermelho, Salvador - BA',
    text: 'Power-up gelado: sorvete com vista pro mar. Pede no copinho.',
    mission: 'Um brinde de copinhos.',
  },
  {
    id: 'festiva', day: 'sab', time: '19h30', icon: 'heart', x: 0.8, y: 0.86,
    title: 'Um poema só nosso',
    place: 'Festiva · Ativa Atelier Livre',
    address: 'Rua Tupinambás, 423, Rio Vermelho, Salvador - BA',
    text: 'Item lendário: um poema de amor escrito na hora, só pra você.',
    mission: 'O poema na mão.',
  },

  // ── domingo ──
  {
    id: 'mam', day: 'dom', time: '10h', icon: 'frame', x: 0.28, y: 0.86,
    title: 'Último dia no MAM',
    place: 'MAM · Solar do Unhão',
    address: 'Solar do Unhão, Avenida Contorno, Salvador - BA',
    text: 'Dia 2, fase por tempo limitado: duas exposições do MAM se despedem hoje.',
    mission: 'Uma selfie no pátio com a baía atrás.',
  },
  {
    id: 'almoco-dom', day: 'dom', time: '13h30', icon: 'plate', x: 0.58, y: 0.46,
    title: 'Almoço nas grutas',
    place: 'Antique Bistrô · Carmo',
    address: 'Rua do Carmo, 6, Santo Antônio Além do Carmo, Salvador - BA',
    text: 'Recarregar o HP numa caverna: filé com risoto de limão entre paredes de pedra.',
    mission: 'A vista da mesa.',
  },
  {
    id: 'pelo', day: 'dom', time: '15h', icon: 'church', x: 0.66, y: 0.64,
    title: 'Pelô de Natal',
    place: 'Pelourinho',
    address: 'Terreiro de Jesus, Pelourinho, Salvador - BA',
    text: 'Fase de Natal: descer o Carmo até o Pelourinho todo enfeitado.',
    mission: 'Vocês dois no presépio.',
  },
  {
    id: 'direita', day: 'dom', time: '16h30', icon: 'lamp', x: 0.74, y: 0.34,
    title: 'Rua Direita',
    place: 'Santo Antônio Além do Carmo',
    address: 'Rua Direita de Santo Antônio, Salvador - BA',
    text: 'Modo exploração: lojinhas, galerias e a Cruz do Pascoal. Entra onde der vontade.',
    mission: 'Um detalhe bonito que só você reparou.',
  },
  {
    id: 'largo', day: 'dom', time: '17h15', icon: 'sun', x: 0.5, y: 0.27,
    title: 'O último pôr do sol',
    place: 'Largo de Santo Antônio',
    address: 'Largo de Santo Antônio Além do Carmo, Salvador - BA',
    text: 'Fase final: o último pôr do sol do fim de semana, às 17h55. Zerou o jogo.',
    mission: 'A última foto: nós dois e o céu.',
  },
];

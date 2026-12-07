// As fases do mapa, na ordem do roteiro. A posição no mapa vem de src/data/geo.js (coordenadas reais).
// Textos e missões são editáveis à vontade: a lógica do jogo não depende deles.

export const DAYS = {
  sab: { label: 'sábado, 12', short: 'sábado', opensAt: new Date('2026-12-12T00:00:00-03:00') },
  dom: { label: 'domingo, 13', short: 'domingo', opensAt: new Date('2026-12-13T00:00:00-03:00') },
};

export const PHASES = [
  // ── sábado ──
  {
    id: 'cafe', day: 'sab', time: '8h30', icon: 'cup',
    title: 'Café da manhã',
    place: 'Puro Saudável · Pituba',
    address: 'Rua das Hortênsias, 522, Pituba, Salvador - BA',
    text: 'Primeira fase: preparar sua barra de HP com um café da manhã reforçado.',
    mission: 'Uma foto do primeiro café do fim de semana.',
  },
  {
    id: 'mac', day: 'sab', time: '10h', icon: 'frame',
    title: 'Arte logo cedo',
    place: 'MAC_Bahia · Graça',
    address: 'Rua da Graça, 284, Graça, Salvador - BA',
    text: 'Fase 2 - Vamos explorar obras de arte!',
    mission: 'Vocês dois na frente da obra favorita.',
  },
  {
    id: 'almoco-sab', day: 'sab', time: '12h', icon: 'plate',
    title: 'Almocinho',
    place: 'Aruba · Barra',
    address: 'Avenida Oceânica, 117, Barra, Salvador - BA',
    text: 'Está na hora de recuperar suas energias!',
    mission: 'Os dois pratos na mesa, antes da primeira garfada.',
  },
  {
    id: 'fortes', day: 'sab', time: '14h', icon: 'fort',
    title: 'Dois fortinhos de arte',
    place: 'Espaços Carybé e Pierre Verger · Porto da Barra',
    address: 'Forte de Santa Maria, Porto da Barra, Salvador - BA',
    text: 'Está pronta para enfrentar um castelo?',
    mission: 'Imitem a pose de alguém de uma das fotos.',
  },
  {
    id: 'farol', day: 'sab', time: '15h45', icon: 'lighthouse',
    title: 'Pôr do sol no Farol',
    place: 'Farol da Barra · Museu Náutico',
    address: 'Farol da Barra, Salvador - BA',
    text: 'Está na hora de enfrentar o chefão!',
    mission: 'O sol encostando na água, ou quase.',
  },
  {
    id: 'almalea', day: 'sab', time: '18h30', icon: 'icecream',
    title: 'Sorvete com vista',
    place: 'Almaléa · Rio Vermelho',
    address: 'Rua da Paciência, 233, Rio Vermelho, Salvador - BA',
    text: 'Power-up gelado!',
    mission: 'Um brinde de copinhos.',
  },
  {
    id: 'luzes', day: 'sab', time: '19h30', icon: 'star',
    title: 'Festival de luzes',
    place: 'SSA Mapping · Comércio',
    address: 'Praça Maria Felipa, Comércio, Salvador - BA',
    text: 'Todas as luzes do mundo e nenhuma é como você.',
    mission: 'Vocês dois com as projeções do Elevador Lacerda atrás.',
  },

  // ── domingo ──
  {
    id: 'mam', day: 'dom', time: '10h', icon: 'frame',
    title: 'Último dia no MAM',
    place: 'MAM · Solar do Unhão',
    address: 'Solar do Unhão, Avenida Contorno, Salvador - BA',
    text: 'Mais galerias para a obra de arte.',
    mission: 'Uma selfie no pátio com a baía atrás.',
  },
  {
    id: 'almoco-dom', day: 'dom', time: '13h', icon: 'plate',
    title: 'PF com vista',
    place: 'Restaurante Pôr do Sol · Solar do Unhão',
    address: 'Rua Desembargador Castelo Branco de Baixo, 3A, Salvador - BA',
    text: 'Recarregar o HP com vista pra baía!',
    mission: 'A vista da mesa.',
  },
  {
    id: 'pelo', day: 'dom', time: '15h', icon: 'church',
    title: 'Pelô de Natal',
    place: 'Pelourinho',
    address: 'Terreiro de Jesus, Pelourinho, Salvador - BA',
    text: 'Fase de Natal: descer o Carmo até o Pelourinho todo enfeitado.',
    mission: 'Vocês dois no presépio.',
  },
  {
    id: 'direita', day: 'dom', time: '16h30', icon: 'lamp',
    title: 'Rua Direita',
    place: 'Santo Antônio Além do Carmo',
    address: 'Rua Direita de Santo Antônio, Salvador - BA',
    text: 'Modo Exploração!',
    mission: 'Um detalhe bonito que só você reparou.',
  },
  {
    id: 'largo', day: 'dom', time: '17h15', icon: 'sun',
    title: 'O último pôr do sol',
    place: 'Largo de Santo Antônio',
    address: 'Largo de Santo Antônio Além do Carmo, Salvador - BA',
    text: 'Fase final: o último pôr do sol do fim de semana!',
    mission: 'A última foto: nós dois e o céu.',
  },
];

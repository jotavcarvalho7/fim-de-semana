// Sprites em pixel art desenhados como texto: cada caractere é um pixel.
// "." é transparente; os outros caracteres saem da paleta de cada sprite.
// Placeholder: dá pra trocar por PNGs desenhados à mão sem mexer nas cenas.

export const SPRITES = {
  // Casal sentado de costas, olhando o pôr do sol. Ele à esquerda, ela (cabelo comprido) à direita.
  couple: {
    pixelWidth: 1,
    palette: { 1: '#3d2f5b' },
    data: [
      '..111....111...',
      '.11111..11111..',
      '.11111..11111..',
      '..111...11111..',
      '.11111..11111..',
      '1111111.1111111',
      '111111111111111',
      '111111111111111',
      '111111111111111',
      '111111111111111',
    ],
  },

  heartSmall: {
    pixelWidth: 1,
    palette: { 1: '#ff7aa2', 2: '#ffd0dd' },
    data: [
      '11.11',
      '12111',
      '.111.',
      '..1..',
    ],
  },

  // Casal de frente, de mãos dadas, andando pelo mapa.
  coupleFront: {
    pixelWidth: 1,
    palette: { h: '#3d2f5b', s: '#f0c09a', a: '#6c78c0', b: '#ff7aa2', l: '#3d2f5b' },
    data: [
      '.hhh....hhh..',
      '.hsh...hhshh.',
      '.sss...hssh..',
      '..s....h.s.h.',
      '.aaa...bbbbb.',
      'saaasssbbbbs.',
      '.aaa...bbbbb.',
      '.aaa..bbbbbbb',
      '.l.l...l...l.',
      '.l.l...l...l.',
      'll.ll..ll..ll',
    ],
  },

  tree: {
    pixelWidth: 1,
    palette: { g: '#9ccf8a', d: '#6fae74', t: '#a0785a' },
    data: ['.ggg.', 'ggggg', 'gdggg', 'ggggd', '.ddd.', '..t..'],
  },

  house: {
    pixelWidth: 1,
    palette: { r: '#ef8f72', w: '#fff6e8', o: '#a0785a', b: '#9ec3ee', e: '#c9a98a' },
    data: ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.wwwww.', '.wbwow.', '.wwwow.', '.eeeee.'],
  },

  boat: {
    pixelWidth: 1,
    palette: { s: '#fff6e8', b: '#ef8f72' },
    data: ['...s...', '...ss..', '...sss.', 'bbbbbbb', '.bbbbb.'],
  },

  cloud: {
    pixelWidth: 1,
    palette: { 1: '#f9c6d3', 2: '#e8a3bd' },
    data: [
      '.....1111.......',
      '..11111111..11..',
      '.11111111111111.',
      '1111111111111111',
      '.22222222222222.',
    ],
  },
};

// Ícones 7x7 das fases (desenhados numa cor só; a cor é escolhida na cena).
export const ICONS = {
  cup: ['.w.w...', '.......', 'wwwww..', 'wwwwwww', 'wwwww.w', 'wwwwww.', '.wwww..'],
  frame: ['wwwwwww', 'w.....w', 'w.w...w', 'w.ww.ww', 'w.wwwww', 'w.....w', 'wwwwwww'],
  plate: ['w.w..w.', 'w.w.ww.', 'www.ww.', '.w..ww.', '.w...w.', '.w...w.', '.w...w.'],
  fort: ['w.w.w.w', 'wwwwwww', '.wwwww.', '.wwwww.', '.ww.ww.', '.ww.ww.', '.wwwww.'],
  lighthouse: ['..www..', '..w.w..', '..www..', '.wwwww.', '..www..', '..www..', '.wwwww.'],
  icecream: ['..www..', '.wwwww.', '.wwwww.', 'wwwwwww', '.w.w.w.', '..w.w..', '...w...'],
  heart: ['.ww.ww.', 'wwwwwww', 'wwwwwww', '.wwwww.', '..www..', '...w...', '.......'],
  church: ['...w...', '..www..', '...w...', '..www..', '.wwwww.', '.w.w.w.', '.wwwww.'],
  lamp: ['..www..', '..www..', '...w...', '...w...', '...w...', '...w...', '..www..'],
  sun: ['...w...', 'w..w..w', '.w...w.', '..www..', '.wwwww.', 'wwwwwww', '.......'],
  star: ['...w...', '...w...', 'wwwwwww', '.wwwww.', '..www..', '.ww.ww.', 'w.....w'],
  lock: ['..www..', '.w...w.', '.w...w.', 'wwwwwww', 'www.www', 'www.www', 'wwwwwww'],
};

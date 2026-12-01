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

// Quando a aventura começa (horário de Salvador). Ajuste a hora quando o roteiro fechar.
export const START = new Date('2026-12-12T08:00:00-03:00');

// Resolução lógica do jogo, em pixels de arte. A altura acompanha a proporção da tela.
export const GAME_WIDTH = 180;
export const GAME_HEIGHT_MIN = 300;
export const GAME_HEIGHT_MAX = 400;

// Álbum online (Supabase Storage). Enquanto URL e chave estiverem vazias, as fotos ficam só no celular.
// A chave "anon"/"publishable" é pública por natureza: pode ficar no código. Passo a passo no README.
export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';
export const BUCKET = 'album';
export const ALBUM_ID = 'kdwEhhtpCma0'; // pasta das fotos dentro do bucket

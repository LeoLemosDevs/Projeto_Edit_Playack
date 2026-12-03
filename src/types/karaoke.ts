export type AspectRatio = '16:9' | '9:16';

export type ResolutionKey = '480p' | '720p' | '1080p' | '1440p' | '4k';

export interface ResolutionSpec {
  key: ResolutionKey;
  label: string;
  badge: string;
  landscape: { width: number; height: number };
  portrait: { width: number; height: number };
  bitrateMbps: number;
}

export const RESOLUTIONS: ResolutionSpec[] = [
  {
    key: '480p',
    label: '480p SD',
    badge: '480p',
    landscape: { width: 854, height: 480 },
    portrait: { width: 480, height: 854 },
    bitrateMbps: 3,
  },
  {
    key: '720p',
    label: '720p HD',
    badge: '720p',
    landscape: { width: 1280, height: 720 },
    portrait: { width: 720, height: 1280 },
    bitrateMbps: 6,
  },
  {
    key: '1080p',
    label: '1080p Full HD',
    badge: '1080p',
    landscape: { width: 1920, height: 1080 },
    portrait: { width: 1080, height: 1920 },
    bitrateMbps: 12,
  },
  {
    key: '1440p',
    label: '1440p 2K QHD',
    badge: '2K',
    landscape: { width: 2560, height: 1440 },
    portrait: { width: 1440, height: 2560 },
    bitrateMbps: 20,
  },
  {
    key: '4k',
    label: '2160p 4K UHD',
    badge: '4K',
    landscape: { width: 3840, height: 2160 },
    portrait: { width: 2160, height: 3840 },
    bitrateMbps: 35,
  },
];

export function getDimensions(
  aspectRatio: AspectRatio,
  resolution: ResolutionKey
): { width: number; height: number; bitrate: number } {
  const spec = RESOLUTIONS.find((r) => r.key === resolution) ?? RESOLUTIONS[2];
  const dims = aspectRatio === '16:9' ? spec.landscape : spec.portrait;
  return {
    ...dims,
    bitrate: spec.bitrateMbps * 1_000_000,
  };
}

export type BackgroundType = 'preset' | 'image' | 'video';

export type BackgroundPresetId =
  | 'aurora'
  | 'midnight'
  | 'sunset'
  | 'neon'
  | 'gold';

export interface BackgroundPreset {
  id: BackgroundPresetId;
  name: string;
  colors: [string, string, string];
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'aurora',
    name: 'Aurora Violeta',
    colors: ['#0f0728', '#3b0764', '#0284c7'],
  },
  {
    id: 'midnight',
    name: 'Meia-Noite',
    colors: ['#050816', '#0f172a', '#1e1b4b'],
  },
  {
    id: 'sunset',
    name: 'Pôr do Sol',
    colors: ['#1f0818', '#7c2d12', '#be185d'],
  },
  {
    id: 'neon',
    name: 'Neon Cyber',
    colors: ['#04131c', '#0f766e', '#7e22ce'],
  },
  {
    id: 'gold',
    name: 'Palco Dourado',
    colors: ['#120e07', '#451a03', '#78350f'],
  },
];

export interface NormalizedBox {
  x: number; // 0..1
  y: number; // 0..1
  width: number; // 0..1
  height: number; // 0..1
}

export type FontWeightOption = '400' | '600' | '700' | '800' | '900';
export type FontStyleOption = 'normal' | 'italic';

export interface OverlayElement extends NormalizedBox {
  id: string;
  type: 'text' | 'image' | 'video';
  name: string;
  opacity: number;
  // Text properties
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: FontWeightOption;
  fontStyle?: FontStyleOption;
  uppercase?: boolean;
  color?: string;
  strokeEnabled?: boolean;
  strokeColor?: string;
  glowEnabled?: boolean;
  glowColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  // Media properties
  src?: string;
  borderRadius?: number;
}

export interface LyricLine {
  id: string;
  text: string;
  startTime: number | null;
  endTime: number | null;
}

export interface LyricStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: FontWeightOption;
  fontStyle: FontStyleOption;
  uppercase: boolean;
  activeScale: number;
  activeColor: string;
  inactiveColor: string;
  sungColor: string;
  glowEnabled: boolean;
  glowColor: string;
  strokeEnabled: boolean;
  strokeColor: string;
  lineSpacing: number;
  highlightSweep: boolean;
  backgroundDim: number;
  backgroundBlur: number;
  showTitleBanner: boolean;
  songTitle: string;
  artistName: string;
  lyricsBox: NormalizedBox;
}

export const DEFAULT_LYRIC_STYLE: LyricStyle = {
  fontFamily: 'Montserrat',
  fontSize: 52,
  fontWeight: '800',
  fontStyle: 'normal',
  uppercase: false,
  activeScale: 1.32,
  activeColor: '#facc15',
  inactiveColor: '#cbd5e1',
  sungColor: '#64748b',
  glowEnabled: true,
  glowColor: '#eab308',
  strokeEnabled: true,
  strokeColor: '#09090b',
  lineSpacing: 1.55,
  highlightSweep: true,
  backgroundDim: 0.45,
  backgroundBlur: 0,
  showTitleBanner: true,
  songTitle: 'Minha Música Karaokê',
  artistName: 'Playback Studio',
  lyricsBox: {
    x: 0.08,
    y: 0.16,
    width: 0.84,
    height: 0.7,
  },
};

export interface TimelineSegment {
  id: string;
  sourceStart: number;
  sourceEnd: number;
}

export const FONT_OPTIONS = [
  { label: 'Bangers (HQ / Impacto)', value: 'Bangers' },
  { label: 'Montserrat (Moderna)', value: 'Montserrat' },
  { label: 'Poppins (Limpa)', value: 'Poppins' },
  { label: 'Anton (YouTube / Reels)', value: 'Anton' },
  { label: 'Bebas Neue (Pôster)', value: 'Bebas Neue' },
  { label: 'Oswald (Condensada)', value: 'Oswald' },
  { label: 'Archivo Black (Pesada)', value: 'Archivo Black' },
  { label: 'Titan One (Arredondada)', value: 'Titan One' },
  { label: 'Lilita One (Divertida)', value: 'Lilita One' },
  { label: 'Luckiest Guy (Cartoon)', value: 'Luckiest Guy' },
  { label: 'Fredoka (Suave)', value: 'Fredoka' },
  { label: 'Kanit (Dinâmica)', value: 'Kanit' },
  { label: 'Barlow Condensed (Fina Alta)', value: 'Barlow Condensed' },
  { label: 'Teko (Esportiva)', value: 'Teko' },
  { label: 'Righteous (Futurista)', value: 'Righteous' },
  { label: 'Russo One (Gamer / Tech)', value: 'Russo One' },
  { label: 'Black Ops One (Militar)', value: 'Black Ops One' },
  { label: 'Permanent Marker (Marcador)', value: 'Permanent Marker' },
  { label: 'Roboto (Versátil)', value: 'Roboto' },
  { label: 'Inter (Clássica)', value: 'Inter' },
  { label: 'Open Sans (Legível)', value: 'Open Sans' },
  { label: 'Lato (Equilibrada)', value: 'Lato' },
  { label: 'Raleway (Elegante Fina)', value: 'Raleway' },
  { label: 'Nunito (Amigável)', value: 'Nunito' },
  { label: 'Rubik (Geométrica)', value: 'Rubik' },
  { label: 'Work Sans (Editorial)', value: 'Work Sans' },
  { label: 'DM Sans (Minimalista)', value: 'DM Sans' },
  { label: 'Plus Jakarta Sans (UI Pro)', value: 'Plus Jakarta Sans' },
  { label: 'Space Grotesk (Moderna Tech)', value: 'Space Grotesk' },
  { label: 'Syne (Artística)', value: 'Syne' },
  { label: 'Ubuntu (Urbana)', value: 'Ubuntu' },
  { label: 'Playfair Display (Serifa Luxo)', value: 'Playfair Display' },
  { label: 'Cinzel (Cinema / Épica)', value: 'Cinzel' },
  { label: 'Merriweather (Clássica Serifa)', value: 'Merriweather' },
  { label: 'Lobster (Cursiva Retrô)', value: 'Lobster' },
  { label: 'Pacifico (Manuscrita Praia)', value: 'Pacifico' },
  { label: 'Dancing Script (Caligrafia)', value: 'Dancing Script' },
  { label: 'Caveat (Escrita à Mão)', value: 'Caveat' },
];

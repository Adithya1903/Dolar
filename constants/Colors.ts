export const Colors = {
  bg: '#FAFAF7',
  surface: '#FFFFFF',
  text: '#0A0A0A',
  textMuted: '#6B6B6B',
  accent: '#2F6B3E',
  accentSoft: '#E8F1EA',
  positive: '#2F6B3E',
  negative: '#C4322F',
  border: '#E8E6E0',
  gradient1: '#1A4D2E',
  gradient2: '#5C8D5E',
  // Avatar gradient seeds — deterministic by name
  avatarGradients: [
    ['#1A4D2E', '#5C8D5E'],
    ['#2F6B3E', '#8FB996'],
    ['#3D5A40', '#7FA67F'],
    ['#264D3B', '#6BA585'],
    ['#1F4733', '#A8C9A3'],
    ['#355E3B', '#9BB89E'],
  ] as const,
};

export const avatarGradientFor = (seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return Colors.avatarGradients[h % Colors.avatarGradients.length];
};

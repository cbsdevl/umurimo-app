/**
 * Earnings calculation helpers based on Umurimo level system
 */

export const LEVELS = {
  1: { label: 'Level 1', monthlyRwf: 100000, videosPerDay: 2,  channels: 1, color: '#1a3a8c' },
  2: { label: 'Level 2', monthlyRwf: 200000, videosPerDay: 4,  channels: 2, color: '#b38a00' },
  3: { label: 'Level 3', monthlyRwf: 300000, videosPerDay: 6,  channels: 3, color: '#1d7a3a' },
  4: { label: 'Level 4', monthlyRwf: 400000, videosPerDay: 8,  channels: 4, color: '#b38a00' },
  5: { label: 'Level 5', monthlyRwf: 500000, videosPerDay: 10, channels: 5, color: '#1a3a8c' },
};

export function getDailyEarnings(level) {
  const lvl = LEVELS[level] || LEVELS[1];
  return Math.round(lvl.monthlyRwf / 30);
}

export function getPerTaskEarnings(level) {
  const lvl = LEVELS[level] || LEVELS[1];
  const daily = getDailyEarnings(level);
  return Math.round(daily / lvl.videosPerDay);
}

export function getVideosPerDay(level) {
  return (LEVELS[level] || LEVELS[1]).videosPerDay;
}

export function getChannelsAllowed(level) {
  return (LEVELS[level] || LEVELS[1]).channels;
}

export function formatRwf(amount) {
  if (amount === null || amount === undefined) return '0 RWF';
  return `${Number(amount).toLocaleString('en-US')} RWF`;
}

export function getLevelInfo(level) {
  return LEVELS[level] || LEVELS[1];
}

export function getMonthlyEarnings(level) {
  return (LEVELS[level] || LEVELS[1]).monthlyRwf;
}

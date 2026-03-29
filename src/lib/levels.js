// Central level configuration — single source of truth for all level logic

export const LEVELS = [
  'novice',
  'beginner',
  'intermediate_low',
  'intermediate_advanced',
  'advanced',
  'master',
  'grand_master'
];

export const LEVEL_DISPLAY = {
  novice: 'Novice',
  beginner: 'Beginner',
  intermediate_low: 'Intermediate I',
  intermediate_advanced: 'Intermediate II',
  advanced: 'Advanced',
  master: 'Master',
  grand_master: 'Grand Master',
  // backward compat with old level names
  intermediate: 'Intermediate I',
  expert: 'Master',
};

export const LEVEL_BADGE_CLASS = {
  novice: 'bg-slate-100 text-slate-700',
  beginner: 'bg-green-100 text-green-700',
  intermediate_low: 'bg-blue-100 text-blue-700',
  intermediate_advanced: 'bg-cyan-100 text-cyan-700',
  advanced: 'bg-purple-100 text-purple-700',
  master: 'bg-orange-100 text-orange-700',
  grand_master: 'bg-red-100 text-red-800',
  // backward compat
  intermediate: 'bg-blue-100 text-blue-700',
  expert: 'bg-orange-100 text-orange-700',
};

export const LEVEL_GRADIENT = {
  novice: 'from-slate-400 to-slate-500',
  beginner: 'from-green-400 to-emerald-500',
  intermediate_low: 'from-blue-400 to-cyan-500',
  intermediate_advanced: 'from-cyan-500 to-teal-500',
  advanced: 'from-purple-400 to-pink-500',
  master: 'from-orange-400 to-red-500',
  grand_master: 'from-red-600 to-rose-800',
  // backward compat
  intermediate: 'from-blue-400 to-cyan-500',
  expert: 'from-orange-400 to-red-500',
};

// Points deducted when guide is consulted at penalty levels
export const LEVEL_GUIDE_PENALTY = {
  master: 5,
  grand_master: 10,
};

// Map old level names to new — used for backward compat without DB migration
export const normalizeLevel = (level) => {
  const mapping = {
    intermediate: 'intermediate_low',
    expert: 'master',
  };
  return mapping[level] || level;
};

// When filtering exercises, also include old-named exercises under new tabs
export const getLevelAliases = (level) => {
  const aliases = {
    intermediate_low: ['intermediate_low', 'intermediate'],
    master: ['master', 'expert'],
  };
  return aliases[level] || [level];
};

export const LEVEL_UP_THRESHOLD = 5; // consecutive 80%+ to advance
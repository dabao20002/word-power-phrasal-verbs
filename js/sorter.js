/**
 * 高頻動詞排序與每個 Particle 最多 40 筆的截斷邏輯
 */
(function (global) {
  'use strict';

  const MAX_ITEMS_PER_PARTICLE = 40;
  const PAGE_SIZE = 10;

  // 依高頻實用動詞優先排列（get, take, put, set, break, turn, run, come, go, make...）
  const HIGH_FREQ_VERBS = [
    'get', 'take', 'put', 'set', 'break', 'turn', 'run', 'come', 'go', 'make',
    'give', 'bring', 'look', 'keep', 'hold', 'pick', 'cut', 'pull', 'push', 'fall',
    'stand', 'work', 'call', 'carry', 'check', 'pass', 'play', 'show', 'hand', 'send',
    'let', 'move', 'step', 'throw', 'drop', 'draw', 'lay', 'leave', 'live', 'pay',
    'point', 'read', 'sit', 'speak', 'stay', 'talk', 'walk', 'watch', 'write', 'hang',
    'find', 'fill', 'figure', 'wear', 'clear', 'clean', 'wash', 'wipe', 'back', 'build',
    'catch', 'close', 'count', 'die', 'do', 'eat', 'end', 'face', 'feel', 'fit',
    'fix', 'grow', 'hear', 'help', 'hit', 'join', 'jump', 'knock', 'lead', 'lie',
    'line', 'mark', 'mix', 'open', 'pack', 'plan', 'reach', 'roll', 'rule', 'save',
    'see', 'sell', 'serve', 'settle', 'shake', 'shut', 'sign', 'slip', 'slow', 'sort',
    'split', 'spread', 'start', 'stick', 'stop', 'strike', 'switch', 'tear', 'tell', 'think',
    'tie', 'try', 'use', 'wait', 'wake', 'warm', 'wind', 'wrap', 'act', 'add',
    'ask', 'bear', 'beat', 'bend', 'blow', 'burn', 'burst', 'buy', 'calm', 'care',
    'cast', 'chase', 'cheer', 'climb', 'cool', 'cross', 'cry', 'deal', 'dig', 'drag',
    'dress', 'drink', 'drive', 'dry', 'fade', 'feed', 'fight', 'finish', 'fly', 'fold',
    'follow', 'force', 'freeze', 'gather', 'glance', 'grab', 'head', 'hide', 'hurry', 'iron',
    'kick', 'laugh', 'lean', 'lift', 'light', 'link', 'listen', 'load', 'lock', 'log',
    'lose', 'map', 'match', 'melt', 'mess', 'miss', 'narrow', 'nod', 'note', 'own',
    'pour', 'press', 'print', 'prove', 'quiet', 'raise', 'rip', 'rise', 'rub', 'rush',
    'scrape', 'seal', 'search', 'shoot', 'shop', 'shout', 'shrink', 'sink', 'skip', 'sleep',
    'slide', 'smash', 'smooth', 'snap', 'sneak', 'soak', 'speed', 'spell', 'spend', 'spill',
    'spin', 'squeeze', 'stamp', 'stare', 'steal', 'stir', 'store', 'stretch', 'strip', 'sum',
    'sweep', 'swell', 'swim', 'swing', 'tap', 'tidy', 'tip', 'top', 'touch', 'track',
    'trade', 'trip', 'tuck', 'tune', 'wander', 'wave', 'weigh', 'win', 'wonder', 'zoom'
  ];

  const VERB_RANK = Object.create(null);
  HIGH_FREQ_VERBS.forEach((verb, idx) => {
    VERB_RANK[verb] = idx;
  });

  function extractBaseVerb(item) {
    if (item && item.verb) {
      return String(item.verb).trim().toLowerCase();
    }
    const phrase = String((item && item.phrase) || '').trim().toLowerCase();
    return phrase.split(/\s+/)[0] || '';
  }

  function getVerbRank(verb) {
    return Object.prototype.hasOwnProperty.call(VERB_RANK, verb)
      ? VERB_RANK[verb]
      : HIGH_FREQ_VERBS.length + 1000;
  }

  function sortAndLimitPhrases(items) {
    if (!Array.isArray(items)) return [];

    // 去重（以小寫 phrase 為準）
    const seen = new Set();
    const deduped = [];
    for (const item of items) {
      if (!item || !item.phrase) continue;
      const key = item.phrase.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(item);
    }

    // 依高頻動詞排序，同動詞再依字母順序
    deduped.sort((a, b) => {
      const verbA = extractBaseVerb(a);
      const verbB = extractBaseVerb(b);
      const rankDiff = getVerbRank(verbA) - getVerbRank(verbB);
      if (rankDiff !== 0) return rankDiff;
      return a.phrase.localeCompare(b.phrase, 'en');
    });

    return deduped.slice(0, MAX_ITEMS_PER_PARTICLE);
  }

  global.WordPowerSorter = {
    MAX_ITEMS_PER_PARTICLE,
    PAGE_SIZE,
    HIGH_FREQ_VERBS,
    getVerbRank,
    sortAndLimitPhrases
  };
})(window);

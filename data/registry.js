/**
 * Word Power 詞庫全域註冊表
 * 依序定義 17 個 Particles，供各個 data/<particle>.js 註冊資料。
 */
(function (global) {
  'use strict';

  const PARTICLE_ORDER = [
    'out',
    'in',
    'into',
    'up',
    'down',
    'off',
    'away',
    'on',
    'over',
    'under',
    'back',
    'about',
    'around',
    'across',
    'through',
    'by',
    'along'
  ];

  const store = Object.create(null);

  global.WordPowerRegistry = {
    PARTICLE_ORDER,
    register(particleData) {
      if (!particleData || !particleData.particle) return;
      store[particleData.particle] = particleData;
    },
    get(particle) {
      return store[particle] || null;
    },
    getAll() {
      return PARTICLE_ORDER.map((p) => store[p]).filter(Boolean);
    }
  };
})(window);

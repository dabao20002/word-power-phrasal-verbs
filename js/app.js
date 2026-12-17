/**
 * Word Power 動詞片語學習程式 — 主進入點與狀態控制
 */
(function (global) {
  'use strict';

  function init() {
    const registry = global.WordPowerRegistry;
    const sorter = global.WordPowerSorter;
    const speech = global.WordPowerSpeech;
    const ui = global.WordPowerUI;

    if (!registry || !sorter || !speech || !ui) return;

    // 整理全部 17 個 Particles，套用高頻動詞排序並限制最多 40 筆
    const particlesData = registry.PARTICLE_ORDER.map((particle) => {
      const raw = registry.get(particle) || {
        particle,
        coreMeaning: '',
        items: []
      };
      return {
        particle: raw.particle,
        coreMeaning: raw.coreMeaning || '',
        sortedItems: sorter.sortAndLimitPhrases(raw.items)
      };
    });

    const dataByParticle = Object.create(null);
    particlesData.forEach((entry) => {
      dataByParticle[entry.particle] = entry;
    });

    // DOM 元素參考
    const els = {
      selector: document.getElementById('particleSelector'),
      trigger: document.getElementById('particleSelectTrigger'),
      selectedText: document.getElementById('selectedParticleText'),
      menu: document.getElementById('particleMenu'),
      phraseCount: document.getElementById('phraseCount'),
      coreImageBar: document.getElementById('coreImageBar'),
      coreImageText: document.getElementById('coreImageText'),
      phraseMain: document.getElementById('phraseMain'),
      phraseList: document.getElementById('phraseList'),
      pagination: {
        bar: document.getElementById('paginationBar'),
        first: document.getElementById('btnFirstPage'),
        prev: document.getElementById('btnPrevPage'),
        next: document.getElementById('btnNextPage'),
        last: document.getElementById('btnLastPage'),
        indicator: document.getElementById('pageIndicator')
      }
    };

    const state = {
      particle: particlesData[0] ? particlesData[0].particle : 'out',
      page: 1,
      menuOpen: false
    };

    function setMenuOpen(isOpen) {
      state.menuOpen = isOpen;
      els.menu.hidden = !isOpen;
      els.trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    function getTotalPages(itemsLength) {
      return Math.max(1, Math.ceil(itemsLength / sorter.PAGE_SIZE));
    }

    function renderCurrentView(scrollTop) {
      const entry = dataByParticle[state.particle];
      if (!entry) return;

      const items = entry.sortedItems;
      const totalPages = getTotalPages(items.length);
      if (state.page > totalPages) state.page = totalPages;
      if (state.page < 1) state.page = 1;

      const startIndex = (state.page - 1) * sorter.PAGE_SIZE;
      const pageItems = items.slice(startIndex, startIndex + sorter.PAGE_SIZE);

      // 更新頂部資訊與核心意象
      els.selectedText.textContent = entry.particle;
      els.phraseCount.textContent = `共 ${items.length} 個片語`;
      if (entry.coreMeaning) {
        els.coreImageBar.hidden = false;
        els.coreImageText.textContent = entry.coreMeaning;
      } else {
        els.coreImageBar.hidden = true;
      }

      // 同步下拉選單選取標記
      const optionButtons = els.menu.querySelectorAll('.particle-option');
      optionButtons.forEach((btn) => {
        const isSelected = btn.getAttribute('data-particle') === state.particle;
        btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      });

      // 渲染本頁片語（最多 10 筆）與分頁列
      speech.stop();
      ui.renderPhraseList(els.phraseList, pageItems, startIndex, entry.particle, speech);
      ui.updatePagination(els.pagination, state.page, totalPages, items.length, sorter.PAGE_SIZE);

      if (scrollTop) {
        if (els.phraseMain) els.phraseMain.scrollTop = 0;
        global.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    function selectParticle(particle) {
      if (!dataByParticle[particle]) return;
      state.particle = particle;
      state.page = 1;
      setMenuOpen(false);
      renderCurrentView(true);
    }

    function goToPage(targetPage) {
      const entry = dataByParticle[state.particle];
      if (!entry) return;
      const totalPages = getTotalPages(entry.sortedItems.length);
      const clamped = Math.min(Math.max(1, targetPage), totalPages);
      if (clamped === state.page) return;
      state.page = clamped;
      renderCurrentView(true);
    }

    // 初始渲染 17 個 Particles 選單
    ui.renderParticleMenu(els.menu, particlesData, state.particle, selectParticle);

    // 綁定下拉選單開關事件
    els.trigger.addEventListener('click', (event) => {
      event.stopPropagation();
      setMenuOpen(!state.menuOpen);
    });

    document.addEventListener('click', (event) => {
      if (state.menuOpen && !els.selector.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.menuOpen) {
        setMenuOpen(false);
        els.trigger.focus();
        return;
      }
      if (!state.menuOpen && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (event.key === 'ArrowLeft') {
          goToPage(state.page - 1);
        } else if (event.key === 'ArrowRight') {
          goToPage(state.page + 1);
        }
      }
    });

    // 綁定分頁 4 顆按鈕：<<, <, >, >>
    els.pagination.first.addEventListener('click', () => goToPage(1));
    els.pagination.prev.addEventListener('click', () => goToPage(state.page - 1));
    els.pagination.next.addEventListener('click', () => goToPage(state.page + 1));
    els.pagination.last.addEventListener('click', () => {
      const entry = dataByParticle[state.particle];
      if (!entry) return;
      goToPage(getTotalPages(entry.sortedItems.length));
    });

    // 首次渲染預設 Particle (out)
    renderCurrentView(false);

    // 僅在 HTTP/HTTPS 環境註冊 Service Worker（避免 file:// 直接開啟報錯）
    if ('serviceWorker' in navigator && global.location.protocol.startsWith('http')) {
      global.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);

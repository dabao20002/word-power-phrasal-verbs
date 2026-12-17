/**
 * UI 渲染模組：負責渲染 Particle 下拉選單、片語卡片、多義解釋與例句切換、分頁列
 */
(function (global) {
  'use strict';

  const SPEAKER_SVG = `
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
    </svg>
  `;

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * 將片語中的 particle 以視覺重點標示（保持純文字安全建立 DOM，不組裝不可信 HTML）
   */
  function renderPhraseTextNode(phrase, particle) {
    const frag = document.createDocumentFragment();
    const regex = new RegExp(`\\b(${escapeRegExp(particle)})\\b`, 'i');
    const match = regex.exec(phrase);

    if (!match) {
      frag.appendChild(document.createTextNode(phrase));
      return frag;
    }

    const before = phrase.slice(0, match.index);
    const matched = match[0];
    const after = phrase.slice(match.index + matched.length);

    if (before) frag.appendChild(document.createTextNode(before));
    const hl = document.createElement('span');
    hl.className = 'phrase-particle-hl';
    hl.textContent = matched;
    frag.appendChild(hl);
    if (after) frag.appendChild(document.createTextNode(after));

    return frag;
  }

  /**
   * 渲染 17 個 Particles 下拉選單項目
   */
  function renderParticleMenu(menuEl, particlesData, selectedParticle, onSelect) {
    menuEl.innerHTML = '';

    for (const entry of particlesData) {
      const li = document.createElement('li');
      li.setAttribute('role', 'presentation');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'particle-option';
      btn.setAttribute('role', 'option');
      btn.setAttribute('data-particle', entry.particle);
      btn.setAttribute('aria-selected', entry.particle === selectedParticle ? 'true' : 'false');

      const nameSpan = document.createElement('span');
      nameSpan.textContent = entry.particle;

      const countSpan = document.createElement('span');
      countSpan.className = 'particle-option-count';
      countSpan.textContent = String(entry.sortedItems.length);

      btn.appendChild(nameSpan);
      btn.appendChild(countSpan);

      btn.addEventListener('click', () => {
        onSelect(entry.particle);
      });

      li.appendChild(btn);
      menuEl.appendChild(li);
    }
  }

  /**
   * 渲染單頁（最多 10 筆）的片語卡片列表
   */
  function renderPhraseList(listEl, pageItems, startIndex, particle, speech) {
    listEl.innerHTML = '';

    pageItems.forEach((item, offset) => {
      const meanings = Array.isArray(item.meanings) ? item.meanings : [];
      const hasMultipleMeanings = meanings.length > 1;

      const card = document.createElement('article');
      card.className = 'phrase-card';

      // 1. 片語主列：左方序號 + 片語，右方發音與翻譯按鈕群
      const row = document.createElement('div');
      row.className = 'phrase-row';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'phrase-title-wrap';

      const indexSpan = document.createElement('span');
      indexSpan.className = 'phrase-index';
      indexSpan.textContent = `${startIndex + offset + 1}.`;

      const phraseSpan = document.createElement('span');
      phraseSpan.className = 'phrase-text';
      phraseSpan.appendChild(renderPhraseTextNode(item.phrase, particle));

      titleWrap.appendChild(indexSpan);
      titleWrap.appendChild(phraseSpan);

      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'phrase-actions';

      // 第 1 類按鈕：播放片語發音
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'icon-btn speak-btn';
      speakBtn.setAttribute('aria-label', `播放 ${item.phrase} 發音`);
      speakBtn.title = `播放發音：${item.phrase}`;
      speakBtn.innerHTML = SPEAKER_SVG;
      speakBtn.addEventListener('click', () => {
        speech.speakPhrase(particle, item.phrase, speakBtn);
      });
      actionsWrap.appendChild(speakBtn);

      // 展開區容器（放所有已展開的中文解釋與其英文例句）
      const meaningsContainer = document.createElement('div');
      meaningsContainer.className = 'meanings-container';
      meaningsContainer.hidden = true;

      // 追蹤目前這張卡片有幾個解釋處於展開狀態
      const openMeanings = new Set();

      const syncContainerVisibility = () => {
        const anyOpen = openMeanings.size > 0;
        meaningsContainer.hidden = !anyOpen;
        card.classList.toggle('has-expanded', anyOpen);
      };

      // 第 2 類按鈕：每個解釋各一顆獨立按鈕（單義顯示「譯」，多義顯示「譯1」、「譯2」...）
      meanings.forEach((meaning, mIdx) => {
        const label = hasMultipleMeanings ? `譯${mIdx + 1}` : '譯';

        const meaningBtn = document.createElement('button');
        meaningBtn.type = 'button';
        meaningBtn.className = 'meaning-btn';
        meaningBtn.textContent = label;
        meaningBtn.setAttribute('aria-expanded', 'false');
        meaningBtn.setAttribute('aria-label', `${item.phrase} ${label} 中文解釋`);

        // 對應的中文解釋區塊（預設隱藏）
        const meaningItem = document.createElement('div');
        meaningItem.className = 'meaning-item';
        meaningItem.hidden = true;

        const meaningRow = document.createElement('div');
        meaningRow.className = 'meaning-row';

        const meaningTextWrap = document.createElement('div');
        meaningTextWrap.className = 'meaning-text-wrap';

        if (hasMultipleMeanings) {
          const badge = document.createElement('span');
          badge.className = 'meaning-badge';
          badge.textContent = label;
          meaningTextWrap.appendChild(badge);
        }

        const zhSpan = document.createElement('span');
        zhSpan.className = 'meaning-zh';
        zhSpan.textContent = meaning.zh;
        meaningTextWrap.appendChild(zhSpan);

        // 中文解釋右方：例句切換按鈕
        const exampleBtn = document.createElement('button');
        exampleBtn.type = 'button';
        exampleBtn.className = 'example-btn';
        exampleBtn.textContent = '例句';
        exampleBtn.setAttribute('aria-expanded', 'false');
        exampleBtn.setAttribute('aria-label', `顯示或隱藏 ${item.phrase} ${label} 英文例句`);

        meaningRow.appendChild(meaningTextWrap);
        meaningRow.appendChild(exampleBtn);
        meaningItem.appendChild(meaningRow);

        // 中文解釋下方：英文例句框（預設隱藏，含小發音鈕）
        const exampleBox = document.createElement('div');
        exampleBox.className = 'example-box';
        exampleBox.hidden = true;

        const exampleText = document.createElement('p');
        exampleText.className = 'example-en';
        exampleText.textContent = meaning.example;

        const exampleSpeakBtn = document.createElement('button');
        exampleSpeakBtn.type = 'button';
        exampleSpeakBtn.className = 'icon-btn speak-btn speak-btn-sm';
        exampleSpeakBtn.setAttribute('aria-label', '播放英文例句發音');
        exampleSpeakBtn.title = '播放例句發音';
        exampleSpeakBtn.innerHTML = SPEAKER_SVG;
        exampleSpeakBtn.addEventListener('click', () => {
          speech.speakExample(particle, item.phrase, mIdx, meaning.example, exampleSpeakBtn);
        });

        exampleBox.appendChild(exampleText);
        exampleBox.appendChild(exampleSpeakBtn);
        meaningItem.appendChild(exampleBox);

        // 切換例句顯示／隱藏
        exampleBtn.addEventListener('click', () => {
          const willOpen = exampleBox.hidden;
          exampleBox.hidden = !willOpen;
          exampleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });

        // 切換中文解釋顯示／隱藏（收合解釋時同步收合該條例句）
        meaningBtn.addEventListener('click', () => {
          const willOpen = meaningItem.hidden;
          meaningItem.hidden = !willOpen;
          meaningBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

          if (willOpen) {
            openMeanings.add(mIdx);
          } else {
            openMeanings.delete(mIdx);
            exampleBox.hidden = true;
            exampleBtn.setAttribute('aria-expanded', 'false');
          }
          syncContainerVisibility();
        });

        actionsWrap.appendChild(meaningBtn);
        meaningsContainer.appendChild(meaningItem);
      });

      row.appendChild(titleWrap);
      row.appendChild(actionsWrap);
      card.appendChild(row);
      card.appendChild(meaningsContainer);
      listEl.appendChild(card);
    });
  }

  /**
   * 更新底部分頁列狀態
   */
  function updatePagination(els, currentPage, totalPages, totalItems, pageSize) {
    const shouldShow = totalItems > pageSize;
    els.bar.hidden = !shouldShow;

    if (!shouldShow) return;

    els.indicator.textContent = `${currentPage} / ${totalPages}`;
    els.first.disabled = currentPage <= 1;
    els.prev.disabled = currentPage <= 1;
    els.next.disabled = currentPage >= totalPages;
    els.last.disabled = currentPage >= totalPages;
  }

  global.WordPowerUI = {
    renderParticleMenu,
    renderPhraseList,
    updatePagination
  };
})(window);

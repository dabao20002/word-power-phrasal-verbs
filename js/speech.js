/**
 * 英文發音播放模組（MP3 優先，Web Speech API 作為備援）
 * 每個片語與英文例句皆對應預先產生的本地 MP3 音檔，確保筆電、手機與內嵌瀏覽器皆有清晰發音。
 */
(function (global) {
  'use strict';

  const synth = 'speechSynthesis' in global ? global.speechSynthesis : null;
  const player = typeof global.Audio !== 'undefined' ? new global.Audio() : null;

  let preferredVoice = null;
  let activeButton = null;
  let playbackToken = 0;

  if (player) {
    player.preload = 'auto';
  }

  function slugify(phrase) {
    return String(phrase || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function getPhraseAudioUrl(particle, phrase) {
    return `audio/${encodeURIComponent(particle)}/${slugify(phrase)}.mp3`;
  }

  function getExampleAudioUrl(particle, phrase, meaningIndex) {
    return `audio/${encodeURIComponent(particle)}/${slugify(phrase)}-ex${meaningIndex + 1}.mp3`;
  }

  function pickEnglishVoice() {
    if (!synth) return null;
    const voices = synth.getVoices();
    if (!voices || voices.length === 0) return null;
    return (
      voices.find((v) => /^en-US/i.test(v.lang)) ||
      voices.find((v) => /^en-GB/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null
    );
  }

  function refreshVoice() {
    preferredVoice = pickEnglishVoice();
  }

  if (synth) {
    refreshVoice();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', refreshVoice);
    }
  }

  function clearActiveState() {
    if (activeButton) {
      activeButton.classList.remove('is-speaking');
      activeButton = null;
    }
  }

  function stop() {
    playbackToken += 1;
    if (player) {
      try {
        player.pause();
        player.currentTime = 0;
      } catch (_) {
        // 忽略重置播放位置時的瀏覽器差異
      }
      player.onended = null;
      player.onerror = null;
    }
    if (synth) {
      try {
        synth.cancel();
      } catch (_) {
        // 忽略非致命錯誤
      }
    }
    clearActiveState();
  }

  function speakWithWebSpeech(text, buttonEl, token, options) {
    if (!text || !synth || typeof global.SpeechSynthesisUtterance === 'undefined') {
      if (token === playbackToken) clearActiveState();
      return false;
    }

    const utterance = new global.SpeechSynthesisUtterance(text);
    if (!preferredVoice) refreshVoice();
    if (preferredVoice) {
      utterance.voice = preferredVoice;
      utterance.lang = preferredVoice.lang;
    } else {
      utterance.lang = 'en-US';
    }

    const opts = options || {};
    utterance.rate = typeof opts.rate === 'number' ? opts.rate : 0.94;

    const cleanup = () => {
      if (token === playbackToken) clearActiveState();
    };
    utterance.onend = cleanup;
    utterance.onerror = cleanup;

    try {
      synth.speak(utterance);
      return true;
    } catch (_) {
      cleanup();
      return false;
    }
  }

  /**
   * 播放指定 MP3 音檔；若音檔缺失或載入失敗則自動退回 Web Speech API
   */
  function playAudio(audioUrl, fallbackText, buttonEl, options) {
    stop();
    const token = playbackToken;

    if (buttonEl) {
      activeButton = buttonEl;
      buttonEl.classList.add('is-speaking');
    }

    if (!player || !audioUrl) {
      return speakWithWebSpeech(fallbackText, buttonEl, token, options);
    }

    const handleFinish = () => {
      if (token !== playbackToken) return;
      clearActiveState();
    };

    const handleError = () => {
      if (token !== playbackToken) return;
      player.onended = null;
      player.onerror = null;
      speakWithWebSpeech(fallbackText, buttonEl, token, options);
    };

    player.muted = false;
    player.volume = 1.0;
    player.onended = handleFinish;
    player.onerror = handleError;
    player.src = audioUrl;
    player.load();

    try {
      const playPromise = player.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err) => {
          if (token !== playbackToken) return;
          // 若是被使用者快速連點中斷則不觸發備援
          if (err && err.name === 'AbortError') return;
          handleError();
        });
      }
      return true;
    } catch (_) {
      handleError();
      return false;
    }
  }

  function speakPhrase(particle, phrase, buttonEl) {
    const url = getPhraseAudioUrl(particle, phrase);
    return playAudio(url, phrase, buttonEl, { rate: 0.9 });
  }

  function speakExample(particle, phrase, meaningIndex, exampleText, buttonEl) {
    const url = getExampleAudioUrl(particle, phrase, meaningIndex);
    return playAudio(url, exampleText, buttonEl, { rate: 0.95 });
  }

  global.WordPowerSpeech = {
    slugify,
    getPhraseAudioUrl,
    getExampleAudioUrl,
    playAudio,
    speakPhrase,
    speakExample,
    speak: (text, buttonEl, options) => playAudio(null, text, buttonEl, options),
    stop,
    isSupported: Boolean(player || synth)
  };
})(window);

/**
 * 学习模式 (主窗口内嵌版)
 *   _mode = 'recite'  → 背诵 (单击直接显示答案，无需输入)
 *   _mode = 'dictation' → 默写 (需打字输入答案)
 */
const StudyPage = {
  _cardId: null,
  _mode: 'dictation', // 'recite' | 'dictation'
  _showAll: false,
  _sessionRevealed: new Set(),
  _currentBlankIndex: -1, // sorted position
  _weakHighlight: false,
  _weakHighlightIndex: -1,
  _navMode: 'auto', // 'single' | 'auto' — dictation navigation mode
  _sessionStartTime: null,
  _sessionAnswerCount: 0,
  _sessionCorrectCount: 0,
  _wrongAnswerIndices: new Set(),  // V7: sorted indices of wrong answers this session
  _wrongAnswerCycleIndex: -1,       // V7: cycle position for wrong answer jump
  _preFullscreenBounds: null,       // V7.1: saved window bounds before entering study fullscreen

  _getSortedBlanks() {
    const card = Store.getCard(this._cardId);
    return card ? [...(card.blanks || [])].sort((a, b) => a.start - b.start) : [];
  },

  _unsortedToSorted(unsortedIdx) {
    const blanks = Store.getCard(this._cardId)?.blanks || [];
    const sorted = this._getSortedBlanks();
    const target = blanks[unsortedIdx];
    if (!target) return -1;
    return sorted.findIndex(b => b.start === target.start && b.end === target.end);
  },

  _toCircledNum(n) {
    const circled = ['①','②','③','④','⑤','⑥','⑦','⑧','⑨','⑩',
                     '⑪','⑫','⑬','⑭','⑮','⑯','⑰','⑱','⑲','⑳'];
    return n <= 20 ? circled[n - 1] : '(' + n + ')';
  },

  _saveLegacyProgress() {
    if (!this._cardId) return;
    const state = {
      cardId: this._cardId,
      mode: this._mode,
      currentBlankIndex: this._currentBlankIndex,
      revealedBlanks: [...this._sessionRevealed]
    };
    try {
      const key = 'study_progress_' + Store.username;
      const data = Store.data;
      data[key] = state;
      Store.saveData();
    } catch(e) { /* silent */ }
  },

  _saveLastStudiedBlankIndex() {
    if (!this._cardId || this._currentBlankIndex < 0) return;
    try {
      Store.saveStudyProgress(this._cardId, this._currentBlankIndex);
    } catch(e) { /* silent */ }
  },

  _loadLegacyProgress() {
    try {
      const key = 'study_progress_' + Store.username;
      return Store.data[key] || null;
    } catch(e) { return null; }
  },

  _clearLegacyProgress() {
    try {
      const key = 'study_progress_' + Store.username;
      delete Store.data[key];
      Store.saveData();
    } catch(e) { /* silent */ }
  },

  openCard(cardId, highlightIndex = -1, mode = 'dictation', weakHighlight = false) {
    const archive = Store.loadArchive(cardId);
    const saved = this._loadLegacyProgress();
    const resume = !!(archive || (saved && saved.cardId === cardId));
    this.openCardWithMode(cardId, mode, resume, highlightIndex, weakHighlight);
  },

  openCardWithMode(cardId, mode, resume, highlightIndex = -1, weakHighlight = false) {
    const card = Store.getCard(cardId);
    if (!card) { Utils.showToast(I18n.t('cardNotFound'), 'error'); return; }

    // Record previous session stats before starting a new one
    this._recordSessionStats();

    // Start new session timer
    this._sessionStartTime = Date.now();
    this._sessionAnswerCount = 0;
    this._sessionCorrectCount = 0;

    Store.updateCard(cardId, { lastAccessTime: new Date().toISOString() });
    Store.setLastStudyCardId(cardId);

    this._cardId = cardId;
    this._mode = mode;
    this._showAll = false;
    this._weakHighlight = weakHighlight;
    this._weakHighlightIndex = weakHighlight ? this._unsortedToSorted(highlightIndex) : -1;
    this._navMode = 'auto';
    this._wrongAnswerIndices = new Set();  // V7: clear wrong answer tracking
    Utils.setTotalBlanks((card.blanks || []).length);  // V7: for percentage celebrations
    Utils.resetStreak();  // V7: reset streak and milestones

    if (resume) {
      // Load from per-card archive first, fall back to legacy progress
      const archive = Store.loadArchive(cardId);
      if (archive) {
        this._sessionRevealed = new Set(archive.revealedBlanks || []);
        this._currentBlankIndex = archive.currentBlankIndex >= 0 ? archive.currentBlankIndex : -1;
        this._navMode = archive.navMode || 'auto';
      } else {
        const saved = this._loadLegacyProgress();
        if (saved && saved.cardId === cardId) {
          this._sessionRevealed = new Set(saved.revealedBlanks || []);
          this._currentBlankIndex = saved.currentBlankIndex >= 0 ? saved.currentBlankIndex : -1;
        } else {
          this._sessionRevealed = new Set();
          this._currentBlankIndex = -1;
        }
      }
      // Clear legacy progress after loading to prevent stale data on next fresh start
      this._clearLegacyProgress();
    } else {
      // Fresh start — clear any existing archive and legacy progress
      Store.clearArchive(cardId);
      this._clearLegacyProgress();
      this._sessionRevealed = new Set();
      this._currentBlankIndex = highlightIndex >= 0 ? this._unsortedToSorted(highlightIndex) : -1;
    }
    this.render();

    if (this._currentBlankIndex >= 0) {
      setTimeout(() => this.scrollToBlank(this._currentBlankIndex), 400);
    }
  },

  async _saveArchive() {
    if (!this._cardId) return;
    await Store.saveArchive(this._cardId, {
      cardId: this._cardId,
      mode: this._mode,
      currentBlankIndex: this._currentBlankIndex,
      revealedBlanks: [...this._sessionRevealed],
      navMode: this._navMode
    });
  },

  render() {
    const card = Store.getCard(this._cardId);
    if (!card) return;

    const content = card.content;
    const sortedBlanks = this._getSortedBlanks();
    const settings = Store.settings;
    const es = (typeof EditorPage !== 'undefined' && EditorPage._editSettings) ? EditorPage._editSettings : settings;

    let html = '';
    let lastEnd = 0;
    for (let i = 0; i < sortedBlanks.length; i++) {
      const blank = sortedBlanks[i];
      if (blank.start > lastEnd) {
        html += Utils.escapeHtml(content.substring(lastEnd, blank.start));
      }
      const isRevealed = this._showAll || this._sessionRevealed.has(i);
      const answerText = content.substring(blank.start, blank.end);
      const seqLabel = this._toCircledNum(i + 1);
      const isActive = i === this._currentBlankIndex;
      const isWeak = this._weakHighlight && i === this._weakHighlightIndex;

      let wrapperClass = 'blank-wrapper';
      if (isActive) wrapperClass += ' active';
      if (isWeak) wrapperClass += ' weak-highlight';

      if (isRevealed) {
        html += `<span class="${wrapperClass}" data-blank-idx="${i}">
          <span class="blank-index">${seqLabel}</span>
          <span class="blank-content blank-revealed">${Utils.escapeHtml(answerText)}</span>
        </span>`;
      } else {
        html += `<span class="${wrapperClass} blank-placeholder" data-blank-idx="${i}">
          <span class="blank-index">${seqLabel}</span>
          <span class="blank-content">______</span>
        </span>`;
      }
      lastEnd = blank.end;
    }
    if (lastEnd < content.length) {
      html += Utils.escapeHtml(content.substring(lastEnd));
    }

    const styleStr = `font-size:${es.studyFontSize}px;color:${es.studyFontColor};font-family:${es.studyFontFamily},'Microsoft YaHei',sans-serif;line-height:${es.studyLineHeight};`;
    const modeLabel = this._mode === 'recite' ? I18n.t('reciteMode') : I18n.t('dictationMode');

    const contentArea = document.getElementById('content-area');
    contentArea.innerHTML = `
      <div class="content-header">
        <div style="display:flex;align-items:center;gap:12px;">
          <button class="btn btn-icon" onclick="StudyPage.exitToLibrary()">←</button>
          <h2 style="font-size:16px;">${modeLabel} - ${Utils.escapeHtml(card.title || I18n.t('noTitle'))}</h2>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" id="btn-fullscreen-study">📺 ${I18n.t('fullscreen')}${modeLabel}</button>
          <button class="btn btn-accent btn-sm" id="btn-listen-mode" style="background:#FFC107;color:#333;border:none;font-weight:600;">🎧 ${I18n.t('listenMode')}</button>
          <button class="btn btn-sm" id="btn-voice-score" style="background:linear-gradient(135deg,#FFC107,#FF9800);color:white;border:none;font-weight:600;">🎤 跟读评分</button>
          <button class="btn btn-secondary btn-sm" id="btn-toggle-all">${this._showAll ? I18n.t('hideAnswer') : I18n.t('showAnswer')}</button>
          <button class="btn btn-secondary btn-sm" id="btn-reset">${I18n.t('restart')}</button>
        </div>
      </div>
      <div class="content-body" style="display:flex;flex-direction:column;height:calc(100% - 64px);">
        <div style="flex:1;overflow-y:auto;padding-bottom:16px;" id="study-scroll-container">
          <div style="max-width:800px;margin:0 auto;">
            <div id="study-text-container" style="white-space:pre-wrap;word-break:break-word;padding:24px;${styleStr}">${html || '<span style="color:var(--text-hint);">' + I18n.t('emptyContent') + '</span>'}</div>
          </div>
        </div>
        <!-- V7.2: Redesigned bottom bar — reveal button most prominent -->
        <div class="study-bottom-bar" style="flex-shrink:0;border-top:1px solid var(--border-light);padding:12px 16px;background:var(--bg-main);display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" id="btn-prev-blank" ${sortedBlanks.length === 0 || this._currentBlankIndex <= 0 ? 'disabled' : ''}>◀ ${I18n.t('prevBlank')}</button>
          <span style="font-size:13px;color:var(--text-secondary);min-width:60px;text-align:center;" id="blank-progress">${sortedBlanks.length > 0 ? (this._currentBlankIndex >= 0 ? `${this._currentBlankIndex + 1} / ${sortedBlanks.length}` : `${I18n.t('totalBlanksInfo')} ${sortedBlanks.length} ${I18n.t('unitBlanks')}`) : I18n.t('noBlanks')}</span>
          <input type="number" id="blank-jump-input" min="1" max="${sortedBlanks.length}" placeholder="#"
                 style="width:44px;font-size:12px;text-align:center;padding:3px 4px;"
                 class="input input-number" title="${I18n.t('jumpInputHint')}">
          <button class="btn btn-secondary btn-sm" id="btn-next-blank" ${sortedBlanks.length === 0 || this._currentBlankIndex >= sortedBlanks.length - 1 ? 'disabled' : ''}>${I18n.t('nextBlank')} ▶</button>
          <!-- V7.2: Prominent reveal answer button -->
          <button class="btn" id="btn-reveal-current" style="background:var(--primary);color:white;border:none;font-size:15px;font-weight:600;padding:8px 24px;border-radius:var(--radius-md);box-shadow:0 2px 8px rgba(7,193,96,0.3);min-width:120px;">👁 ${I18n.t('toggleAnswer')}</button>
          ${this._mode === 'dictation' ? `<button class="btn btn-sm" id="btn-toggle-navmode" style="background:var(--bg-hover);color:var(--text-secondary);border:1px solid var(--border);" title="${this._navMode === 'single' ? I18n.t('singleModeDesc') : I18n.t('autoModeDesc')}">${this._navMode === 'single' ? '↺ ' + I18n.t('navModeSingle') : '⏩ ' + I18n.t('navModeAuto')}</button>` : ''}
          <button class="btn btn-sm" id="btn-submit-session" style="background:#07C160;color:white;border:none;">✅ ${I18n.t('completeSubmit')}</button>
          ${Utils.isAdvancedMode() ? `<button class="btn btn-sm" id="btn-ai-quiz" style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;font-weight:500;">🎯 AI 智能出题</button>` : ''}
        </div>
      </div>
    `;

    this.initEvents(card);
    this._saveArchive();
  },

  initEvents(card) {
    const container = document.getElementById('study-text-container');
    if (!container) return;

    // V7.2 Fix: Remove previous shortcut keydown listener to prevent duplicate triggers
    if (this._shortcutKeyHandler) {
      document.removeEventListener('keydown', this._shortcutKeyHandler);
      this._shortcutKeyHandler = null;
    }

    const sortedBlanks = this._getSortedBlanks();

    const updateProgress = () => {
      const progressEl = document.getElementById('blank-progress');
      if (progressEl && sortedBlanks.length > 0) {
        progressEl.textContent = this._currentBlankIndex >= 0
          ? `${this._currentBlankIndex + 1} / ${sortedBlanks.length}`
          : `${I18n.t('totalBlanksInfo')} ${sortedBlanks.length} ${I18n.t('unitBlanks')}`;
      }
    };

    // Click on blank-wrapper
    container.addEventListener('click', (e) => {
      // V7.2: Handle AI mini-button clicks (explain / examples)
      const aiBtn = e.target.closest('.ai-mini-btn');
      if (aiBtn) {
        e.stopPropagation();
        e.preventDefault();
        const action = aiBtn.dataset.action;
        const term = aiBtn.dataset.term;
        if (action === 'explain') { StudyPage._showAIExplain(term); }
        else if (action === 'example') { StudyPage._showAIExamples(term); }
        return;
      }

      const wrapper = e.target.closest('.blank-wrapper');
      if (!wrapper) return;
      const sortedIdx = parseInt(wrapper.dataset.blankIdx);
      if (isNaN(sortedIdx)) return;
      if (wrapper.querySelector('input')) return;

      this._currentBlankIndex = sortedIdx;
      this._saveLastStudiedBlankIndex();

      if (this._mode === 'recite') {
        // Toggle: click to reveal, click again to hide — DOM-only, no re-render
        if (this._sessionRevealed.has(sortedIdx)) {
          this._sessionRevealed.delete(sortedIdx);
          this._revertBlankToPlaceholder(sortedIdx);
        } else {
          this._sessionRevealed.add(sortedIdx);
          this._revealBlankInline(sortedIdx);
        }
      } else {
        // Dictation mode: show inline text input
        updateProgress();
        const contentEl = wrapper.querySelector('.blank-content');
        if (contentEl) {
          this.showInlineInput(container, card, sortedIdx, contentEl);
        }
      }
      this._saveArchive();
    });

    // Long press (500ms) -> always reveal answer in both modes
    let longPressTimer = null;
    const revealBlank = (sortedIdx) => {
      const scrollContainer = document.getElementById('study-scroll-container');
      const savedScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
      this._sessionRevealed.add(sortedIdx);
      this._currentBlankIndex = sortedIdx;
      this.render();
      if (savedScrollTop > 0) {
        requestAnimationFrame(() => {
          const newScrollContainer = document.getElementById('study-scroll-container');
          if (newScrollContainer) newScrollContainer.scrollTop = savedScrollTop;
        });
      }
    };
    container.addEventListener('mousedown', (e) => {
      const wrapper = e.target.closest('.blank-wrapper');
      if (!wrapper) return;
      const sortedIdx = parseInt(wrapper.dataset.blankIdx);
      if (isNaN(sortedIdx)) return;
      longPressTimer = setTimeout(() => revealBlank(sortedIdx), 500);
    });
    container.addEventListener('mouseup', () => clearTimeout(longPressTimer));
    container.addEventListener('mouseleave', () => clearTimeout(longPressTimer));
    container.addEventListener('touchstart', (e) => {
      const wrapper = e.target.closest('.blank-wrapper');
      if (!wrapper) return;
      const sortedIdx = parseInt(wrapper.dataset.blankIdx);
      if (isNaN(sortedIdx)) return;
      longPressTimer = setTimeout(() => revealBlank(sortedIdx), 500);
    }, { passive: true });
    container.addEventListener('touchend', () => clearTimeout(longPressTimer));
    container.addEventListener('touchmove', () => clearTimeout(longPressTimer));

    // Toggle show/hide all answers
    document.getElementById('btn-toggle-all')?.addEventListener('click', () => {
      const scrollContainer = document.getElementById('study-scroll-container');
      const savedScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
      this._showAll = !this._showAll;
      this._sessionRevealed = new Set();
      this.render();
      if (savedScrollTop > 0) {
        requestAnimationFrame(() => {
          const newScrollContainer = document.getElementById('study-scroll-container');
          if (newScrollContainer) newScrollContainer.scrollTop = savedScrollTop;
        });
      }
    });

    // Reset study session
    document.getElementById('btn-reset')?.addEventListener('click', () => {
      const scrollContainer = document.getElementById('study-scroll-container');
      const savedScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
      this._showAll = false;
      this._sessionRevealed = new Set();
      this._currentBlankIndex = -1;
      this._wrongAnswerIndices = new Set();  // V7: clear wrong answer tracking
      this._clearLegacyProgress();
      this.render();
      if (savedScrollTop > 0) {
        requestAnimationFrame(() => {
          const newScrollContainer = document.getElementById('study-scroll-container');
          if (newScrollContainer) newScrollContainer.scrollTop = savedScrollTop;
        });
      }
    });

    // Fullscreen maximize
    document.getElementById('btn-fullscreen-study')?.addEventListener('click', () => {
      this.enterStudyMaximize(card);
    });

    // Listen mode - open embedded overlay
    document.getElementById('btn-listen-mode')?.addEventListener('click', () => {
      ListenMode.open({ cardId: card.id, title: card.title, content: card.content });
    });

    // V7.2: Voice follow-read scoring — open ListenMode with follow mode
    document.getElementById('btn-voice-score')?.addEventListener('click', () => {
      ListenMode.open({ cardId: card.id, title: card.title, content: card.content, voiceScoreMode: true });
    });

    // Nav mode toggle (dictation only: single vs auto advance)
    document.getElementById('btn-toggle-navmode')?.addEventListener('click', () => {
      this._navMode = this._navMode === 'single' ? 'auto' : 'single';
      const btn = document.getElementById('btn-toggle-navmode');
      if (btn) {
        btn.textContent = this._navMode === 'single' ? '↺ ' + I18n.t('navModeSingle') : '⏩ ' + I18n.t('navModeAuto');
        btn.title = this._navMode === 'single' ? I18n.t('singleModeDesc') : I18n.t('autoModeDesc');
      }
      Utils.showToast(this._navMode === 'single' ? I18n.t('switchedSingle') : I18n.t('switchedAuto'), 'success');
      this._saveArchive();
    });

    // Submit session button
    document.getElementById('btn-submit-session')?.addEventListener('click', () => {
      this.submitSession();
    });

    // V7.2: AI Quiz button
    document.getElementById('btn-ai-quiz')?.addEventListener('click', () => {
      this._showAIQuiz();
    });

    // Blank jump input
    document.getElementById('blank-jump-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const val = parseInt(e.target.value);
        if (isNaN(val) || val < 1 || val > sortedBlanks.length) {
          Utils.showToast(I18n.t('jumpInputError', {min: 1, max: sortedBlanks.length}), 'error');
          return;
        }
        const newIdx = val - 1;
        if (this._mode === 'recite') {
          this._sessionRevealed.add(newIdx);
        }
        this.updateActiveBlank(newIdx);
        e.target.value = '';
        e.target.blur();
      }
    });

    // Prev/Next navigation
    document.getElementById('btn-prev-blank')?.addEventListener('click', () => {
      if (this._currentBlankIndex <= 0) return;
      const newIdx = this._currentBlankIndex - 1;
      if (this._mode === 'recite') {
        this._sessionRevealed.add(newIdx);
      }
      this.updateActiveBlank(newIdx);
    });
    document.getElementById('btn-next-blank')?.addEventListener('click', () => {
      if (this._currentBlankIndex >= sortedBlanks.length - 1) return;
      const newIdx = this._currentBlankIndex + 1;
      if (this._mode === 'recite') {
        this._sessionRevealed.add(newIdx);
      }
      this.updateActiveBlank(newIdx);
    });

    // Toggle answer visibility for current blank (local DOM update)
    document.getElementById('btn-reveal-current')?.addEventListener('click', () => {
      if (sortedBlanks.length === 0) return;
      let targetIdx = this._currentBlankIndex;
      if (targetIdx < 0 || targetIdx >= sortedBlanks.length) {
        targetIdx = 0;
        this._currentBlankIndex = 0;
      }
      if (this._sessionRevealed.has(targetIdx)) {
        this._sessionRevealed.delete(targetIdx);
        this._revertBlankToPlaceholder(targetIdx);
      } else {
        this._sessionRevealed.add(targetIdx);
        this._revealBlankInline(targetIdx);
      }
      this._saveArchive();
    });

    // V7.2: Full keyboard shortcuts (customizable)
    this._shortcutKeyHandler = (e) => {
      // Only when the study page is visible
      if (!document.getElementById('study-text-container')) return;
      const sortedBlanks = this._getSortedBlanks();

      // Get customizable shortcut keys
      const getKey = (id, def) => {
        if (typeof SettingsPage !== 'undefined' && SettingsPage.getShortcut) {
          return SettingsPage.getShortcut(id, def);
        }
        return def;
      };

      const keyReveal = getKey('reveal', 'Space');
      const keyPrev = getKey('prev', 'ArrowLeft');
      const keyNext = getKey('next', 'ArrowRight');
      const keyExit = getKey('exit', 'Escape');
      const keySubmit = getKey('submit', 'Enter');

      // Space/自定义 → toggle answer visibility for current blank
      if (e.key === keyReveal) {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        if (sortedBlanks.length === 0) return;
        let target = this._currentBlankIndex;
        if (target < 0 || target >= sortedBlanks.length) target = 0;
        if (this._sessionRevealed.has(target)) {
          this._sessionRevealed.delete(target);
          this._revertBlankToPlaceholder(target);
        } else {
          this._sessionRevealed.add(target);
          this._revealBlankInline(target);
        }
        this._saveArchive();
        const progressEl = document.getElementById('blank-progress');
        if (progressEl && sortedBlanks.length > 0) {
          progressEl.textContent = `${target + 1} / ${sortedBlanks.length}`;
        }
        return;
      }

      // ArrowLeft → previous blank
      if (e.key === keyPrev) {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        if (sortedBlanks.length === 0 || this._currentBlankIndex <= 0) return;
        const newIdx = this._currentBlankIndex - 1;
        if (this._mode === 'recite') this._sessionRevealed.add(newIdx);
        this.updateActiveBlank(newIdx);
        return;
      }

      // ArrowRight → next blank
      if (e.key === keyNext) {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        if (sortedBlanks.length === 0 || this._currentBlankIndex >= sortedBlanks.length - 1) return;
        const newIdx = this._currentBlankIndex + 1;
        if (this._mode === 'recite') this._sessionRevealed.add(newIdx);
        this.updateActiveBlank(newIdx);
        return;
      }

      // Escape → exit fullscreen
      if (e.key === keyExit) {
        if (document.body.classList.contains('study-maximized')) {
          e.preventDefault();
          this._onStudyMaximizeRestore();
          return;
        }
      }

      // Enter → submit answer (in dictation mode) or jump to wrong answer
      if (e.key === keySubmit) {
        if (this._mode !== 'dictation') return;
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        const placeholders = document.querySelectorAll('.blank-wrapper.blank-placeholder');
        if (placeholders.length > 0) return;
        if (StudyPage._wrongAnswerIndices.size === 0) return;
        e.preventDefault();
        const wrongList = [...StudyPage._wrongAnswerIndices].sort((a, b) => a - b);
        if (wrongList.length === 0) return;
        let nextWrong = wrongList.find(idx => idx > StudyPage._currentBlankIndex);
        if (nextWrong === undefined) nextWrong = wrongList[0];
        StudyPage.navigateToBlank(nextWrong);
        setTimeout(() => StudyPage._activateInputForBlank(nextWrong), 150);
      }
    };
    document.addEventListener('keydown', this._shortcutKeyHandler);
  },

  _revertBlankToPlaceholder(sortedIdx) {
    const wrapper = document.querySelector(`.blank-wrapper[data-blank-idx="${sortedIdx}"]`);
    if (!wrapper) return;
    if (wrapper.querySelector('input')) return;
    const contentEl = wrapper.querySelector('.blank-content');
    if (!contentEl) return;
    if (wrapper.classList.contains('blank-placeholder')) return;
    contentEl.textContent = '______';
    contentEl.className = 'blank-content';
    contentEl.style.cssText = '';
    wrapper.classList.add('blank-placeholder');
    wrapper.classList.remove('active');
  },

  _revealBlankInline(sortedIdx) {
    const wrapper = document.querySelector(`.blank-wrapper[data-blank-idx="${sortedIdx}"]`);
    if (!wrapper) return;
    if (wrapper.querySelector('input')) return;
    if (!wrapper.classList.contains('blank-placeholder')) return;
    const card = Store.getCard(this._cardId);
    if (!card) return;
    const sortedBlanks = this._getSortedBlanks();
    const blank = sortedBlanks[sortedIdx];
    if (!blank) return;
    const contentEl = wrapper.querySelector('.blank-content');
    if (!contentEl) return;
    const answerText = card.content.substring(blank.start, blank.end);
    contentEl.textContent = answerText;
    contentEl.classList.add('blank-revealed');
    contentEl.style.cssText = '';

    // V7.2: Add AI mini-buttons for revealed blanks in advanced mode
    if (Utils.isAdvancedMode()) {
      const existingAi = contentEl.querySelector('.blank-ai-btns');
      if (!existingAi) {
        const aiBtns = document.createElement('span');
        aiBtns.className = 'blank-ai-btns';
        aiBtns.style.cssText = 'margin-left:4px;display:inline-flex;gap:3px;vertical-align:middle;';

        const explainBtn = document.createElement('span');
        explainBtn.className = 'ai-mini-btn';
        explainBtn.dataset.action = 'explain';
        explainBtn.dataset.term = answerText;
        explainBtn.title = '🤖 AI解释';
        explainBtn.textContent = '🤖';
        explainBtn.style.cssText = 'cursor:pointer;font-size:13px;opacity:0.5;transition:opacity 0.15s;';
        explainBtn.onmouseenter = function() { this.style.opacity = '1'; };
        explainBtn.onmouseleave = function() { this.style.opacity = '0.5'; };

        const exampleBtn = document.createElement('span');
        exampleBtn.className = 'ai-mini-btn';
        exampleBtn.dataset.action = 'example';
        exampleBtn.dataset.term = answerText;
        exampleBtn.title = '📝 AI例句';
        exampleBtn.textContent = '📝';
        exampleBtn.style.cssText = 'cursor:pointer;font-size:13px;opacity:0.5;transition:opacity 0.15s;';
        exampleBtn.onmouseenter = function() { this.style.opacity = '1'; };
        exampleBtn.onmouseleave = function() { this.style.opacity = '0.5'; };

        aiBtns.appendChild(explainBtn);
        aiBtns.appendChild(exampleBtn);
        contentEl.appendChild(aiBtns);
      }
    }

    wrapper.classList.remove('blank-placeholder');
  },

  _recordSessionStats() {
    if (this._sessionStartTime && this._sessionAnswerCount > 0) {
      const elapsed = Math.round((Date.now() - this._sessionStartTime) / 1000);
      if (elapsed > 0) {
        Store.recordDailyStat(elapsed, this._sessionAnswerCount, this._sessionCorrectCount);
      }
      this._sessionStartTime = null;
      this._sessionAnswerCount = 0;
      this._sessionCorrectCount = 0;
    }
  },

  getCurrentUnrevealedCount() {
    // Count blanks currently showing placeholder ______ in the DOM
    const placeholders = document.querySelectorAll('.blank-wrapper.blank-placeholder');
    return placeholders.length;
  },

  async submitSession(onExit) {
    const uncompleted = this.getCurrentUnrevealedCount();
    const sessionPct = this._sessionAnswerCount > 0 ? Math.round((this._sessionCorrectCount / this._sessionAnswerCount) * 100) : 0;
    const doExit = async () => {
      // V7.1 fix: exit fullscreen before navigating back
      if (document.body.classList.contains('study-maximized')) {
        this._onStudyMaximizeRestore();
      }
      this._recordSessionStats();
      await this._saveArchive();
      // V7.2: AI encouragement on session completion (async, non-blocking)
      if (this._sessionAnswerCount > 0 && Utils.isAdvancedMode() && Utils.isAIConfigured()) {
        Utils.aiEncouragement({pct: sessionPct, streak: Store.getStreak().current || 0, todayCompleted: Store.getTodayCompletedCount()}).then(function(msg) {
          Utils.showToast('🌟 ' + msg, 'success');
        }).catch(function() {});
      }
      App.navigateTo('library');
    };

    if (uncompleted > 0) {
      const sortedBlanks = this._getSortedBlanks();
      const totalBlanks = sortedBlanks.length;
      Utils.showModal(I18n.t('submitConfirm'), `
        <div class="flex flex-col gap-md">
          <p style="font-size:14px;color:var(--text-primary);">${I18n.t('unrevealedCount')} <b style="color:#FA5151;">${uncompleted}</b> ${I18n.t('blanksUnrevealed')}（${I18n.t('totalBlanksInfo')} ${totalBlanks} ${I18n.t('unitBlanks')}），${I18n.t('confirmSubmitMsg')}</p>
          <p style="font-size:12px;color:var(--text-hint);">${I18n.t('submitWillSave')}</p>
        </div>
      `, () => { doExit(); }, I18n.t('confirmSubmit'));
    } else {
      doExit();
    }
  },

  async exitToLibrary() {
    const uncompleted = this.getCurrentUnrevealedCount();
    if (uncompleted > 0) {
      this.submitSession();
    } else {
      // V7.1 fix: exit fullscreen before navigating back
      if (document.body.classList.contains('study-maximized')) {
        this._onStudyMaximizeRestore();
      }
      this._recordSessionStats();
      await this._saveArchive();
      App.navigateTo('library');
    }
  },

  updateActiveBlank(newIdx) {
    const sortedBlanks = this._getSortedBlanks();
    if (sortedBlanks.length === 0) return;
    const targetIdx = Math.max(0, Math.min(sortedBlanks.length - 1, newIdx));

    const card = Store.getCard(this._cardId);
    if (!card) return;

    this._currentBlankIndex = targetIdx;
    this._showAll = false;

    // Update bottom counter
    const progressEl = document.getElementById('blank-progress');
    if (progressEl) {
      progressEl.textContent = `${targetIdx + 1} / ${sortedBlanks.length}`;
    }

    // Update active class
    const allWrappers = document.querySelectorAll('.blank-wrapper');
    allWrappers.forEach(w => w.classList.remove('active'));

    const newWrapper = document.querySelector(`.blank-wrapper[data-blank-idx="${targetIdx}"]`);
    if (newWrapper) {
      newWrapper.classList.add('active');
      // In recite mode, auto-reveal inline
      if (this._mode === 'recite' && this._sessionRevealed.has(targetIdx)) {
        this._revealBlankInline(targetIdx);
      }
    }

    // Update button states
    const prevBtn = document.getElementById('btn-prev-blank');
    const nextBtn = document.getElementById('btn-next-blank');
    if (prevBtn) prevBtn.disabled = targetIdx <= 0;
    if (nextBtn) nextBtn.disabled = targetIdx >= sortedBlanks.length - 1;

    // Scroll to the new blank
    this.scrollToBlank(targetIdx);

    this._saveLastStudiedBlankIndex();
    this._saveArchive();
  },

  navigateToBlank(index) {
    this.updateActiveBlank(index);
  },

  // V7: Find next unfilled or wrong blank to skip to (skips correctly filled ones)
  _findNextUnfilledBlank(fromIdx) {
    const sortedBlanks = this._getSortedBlanks();
    const n = sortedBlanks.length;
    if (n === 0) return -1;
    // Search from fromIdx+1 to end, then wrap to beginning
    for (let i = fromIdx + 1; i < n; i++) {
      if (!this._sessionRevealed.has(i) || StudyPage._wrongAnswerIndices.has(i)) {
        return i;
      }
    }
    // Wrap around
    for (let i = 0; i <= fromIdx; i++) {
      if (!this._sessionRevealed.has(i) || StudyPage._wrongAnswerIndices.has(i)) {
        return i;
      }
    }
    // All answered correctly — stay on current
    return fromIdx;
  },

  _activateInputForBlank(sortedIdx) {
    const card = Store.getCard(this._cardId);
    if (!card) return;
    if (this._sessionRevealed.has(sortedIdx)) return;
    const wrapper = document.querySelector(`.blank-wrapper[data-blank-idx="${sortedIdx}"]`);
    if (!wrapper) return;
    if (wrapper.querySelector('input')) return;
    const contentEl = wrapper.querySelector('.blank-content');
    if (!contentEl) return;
    const container = document.getElementById('study-text-container');
    if (!container) return;
    this.showInlineInput(container, card, sortedIdx, contentEl);
  },

  scrollToBlank(index, retry = 0) {
    const el = document.querySelector(`.blank-wrapper[data-blank-idx="${index}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('blink-highlight');
      setTimeout(() => el.classList.remove('blink-highlight'), 600);
    } else if (retry < 5) {
      setTimeout(() => this.scrollToBlank(index, retry + 1), 100);
    }
  },

  showInlineInput(container, card, sortedIdx, contentEl) {
    const sortedBlanks = this._getSortedBlanks();
    const blank = sortedBlanks[sortedIdx];
    if (!blank) return;

    const answerText = card.content.substring(blank.start, blank.end);
    const settings = Store.settings;
    // Keep input font at most 14px
    const inputFontSize = Math.min(settings.studyFontSize || 16, 14);

    const inputEl = document.createElement('input');
    inputEl.type = 'text';
    inputEl.className = 'study-inline-input';
    inputEl.placeholder = I18n.t('inputAnswer');
    inputEl.autocomplete = 'off';
    inputEl.style.cssText = `
      width:${Math.max(80, answerText.length * inputFontSize * 0.85)}px;
      min-width:80px;font-size:${inputFontSize}px;
      color:${settings.studyFontColor};font-family:${settings.studyFontFamily},'Microsoft YaHei',sans-serif;
      border:2px solid var(--primary);border-radius:4px;padding:2px 8px;text-align:center;
      vertical-align:baseline;display:inline-block;
    `;

    contentEl.replaceWith(inputEl);
    inputEl.focus();
    inputEl.select();

    const unsortedIdx = (card.blanks || []).findIndex(b => b.start === blank.start && b.end === blank.end);

    const handleSubmit = async () => {
      const userAnswer = inputEl.value.trim();
      if (!userAnswer) return;

      // V7.2: Enhanced comparison with confusion character detection
      const cmpResult = Utils.compareAnswerWithFeedback(userAnswer, answerText);
      const isCorrect = cmpResult.isCorrect;
      const isFuzzy = cmpResult.fuzzyCorrect || false;
      // V7.2: Compute FSRS rating (1=Again, 2=Hard, 3=Good, 4=Easy)
      let fsrsRating = 1; // Default: Again (wrong)
      if (isCorrect) {
        // Check if this blank was previously wrong this session
        fsrsRating = StudyPage._wrongAnswerIndices.has(sortedIdx) ? 3 : 4; // Retry→Good, FirstTry→Easy
      } else if (isFuzzy) {
        fsrsRating = 2; // Fuzzy/confusion → Hard
      }
      await window.electronAPI.submitAnswer({
        cardId: this._cardId,
        blankIndex: unsortedIdx,
        isCorrect,
        rating: fsrsRating,
        username: Store.username
      });

      // Update local Store data immediately for real-time sync
      const localCard = Store.getCard(this._cardId);
      if (localCard && localCard.blanks && localCard.blanks[unsortedIdx]) {
        const localBlank = localCard.blanks[unsortedIdx];
        if (isCorrect) {
          localBlank.correctCount = (localBlank.correctCount || 0) + 1;
          localBlank.lastCorrectDate = new Date().toISOString().split('T')[0];
        } else {
          localBlank.wrongCount = (localBlank.wrongCount || 0) + 1;
        }
        Store.saveData();
      }

      // Track session stats
      StudyPage._sessionAnswerCount++;
      if (isCorrect) StudyPage._sessionCorrectCount++;

      // V7: Reward system — update streak & add XP on correct answer
      if (isCorrect && Utils.isDynamicMode()) {
        Store.updateStreak();
        Store.addXP(10).then(result => {
          if (result && result.xp) {
            Utils.showXPGain(10);
            if (result.leveledUp) {
              const info = Store.getLevelInfo(result.newLevel);
              Utils.showLevelUp(result.newLevel, info.name);
            }
          }
        });
        // Check for achievements (non-blocking)
        setTimeout(() => Utils.checkAchievements(), 500);
      }

      inputEl.removeEventListener('blur', handleSubmit);
      inputEl.removeEventListener('keydown', onKeyDown);

      // Remove blank-placeholder from wrapper since answer was submitted
      const wrapper = inputEl.closest('.blank-wrapper');
      if (wrapper) wrapper.classList.remove('blank-placeholder');

      const resultSpan = document.createElement('span');
      resultSpan.className = 'blank-content';

      if (isCorrect) {
        // V7: pass answered count for percentage-based celebrations
        const answeredCount = StudyPage._sessionRevealed.size + 1;
        Utils.onCorrectAnswer(answeredCount);
        this._sessionRevealed.add(sortedIdx);
        // V7: remove from wrong set if previously wrong and now correct
        StudyPage._wrongAnswerIndices.delete(sortedIdx);
        resultSpan.style.cssText = 'font-weight:normal;padding:0 4px;border-radius:3px;';
        resultSpan.style.color = '#07C160';
        resultSpan.style.background = 'rgba(7,193,96,0.1)';
        resultSpan.innerHTML = `✓ ${Utils.escapeHtml(answerText)}`;
        inputEl.replaceWith(resultSpan);

        const progressEl = document.getElementById('blank-progress');
        if (progressEl && sortedBlanks.length > 0) {
          progressEl.textContent = `${sortedIdx + 1} / ${sortedBlanks.length}`;
        }

        // V7: auto-advance to next unfilled/wrong blank (skip correctly filled ones)
        const nextIdx = this._findNextUnfilledBlank(sortedIdx);
        if (nextIdx >= 0 && nextIdx !== sortedIdx) {
          setTimeout(() => {
            this.navigateToBlank(nextIdx);
            this._activateInputForBlank(nextIdx);
          }, 100);
        }
      } else {
        Utils.onWrongAnswer();
        // V7: track wrong answer for Enter jump feature
        StudyPage._wrongAnswerIndices.add(sortedIdx);
        // V7.2: Enhanced display for fuzzy (confusion character) vs hard mismatch
        if (isFuzzy && cmpResult.hint) {
          // Fuzzy match: show confusion hint in orange/yellow
          resultSpan.style.cssText = 'padding:2px 6px;border-radius:4px;cursor:pointer;';
          resultSpan.style.color = '#E67E22';
          resultSpan.style.background = 'rgba(230,126,34,0.1)';
          resultSpan.innerHTML = `⚠ <span style="text-decoration:line-through;color:#999;">${Utils.escapeHtml(userAnswer)}</span> <strong>${Utils.escapeHtml(answerText)}</strong><br><span style="font-size:11px;color:#E67E22;">💡 ${Utils.escapeHtml(cmpResult.hint)}</span>`;
        } else {
          // Hard mismatch
          resultSpan.style.cssText = 'padding:2px 6px;border-radius:4px;cursor:pointer;';
          resultSpan.style.color = '#FA5151';
          resultSpan.style.background = 'rgba(250,81,81,0.1)';
          resultSpan.innerHTML = `✗ <span style="text-decoration:line-through;color:#999;">${Utils.escapeHtml(userAnswer)}</span> <strong>${Utils.escapeHtml(answerText)}</strong>`;
        }

        resultSpan.addEventListener('click', function retryHandler(e) {
          e.stopPropagation();
          const wrapperEl = resultSpan.closest('.blank-wrapper');
          if (!wrapperEl) return;
          const contentEl = wrapperEl.querySelector('.blank-content');
          if (contentEl && contentEl === resultSpan) {
            // Place a new placeholder in the wrapper and restore blank-placeholder class
            wrapperEl.classList.add('blank-placeholder');
            const newPlaceholder = document.createElement('span');
            newPlaceholder.className = 'blank-content';
            newPlaceholder.textContent = '______';
            newPlaceholder.style.cssText = 'cursor:pointer;color:var(--primary);border-bottom:2px solid var(--primary);padding:0 8px;min-width:40px;text-align:center;display:inline-block;';
            resultSpan.replaceWith(newPlaceholder);
            StudyPage.showInlineInput(container, card, sortedIdx, newPlaceholder);
          }
        });

        inputEl.replaceWith(resultSpan);

        const progressEl = document.getElementById('blank-progress');
        if (progressEl && sortedBlanks.length > 0) {
          progressEl.textContent = `${sortedIdx + 1} / ${sortedBlanks.length}`;
        }

        // V7: auto-advance based on nav mode, skip correct blanks
        if (StudyPage._navMode === 'auto') {
          const nextIdx = this._findNextUnfilledBlank(sortedIdx);
          if (nextIdx >= 0 && nextIdx !== sortedIdx) {
            setTimeout(() => {
              this.navigateToBlank(nextIdx);
              this._activateInputForBlank(nextIdx);
            }, 200);
          }
        }
        // In single mode, stay on current blank for retry
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Escape') {
        inputEl.removeEventListener('blur', handleSubmit);
        inputEl.removeEventListener('keydown', onKeyDown);
        inputEl.replaceWith(contentEl);
      }
    };

    inputEl.addEventListener('blur', handleSubmit);
    inputEl.addEventListener('keydown', onKeyDown);
  },

  async enterStudyMaximize(card) {
    // V7.1: Use setBounds to fill screen instead of maximize
    // This keeps window in normal state so edges are draggable for resize
    try {
      const savedBounds = await window.electronAPI.getWindowBounds();
      if (savedBounds) {
        this._preFullscreenBounds = savedBounds;
      }
      const workArea = await window.electronAPI.getWorkArea();
      if (workArea) {
        await window.electronAPI.setWindowBounds({
          x: workArea.x,
          y: workArea.y,
          width: workArea.width,
          height: workArea.height
        });
      }
    } catch (e) {
      // Fallback: try maximize if setBounds fails
      window.electronAPI.maximizeWindow().catch(() => {});
    }
    document.body.classList.add('study-maximized');
    document.body.style.background = '#1a1a2e';

    // V7.3: Apply saved color scheme (default 'a')
    var colorScheme = localStorage.getItem('studyColorScheme') || 'a';
    document.body.classList.add('study-scheme-' + colorScheme);

    // Style titlebar to blend with dark study background
    const titlebar = document.getElementById('custom-titlebar');
    if (titlebar) {
      titlebar.style.background = '#16213e';
      titlebar.style.borderBottom = '1px solid #2a2a4a';
      titlebar.querySelectorAll('.titlebar-btn').forEach(b => { b.style.color = '#ccc'; });
    }
    // V7.3: Hide native titlebar controls, floating toolbar replaces them
    const titlebarControls = document.querySelector('.titlebar-controls');
    if (titlebarControls) titlebarControls.style.display = 'none';

    // Make entire content area dark
    const contentArea = document.getElementById('content-area');
    if (contentArea) contentArea.style.background = '#1a1a2e';
    const contentBody = document.querySelector('.content-body');
    if (contentBody) {
      contentBody.style.background = '#1a1a2e';
      contentBody.style.margin = '0';
      contentBody.style.padding = '0';
    }
    const scrollContainer = document.getElementById('study-scroll-container');
    if (scrollContainer) scrollContainer.style.background = '#1a1a2e';

    const container = document.getElementById('study-text-container');
    if (container) {
      container.style.background = '#1a1a2e';
      container.style.color = '#e0e0e0';
      container.style.maxWidth = '900px';
      container.style.margin = '0 auto';
      container.style.padding = '40px';
      container.style.minHeight = '80vh';
    }
    const sidebar = document.getElementById('sidebar');
    const contentHeader = document.querySelector('.content-header');
    if (sidebar) sidebar.style.display = 'none';
    if (contentHeader) contentHeader.style.display = 'none';

    // V7.3: Show floating toolbar + color scheme toggle
    this._showFullscreenToolbar(colorScheme);

    // Show hint that auto-hides after 6 seconds
    if (this._escHintTimeout) { clearTimeout(this._escHintTimeout); this._escHintTimeout = null; }
    let hint = document.getElementById('study-esc-hint');
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'study-esc-hint';
      hint.className = 'study-esc-hint';
      hint.innerHTML = `${I18n.t('fullscreenEscHint')} · <span style="color:#4ade80;">${I18n.t('fullscreenResizeHint')}</span>`;
      document.body.appendChild(hint);
    }
    hint.style.opacity = '1';
    this._escHintTimeout = setTimeout(() => {
      const h = document.getElementById('study-esc-hint');
      if (h) h.style.opacity = '0';
    }, 6000);
  },

  _showFullscreenToolbar(colorScheme) {
    // Remove existing toolbar if any
    this._removeFullscreenToolbar();
    var self = this;
    var schemeNames = { a: I18n.t('colorSchemeA'), b: I18n.t('colorSchemeB'), c: I18n.t('colorSchemeC') };
    var schemeEmoji = { a: '🌓', b: '🪟', c: '🎯' };

    // Color scheme toggle button
    var schemeBtn = document.createElement('div');
    schemeBtn.id = 'btn-color-scheme';
    schemeBtn.title = schemeNames[colorScheme] + ' — ' + I18n.t('colorSchemeSwitch');
    schemeBtn.textContent = schemeEmoji[colorScheme];
    schemeBtn.addEventListener('click', function() {
      var schemes = ['a', 'b', 'c'];
      var current = localStorage.getItem('studyColorScheme') || 'a';
      var idx = schemes.indexOf(current);
      var next = schemes[(idx + 1) % 3];
      localStorage.setItem('studyColorScheme', next);
      document.body.classList.remove('study-scheme-a', 'study-scheme-b', 'study-scheme-c');
      document.body.classList.add('study-scheme-' + next);
      schemeBtn.title = schemeNames[next] + ' — ' + I18n.t('colorSchemeSwitch');
      schemeBtn.textContent = schemeEmoji[next];
    });
    document.body.appendChild(schemeBtn);

    var bar = document.createElement('div');
    bar.id = 'study-fullscreen-toolbar';
    bar.innerHTML = `
      <button id="fs-toolbar-minimize" title="${I18n.t('fullscreenMinimize')}">─</button>
      <button id="fs-toolbar-restore" title="${I18n.t('fullscreenRestore')}">🗖</button>
      <button id="fs-toolbar-close" title="${I18n.t('fullscreenClose')}" style="color:#FA5151;">✕</button>
    `;
    document.body.appendChild(bar);

    document.getElementById('fs-toolbar-minimize')?.addEventListener('click', () => {
      window.electronAPI.minimizeWindow();
    });
    document.getElementById('fs-toolbar-restore')?.addEventListener('click', () => {
      this._onStudyMaximizeRestore();
    });
    document.getElementById('fs-toolbar-close')?.addEventListener('click', () => {
      this._onStudyMaximizeRestore();
    });
  },

  _removeFullscreenToolbar() {
    const bar = document.getElementById('study-fullscreen-toolbar');
    if (bar) bar.remove();
    const schemeBtn = document.getElementById('btn-color-scheme');
    if (schemeBtn) schemeBtn.remove();
  },

  _onStudyMaximizeRestore() {
    // V7.1: Restore to saved bounds (or a reasonable default)
    if (this._preFullscreenBounds) {
      window.electronAPI.setWindowBounds(this._preFullscreenBounds).catch(() => {
        window.electronAPI.unmaximizeWindow().catch(() => {});
      });
      this._preFullscreenBounds = null;
    } else {
      window.electronAPI.unmaximizeWindow().catch(() => {});
    }
    document.body.style.background = '';
    document.body.classList.remove('study-maximized');
    // V7.3: Remove color scheme class
    document.body.classList.remove('study-scheme-a', 'study-scheme-b', 'study-scheme-c');

    // Restore titlebar styles
    const titlebar = document.getElementById('custom-titlebar');
    if (titlebar) {
      titlebar.style.background = '';
      titlebar.style.borderBottom = '';
      titlebar.querySelectorAll('.titlebar-btn').forEach(b => { b.style.color = ''; });
    }
    // V7.3: Restore native titlebar controls
    const titlebarControls = document.querySelector('.titlebar-controls');
    if (titlebarControls) titlebarControls.style.display = '';

    const contentArea = document.getElementById('content-area');
    if (contentArea) contentArea.style.background = '';
    const contentBody = document.querySelector('.content-body');
    if (contentBody) {
      contentBody.style.background = '';
      contentBody.style.margin = '';
      contentBody.style.padding = '';
    }
    const scrollContainer = document.getElementById('study-scroll-container');
    if (scrollContainer) scrollContainer.style.background = '';

    const container = document.getElementById('study-text-container');
    if (container) {
      container.style.background = '';
      container.style.color = '';
      container.style.maxWidth = '';
      container.style.margin = '';
      container.style.padding = '';
      container.style.minHeight = '';
    }
    const sidebar = document.getElementById('sidebar');
    const contentHeader = document.querySelector('.content-header');
    if (sidebar) sidebar.style.display = '';
    if (contentHeader) contentHeader.style.display = '';

    // Remove toolbar, hint and clear timeout
    this._removeFullscreenToolbar();
    if (this._escHintTimeout) { clearTimeout(this._escHintTimeout); this._escHintTimeout = null; }
    const hint = document.getElementById('study-esc-hint');
    if (hint) hint.remove();

    this.render();
  },

  _setupStudyMaximizeListeners() {
    const escHandler = (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('study-maximized')) {
        this._onStudyMaximizeRestore();
      }
    };
    document.addEventListener('keydown', escHandler);

    // V7.1: Double-click titlebar to restore
    const titlebar = document.getElementById('custom-titlebar');
    const titlebarDblClick = (e) => {
      if (document.body.classList.contains('study-maximized')) {
        this._onStudyMaximizeRestore();
      }
    };
    if (titlebar) {
      titlebar.addEventListener('dblclick', titlebarDblClick);
    }
  },

  // ========== V7.2: AI Features ==========

  // V7.2: Extract choice letter from AI answer (handles various formats)
  _extractChoiceLetter(ans, opts) {
    if (/^[A-D]$/.test(ans)) return ans;
    var m = (ans||'').match(/^([A-D])[.、)\s]/);
    if (m) return m[1];
    // Try matching answer text against option text
    if (opts && opts.length) {
      var ansClean = (ans||'').replace(/^[A-D][.、]\s*/, '').trim();
      for (var j = 0; j < opts.length; j++) {
        var optClean = (opts[j]||'').replace(/^[A-D][.、]\s*/, '').trim();
        if (ansClean && optClean && ansClean === optClean) {
          return String.fromCharCode(65 + j);
        }
      }
    }
    return ans; // fallback
  },

  // ⑩ AI 解释当前选中的术语
  async _showAIExplain(term) {
    if (!Utils.isAdvancedMode()) {
      Utils.showToast(I18n.t('advancedModeRequired'), 'error');
      return;
    }
    if (!Utils.isAIConfigured()) {
      Utils.showToast(I18n.t('aiNotConfigured'), 'error');
      return;
    }
    const card = Store.getCard(this._cardId);
    const context = card ? card.content.substring(0, 500) : '';
    Utils.showToast('⏳ AI 正在解释...', '');

    try {
      const explanation = await Utils.aiExplainTerm(term, context);
      Utils.showModal('🤖 AI 解释 — ' + Utils.escapeHtml(term),
        '<div style="margin-bottom:12px;padding:8px 12px;background:rgba(255,152,0,0.08);border-left:3px solid #FF9800;border-radius:4px;font-size:11px;color:#E67E22;">' +
          I18n.t('aiDisclaimer') +
        '</div>' +
        '<div style="background:var(--bg-main);border-radius:8px;padding:16px;font-size:14px;line-height:1.8;">' +
        Utils.escapeHtml(explanation).replace(/\n/g, '<br>') +
        '</div>',
        function() {}, '关闭');
    } catch(err) {
      Utils.showToast('❌ ' + Utils.escapeHtml(err.message || I18n.t('requestFailed')), 'error');
    }
  },

  // ⑪ AI 生成例句
  async _showAIExamples(term) {
    if (!Utils.isAdvancedMode()) {
      Utils.showToast(I18n.t('advancedModeRequired'), 'error');
      return;
    }
    if (!Utils.isAIConfigured()) {
      Utils.showToast(I18n.t('aiNotConfigured'), 'error');
      return;
    }
    const card = Store.getCard(this._cardId);
    const context = card ? card.content.substring(0, 500) : '';
    Utils.showToast('⏳ AI 正在生成例句...', '');

    try {
      const examples = await Utils.aiGenerateExamples(term, context);
      Utils.showModal('📝 AI 例句 — ' + Utils.escapeHtml(term),
        '<div style="margin-bottom:12px;padding:8px 12px;background:rgba(255,152,0,0.08);border-left:3px solid #FF9800;border-radius:4px;font-size:11px;color:#E67E22;">' +
          I18n.t('aiDisclaimer') +
        '</div>' +
        '<div style="background:var(--bg-main);border-radius:8px;padding:16px;font-size:14px;line-height:2;">' +
        Utils.escapeHtml(examples).replace(/\n/g, '<br>') +
        '</div>',
        function() {}, '关闭');
    } catch(err) {
      Utils.showToast('❌ ' + Utils.escapeHtml(err.message || I18n.t('requestFailed')), 'error');
    }
  },

  // ⑫ AI 智能出题
  _quizData: null,
  _quizIndex: 0,
  _quizAnswers: null,
  _quizOverlay: null,

  async _showAIQuiz() {
    if (!Utils.isAdvancedMode()) {
      Utils.showToast(I18n.t('advancedModeRequired'), 'error');
      return;
    }
    if (!Utils.isAIConfigured()) {
      Utils.showToast(I18n.t('aiNotConfigured'), 'error');
      return;
    }
    const card = Store.getCard(this._cardId);
    if (!card) return;

    // Read AI quiz settings
    var qs = (function(){try{return JSON.parse(localStorage.getItem('aiQuizSettings')||'{"count":8,"fill":3,"choice":3,"dictation":2}');}catch(e){return{count:8,fill:3,choice:3,dictation:2};}})();
    var typeRatio = { fill: qs.fill, choice: qs.choice, dictation: qs.dictation, total: qs.count };

    // 每次都直接调用AI生成新题目，不使用缓存
    this._generateQuizQuestions(card, qs, typeRatio);
  },

  // V7.3: Start the actual quiz generation flow — always calls AI directly
  _generateQuizQuestions(card, qs, typeRatio) {
    var self = this;
    // Show loading with progress indication
    Utils.showToast(I18n.t('aiGeneratingQuiz', { count: qs.count }), '');
    var loadingSteps = ['🔍 '+I18n.t('aiQuizStep1'), '📝 '+I18n.t('aiQuizStep2'), '🔤 '+I18n.t('aiQuizStep3'), '✏️ '+I18n.t('aiQuizStep4')];
    var currentStep = 0;
    let overlayClosed = false;
    const overlay = Utils.showModal(I18n.t('aiQuizTitle'),
      '<div style="text-align:center;padding:30px;">' +
        '<div style="font-size:40px;margin-bottom:12px;animation:pulse 1.5s ease-in-out infinite;">⏳</div>' +
        '<p id="ai-quiz-step" style="font-size:14px;color:var(--text-secondary);">' + loadingSteps[0] + '</p>' +
        '<p style="font-size:12px;color:var(--text-hint);margin-top:8px;">' + I18n.t('aiQuizProgress', { count: qs.count }) + '</p>' +
        '<style>@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}</style>' +
      '</div>',
      function() { overlayClosed = true; }, I18n.t('cancel'));
    this._quizOverlay = overlay;
    var loadingCloseBtn = overlay.querySelector('.modal-close');
    if (loadingCloseBtn) loadingCloseBtn.onclick = function() { overlayClosed = true; overlay.remove(); };

    // Rotate loading steps to show progress
    var stepTimer = setInterval(function() {
      currentStep = (currentStep + 1) % loadingSteps.length;
      var stepEl = document.getElementById('ai-quiz-step');
      if (stepEl) stepEl.textContent = loadingSteps[currentStep];
    }, 2000);

    (async function() {
      try {
        var questions = await Utils.aiGenerateQuiz(card.content, card.title, qs.count, typeRatio);
        clearInterval(stepTimer);
        if (overlayClosed || !overlay.parentNode) return;
        self._quizData = questions;
        self._quizIndex = 0;
        self._quizAnswers = new Array(questions.length).fill(null);
        self._renderQuizQuestion(overlay);
      } catch(err) {
        clearInterval(stepTimer);
        if (!overlayClosed && overlay && overlay.parentNode) {
          var body = overlay.querySelector('.modal-body');
          if (body) body.innerHTML = '<div style="text-align:center;padding:20px;color:#FA5151;">❌ ' + Utils.escapeHtml(err.message || I18n.t('aiQuizFailed')) + '</div>';
          var footer = overlay.querySelector('.modal-footer');
          if (footer) {
            footer.innerHTML = '<button class="btn btn-primary confirm-btn" id="quiz-err-close-btn">关闭</button>';
            var errConfirmBtn = footer.querySelector('#quiz-err-close-btn');
            if (errConfirmBtn) errConfirmBtn.addEventListener('click', function() { overlay.remove(); });
          }
          var errCloseBtn = overlay.querySelector('.modal-close');
          if (errCloseBtn) errCloseBtn.onclick = function() { overlay.remove(); };
        }
      }
    })();
  },

  // V7.2: Focused quiz — at least half questions target wrong answer content
  async _showAIQuizFocused(wrongContents, card) {
    var qs = (function(){try{return JSON.parse(localStorage.getItem('aiQuizSettings')||'{"count":8,"fill":3,"choice":3,"dictation":2}');}catch(e){return{count:8,fill:3,choice:3,dictation:2};}})();
    var typeRatio = { fill: qs.fill, choice: qs.choice, dictation: qs.dictation, total: qs.count };
    var self = this;

    Utils.showToast(I18n.t('aiGeneratingFocusedQuiz', { count: qs.count }), '');
    let overlayClosed = false;
    var loadingSteps = ['🔍 '+I18n.t('aiQuizStepF1'), '📝 '+I18n.t('aiQuizStepF2'), '🔤 '+I18n.t('aiQuizStepF3'), '✏️ '+I18n.t('aiQuizStepF4')];
    var currentStep = 0;
    const overlay = Utils.showModal(I18n.t('aiQuizFocusedTitle'),
      '<div style="text-align:center;padding:30px;">' +
        '<div style="font-size:40px;margin-bottom:12px;animation:pulse 1.5s ease-in-out infinite;">⏳</div>' +
        '<p id="ai-quiz-focused-step" style="font-size:14px;color:var(--text-secondary);">' + loadingSteps[0] + '</p>' +
        '<p style="font-size:12px;color:var(--text-hint);margin-top:8px;">' + I18n.t('aiFocusedQuizHint') + '</p>' +
        '<style>@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}</style>' +
      '</div>',
      function() { overlayClosed = true; }, I18n.t('cancel'));
    self._quizOverlay = overlay;
    var loadingCloseBtn = overlay.querySelector('.modal-close');
    if (loadingCloseBtn) loadingCloseBtn.onclick = function() { overlayClosed = true; overlay.remove(); };

    var stepTimer = setInterval(function() {
      currentStep = (currentStep + 1) % loadingSteps.length;
      var stepEl = document.getElementById('ai-quiz-focused-step');
      if (stepEl) stepEl.textContent = loadingSteps[currentStep];
    }, 2000);

    try {
      var questions = await Utils.aiGenerateQuizFocused(card.content, card.title, qs.count, typeRatio, wrongContents);
      clearInterval(stepTimer);
      if (overlayClosed || !overlay.parentNode) return;
      self._quizData = questions;
      self._quizIndex = 0;
      self._quizAnswers = new Array(questions.length).fill(null);
      self._renderQuizQuestion(overlay);
    } catch(err) {
      clearInterval(stepTimer);
      if (!overlayClosed && overlay && overlay.parentNode) {
        var body = overlay.querySelector('.modal-body');
        if (body) body.innerHTML = '<div style="text-align:center;padding:20px;color:#FA5151;">❌ ' + Utils.escapeHtml(err.message || '生成失败') + '</div>';
        var footer = overlay.querySelector('.modal-footer');
        if (footer) {
          footer.innerHTML = '<button class="btn btn-primary confirm-btn" id="quiz-err-close-btn2">关闭</button>';
          var errConfirmBtn = footer.querySelector('#quiz-err-close-btn2');
          if (errConfirmBtn) errConfirmBtn.addEventListener('click', function() { overlay.remove(); });
        }
        var errCloseBtn = overlay.querySelector('.modal-close');
        if (errCloseBtn) errCloseBtn.onclick = function() { overlay.remove(); };
      }
    }
  },

  _renderQuizQuestion(overlay) {
    if (!overlay) return;
    const q = this._quizData[this._quizIndex];
    if (!q) return;
    const total = this._quizData.length;
    const idx = this._quizIndex;

    const body = overlay.querySelector('.modal-body');
    if (!body) return;

    var typeLabel = q.type==='fill'?'📝 填空':q.type==='dictation'?'✏️ 默写':'🔤 选择';
    var questionHtml = '';
    if (q.type === 'fill') {
      questionHtml = '<div style="font-size:15px;font-weight:600;margin-bottom:12px;line-height:1.8;">' + Utils.escapeHtml(q.sentence || q.question || '') + '</div>' +
        (q.hint ? '<div style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">💡 '+Utils.escapeHtml(q.hint)+'</div>' : '') +
        '<input type="text" class="input" id="quiz-fill-input" placeholder="输入答案" style="width:100%;font-size:14px;padding:10px;">';
    } else if (q.type === 'dictation') {
      questionHtml = '<div style="font-size:14px;color:var(--text-hint);margin-bottom:8px;">📝 '+Utils.escapeHtml(q.hint||'请默写以下内容')+'</div>' +
        (q.context ? '<div style="font-size:12px;background:var(--bg-main);padding:8px;border-radius:4px;margin-bottom:8px;color:var(--text-secondary);">'+Utils.escapeHtml(q.context)+'</div>' : '') +
        '<textarea class="input" id="quiz-dictation-input" placeholder="在此默写..." style="width:100%;min-height:80px;font-size:14px;resize:vertical;"></textarea>';
    } else {
      questionHtml = '<div style="font-size:15px;font-weight:600;margin-bottom:16px;line-height:1.6;">' + Utils.escapeHtml(q.question) + '</div>' +
        '<div class="flex flex-col gap-sm" id="quiz-options">' +
        (q.options || []).map(function(opt, oi) {
          var letter = String.fromCharCode(65 + oi);
          return '<div class="quiz-option" data-letter="' + letter + '" style="padding:10px 14px;background:var(--bg-main);border:2px solid var(--border);border-radius:8px;cursor:pointer;font-size:14px;transition:all 0.15s;"><b>' + letter + '.</b> ' + Utils.escapeHtml((opt||'').replace(/^[A-D][.、]\s*/,'')) + '</div>';
        }).join('') + '</div>';
    }
    body.innerHTML =
      '<div style="margin-bottom:6px;font-size:11px;color:var(--text-hint);">' + typeLabel + ' · 第 ' + (idx+1) + ' / ' + total + ' 题</div>' +
      questionHtml + '<div id="quiz-feedback" style="margin-top:12px;display:none;"></div>';

    // Add hover effects to quiz options
    var self = this;
    var optionsContainer = body.querySelector('#quiz-options');
    if (optionsContainer) {
      optionsContainer.querySelectorAll('.quiz-option').forEach(function(el) {
        el.addEventListener('mouseenter', function() {
          if (!this.classList.contains('quiz-selected')) {
            this.style.borderColor = 'var(--primary)';
            this.style.background = 'rgba(7,193,96,0.05)';
          }
        });
        el.addEventListener('mouseleave', function() {
          if (!this.classList.contains('quiz-selected')) {
            this.style.borderColor = 'var(--border)';
            this.style.background = 'var(--bg-main)';
          }
        });
      });
    }

    // Update footer buttons
    const footer = overlay.querySelector('.modal-footer');
    if (footer) {
      footer.innerHTML =
        '<button class="btn btn-secondary" id="quiz-prev-btn" ' + (idx === 0 ? 'disabled' : '') + '>◀ 上一题</button>' +
        '<button class="btn btn-primary" id="quiz-submit-btn" disabled>提交答案</button>' +
        '<button class="btn btn-secondary" id="quiz-next-btn" style="display:none;">下一题 ▶</button>' +
        '<button class="btn btn-primary confirm-btn" style="display:none;">查看结果</button>';
    }

    // Bind option clicks (choice type)
    var self = this;
    var optionsContainer = body.querySelector('#quiz-options');
    if (optionsContainer) {
      optionsContainer.addEventListener('click', function(e) {
        var optionEl = e.target.closest('.quiz-option');
        if (!optionEl) return;
        // Clear all selections
        optionsContainer.querySelectorAll('.quiz-option').forEach(function(el) {
          el.classList.remove('quiz-selected');
          el.style.borderColor = 'var(--border)';
          el.style.background = 'var(--bg-main)';
        });
        // Select this one
        optionEl.classList.add('quiz-selected');
        optionEl.style.borderColor = 'var(--primary)';
        optionEl.style.background = 'rgba(7,193,96,0.1)';
        // Store answer
        self._quizAnswers[idx] = optionEl.dataset.letter;
        // Enable submit button
        var submitBtn = footer ? footer.querySelector('#quiz-submit-btn') : null;
        if (submitBtn) submitBtn.disabled = false;
      });
    }

    // V7.2 Fix: Enable submit button for fill/dictation inputs when text is entered
    var fillInput = body.querySelector('#quiz-fill-input');
    var dictInput = body.querySelector('#quiz-dictation-input');
    if (fillInput || dictInput) {
      var inputEl = fillInput || dictInput;
      // Restore previously stored answer
      if (self._quizAnswers[idx]) { inputEl.value = self._quizAnswers[idx]; }
      var enableSubmit = function() {
        var sb = footer ? footer.querySelector('#quiz-submit-btn') : null;
        if (sb) sb.disabled = (inputEl.value.trim() === '');
        // Also store answer as user types
        self._quizAnswers[idx] = inputEl.value.trim();
      };
      inputEl.addEventListener('input', enableSubmit);
      inputEl.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var sb = footer ? footer.querySelector('#quiz-submit-btn') : null;
          if (sb && !sb.disabled) { self._handleQuizSubmit(overlay, q, idx); }
        }
      });
      // If there's already a stored answer, enable submit immediately
      if (inputEl.value.trim()) {
        var sb = footer ? footer.querySelector('#quiz-submit-btn') : null;
        if (sb) sb.disabled = false;
      }
    }

    // Bind submit button
    var submitBtn = footer ? footer.querySelector('#quiz-submit-btn') : null;
    if (submitBtn) {
      submitBtn.addEventListener('click', function() {
        self._handleQuizSubmit(overlay, q, idx);
      });
    }

    // Bind prev button
    var prevBtn = footer ? footer.querySelector('#quiz-prev-btn') : null;
    if (prevBtn) {
      prevBtn.addEventListener('click', function() {
        if (self._quizIndex > 0) {
          self._quizIndex--;
          self._renderQuizQuestion(overlay);
        }
      });
    }
  },

  _handleQuizSubmit(overlay, q, idx) {
    // For fill/dictation types, get user input
    if (q.type === 'fill') {
      var fillInput = overlay.querySelector('#quiz-fill-input');
      if (fillInput) this._quizAnswers[idx] = fillInput.value.trim();
    } else if (q.type === 'dictation') {
      var dictInput = overlay.querySelector('#quiz-dictation-input');
      if (dictInput) this._quizAnswers[idx] = dictInput.value.trim();
    }
    var userAnswer = this._quizAnswers[idx];
    if (!userAnswer) return;

    var isCorrect = false;
    var correctLetter = null; // V7.2 Fix: extracted letter for choice answer comparison
    if (q.type === 'fill' || q.type === 'dictation') {
      // Fuzzy comparison for fill/dictation
      var normUser = (userAnswer||'').replace(/\s+/g,'').toLowerCase();
      var normAnswer = (q.answer||'').replace(/\s+/g,'').toLowerCase();
      isCorrect = normUser === normAnswer || (normUser.length > 1 && normAnswer.indexOf(normUser) >= 0) || (normAnswer.length > 1 && normUser.indexOf(normAnswer) >= 0);
    } else {
      // V7.2 Fix: Robust choice answer — AI may return "A", "A.", "A. xxx", or full option text
      // Extract raw option text by stripping A/B/C/D prefix, then compare
      var userLetter = userAnswer; // 'A', 'B', etc.
      var userOptText = null;
      if (q.options && q.options.length) {
        var ui = userLetter ? userLetter.charCodeAt(0) - 65 : -1;
        if (ui >= 0 && ui < q.options.length) {
          userOptText = (q.options[ui]||'').replace(/^[A-D][.、]\\s*/, '').trim();
        }
      }
      // Extract correct letter from AI answer (may be full text)
      correctLetter = StudyPage._extractChoiceLetter(q.answer, q.options);
      isCorrect = userLetter === correctLetter;
      // Also try text-level comparison as backup
      if (!isCorrect && userOptText && q.answer) {
        var ansClean = (q.answer||'').replace(/^[A-D][.、]\\s*/, '').trim();
        isCorrect = userOptText === ansClean;
      }
    }

    // Show feedback — V7.2 Fix: display correct answer text properly
    var feedbackEl = overlay.querySelector('#quiz-feedback');
    if (feedbackEl) {
      feedbackEl.style.display = '';
      // Build display-text for correct answer
      var answerDisplay = q.answer;
      if (q.type === 'choice' && correctLetter && q.options && q.options.length) {
        var ci = correctLetter.charCodeAt(0) - 65;
        if (ci >= 0 && ci < q.options.length) {
          answerDisplay = correctLetter + '. ' + (q.options[ci]||'').replace(/^[A-D][.、]\s*/, '');
        }
      }
      if (isCorrect) {
        feedbackEl.innerHTML = '<div style="padding:10px 14px;background:rgba(7,193,96,0.1);border:1px solid #07C160;border-radius:8px;color:#07C160;font-size:13px;">✅ 正确！' + (q.explanation ? '<br><span style="font-size:12px;color:var(--text-secondary);">💡 ' + Utils.escapeHtml(q.explanation) + '</span>' : '') + '</div>';
      } else {
        feedbackEl.innerHTML = '<div style="padding:10px 14px;background:rgba(250,81,81,0.1);border:1px solid #FA5151;border-radius:8px;color:#FA5151;font-size:13px;">❌ 错误！正确答案是 <b>' + Utils.escapeHtml(answerDisplay) + '</b>' + (q.explanation ? '<br><span style="font-size:12px;color:var(--text-secondary);">💡 ' + Utils.escapeHtml(q.explanation) + '</span>' : '') + '</div>';
      }
    }

    // Disable options — V7.2 Fix: use extracted correctLetter for highlighting
    var optionsContainer = overlay.querySelector('#quiz-options');
    if (optionsContainer) {
      var highlightLetter = correctLetter || q.answer;
      optionsContainer.querySelectorAll('.quiz-option').forEach(function(el) {
        el.style.pointerEvents = 'none';
        if (el.dataset.letter === highlightLetter) {
          el.style.borderColor = '#07C160';
          el.style.background = 'rgba(7,193,96,0.15)';
        } else if (el.dataset.letter === userAnswer && !isCorrect) {
          el.style.borderColor = '#FA5151';
          el.style.background = 'rgba(250,81,81,0.1)';
        }
      });
    }

    // Update footer — V7.2 修复：最后一题显示"完成"，非最后一题显示"下一题"和"跳过并查看结果"
    var footer = overlay.querySelector('.modal-footer');
    if (footer) {
      var isLast = idx >= this._quizData.length - 1;
      if (isLast) {
        // 最后一题：显示"完成"按钮，点击直接查看结果
        footer.innerHTML =
          '<button class="btn btn-secondary" id="quiz-prev-btn" ' + (idx === 0 ? 'disabled' : '') + '>◀ 上一题</button>' +
          '<button class="btn" id="quiz-finish-btn" style="background:#07C160;color:white;border:none;font-weight:600;padding:8px 20px;">✅ 完成</button>';
      } else {
        footer.innerHTML =
          '<button class="btn btn-secondary" id="quiz-prev-btn" ' + (idx === 0 ? 'disabled' : '') + '>◀ 上一题</button>' +
          '<button class="btn btn-secondary" id="quiz-next-btn">下一题 ▶</button>' +
          '<button class="btn btn-primary confirm-btn">跳过并查看结果</button>';
      }

      var self = this;
      // 下一题按钮
      var nextBtn = footer.querySelector('#quiz-next-btn');
      if (nextBtn) {
        nextBtn.addEventListener('click', function() {
          if (self._quizIndex < self._quizData.length - 1) {
            self._quizIndex++;
            self._renderQuizQuestion(overlay);
          }
        });
      }
      // 完成按钮（最后一题）
      var finishBtn = footer.querySelector('#quiz-finish-btn');
      if (finishBtn) {
        finishBtn.addEventListener('click', function() {
          self._showQuizResults(overlay);
        });
      }
      // 上一题按钮
      footer.querySelector('#quiz-prev-btn')?.addEventListener('click', function() {
        if (self._quizIndex > 0) {
          self._quizIndex--;
          self._renderQuizQuestion(overlay);
        }
      });

      // 确认按钮 → 跳过并查看结果
      var confirmBtn = footer.querySelector('.confirm-btn');
      if (confirmBtn) {
        confirmBtn.addEventListener('click', function() {
          self._showQuizResults(overlay);
        });
      }
      // Close button (✕) always closes normally
      var closeBtn = overlay.querySelector('.modal-close');
      if (closeBtn) {
        closeBtn.onclick = function() { overlay.remove(); };
      }
    }
  },

  _showQuizResults(overlay) {
    if (!overlay) return;
    var self = this;
    var total = this._quizData.length;
    // V7.2 Fix: Use robust comparison for each question
    function isAnswerCorrect(q, userAns) {
      if (!userAns) return false;
      if (q.type === 'choice') {
        var correctLetter = StudyPage._extractChoiceLetter(q.answer, q.options);
        return userAns === correctLetter;
      } else {
        var normUser = (userAns||'').replace(/\s+/g,'').toLowerCase();
        var normAnswer = (q.answer||'').replace(/\s+/g,'').toLowerCase();
        return normUser === normAnswer || (normUser.length > 1 && normAnswer.indexOf(normUser) >= 0) || (normAnswer.length > 1 && normUser.indexOf(normAnswer) >= 0);
      }
    }
    function getAnswerDisplay(q) {
      if (q.type === 'choice' && q.options && q.options.length) {
        var letter = StudyPage._extractChoiceLetter(q.answer, q.options);
        var ci = letter ? letter.charCodeAt(0) - 65 : -1;
        if (ci >= 0 && ci < q.options.length) {
          return letter + '. ' + (q.options[ci]||'').replace(/^[A-D][.、]\s*/, '');
        }
      }
      return q.answer;
    }
    var correctCount = 0;
    for (var i = 0; i < total; i++) {
      if (isAnswerCorrect(this._quizData[i], this._quizAnswers[i])) correctCount++;
    }
    var pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    var emoji = pct >= 80 ? '🎉' : pct >= 60 ? '👍' : '📚';
    var grade = pct >= 80 ? '优秀' : pct >= 60 ? '良好' : '继续加油';

    var body = overlay.querySelector('.modal-body');
    if (body) {
      body.innerHTML =
        '<div style="text-align:center;padding:16px;">' +
          '<div style="font-size:56px;margin-bottom:12px;">' + emoji + '</div>' +
          '<div style="font-size:22px;font-weight:700;color:var(--primary);margin-bottom:4px;">' + pct + '%</div>' +
          '<div style="font-size:16px;color:var(--text-primary);margin-bottom:4px;">' + grade + '</div>' +
          '<div style="font-size:13px;color:var(--text-secondary);margin-bottom:20px;">共 ' + total + ' 题，答对 <b>' + correctCount + '</b> 题</div>' +
          '<div style="text-align:left;max-height:40vh;overflow-y:auto;">' +
            this._quizData.map(function(q, i) {
              var userAns = self._quizAnswers[i];
              var isCorrect = isAnswerCorrect(q, userAns);
              var answerDisplay = getAnswerDisplay(q);
              return '<div style="padding:8px 12px;margin-bottom:6px;background:var(--bg-main);border-radius:8px;border-left:4px solid ' + (isCorrect ? '#07C160' : '#FA5151') + ';font-size:13px;">' +
                '<div style="font-weight:500;">' + (i + 1) + '. ' + Utils.escapeHtml(q.question || q.sentence || '') + '</div>' +
                '<div style="color:var(--text-hint);font-size:12px;margin-top:2px;">' +
                  '你的答案: <b style="color:' + (isCorrect ? '#07C160' : '#FA5151') + ';">' + (userAns || '未答') + '</b> ' +
                  (isCorrect ? '✅' : '→ 正确答案: <b style="color:#07C160;">' + Utils.escapeHtml(answerDisplay) + '</b>') +
                '</div>' +
              '</div>';
            }, this).join('') +
          '</div>' +
        '</div>';
    }

    var footer = overlay.querySelector('.modal-footer');
    if (footer) {
      // V7.2: Enhanced footer with wrong-question retry
      var wrongCount = total - correctCount;
      var wrongBtnDisabled = wrongCount === 0 ? 'disabled' : '';
      footer.innerHTML =
        '<div style="display:flex;gap:8px;flex-wrap:wrap;width:100%;">' +
          '<button class="btn btn-secondary" id="quiz-retry-btn" style="flex:1;min-width:100px;">🔄 全部重出</button>' +
          '<button class="btn" id="quiz-wrong-retry-btn" ' + wrongBtnDisabled + ' style="flex:1;min-width:100px;background:linear-gradient(135deg,#FF6B35,#FF9800);color:white;border:none;font-weight:600;">🎯 错题重练('+wrongCount+'题)</button>' +
          '<button class="btn" id="quiz-save-btn" style="flex:1;min-width:100px;background:#07C160;color:white;border:none;">💾 保存</button>' +
          '<button class="btn confirm-btn" style="min-width:60px;">关闭</button>' +
        '</div>';

      footer.querySelector('.confirm-btn').addEventListener('click', function() { overlay.remove(); });
      var self = this;
      footer.querySelector('#quiz-retry-btn')?.addEventListener('click', function() { overlay.remove(); self._showAIQuiz(); });
      // V7.2: Wrong-question retry — generate new questions focused on wrong-answer content
      footer.querySelector('#quiz-wrong-retry-btn')?.addEventListener('click', function() {
        if (wrongCount === 0) return;
        // Collect wrong answers' content to focus on
        var wrongContents = [];
        for (var i = 0; i < total; i++) {
          if (!isAnswerCorrect(self._quizData[i], self._quizAnswers[i])) {
            var q = self._quizData[i];
            var ans = q.answer || '';
            var ctx = (q.question || q.sentence || '') + ' → ' + ans;
            wrongContents.push(ctx);
          }
        }
        overlay.remove();
        var card = Store.getCard(self._cardId);
        if (card) {
          // Generate focused quiz: at least half questions target wrong content
          self._showAIQuizFocused(wrongContents, card);
        }
      });
      footer.querySelector('#quiz-save-btn')?.addEventListener('click', function() {
        var card = Store.getCard(self._cardId);
        Store.saveQuizRecord({
          id: 'q'+Date.now().toString(36),
          cardId: self._cardId,
          cardTitle: card ? card.title : '',
          createdAt: new Date().toISOString(),
          questions: self._quizData,
          userAnswers: self._quizAnswers,
          score: correctCount,
          total: total,
          pct: pct
        });
        Utils.showToast(I18n.t('aiQuizSaved'), 'success');
        var saveBtn = footer.querySelector('#quiz-save-btn');
        if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '✅ 已保存'; }
      });
    }

    // Update close button behavior
    var closeBtn = overlay.querySelector('.modal-close');
    if (closeBtn) {
      closeBtn.onclick = function() { overlay.remove(); };
    }
  }
};

window.addEventListener('DOMContentLoaded', () => {
  if (typeof StudyPage !== 'undefined') {
    StudyPage._setupStudyMaximizeListeners();
  }
});

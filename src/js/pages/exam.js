/**
 * V7 考试模式
 * 定时考试 + 防作弊 + 自动提交 + 成绩分析
 */
const ExamMode = {
  _cardId: null,
  _timeLimit: 30,           // 考试时间（分钟）
  _remainingSeconds: 0,
  _timerInterval: null,
  _submitted: false,
  _startTime: null,
  _sessionRevealed: new Set(),
  _currentBlankIndex: -1,
  _violations: 0,
  _maxViolations: 3,
  _answers: {},             // { sortedIndex: { userAnswer, correctAnswer, isCorrect } }
  _visibilityHandler: null,
  _blurHandler: null,
  _beforeUnloadHandler: null,

  start(cardId, timeLimitMinutes) {
    const card = Store.getCard(cardId);
    if (!card) { Utils.showToast(I18n.t('cardNotFound'), 'error'); return; }

    if (!timeLimitMinutes || timeLimitMinutes < 1) {
      timeLimitMinutes = 30; // default
    }

    this._cardId = cardId;
    this._timeLimit = timeLimitMinutes;
    this._remainingSeconds = timeLimitMinutes * 60;
    this._submitted = false;
    this._startTime = Date.now();
    this._sessionRevealed = new Set();
    this._currentBlankIndex = -1;
    this._violations = 0;
    this._answers = {};

    this._renderExamUI(card);
    this._startTimer();
    this._setupAntiCheat();
    this._blockNavigation();
    this._enterFullscreen();
  },

  _getSortedBlanks() {
    const card = Store.getCard(this._cardId);
    return card ? [...(card.blanks || [])].sort((a, b) => a.start - b.start) : [];
  },

  _toCircledNum(n) {
    const circled = ['①','②','③','④','⑤','⑥','⑦','⑧','⑨','⑩',
                     '⑪','⑫','⑬','⑭','⑮','⑯','⑰','⑱','⑲','⑳'];
    return n <= 20 ? circled[n - 1] : '(' + n + ')';
  },

  _getAnsweredCount() {
    return Object.keys(this._answers).length;
  },

  _renderExamUI(card) {
    const content = card.content;
    const sortedBlanks = this._getSortedBlanks();
    const settings = Store.settings;
    const es = (typeof EditorPage !== 'undefined' && EditorPage._editSettings) ? EditorPage._editSettings : settings;

    // Build card text with blanks
    let html = '';
    let lastEnd = 0;
    for (let i = 0; i < sortedBlanks.length; i++) {
      const blank = sortedBlanks[i];
      if (blank.start > lastEnd) {
        html += Utils.escapeHtml(content.substring(lastEnd, blank.start));
      }
      const isRevealed = this._sessionRevealed.has(i);
      const seqLabel = this._toCircledNum(i + 1);
      const isActive = i === this._currentBlankIndex;

      let wrapperClass = 'blank-wrapper';
      if (isActive) wrapperClass += ' active';

      if (isRevealed) {
        // 考试模式：显示用户答案，不给对错提示
        const ans = this._answers[i];
        if (ans) {
          const modifiedStyle = ans.modified
            ? 'color:#FF6B35;border-bottom:1px dashed #FF6B35;'  // 修改后的答案
            : 'color:var(--text-primary);';  // 首次输入
          html += `<span class="${wrapperClass}" data-blank-idx="${i}" style="cursor:pointer;">
            <span class="blank-index">${seqLabel}</span>
            <span class="blank-content" style="${modifiedStyle}padding:0 4px;border-radius:3px;">${Utils.escapeHtml(ans.userAnswer)}</span>
          </span>`;
        } else {
          html += `<span class="${wrapperClass}" data-blank-idx="${i}">
            <span class="blank-index">${seqLabel}</span>
            <span class="blank-content blank-revealed">${Utils.escapeHtml(content.substring(blank.start, blank.end))}</span>
          </span>`;
        }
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

    const contentArea = document.getElementById('content-area');
    contentArea.innerHTML = `
      <!-- 考试状态栏 -->
      <div class="exam-status-bar" id="exam-status-bar">
        <div class="exam-status-item">
          <span style="font-size:18px;">⏱</span>
          <span id="exam-timer" style="font-weight:700;font-size:16px;">${this._formatTime(this._remainingSeconds)}</span>
        </div>
        <div class="exam-status-item">
          <span>📝</span>
          <span id="exam-progress">${I18n.t('examAnswered')} ${this._getAnsweredCount()}/${sortedBlanks.length}</span>
        </div>
        <div class="exam-status-item" id="exam-violation-item">
          <span>⚠</span>
          <span id="exam-violations">${I18n.t('examViolations')} 0/${this._maxViolations}</span>
        </div>
        <button class="btn btn-sm" id="btn-exam-submit" style="background:#FA5151;color:white;border:none;font-weight:600;">
          📝 ${I18n.t('examSubmit')}
        </button>
      </div>

      <!-- 考试题目区域 -->
      <div class="content-body exam-body" style="display:flex;flex-direction:column;height:calc(100% - 56px);">
        <div style="flex:1;overflow-y:auto;padding-bottom:16px;" id="exam-scroll-container">
          <div style="max-width:800px;margin:0 auto;">
            <div id="exam-text-container" style="white-space:pre-wrap;word-break:break-word;padding:24px;${styleStr}">
              ${html || '<span style="color:var(--text-hint);">' + I18n.t('emptyContent') + '</span>'}
            </div>
          </div>
        </div>
        <!-- 底部导航 -->
        <div style="flex-shrink:0;border-top:1px solid var(--border-light);padding:10px 16px;background:var(--bg-main);display:flex;align-items:center;justify-content:center;gap:12px;">
          <button class="btn btn-secondary btn-sm" id="btn-exam-prev" ${sortedBlanks.length === 0 || this._currentBlankIndex <= 0 ? 'disabled' : ''}>◀ ${I18n.t('prevBlank')}</button>
          <span style="font-size:13px;color:var(--text-secondary);" id="exam-blank-progress">
            ${sortedBlanks.length > 0 ? (this._currentBlankIndex >= 0 ? `${this._currentBlankIndex + 1} / ${sortedBlanks.length}` : `${I18n.t('totalBlanksInfo')} ${sortedBlanks.length} ${I18n.t('unitBlanks')}`) : I18n.t('noBlanks')}
          </span>
          <button class="btn btn-secondary btn-sm" id="btn-exam-next" ${sortedBlanks.length === 0 || this._currentBlankIndex >= sortedBlanks.length - 1 ? 'disabled' : ''}>${I18n.t('nextBlank')} ▶</button>
        </div>
      </div>
    `;

    this._initExamEvents(card);
  },

  _initExamEvents(card) {
    const container = document.getElementById('exam-text-container');
    if (!container) return;

    const sortedBlanks = this._getSortedBlanks();

    // Click on blank — show input
    container.addEventListener('click', (e) => {
      if (this._submitted) return;
      const wrapper = e.target.closest('.blank-wrapper');
      if (!wrapper) return;
      const sortedIdx = parseInt(wrapper.dataset.blankIdx);
      if (isNaN(sortedIdx)) return;
      if (wrapper.querySelector('input')) return;

      this._currentBlankIndex = sortedIdx;
      this._updateExamProgress();
      const contentEl = wrapper.querySelector('.blank-content');
      if (contentEl) {
        this._showExamInput(container, card, sortedIdx, contentEl);
      }
    });

    // Submit exam button
    document.getElementById('btn-exam-submit')?.addEventListener('click', () => {
      if (this._submitted) return;
      Utils.showModal('📝 提交考试', `
        <div style="text-align:center;padding:12px;">
          <p style="font-size:14px;color:var(--text-primary);margin-bottom:8px;">${I18n.t('examSubmitConfirm')}</p>
          <p style="font-size:13px;color:var(--text-secondary);">
            ${I18n.t('examAnswered')} ${this._getAnsweredCount()}/${sortedBlanks.length}
          </p>
          <p style="font-size:12px;color:var(--text-hint);margin-top:4px;">${I18n.t('examRemainingTime')} ${this._formatTime(this._remainingSeconds)}</p>
        </div>
      `, () => { this._manualSubmit(); }, I18n.t('confirmSubmit'));
    });

    // Prev/Next navigation
    document.getElementById('btn-exam-prev')?.addEventListener('click', () => {
      if (this._submitted) return;
      if (this._currentBlankIndex <= 0) return;
      this._navigateExamBlank(this._currentBlankIndex - 1);
    });
    document.getElementById('btn-exam-next')?.addEventListener('click', () => {
      if (this._submitted) return;
      if (this._currentBlankIndex >= sortedBlanks.length - 1) return;
      this._navigateExamBlank(this._currentBlankIndex + 1);
    });

    // Keyboard navigation: Enter to move to next blank
    document.addEventListener('keydown', this._examKeyHandler = (e) => {
      if (this._submitted) return;
      if (!document.getElementById('exam-text-container')) return;
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && !e.shiftKey)) {
        e.preventDefault();
        if (this._currentBlankIndex < sortedBlanks.length - 1) {
          this._navigateExamBlank(this._currentBlankIndex + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (this._currentBlankIndex > 0) {
          this._navigateExamBlank(this._currentBlankIndex - 1);
        }
      }
    });
  },

  _showExamInput(container, card, sortedIdx, contentEl) {
    const sortedBlanks = this._getSortedBlanks();
    const blank = sortedBlanks[sortedIdx];
    if (!blank) return;

    const answerText = card.content.substring(blank.start, blank.end);
    const settings = Store.settings;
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

    // 如果是修改已有答案，预填之前的答案
    const existingAns = this._answers[sortedIdx];
    if (existingAns) {
      inputEl.value = existingAns.userAnswer;
    }

    inputEl.focus();
    inputEl.select();

    const unsortedIdx = (card.blanks || []).findIndex(b => b.start === blank.start && b.end === blank.end);

    const handleSubmit = async () => {
      if (this._submitted) return;
      const userAnswer = inputEl.value.trim();
      if (!userAnswer) {
        // Allow skipping — just remove input and restore placeholder
        inputEl.removeEventListener('blur', handleSubmit);
        inputEl.removeEventListener('keydown', onKeyDown);
        const placeholder = document.createElement('span');
        placeholder.className = 'blank-content';
        placeholder.textContent = '______';
        inputEl.replaceWith(placeholder);
        return;
      }

      const isCorrect = Utils.compareAnswer(userAnswer, answerText);

      // Track if this is a modification (user had previously answered this blank)
      const isModified = !!this._answers[sortedIdx];

      // Save answer record
      this._answers[sortedIdx] = {
        userAnswer,
        correctAnswer: answerText,
        isCorrect,
        modified: isModified
      };

      inputEl.removeEventListener('blur', handleSubmit);
      inputEl.removeEventListener('keydown', onKeyDown);

      const wrapper = inputEl.closest('.blank-wrapper');
      if (wrapper) wrapper.classList.remove('blank-placeholder');

      const resultSpan = document.createElement('span');
      resultSpan.className = 'blank-content';
      resultSpan.style.cssText = 'padding:0 4px;border-radius:3px;';

      // 首次输入与修改后的答案：用颜色区分
      if (isModified) {
        resultSpan.style.color = '#FF6B35';
        resultSpan.style.borderBottom = '1px dashed #FF6B35';
      } else {
        resultSpan.style.color = 'var(--text-primary)';
      }

      resultSpan.textContent = userAnswer;
      this._sessionRevealed.add(sortedIdx);

      inputEl.replaceWith(resultSpan);
      this._updateExamProgress();

      // Auto-advance to next blank
      if (sortedIdx < sortedBlanks.length - 1) {
        setTimeout(() => this._navigateExamBlank(sortedIdx + 1), 150);
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Escape') {
        inputEl.removeEventListener('blur', handleSubmit);
        inputEl.removeEventListener('keydown', onKeyDown);
        const placeholder = document.createElement('span');
        placeholder.className = 'blank-content';
        placeholder.textContent = '______';
        inputEl.replaceWith(placeholder);
      }
    };

    inputEl.addEventListener('blur', handleSubmit);
    inputEl.addEventListener('keydown', onKeyDown);
  },

  _navigateExamBlank(targetIdx) {
    const sortedBlanks = this._getSortedBlanks();
    if (sortedBlanks.length === 0) return;
    const idx = Math.max(0, Math.min(sortedBlanks.length - 1, targetIdx));
    this._currentBlankIndex = idx;

    // Auto-activate input for unanswered blanks
    if (this._answers[idx] === undefined) {
      const wrapper = document.querySelector(`.blank-wrapper[data-blank-idx="${idx}"]`);
      if (wrapper && !wrapper.querySelector('input')) {
        const contentEl = wrapper.querySelector('.blank-content');
        if (contentEl && wrapper.classList.contains('blank-placeholder')) {
          const container = document.getElementById('exam-text-container');
          const card = Store.getCard(this._cardId);
          if (container && card) {
            setTimeout(() => this._showExamInput(container, card, idx, contentEl), 50);
          }
        }
      }
    }

    this._updateExamProgress();
    this._updateNavButtons();
    this._scrollToBlank(idx);
  },

  _updateExamProgress() {
    const progressEl = document.getElementById('exam-progress');
    const blankProgressEl = document.getElementById('exam-blank-progress');
    const sortedBlanks = this._getSortedBlanks();
    const answered = this._getAnsweredCount();
    if (progressEl) {
      progressEl.textContent = `${I18n.t('examAnswered')} ${answered}/${sortedBlanks.length}`;
    }
    if (blankProgressEl && sortedBlanks.length > 0) {
      blankProgressEl.textContent = this._currentBlankIndex >= 0
        ? `${this._currentBlankIndex + 1} / ${sortedBlanks.length}`
        : `${I18n.t('totalBlanksInfo')} ${sortedBlanks.length} ${I18n.t('unitBlanks')}`;
    }
  },

  _updateNavButtons() {
    const sortedBlanks = this._getSortedBlanks();
    const prevBtn = document.getElementById('btn-exam-prev');
    const nextBtn = document.getElementById('btn-exam-next');
    if (prevBtn) prevBtn.disabled = this._currentBlankIndex <= 0;
    if (nextBtn) nextBtn.disabled = this._currentBlankIndex >= sortedBlanks.length - 1;
  },

  _scrollToBlank(index) {
    const el = document.querySelector(`.blank-wrapper[data-blank-idx="${index}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('blink-highlight');
      setTimeout(() => el.classList.remove('blink-highlight'), 600);
    }
  },

  // ---- Timer ----

  _startTimer() {
    this._timerInterval = setInterval(() => this._tick(), 1000);
  },

  _tick() {
    if (this._submitted) return;
    this._remainingSeconds--;
    this._updateTimerDisplay();

    // Warning when 5 minutes left
    if (this._remainingSeconds === 300) {
      Utils.showToast('⚠ 考试剩余5分钟！', 'error');
    }
    // Warning when 1 minute left
    if (this._remainingSeconds === 60) {
      Utils.showToast('⏰ 考试剩余1分钟！请尽快作答！', 'error');
    }

    // Time's up — auto submit
    if (this._remainingSeconds <= 0) {
      this._timeUp();
    }
  },

  _updateTimerDisplay() {
    const timerEl = document.getElementById('exam-timer');
    if (timerEl) {
      timerEl.textContent = this._formatTime(this._remainingSeconds);
      // Turn red when less than 5 minutes
      if (this._remainingSeconds <= 300) {
        timerEl.style.color = '#FA5151';
        timerEl.style.animation = 'exam-timer-pulse 1s infinite';
      }
    }
  },

  _formatTime(totalSeconds) {
    const m = Math.floor(Math.max(0, totalSeconds) / 60);
    const s = Math.max(0, totalSeconds) % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  },

  _timeUp() {
    if (this._submitted) return;
    this._submitted = true;
    this._stopTimer();
    Utils.showToast('⏰ 时间到！考试已自动提交', 'error');
    setTimeout(() => this._showResults(), 500);
  },

  _stopTimer() {
    if (this._timerInterval) {
      clearInterval(this._timerInterval);
      this._timerInterval = null;
    }
  },

  // ---- Manual Submit ----

  _manualSubmit() {
    if (this._submitted) return;
    this._submitted = true;
    this._stopTimer();
    this._showResults();
  },

  // ---- Score Calculation ----

  _calculateScore() {
    const sortedBlanks = this._getSortedBlanks();
    const totalBlanks = sortedBlanks.length;
    let correctCount = 0;
    let wrongCount = 0;
    const details = [];

    for (let i = 0; i < sortedBlanks.length; i++) {
      const blank = sortedBlanks[i];
      const answerText = (Store.getCard(this._cardId)?.content || '').substring(blank.start, blank.end);
      const ans = this._answers[i];
      if (ans) {
        if (ans.isCorrect) {
          correctCount++;
        } else {
          wrongCount++;
        }
        details.push({
          blankIndex: i,
          userAnswer: ans.userAnswer,
          correctAnswer: ans.correctAnswer,
          isCorrect: ans.isCorrect
        });
      } else {
        // Unanswered — treat as wrong
        wrongCount++;
        details.push({
          blankIndex: i,
          userAnswer: '',
          correctAnswer: answerText,
          isCorrect: false
        });
      }
    }

    const score = totalBlanks > 0 ? Math.round((correctCount / totalBlanks) * 100) : 0;

    return { totalBlanks, correctCount, wrongCount, score, details };
  },

  // ---- Results Display ----

  _showResults() {
    const result = this._calculateScore();
    const timeTaken = Math.round((Date.now() - this._startTime) / 1000);
    const timeTakenStr = this._formatTime(timeTaken);
    const timeLimitStr = this._formatTime(this._timeLimit * 60);
    const card = Store.getCard(this._cardId);
    const cardTitle = card ? (card.title || I18n.t('noTitle')) : '';

    let gradeEmoji, gradeText;
    if (result.score >= 90) { gradeEmoji = '🏆'; gradeText = '优秀'; }
    else if (result.score >= 75) { gradeEmoji = '👍'; gradeText = '良好'; }
    else if (result.score >= 60) { gradeEmoji = '📚'; gradeText = '及格'; }
    else { gradeEmoji = '💪'; gradeText = '需努力'; }

    let detailsHtml = '';
    if (result.details.length > 0) {
      detailsHtml = `
        <div style="max-height:240px;overflow-y:auto;margin-top:12px;">
          <table style="width:100%;font-size:12px;border-collapse:collapse;">
            <thead>
              <tr style="border-bottom:2px solid var(--border);">
                <th style="padding:6px;text-align:left;">#</th>
                <th style="padding:6px;text-align:left;">${I18n.t('examYourAnswer')}</th>
                <th style="padding:6px;text-align:left;">${I18n.t('examCorrectAnswer')}</th>
                <th style="padding:6px;text-align:center;">${I18n.t('examResult')}</th>
              </tr>
            </thead>
            <tbody>
              ${result.details.map((d, i) => `
                <tr style="border-bottom:1px solid var(--border-light);${d.isCorrect ? '' : 'background:rgba(250,81,81,0.05);'}">
                  <td style="padding:6px;color:var(--text-hint);">${i + 1}</td>
                  <td style="padding:6px;${d.isCorrect ? 'color:#07C160;' : 'color:#FA5151;text-decoration:line-through;'}">${Utils.escapeHtml(d.userAnswer) || '(未作答)'}</td>
                  <td style="padding:6px;color:var(--text-primary);">${Utils.escapeHtml(d.correctAnswer)}</td>
                  <td style="padding:6px;text-align:center;">${d.isCorrect ? '✅' : '❌'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // Save exam result
    this._saveExamResult(result, timeTaken);

    // V7: Reward system — exam XP + achievements
    if (Utils.isDynamicMode()) {
      Store.updateStreak();
      Store.addXP(100).then(xpResult => {
        if (xpResult && xpResult.xp) {
          Utils.showXPGain(100);
          if (xpResult.leveledUp) {
            const info = Store.getLevelInfo(xpResult.newLevel);
            Utils.showLevelUp(xpResult.newLevel, info.name);
          }
        }
      });
      // Check for sniper (100% correct)
      if (result.correctCount === result.totalBlanks && result.totalBlanks > 0 && !Store.hasAchievement('sniper')) {
        Utils.awardAchievement('sniper');
      }
      // Check speed learner (<30 seconds)
      if (timeTaken < 30 && result.totalBlanks > 0 && !Store.hasAchievement('speed_learner')) {
        Utils.awardAchievement('speed_learner');
      }
      setTimeout(() => Utils.checkAchievements(), 500);
    }

    // Clean up exam state BEFORE showing modal (unblocks nav, restores window)
    this._cleanup();

    const overlay = Utils.showModal(`📝 ${I18n.t('examResultTitle')}`, `
      <div style="text-align:center;padding:8px;">
        <div style="font-size:48px;margin-bottom:8px;">${gradeEmoji}</div>
        <div style="font-size:36px;font-weight:700;color:var(--primary);margin-bottom:4px;">${result.score}<span style="font-size:18px;">分</span></div>
        <div style="font-size:16px;font-weight:600;color:var(--text-primary);margin-bottom:12px;">${gradeText}</div>

        <div class="exam-result-stats" style="display:flex;justify-content:center;gap:24px;margin-bottom:16px;font-size:13px;color:var(--text-secondary);">
          <div>✅ ${I18n.t('correctUnit')} <b style="color:#07C160;">${result.correctCount}</b></div>
          <div>❌ ${I18n.t('wrongUnit')} <b style="color:#FA5151;">${result.wrongCount}</b></div>
          <div>📝 ${I18n.t('examTotal')} <b>${result.totalBlanks}</b></div>
        </div>

        <div style="font-size:13px;color:var(--text-hint);margin-bottom:8px;">
          ⏱ ${I18n.t('examTimeUsed')} ${timeTakenStr} / ${timeLimitStr}
        </div>
        ${this._violations > 0 ? `<div style="font-size:12px;color:#FA5151;margin-bottom:8px;">⚠ ${I18n.t('examViolations')} ${this._violations}/${this._maxViolations}</div>` : ''}

        <div style="font-size:11px;color:var(--text-hint);margin-bottom:12px;">${I18n.t('examCard')}: ${Utils.escapeHtml(cardTitle)}</div>

        ${detailsHtml}
      </div>
    `, () => { App.navigateTo('library'); }, I18n.t('examBackToLibrary'));

    // V7 fix: ensure navigation to library even when dismissing via X/cancel/overlay
    const goLibrary = () => {
      setTimeout(() => App.navigateTo('library'), 100);
    };
    overlay.querySelector('.modal-close')?.addEventListener('click', goLibrary);
    overlay.querySelector('.cancel-btn')?.addEventListener('click', goLibrary);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) goLibrary();
    });
  },

  _saveExamResult(result, timeTaken) {
    const card = Store.getCard(this._cardId);
    try {
      const examResult = {
        cardId: this._cardId,
        cardTitle: card ? (card.title || I18n.t('noTitle')) : '',
        date: new Date().toISOString(),
        timeLimit: this._timeLimit,
        timeTaken,
        score: result.score,
        totalBlanks: result.totalBlanks,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        violations: this._violations,
        details: result.details
      };
      Store.saveExamResult(examResult);
    } catch (e) { /* silent */ }
  },

  // ---- Anti-Cheat ----

  _setupAntiCheat() {
    // Page Visibility API
    this._visibilityHandler = () => {
      if (this._submitted) return;
      if (document.hidden) {
        this._handleViolation();
      }
    };
    document.addEventListener('visibilitychange', this._visibilityHandler);

    // Window blur (user switches to another app)
    this._blurHandler = () => {
      if (this._submitted) return;
      // Small delay to avoid false positives from system dialogs
      setTimeout(() => {
        if (!document.hasFocus() && !this._submitted) {
          this._handleViolation();
        }
      }, 500);
    };
    window.addEventListener('blur', this._blurHandler);
  },

  _handleViolation() {
    this._violations++;
    this._updateViolationDisplay();

    if (this._violations >= this._maxViolations) {
      // 3rd violation — auto submit
      Utils.showToast('⚠ 已违规3次，考试自动提交！', 'error');
      this._submitted = true;
      this._stopTimer();
      setTimeout(() => this._showResults(), 500);
    } else {
      // Show warning
      Utils.showModal('⚠ 考试警告', `
        <div style="text-align:center;padding:12px;">
          <div style="font-size:36px;margin-bottom:8px;">⚠️</div>
          <p style="font-size:15px;color:#FA5151;font-weight:600;margin-bottom:8px;">
            ${I18n.t('examViolationWarning', { current: this._violations, max: this._maxViolations })}
          </p>
          <p style="font-size:13px;color:var(--text-secondary);">
            ${I18n.t('examViolationHint')}
          </p>
        </div>
      `, () => {}, I18n.t('examGotIt'));
    }
  },

  _updateViolationDisplay() {
    const el = document.getElementById('exam-violations');
    if (el) {
      el.textContent = `${I18n.t('examViolations')} ${this._violations}/${this._maxViolations}`;
      if (this._violations >= 2) {
        el.style.color = '#FA5151';
        el.style.fontWeight = '700';
      }
    }
    // Flash status bar red on violation
    const bar = document.getElementById('exam-status-bar');
    if (bar) {
      bar.style.background = 'rgba(250,81,81,0.15)';
      setTimeout(() => { if (bar) bar.style.background = ''; }, 500);
    }
  },

  // ---- Block Navigation During Exam ----

  _blockNavigation() {
    // Prevent sidebar clicks
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(el => {
      el.setAttribute('data-exam-disabled', 'true');
      el.style.pointerEvents = 'none';
      el.style.opacity = '0.5';
    });

    // Prevent window close
    this._beforeUnloadHandler = (e) => {
      if (!this._submitted) {
        e.preventDefault();
        e.returnValue = I18n.t('examCloseWarning');
        return I18n.t('examCloseWarning');
      }
    };
    window.addEventListener('beforeunload', this._beforeUnloadHandler);
  },

  _unblockNavigation() {
    document.querySelectorAll('.sidebar-nav .nav-item[data-exam-disabled]').forEach(el => {
      el.removeAttribute('data-exam-disabled');
      el.style.pointerEvents = '';
      el.style.opacity = '';
    });
    if (this._beforeUnloadHandler) {
      window.removeEventListener('beforeunload', this._beforeUnloadHandler);
      this._beforeUnloadHandler = null;
    }
  },

  // ---- Fullscreen ----

  _enterFullscreen() {
    // V7 fix: Use real fullscreen API (not maximize toggle)
    window.electronAPI.enterFullscreen().catch(() => {
      // Fallback: if fullscreen API fails, try maximize
      window.electronAPI.maximizeWindow().catch(() => {});
    });
    // Hide sidebar
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.style.display = 'none';
    }
    document.body.classList.add('exam-fullscreen');
    // Hide title bar
    const titlebar = document.getElementById('custom-titlebar');
    if (titlebar) {
      titlebar.style.display = 'none';
    }
  },

  _exitFullscreen() {
    // V7 fix: Exit real fullscreen
    window.electronAPI.exitFullscreen().catch(() => {});
    // Restore sidebar
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.style.display = '';
    }
    document.body.classList.remove('exam-fullscreen');
    // Restore title bar
    const titlebar = document.getElementById('custom-titlebar');
    if (titlebar) {
      titlebar.style.display = '';
    }
  },

  // ---- Cleanup ----

  _cleanup() {
    this._stopTimer();
    this._unblockNavigation();
    this._exitFullscreen();

    if (this._visibilityHandler) {
      document.removeEventListener('visibilitychange', this._visibilityHandler);
      this._visibilityHandler = null;
    }
    if (this._blurHandler) {
      window.removeEventListener('blur', this._blurHandler);
      this._blurHandler = null;
    }
    if (this._examKeyHandler) {
      document.removeEventListener('keydown', this._examKeyHandler);
      this._examKeyHandler = null;
    }

    this._submitted = true;
    this._cardId = null;
    this._answers = {};
    this._sessionRevealed = new Set();
  },

  // Check if exam is currently active (called from app.js)
  isActive() {
    return !!this._cardId && !this._submitted;
  }
};

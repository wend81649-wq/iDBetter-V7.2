/**
 * 全屏背诵模式
 */
const FullscreenStudy = {
  _cardId: null,
  _title: '',
  _content: '',
  _blanks: [],
  _settings: null,
  _username: '',
  _showAll: false,
  _sessionRevealed: new Set(),
  _currentIdx: -1,

  async init() {
    window.electronAPI.onStudyCardData((data) => {
      this._cardId = data.cardId;
      this._title = data.title;
      this._content = data.content;
      this._blanks = data.blanks || [];
      this._settings = data.settings || {};
      this._username = data.username || '';
      this._showAll = false;
      this._sessionRevealed = new Set();
      this._currentIdx = this._blanks.length > 0 ? 0 : -1;

      document.getElementById('title-text').textContent = this._title || '背诵模式';

      // V7.2: Show AI quiz button if advanced mode is on
      const aiQuizBtn = document.getElementById('btn-ai-quiz');
      if (aiQuizBtn && typeof Utils !== 'undefined' && Utils.isAdvancedMode && Utils.isAdvancedMode()) {
        aiQuizBtn.style.display = '';
      }

      this.render();
      this.bindEvents();
    });
  },

  render() {
    const container = document.getElementById('study-text');
    const blanks = this._blanks;
    const content = this._content;
    const s = this._settings;

    // Sort blanks by start
    const sorted = [...blanks].sort((a, b) => a.start - b.start);

    let html = '';
    let lastEnd = 0;
    for (const blank of sorted) {
      const origIdx = blanks.indexOf(blank);
      if (blank.start > lastEnd) {
        html += this.escape(content.substring(lastEnd, blank.start));
      }
      const isRevealed = this._showAll || this._sessionRevealed.has(origIdx);
      const answer = content.substring(blank.start, blank.end);
      if (isRevealed) {
        html += `<span class="blank-revealed" data-idx="${origIdx}">${this.escape(answer)}</span>`;
      } else {
        const cls = origIdx === this._currentIdx ? 'blank-placeholder current' : 'blank-placeholder';
        html += `<span class="${cls}" data-idx="${origIdx}">______</span>`;
      }
      lastEnd = blank.end;
    }
    if (lastEnd < content.length) {
      html += this.escape(content.substring(lastEnd));
    }

    container.style.fontSize = (s.studyFontSize || 16) + 'px';
    container.style.color = '#e0e0e0'; // keep contrast on dark bg
    container.style.fontFamily = (s.studyFontFamily || '微软雅黑') + ",'Microsoft YaHei',sans-serif";
    container.style.lineHeight = (s.studyLineHeight || 1.8);
    container.innerHTML = html || '<span style="color:#666;">（空内容）</span>';

    // Progress
    document.getElementById('progress-text').textContent =
      blanks.length > 0 ? `${this._currentIdx + 1} / ${blanks.length}` : '-/-';

    // Update toggle button text
    const toggleBtn = document.getElementById('btn-toggle-all');
    if (toggleBtn) toggleBtn.textContent = this._showAll ? '📄 隐藏答案' : '📄 全部显示';
  },

  escape(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  normalizeAnswer(text) {
    return text.replace(/^[\s　]+|[\s　]+$/g, '').replace(/\s+/g, '').replace(/[，。！？、；：""''（）《》【】\.,!\?;:'"()\[\]{}<>]/g, '').toLowerCase();
  },

  bindEvents() {
    // Exit buttons
    document.getElementById('btn-exit')?.addEventListener('click', () => window.electronAPI.closeStudy());
    document.getElementById('btn-exit2')?.addEventListener('click', () => window.electronAPI.closeStudy());

    // Navigation
    document.getElementById('btn-prev')?.addEventListener('click', () => this.navigate(-1));
    document.getElementById('btn-next')?.addEventListener('click', () => this.navigate(1));
    document.getElementById('btn-reveal')?.addEventListener('click', () => this.revealCurrent());
    document.getElementById('btn-toggle-all')?.addEventListener('click', () => {
      this._showAll = !this._showAll;
      this._sessionRevealed = new Set();
      this.render();
    });

    // Click on blank -> answer modal
    document.getElementById('study-text')?.addEventListener('click', (e) => {
      const ph = e.target.closest('.blank-placeholder');
      if (!ph) return;
      const idx = parseInt(ph.dataset.idx);
      if (isNaN(idx)) return;
      this.showAnswerModal(idx);
    });

    // Long press -> reveal
    let lpTimer = null;
    document.getElementById('study-text')?.addEventListener('mousedown', (e) => {
      const ph = e.target.closest('.blank-placeholder');
      if (!ph) return;
      const idx = parseInt(ph.dataset.idx);
      if (isNaN(idx)) return;
      lpTimer = setTimeout(() => {
        this._sessionRevealed.add(idx);
        this._currentIdx = idx;
        this.render();
      }, 500);
    });
    document.addEventListener('mouseup', () => clearTimeout(lpTimer));

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        window.electronAPI.closeStudy();
      } else if (e.key === 'ArrowLeft') {
        this.navigate(-1);
      } else if (e.key === 'ArrowRight') {
        this.navigate(1);
      } else if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        this.revealCurrent();
      }
    });

    // V7.2: AI Quiz button
    document.getElementById('btn-ai-quiz')?.addEventListener('click', () => {
      this._showAIQuiz();
    });

    // Answer modal
    document.getElementById('answer-cancel')?.addEventListener('click', () => {
      document.getElementById('answer-modal').style.display = 'none';
    });
    document.getElementById('answer-submit')?.addEventListener('click', () => this.submitAnswer());
    document.getElementById('answer-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.submitAnswer();
    });
  },

  navigate(dir) {
    if (this._blanks.length === 0) return;
    const newIdx = this._currentIdx + dir;
    if (newIdx < 0 || newIdx >= this._blanks.length) return;
    this._currentIdx = newIdx;
    this._sessionRevealed.add(newIdx);
    this._showAll = false;
    this.render();
    this.scrollToBlank(newIdx);
  },

  revealCurrent() {
    if (this._blanks.length === 0) return;
    if (this._currentIdx < 0) this._currentIdx = 0;
    this._sessionRevealed.add(this._currentIdx);
    this.render();
    this.scrollToBlank(this._currentIdx);
  },

  scrollToBlank(idx) {
    setTimeout(() => {
      const el = document.querySelector(`[data-idx="${idx}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('blink');
        setTimeout(() => el.classList.remove('blink'), 600);
      }
    }, 150);
  },

  _answeringIdx: -1,

  showAnswerModal(idx) {
    this._answeringIdx = idx;
    const blank = this._blanks[idx];
    if (!blank) return;
    // Show context
    const ctx = this._content.substring(Math.max(0, blank.start - 10), blank.start) +
      '______' +
      this._content.substring(blank.end, Math.min(this._content.length, blank.end + 10));
    document.getElementById('answer-context').textContent = '...' + ctx + '...';
    document.getElementById('answer-input').value = '';
    document.getElementById('answer-modal').style.display = 'flex';
    setTimeout(() => document.getElementById('answer-input').focus(), 100);
  },

  async submitAnswer() {
    const idx = this._answeringIdx;
    const blank = this._blanks[idx];
    if (!blank) return;

    const input = document.getElementById('answer-input');
    const userAnswer = input.value.trim();
    if (!userAnswer) return;

    const expected = this._content.substring(blank.start, blank.end);
    const isCorrect = this.normalizeAnswer(userAnswer) === this.normalizeAnswer(expected);

    // Submit to main process
    await window.electronAPI.submitAnswer({
      cardId: this._cardId,
      blankIndex: idx,
      isCorrect,
      username: this._username
    });

    document.getElementById('answer-modal').style.display = 'none';

    // Show flash result
    this._sessionRevealed.add(idx);
    this._currentIdx = idx;
    this.render();
    this.scrollToBlank(idx);
  },

  // ========== V7.2: AI Smart Quiz ==========
  _quizData: null,
  _quizIndex: 0,
  _quizAnswers: null,

  async _showAIQuiz() {
    if (typeof Utils === 'undefined' || !Utils.isAdvancedMode || !Utils.isAdvancedMode()) {
      Utils.showToast('请先在设置中开启高级模式', 'error');
      return;
    }
    if (!Utils.isAIConfigured || !Utils.isAIConfigured()) {
      Utils.showToast('请先在设置中配置 AI API Key', 'error');
      return;
    }
    if (!this._content) return;

    var self = this;
    Utils.showToast('⏳ AI 正在生成题目...', '');
    var loadingSteps = ['🔍 正在分析文本内容...', '📝 正在生成填空题...', '🔤 正在生成选择题...', '✏️ 正在生成默写题...'];
    var currentStep = 0;
    var overlay = Utils.showModal('🎯 AI 智能出题',
      '<div style="text-align:center;padding:30px;">' +
        '<div style="font-size:40px;margin-bottom:12px;animation:pulse 1.5s ease-in-out infinite;">⏳</div>' +
        '<p id="fs-ai-quiz-step" style="font-size:14px;color:var(--text-secondary);">' + loadingSteps[0] + '</p>' +
        '<p style="font-size:12px;color:var(--text-hint);margin-top:8px;">这可能需要 5-15 秒</p>' +
        '<style>@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}</style>' +
      '</div>',
      function() {}, '取消');
    var stepTimer = setInterval(function() {
      currentStep = (currentStep + 1) % loadingSteps.length;
      var stepEl = document.getElementById('fs-ai-quiz-step');
      if (stepEl) stepEl.textContent = loadingSteps[currentStep];
    }, 2000);

    try {
      var questions = await Utils.aiGenerateQuiz(self._content, self._title, 5);
      clearInterval(stepTimer);
      self._quizData = questions;
      self._quizIndex = 0;
      self._quizAnswers = new Array(questions.length).fill(null);
      self._renderQuizQuestion(overlay);
    } catch(err) {
      clearInterval(stepTimer);
      var body = overlay.querySelector('.modal-body');
      if (body) {
        body.innerHTML = '<div style="text-align:center;padding:20px;color:#FA5151;">❌ ' + Utils.escapeHtml(err.message || '生成失败，请重试') + '</div>';
      }
      var footer = overlay.querySelector('.modal-footer');
      if (footer) {
        footer.innerHTML = '<button class="btn btn-primary confirm-btn">关闭</button>';
      }
    }
  },

  _renderQuizQuestion: function(overlay) {
    if (!overlay) return;
    var q = this._quizData[this._quizIndex];
    if (!q) return;
    var total = this._quizData.length;
    var idx = this._quizIndex;
    var self = this;

    var body = overlay.querySelector('.modal-body');
    if (!body) return;

    body.innerHTML =
      '<div style="margin-bottom:8px;font-size:12px;color:#888;">第 ' + (idx + 1) + ' / ' + total + ' 题</div>' +
      '<div style="font-size:15px;font-weight:600;margin-bottom:16px;line-height:1.6;color:#e0e0e0;">' + Utils.escapeHtml(q.question) + '</div>' +
      '<div id="quiz-options">' +
        (q.options || []).map(function(opt, oi) {
          var letter = String.fromCharCode(65 + oi);
          return '<div class="quiz-option" data-letter="' + letter + '" style="padding:10px 14px;background:#0f172a;border:2px solid #333;border-radius:8px;cursor:pointer;font-size:14px;color:#ccc;margin-bottom:8px;transition:all 0.15s;">' +
            '<b>' + letter + '.</b> ' + Utils.escapeHtml(opt.replace(/^[A-D][.、]\s*/, '')) +
          '</div>';
        }).join('') +
      '</div>' +
      '<div id="quiz-feedback" style="margin-top:12px;display:none;"></div>';

    var footer = overlay.querySelector('.modal-footer');
    if (footer) {
      footer.innerHTML =
        '<button class="btn btn-secondary quiz-prev-btn" ' + (idx === 0 ? 'disabled' : '') + '>◀ 上一题</button>' +
        '<button class="btn btn-primary quiz-submit-btn" disabled>提交答案</button>';
    }

    // Option clicks
    var optionsContainer = body.querySelector('#quiz-options');
    if (optionsContainer) {
      optionsContainer.addEventListener('click', function(e) {
        var optionEl = e.target.closest('.quiz-option');
        if (!optionEl) return;
        optionsContainer.querySelectorAll('.quiz-option').forEach(function(el) {
          el.style.borderColor = '#333'; el.style.background = '#0f172a';
        });
        optionEl.style.borderColor = '#4ade80';
        optionEl.style.background = 'rgba(74,222,128,0.15)';
        self._quizAnswers[idx] = optionEl.dataset.letter;
        var submitBtn = footer ? footer.querySelector('.quiz-submit-btn') : null;
        if (submitBtn) submitBtn.disabled = false;
      });
    }

    // Submit button
    var submitBtn = footer ? footer.querySelector('.quiz-submit-btn') : null;
    if (submitBtn) {
      submitBtn.addEventListener('click', function() {
        self._handleQuizSubmit(overlay, q, idx);
      });
    }

    // Prev button
    var prevBtn = footer ? footer.querySelector('.quiz-prev-btn') : null;
    if (prevBtn) {
      prevBtn.addEventListener('click', function() {
        if (self._quizIndex > 0) {
          self._quizIndex--;
          self._renderQuizQuestion(overlay);
        }
      });
    }
  },

  _handleQuizSubmit: function(overlay, q, idx) {
    var userAnswer = this._quizAnswers[idx];
    if (!userAnswer) return;
    var isCorrect = userAnswer === q.answer;
    var self = this;

    var feedbackEl = overlay.querySelector('#quiz-feedback');
    if (feedbackEl) {
      feedbackEl.style.display = '';
      if (isCorrect) {
        feedbackEl.innerHTML = '<div style="padding:10px 14px;background:rgba(7,193,96,0.15);border:1px solid #07C160;border-radius:8px;color:#4ade80;font-size:13px;">✅ 正确！' + (q.explanation ? '<br><span style="font-size:12px;color:#a0a0b0;">💡 ' + Utils.escapeHtml(q.explanation) + '</span>' : '') + '</div>';
      } else {
        feedbackEl.innerHTML = '<div style="padding:10px 14px;background:rgba(250,81,81,0.15);border:1px solid #FA5151;border-radius:8px;color:#FA5151;font-size:13px;">❌ 错误！正确答案是 <b>' + Utils.escapeHtml(q.answer) + '</b>' + (q.explanation ? '<br><span style="font-size:12px;color:#a0a0b0;">💡 ' + Utils.escapeHtml(q.explanation) + '</span>' : '') + '</div>';
      }
    }

    // Highlight correct/wrong
    var optionsContainer = overlay.querySelector('#quiz-options');
    if (optionsContainer) {
      optionsContainer.querySelectorAll('.quiz-option').forEach(function(el) {
        el.style.pointerEvents = 'none';
        if (el.dataset.letter === q.answer) {
          el.style.borderColor = '#07C160';
          el.style.background = 'rgba(7,193,96,0.2)';
        } else if (el.dataset.letter === userAnswer && !isCorrect) {
          el.style.borderColor = '#FA5151';
          el.style.background = 'rgba(250,81,81,0.15)';
        }
      });
    }

    var isLast = idx >= this._quizData.length - 1;
    var footer = overlay.querySelector('.modal-footer');
    if (footer) {
      footer.innerHTML =
        '<button class="btn btn-secondary quiz-prev-btn" ' + (idx === 0 ? 'disabled' : '') + '>◀ 上一题</button>' +
        '<button class="btn btn-secondary quiz-next-btn" ' + (isLast ? 'disabled' : '') + '>下一题 ▶</button>' +
        '<button class="btn btn-primary confirm-btn">' + (isLast ? '查看结果' : '跳过并查看结果') + '</button>';

      footer.querySelector('.quiz-next-btn')?.addEventListener('click', function() {
        if (self._quizIndex < self._quizData.length - 1) {
          self._quizIndex++;
          self._renderQuizQuestion(overlay);
        }
      });
      footer.querySelector('.quiz-prev-btn')?.addEventListener('click', function() {
        if (self._quizIndex > 0) {
          self._quizIndex--;
          self._renderQuizQuestion(overlay);
        }
      });
      footer.querySelector('.confirm-btn')?.addEventListener('click', function() {
        self._showQuizResults(overlay);
      });
    }
  },

  _showQuizResults: function(overlay) {
    if (!overlay) return;
    var self = this;
    var total = this._quizData.length;
    var correctCount = 0;
    for (var i = 0; i < total; i++) {
      if (this._quizAnswers[i] === this._quizData[i].answer) correctCount++;
    }
    var pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    var emoji = pct >= 80 ? '🎉' : pct >= 60 ? '👍' : '📚';
    var grade = pct >= 80 ? '优秀' : pct >= 60 ? '良好' : '继续加油';

    var body = overlay.querySelector('.modal-body');
    if (body) {
      body.innerHTML =
        '<div style="text-align:center;padding:16px;">' +
          '<div style="font-size:56px;margin-bottom:12px;">' + emoji + '</div>' +
          '<div style="font-size:22px;font-weight:700;color:#4ade80;margin-bottom:4px;">' + pct + '%</div>' +
          '<div style="font-size:16px;color:#e0e0e0;margin-bottom:4px;">' + grade + '</div>' +
          '<div style="font-size:13px;color:#a0a0b0;margin-bottom:20px;">共 ' + total + ' 题，答对 <b>' + correctCount + '</b> 题</div>' +
          '<div style="text-align:left;max-height:40vh;overflow-y:auto;">' +
            this._quizData.map(function(q, i) {
              var userAns = self._quizAnswers[i];
              var isCorrect = userAns === q.answer;
              return '<div style="padding:8px 12px;margin-bottom:6px;background:#0f172a;border-radius:8px;border-left:4px solid ' + (isCorrect ? '#07C160' : '#FA5151') + ';font-size:13px;">' +
                '<div style="font-weight:500;color:#e0e0e0;">' + (i + 1) + '. ' + Utils.escapeHtml(q.question) + '</div>' +
                '<div style="color:#a0a0b0;font-size:12px;margin-top:2px;">' +
                  '你的答案: <b style="color:' + (isCorrect ? '#4ade80' : '#FA5151') + ';">' + (userAns || '未答') + '</b> ' +
                  (isCorrect ? '✅' : '→ 正确答案: <b style="color:#4ade80;">' + Utils.escapeHtml(q.answer) + '</b>') +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>';
    }

    var footer = overlay.querySelector('.modal-footer');
    if (footer) {
      footer.innerHTML =
        '<button class="btn btn-secondary quiz-retry-btn">🔄 重新出题</button>' +
        '<button class="btn btn-primary confirm-btn">关闭</button>';
      footer.querySelector('.confirm-btn').addEventListener('click', function() { overlay.remove(); });
      footer.querySelector('.quiz-retry-btn')?.addEventListener('click', function() {
        overlay.remove();
        self._showAIQuiz();
      });
    }

    var closeBtn = overlay.querySelector('.modal-close');
    if (closeBtn) { closeBtn.onclick = function() { overlay.remove(); }; }
  }
};

document.addEventListener('DOMContentLoaded', () => FullscreenStudy.init());

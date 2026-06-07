/**
 * 工具函数
 */
const Utils = {
  generateId() {
    return 'card-' + Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 9);
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return I18n.t('today') + ' ' + d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    if (days === 1) return I18n.t('yesterday');
    if (days < 7) return days + I18n.t('daysAgo');

    return d.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  },

  formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit'
    });
  },

  truncateText(text, maxLen) {
    if (!text) return '';
    if (text.length <= maxLen) return text;
    return text.substring(0, maxLen) + '...';
  },

  autoTitle(text, maxLen = 20) {
    if (!text) return I18n.t('noTitle');
    const cleaned = text.replace(/\s+/g, ' ').trim();
    return this.truncateText(cleaned, maxLen);
  },

  normalizeAnswer(text) {
    return text
      .replace(/^[\s　]+|[\s　]+$/g, '')
      .replace(/\s+/g, '')
      .replace(/[，。！？、；：""''（）《》【】\.,!\?;:'"()\[\]{}<>]/g, '')
      .toLowerCase();
  },

  // V7.2: Common Chinese character confusion dictionary
  _confusionDict: {
    '在': '再', '再': '在',
    '的': '得', '得': '的',
    '地': '的',
    '做': '作', '作': '做',
    '哪': '那', '那': '哪',
    '他': '她', '她': '他',
    '它': '他',
    '象': '像', '像': '象',
    '长': '常', '常': '长',
    '须': '需', '需': '须',
    '厉': '励', '励': '厉',
    '了': '啦', '啦': '了',
    '吗': '嘛', '嘛': '吗',
    '吧': '罢', '罢': '吧',
    '记': '纪', '纪': '记',
    '道': '到', '到': '道',
    '坐': '座', '座': '坐',
    '已': '以', '以': '已',
    '既': '即', '即': '既',
    '分': '份', '份': '分',
    '查': '察', '察': '查',
    '带': '戴', '戴': '带',
    '决': '绝', '绝': '决',
    '克': '刻', '刻': '克',
    '连': '联', '联': '连',
  },

  // V7.2: Check if two Chinese characters are common confusions
  _checkConfusion(a, b) {
    return this._confusionDict[a] === b || this._confusionDict[b] === a;
  },

  // V7.2: Compare with detailed feedback
  compareAnswerWithFeedback(input, expected) {
    const normInput = this.normalizeAnswer(input);
    const normExpected = this.normalizeAnswer(expected);

    // Exact match
    if (normInput === normExpected) {
      return { isCorrect: true, feedback: 'correct' };
    }

    // If lengths differ significantly, it's a mismatch
    if (Math.abs(normInput.length - normExpected.length) > 1) {
      return { isCorrect: false, feedback: 'mismatch' };
    }

    // Check character by character for confusion pairs
    const maxLen = Math.max(normInput.length, normExpected.length);
    let confusionFound = null;

    for (let i = 0; i < maxLen; i++) {
      const ic = normInput[i] || '';
      const ec = normExpected[i] || '';
      if (ic === ec) continue;

      // Check if it's a known confusion pair
      if (this._checkConfusion(ic, ec)) {
        confusionFound = { inputChar: ic, expectedChar: ec };
      } else {
        // Not a confusion pair — real mismatch
        return { isCorrect: false, feedback: 'mismatch' };
      }
    }

    // All differences are confusion pairs
    if (confusionFound) {
      return {
        isCorrect: false,
        fuzzyCorrect: true,
        feedback: 'confusion',
        inputChar: confusionFound.inputChar,
        expectedChar: confusionFound.expectedChar,
        hint: `注意区分「${confusionFound.expectedChar}」和「${confusionFound.inputChar}」`
      };
    }

    return { isCorrect: false, feedback: 'mismatch' };
  },

  compareAnswer(input, expected) {
    const a = this.normalizeAnswer(input);
    const b = this.normalizeAnswer(expected);
    return a === b;
  },

  parseTags(input) {
    if (!input || !input.trim()) return [];
    return input
      .split(/[,，\s]+/)
      .map(t => t.trim())
      .filter(t => t.length > 0);
  },

  getAllTags(cards) {
    const tagSet = new Set();
    for (const card of cards) {
      if (card.tags) {
        card.tags.forEach(t => tagSet.add(t));
      }
    }
    return Array.from(tagSet).sort();
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  showToast(message, type = '') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  },

  showReminderToast(message, count) {
    // Play alert sound using Web Audio API
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.value = 0.3;
      oscillator.start();
      setTimeout(() => { oscillator.frequency.value = 1000; }, 150);
      setTimeout(() => { oscillator.stop(); audioCtx.close(); }, 400);
    } catch (e) { /* silent if audio not available */ }

    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast reminder-toast';
    toast.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <span style="flex:1;">🔔 ${Utils.escapeHtml(message)}</span>
        <button class="btn btn-primary btn-sm" id="reminder-go-study" style="white-space:nowrap;">${I18n.t('goStudy')}</button>
      </div>
    `;
    container.appendChild(toast);
    // Auto-dismiss after 10 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s';
      setTimeout(() => toast.remove(), 300);
    }, 10000);
    // Click handler for "去学习" button
    toast.querySelector('#reminder-go-study')?.addEventListener('click', () => {
      toast.remove();
      App.navigateTo('home');
    });
  },

  showModal(title, contentHtml, onConfirm, confirmText) {
    const container = document.getElementById('modal-container');

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3>${title}</h3>
          <button class="modal-close">&times;</button>
        </div>
        <div class="modal-body">${contentHtml}</div>
        <div class="modal-footer">
          <button class="btn btn-secondary cancel-btn">${I18n.t('cancel')}</button>
          <button class="btn btn-primary confirm-btn">${confirmText || I18n.t('confirm')}</button>
        </div>
      </div>
    `;
    container.appendChild(overlay);

    const close = () => overlay.remove();

    overlay.querySelector('.modal-close').addEventListener('click', close);
    overlay.querySelector('.cancel-btn').addEventListener('click', close);
    overlay.querySelector('.confirm-btn').addEventListener('click', async () => {
      if (onConfirm) {
        try {
          const result = onConfirm(overlay);
          if (result instanceof Promise) {
            const resolved = await result;
            if (resolved !== false) close();
          } else if (result !== false) {
            close();
          }
        } catch (err) {
          console.error('[showModal] onConfirm error:', err);
          // Don't close on error — let the callback handle error UI itself
        }
      } else {
        close();
      }
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    return overlay;
  },

  showContextMenu(items, x, y) {
    this.hideContextMenu();
    const container = document.getElementById('context-menu-container');
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';

    items.forEach((item, idx) => {
      if (item === '-') {
        const divider = document.createElement('div');
        divider.className = 'context-menu-divider';
        menu.appendChild(divider);
        return;
      }
      const menuItem = document.createElement('div');
      menuItem.className = 'context-menu-item' + (item.danger ? ' danger' : '');
      menuItem.innerHTML = `<span>${item.label}</span>`;
      menuItem.addEventListener('click', () => {
        if (item.onClick) item.onClick();
        this.hideContextMenu();
      });
      menu.appendChild(menuItem);
    });

    container.appendChild(menu);

    // Adjust position if off-screen
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      menu.style.left = (x - rect.width) + 'px';
    }
    if (rect.bottom > window.innerHeight) {
      menu.style.top = (y - rect.height) + 'px';
    }
  },

  hideContextMenu() {
    const container = document.getElementById('context-menu-container');
    container.innerHTML = '';
  },

  formatStudyTime(totalSeconds) {
    if (!totalSeconds || totalSeconds <= 0) return I18n.t('fmt0Minutes');
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.round((totalSeconds % 3600) / 60);
    if (hours > 0 && minutes > 0) return I18n.t('fmtHoursMinutes', {h: hours, m: minutes});
    if (hours > 0) return I18n.t('fmtHoursOnly', {h: hours});
    return I18n.t('fmtMinutesOnly', {m: Math.max(1, minutes)});
  },

  // Get unique array
  unique(arr) {
    return [...new Set(arr)];
  }
};

// Global click to hide context menu
document.addEventListener('click', () => {
  Utils.hideContextMenu();
});

// ---- Dynamic Mode Helpers ----
Utils.isDynamicMode = () => document.body.classList.contains('dynamic-mode');

// ---- Advanced Mode Helpers (V7.2) ----
Utils.isAdvancedMode = () => localStorage.getItem('advancedMode') === '1';
Utils.setAdvancedMode = (enabled) => {
  localStorage.setItem('advancedMode', enabled ? '1' : '0');
  if (enabled) {
    document.body.classList.add('advanced-mode');
  } else {
    document.body.classList.remove('advanced-mode');
  }
};

Utils.getDailyGreeting = () => {
  const h = new Date().getHours();
  if (h < 6) return '🌙 夜深了，注意休息哦';
  if (h < 9) return '🌅 早安！新的一天，从学习开始';
  if (h < 12) return '☀️ 上午好！今天也要加油鸭！';
  if (h < 14) return '🌤 下午好！别忘了复习哦~';
  if (h < 18) return '🌻 下午好！坚持就是胜利';
  if (h < 22) return '🌆 晚上好！静心学习时间到';
  return '🌙 夜深了，注意休息哦';
};

Utils.getEncourageMsg = (type) => {
  const corrects = ['✓ 漂亮！', '✓ 记牢啦！', '✓ 太棒了！', '✓ 完美！', '✓ 答对啦！', '✓ 厉害！'];
  const wrongs = ['再试一次，会记住的～', '差一点点，加油！', '没关系，再来！'];
  const startStudys = ['今天也要加油鸭！', '学习使我快乐 📚', '每天进步一点点 ✨', '冲鸭！💪', '专注时刻到 🎯'];
  if (type === 'correct') return corrects[Math.floor(Math.random() * corrects.length)];
  if (type === 'wrong') return wrongs[Math.floor(Math.random() * wrongs.length)];
  if (type === 'startStudy') return startStudys[Math.floor(Math.random() * startStudys.length)];
  return '';
};

Utils.showConfetti = (count = 6) => {
  const emojis = ['🎉', '✨', '🌟', '💫', '🎊', '⭐', '🏆', '🎯', '💪', '🔥', '🎈', '🎀'];
  const n = Math.min(count, 30);
  for (let i = 0; i < n; i++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'confetti-particle';
      el.textContent = emojis[i % emojis.length];
      el.style.left = (5 + Math.random() * 90) + '%';
      el.style.bottom = '20px';
      el.style.fontSize = (16 + Math.random() * 20) + 'px';
      el.style.animationDuration = (1 + Math.random() * 1.5) + 's';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1800);
    }, i * 60);
  }
};

Utils.getSubmitEncouragement = (pct) => {
  if (pct >= 100) return '🎉 完美！全部挖空已攻破 🎉';
  if (pct >= 80) return '👍 很棒！再复习一下薄弱点就完美啦';
  return '🌱 进步空间很大，明天再战！';
};

// ---- Sound Effects (Web Audio API) ----
Utils._audioCtx = null;
Utils._getAudioCtx = () => {
  if (!Utils._audioCtx) { try { Utils._audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} }
  return Utils._audioCtx;
};

// Apple-style "Note" sound: crisp two-tone rising chime (F5→A5)
Utils.playCorrectSound = () => {
  if (!Utils.isDynamicMode() || localStorage.getItem('dynamicSound') === '0') return;
  try {
    const ctx = Utils._getAudioCtx(); if (!ctx) return;
    const now = ctx.currentTime;
    [698.46, 880.00].forEach((freq, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.07);
      g.gain.setValueAtTime(0, now + i * 0.07);
      g.gain.linearRampToValueAtTime(0.22, now + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.25);
      o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.25);
    });
  } catch(e){}
};

// Apple-style "Basso" sound: low gentle thud
Utils.playWrongSound = () => {
  if (!Utils.isDynamicMode() || localStorage.getItem('dynamicSound') === '0') return;
  try {
    const ctx = Utils._getAudioCtx(); if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(200, now);
    o.frequency.linearRampToValueAtTime(140, now + 0.15);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    o.start(now); o.stop(now + 0.2);
  } catch(e){}
};

// Apple-style "Glass" sound: bright ascending 4-note chime
Utils.playCompleteSound = () => {
  if (!Utils.isDynamicMode() || localStorage.getItem('dynamicSound') === '0') return;
  try {
    const ctx = Utils._getAudioCtx(); if (!ctx) return;
    const now = ctx.currentTime;
    // C5 E5 G5 C6 — clear bell-like chord
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.1);
      g.gain.setValueAtTime(0, now + i * 0.1);
      g.gain.linearRampToValueAtTime(0.18, now + i * 0.1 + 0.015);
      g.gain.setValueAtTime(0.18, now + i * 0.1 + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.45);
      o.start(now + i * 0.1); o.stop(now + i * 0.1 + 0.45);
    });
  } catch(e){}
};

// ---- Dynamic Mode Confetti & Streak (V7 Enhanced) ----
Utils._correctStreak = 0;
Utils._totalBlanks = 0;
Utils._milestoneTriggered = {};   // track which percentage milestones have fired
Utils._streakTriggered = {};      // track which streak milestones have fired

Utils.setTotalBlanks = (n) => {
  Utils._totalBlanks = n || 0;
};

Utils.onCorrectAnswer = (answeredCount) => {
  if (!Utils.isDynamicMode()) return;
  Utils._correctStreak++;
  Utils.playCorrectSound();
  const total = Utils._totalBlanks || 0;
  const pct = total > 0 ? Math.round(((answeredCount || Utils._correctStreak) / total) * 100) : 0;

  // ---- Fixed streak milestones ----
  const streakMilestones = [
    { n: 3, level: 'streak3', msg: '连续正确3题！再接再厉 💪', confetti: 0 },
    { n: 5, level: 'streak5', msg: '连胜5题！太厉害了 🔥', confetti: 6 },
    { n: 8, level: 'streak8', msg: '势不可挡！连对8题 🏆', confetti: 10 },
  ];
  for (const m of streakMilestones) {
    if (Utils._correctStreak === m.n && !Utils._streakTriggered[m.level]) {
      Utils._streakTriggered[m.level] = true;
      Utils._triggerCelebration(m.level, m.msg, m.confetti);
      break;
    }
  }

  // ---- Percentage milestones (trigger once per threshold) ----
  const pctMilestones = [
    { threshold: 30, level: 'pct30', msg: '已完成三分之一！继续加油 💪', confetti: 3 },
    { threshold: 50, level: 'pct50', msg: '进度过半！坚持就是胜利 🎯', confetti: 6 },
    { threshold: 80, level: 'pct80', msg: '即将完成！冲刺最后一段 🚀', confetti: 10 },
    { threshold: 100, level: 'pct100', msg: '', confetti: 0 }, // handled specially
  ];
  for (const m of pctMilestones) {
    if (pct >= m.threshold && !Utils._milestoneTriggered[m.level] && total > 0) {
      Utils._milestoneTriggered[m.level] = true;
      if (m.threshold === 100) {
        Utils._triggerGrandPrize();
      } else {
        Utils._triggerCelebration(m.level, m.msg, m.confetti);
      }
      break;
    }
  }
};

Utils.onWrongAnswer = () => {
  if (!Utils.isDynamicMode()) return;
  Utils._correctStreak = 0;
  Utils._streakTriggered = {};  // reset streak milestones on wrong
  Utils.playWrongSound();
};

Utils._triggerCelebration = (level, msg, confettiCount) => {
  if (confettiCount > 0) {
    Utils.showConfetti(confettiCount);
  }
  if (msg) {
    setTimeout(() => Utils.showToast(msg, ''), 250);
  }
};

Utils._triggerGrandPrize = () => {
  // Full-screen celebration for 100% completion
  Utils.playCompleteSound();
  Utils.showConfetti(20);
  setTimeout(() => {
    Utils.showModal('🏆 恭喜全部攻克！', `
      <div style="text-align:center;padding:20px;">
        <div style="font-size:48px;margin-bottom:16px;">🏆🎉🌟</div>
        <p style="font-size:18px;font-weight:700;color:var(--primary);margin-bottom:8px;">你是最棒的！</p>
        <p style="font-size:14px;color:var(--text-secondary);">全部挖空已攻破，完美通关！</p>
        <p style="font-size:12px;color:var(--text-hint);margin-top:12px;">坚持学习，每天进步一点点 ✨</p>
      </div>
    `, () => {}, '🎉 太棒了！');
  }, 500);
};

Utils.resetStreak = () => {
  Utils._correctStreak = 0;
  Utils._milestoneTriggered = {};
  Utils._streakTriggered = {};
};

// Auto-activate audio context on first user interaction (to comply with autoplay policy)
let _audioActivated = false;
document.addEventListener('click', () => {
  if (!_audioActivated) { Utils._getAudioCtx(); _audioActivated = true; }
}, { once: true });

// ========== V7: 奖励系统 — 成就定义 ==========
Utils.ACHIEVEMENTS = {
  first_study:      { icon: '🎉', name: '初次学习', desc: '完成第一次答题' },
  first_card_done:  { icon: '✅', name: '首次通关', desc: '完成第一张卡片所有挖空' },
  perfect_card:     { icon: '💯', name: '完美通关', desc: '一张卡片100%正确率' },
  cards_10:         { icon: '📦', name: '小有积累', desc: '创建10张卡片' },
  cards_50:         { icon: '📚', name: '知识宝库', desc: '创建50张卡片' },
  cards_100:        { icon: '🏛️', name: '百卡大师', desc: '创建100张卡片' },
  streak_7:         { icon: '🔥', name: '七日连击', desc: '连续学习7天' },
  streak_30:        { icon: '💎', name: '月度全勤', desc: '连续学习30天' },
  streak_100:       { icon: '👑', name: '百日王者', desc: '连续学习100天' },
  night_owl:        { icon: '🌙', name: '夜猫子', desc: '晚上22:00后学习' },
  early_bird:       { icon: '🌅', name: '早起鸟', desc: '早上7:00前学习' },
  exam_10:          { icon: '⏱️', name: '考试达人', desc: '完成10次考试' },
  sniper:           { icon: '🎯', name: '神枪手', desc: '单次学习正确率100%' },
  speed_learner:    { icon: '⚡', name: '闪电学习', desc: '30秒内完成一张卡片' },
  xp_1000:          { icon: '⭐', name: '经验勇士', desc: '累计获得1000 XP' },
  xp_5000:          { icon: '🌟', name: '经验达人', desc: '累计获得5000 XP' },
  xp_20000:         { icon: '💫', name: '经验大师', desc: '累计获得20000 XP' }
};

// Check and award achievements
Utils.checkAchievements = async function() {
  if (!Utils.isDynamicMode()) return;
  const reward = Store.getRewardData();
  const cards = Store.getCards();

  // first_study: any answers recorded
  const totalAnswers = cards.reduce((s, c) => s + (c.blanks || []).reduce((ss, b) => ss + b.correctCount + b.wrongCount, 0), 0);
  if (totalAnswers >= 1 && !Store.hasAchievement('first_study')) {
    await Utils.awardAchievement('first_study');
  }

  // first_card_done: at least one card with all blanks correct
  const hasCompleteCard = cards.some(c => c.blanks && c.blanks.length > 0 && c.blanks.every(b => b.correctCount > 0));
  if (hasCompleteCard && !Store.hasAchievement('first_card_done')) {
    await Utils.awardAchievement('first_card_done');
  }

  // perfect_card: a card with 0 wrong answers and all blanks correct
  const hasPerfectCard = cards.some(c => c.blanks && c.blanks.length > 0 && c.blanks.every(b => b.correctCount > 0) && c.blanks.every(b => b.wrongCount === 0));
  if (hasPerfectCard && !Store.hasAchievement('perfect_card')) {
    await Utils.awardAchievement('perfect_card');
  }

  // cards_10/50/100
  if (cards.length >= 10 && !Store.hasAchievement('cards_10')) await Utils.awardAchievement('cards_10');
  if (cards.length >= 50 && !Store.hasAchievement('cards_50')) await Utils.awardAchievement('cards_50');
  if (cards.length >= 100 && !Store.hasAchievement('cards_100')) await Utils.awardAchievement('cards_100');

  // streak_7/30/100
  const streak = Store.getStreak();
  if (streak.current >= 7 && !Store.hasAchievement('streak_7')) await Utils.awardAchievement('streak_7');
  if (streak.current >= 30 && !Store.hasAchievement('streak_30')) await Utils.awardAchievement('streak_30');
  if (streak.current >= 100 && !Store.hasAchievement('streak_100')) await Utils.awardAchievement('streak_100');

  // night_owl / early_bird
  const hour = new Date().getHours();
  if (hour >= 22 && !Store.hasAchievement('night_owl')) await Utils.awardAchievement('night_owl');
  if (hour < 7 && !Store.hasAchievement('early_bird')) await Utils.awardAchievement('early_bird');

  // exam_10
  const examResults = Store.getExamResults();
  if (examResults.length >= 10 && !Store.hasAchievement('exam_10')) await Utils.awardAchievement('exam_10');

  // xp achievements
  const xp = Store.getXP();
  if (xp.total >= 1000 && !Store.hasAchievement('xp_1000')) await Utils.awardAchievement('xp_1000');
  if (xp.total >= 5000 && !Store.hasAchievement('xp_5000')) await Utils.awardAchievement('xp_5000');
  if (xp.total >= 20000 && !Store.hasAchievement('xp_20000')) await Utils.awardAchievement('xp_20000');
};

Utils.awardAchievement = async function(achievementId) {
  const unlocked = await Store.unlockAchievement(achievementId);
  if (!unlocked) return;
  const def = Utils.ACHIEVEMENTS[achievementId];
  if (!def) return;
  // Show achievement toast
  Utils.showAchievementToast(def.icon, def.name, def.desc);
  // Small confetti burst
  Utils.showConfetti(5);
  Utils.playCompleteSound();
};

// Show achievement popup toast (bottom-center, auto-hide)
Utils.showAchievementToast = function(icon, name, desc) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast achievement-toast';
  toast.style.cssText = 'background:linear-gradient(135deg,#1a1a2e,#16213e);color:#e0e0e0;border:1px solid #FFD700;box-shadow:0 4px 20px rgba(255,215,0,0.3);padding:12px 20px;display:flex;align-items:center;gap:10px;border-radius:12px;animation:slideUp 0.3s ease;min-width:280px;';
  toast.innerHTML = `
    <span style="font-size:32px;">${icon}</span>
    <div>
      <div style="font-size:14px;font-weight:600;">🏅 成就解锁！</div>
      <div style="font-size:15px;color:#FFD700;font-weight:700;">${name}</div>
      <div style="font-size:11px;color:#a0a0b0;">${desc}</div>
    </div>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
};

// Get streak fire emoji
Utils.getStreakEmoji = function(streak) {
  if (streak >= 100) return '👑🔥';
  if (streak >= 30) return '💎🔥';
  if (streak >= 7) return '🔥🔥🔥';
  if (streak >= 3) return '🔥🔥';
  if (streak >= 1) return '🔥';
  return '❄️';
};

// XP gain notification (floating +XP text)
Utils.showXPGain = function(amount) {
  if (!Utils.isDynamicMode()) return;
  const el = document.createElement('div');
  el.className = 'xp-gain-float';
  el.textContent = `+${amount} XP`;
  el.style.cssText = 'position:fixed;top:35%;left:50%;transform:translateX(-50%);color:#FFD700;font-size:24px;font-weight:700;pointer-events:none;z-index:9999;text-shadow:0 2px 8px rgba(0,0,0,0.5);animation:xpFloat 1.5s ease-out forwards;';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
};

// Level up celebration
Utils.showLevelUp = function(level, name) {
  if (!Utils.isDynamicMode()) return;
  Utils.showConfetti(12);
  Utils.playCompleteSound();
  setTimeout(() => {
    Utils.showModal('🎉 升级了！', `
      <div style="text-align:center;padding:20px;">
        <div style="font-size:60px;margin-bottom:12px;">⬆️</div>
        <p style="font-size:20px;font-weight:700;color:#FFD700;">Level ${level}</p>
        <p style="font-size:16px;color:var(--text-primary);margin-top:8px;">${name}</p>
        <p style="font-size:12px;color:var(--text-hint);margin-top:12px;">继续加油，向下一级进发！</p>
      </div>
    `, () => {}, '🚀 继续学习');
  }, 400);
};

// ==================== V7.2: FSRS Algorithm ====================
// Free Spaced Repetition Scheduler — replaces static intervals
// Reference: https://github.com/open-spaced-repetition/fsrs4anki

Utils.FSRS_W = [0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61];
Utils.FSRS_REQUESTED_RETENTION = 0.9;

// Initialize a blank with FSRS state
Utils.fsrsInitBlank = function() {
  return {
    state: 0,        // 0=New, 1=Learning, 2=Review, 3=Relearning
    difficulty: 0,
    stability: 0,
    reps: 0,
    lapses: 0,
    lastReviewDate: null,
    dueDate: null    // null = due immediately
  };
};

// Core: schedule next review based on rating (1=Again, 2=Hard, 3=Good, 4=Easy)
Utils.fsrsSchedule = function(blank, rating) {
  const w = Utils.FSRS_W;
  if (!blank.fsrs) blank.fsrs = Utils.fsrsInitBlank();
  const fsrs = blank.fsrs;
  const today = new Date().toISOString().split('T')[0];

  fsrs.lastReviewDate = today;
  fsrs.reps = (fsrs.reps || 0) + 1;

  let D = fsrs.difficulty || Utils._fsrsInitDifficulty(rating);
  if (fsrs.reps > 1) D = Utils._fsrsNextD(D, rating);
  fsrs.difficulty = D;

  let S = fsrs.stability || Utils._fsrsInitStability(rating);
  if (fsrs.reps > 1) S = Utils._fsrsNextS(S, D, rating);
  fsrs.stability = S;

  if (rating === 1) {
    fsrs.state = 3;
    fsrs.lapses = (fsrs.lapses || 0) + 1;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    fsrs.dueDate = tomorrow.toISOString().split('T')[0];
  } else {
    fsrs.state = fsrs.reps >= 2 ? 2 : 1;
    const interval = Utils._fsrsInterval(S);
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + Math.max(1, Math.round(interval)));
    fsrs.dueDate = dueDate.toISOString().split('T')[0];
  }
  return fsrs;
};

// Get next review interval in days
Utils._fsrsInterval = function(S) {
  const r = Utils.FSRS_REQUESTED_RETENTION;
  const n = Utils.FSRS_W[13];
  const decay = Utils.FSRS_W[12];
  if (S <= 0) return 1;
  const interval = S * (Math.pow(r, -1 / n) - 1) / decay;
  return Math.max(1, Math.min(365, Math.round(interval)));
};

Utils._fsrsInitDifficulty = function(rating) {
  const w = Utils.FSRS_W;
  let D = w[4] - w[5] * (rating - 3);
  return Math.max(1, Math.min(10, D));
};

Utils._fsrsInitStability = function(rating) {
  const w = Utils.FSRS_W;
  let S = w[rating - 1];
  return Math.max(0.01, Math.min(36500, S));
};

Utils._fsrsNextD = function(D, rating) {
  const w = Utils.FSRS_W;
  D = D - w[6] * (rating - 3);
  D = w[7] * w[4] + (1 - w[7]) * D;
  return Math.max(1, Math.min(10, D));
};

Utils._fsrsNextS = function(S, D, rating) {
  const w = Utils.FSRS_W;
  if (rating === 1) {
    return Math.max(0.01, w[8] * Math.pow(D, -w[9]) * Math.pow(S, w[10]));
  }
  const hardFactor = rating === 2 ? w[15] : 1;
  const easyFactor = rating === 4 ? w[16] : 1;
  const growth = 1 + w[11] * Math.pow(11 - D, w[14]) * Math.pow(S, -w[12]) * (Math.exp(w[13]) - 1);
  S = S * growth * hardFactor * easyFactor;
  return Math.max(0.01, Math.min(36500, S));
};

// Compute forgetting curve data for chart (retrievability over time)
Utils.fsrsGetForgettingCurve = function(stability, days) {
  if (!stability || stability <= 0) stability = 1;
  const points = [];
  const w = Utils.FSRS_W;
  for (let t = 0; t <= (days || 30); t++) {
    const R = Math.pow(1 + w[14] * t / stability, -w[15]);
    points.push({ day: t, retrievability: Math.round(R * 100) });
  }
  return points;
};

// Compute average stability across all card blanks
Utils.fsrsGetAverageStability = function(cards) {
  let total = 0, count = 0;
  for (const card of cards) {
    if (!card.blanks) continue;
    for (const blank of card.blanks) {
      if (blank.fsrs && blank.fsrs.stability > 0) {
        total += blank.fsrs.stability;
        count++;
      }
    }
  }
  return count > 0 ? total / count : 0;
};

// Get FSRS stats summary
Utils.fsrsGetStats = function(cards) {
  let newCount = 0, learningCount = 0, reviewCount = 0, relearningCount = 0;
  let avgDifficulty = 0, avgStability = 0;
  let difficultyCount = 0, stabilityCount = 0;

  for (const card of cards) {
    if (!card.blanks) continue;
    for (const blank of card.blanks) {
      const fsrs = blank.fsrs;
      if (!fsrs) { newCount++; continue; }
      switch (fsrs.state) {
        case 0: newCount++; break;
        case 1: learningCount++; break;
        case 2: reviewCount++; break;
        case 3: relearningCount++; break;
      }
      if (fsrs.difficulty > 0) { avgDifficulty += fsrs.difficulty; difficultyCount++; }
      if (fsrs.stability > 0) { avgStability += fsrs.stability; stabilityCount++; }
    }
  }

  return {
    new: newCount, learning: learningCount, review: reviewCount, relearning: relearningCount,
    avgDifficulty: difficultyCount > 0 ? (avgDifficulty / difficultyCount) : 0,
    avgStability: stabilityCount > 0 ? (avgStability / stabilityCount) : 0
  };
};

// V7.2: Get FSRS stats for a single card
Utils.fsrsGetCardStats = function(card) {
  var totalBlanks = 0, avgStability = 0, avgDifficulty = 0;
  var stabilityCount = 0, difficultyCount = 0;
  if (!card || !card.blanks) return {totalBlanks:0,avgStability:0,avgDifficulty:0};
  totalBlanks = card.blanks.length;
  for (var i = 0; i < card.blanks.length; i++) {
    var fsrs = card.blanks[i].fsrs;
    if (fsrs) {
      if (fsrs.stability > 0) { avgStability += fsrs.stability; stabilityCount++; }
      if (fsrs.difficulty > 0) { avgDifficulty += fsrs.difficulty; difficultyCount++; }
    }
  }
  return {
    totalBlanks: totalBlanks,
    avgStability: stabilityCount > 0 ? (avgStability / stabilityCount) : 0,
    avgDifficulty: difficultyCount > 0 ? (avgDifficulty / difficultyCount) : 0
  };
};

// ==================== V7.2: Markdown Renderer ====================
// Basic Markdown-to-HTML converter for card content rendering
Utils.renderMarkdown = function(text) {
  if (!text) return '';
  // Escape HTML first (except what we generate)
  var html = Utils.escapeHtml(text);

  // Code blocks (```...```) — must process before inline
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, function(m, lang, code) {
    return '<pre style="background:var(--bg-hover);padding:12px;border-radius:6px;overflow-x:auto;font-size:13px;line-height:1.5;"><code>' + code.trim() + '</code></pre>';
  });

  // Inline code (`...`)
  html = html.replace(/`([^`]+)`/g, '<code style="background:var(--bg-hover);padding:1px 6px;border-radius:3px;font-family:Consolas,monospace;font-size:0.9em;">$1</code>');

  // Bold (**...** or __...__)
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // Italic (*...* or _..._)
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>');

  // Headings (line-start)
  html = html.replace(/^### (.+)$/gm, '<h4 style="font-size:15px;font-weight:600;margin:12px 0 6px;">$1</h4>');
  html = html.replace(/^## (.+)$/gm, '<h3 style="font-size:17px;font-weight:600;margin:16px 0 8px;">$1</h3>');
  html = html.replace(/^# (.+)$/gm, '<h2 style="font-size:20px;font-weight:700;margin:20px 0 10px;border-bottom:2px solid var(--border-light);padding-bottom:4px;">$1</h2>');

  // Unordered list items
  html = html.replace(/^[\-\*] (.+)$/gm, '<li style="margin-left:20px;">$1</li>');

  // Ordered list items
  html = html.replace(/^\d+\. (.+)$/gm, '<li style="margin-left:20px;">$1</li>');

  // Horizontal rule
  html = html.replace(/^[-*_]{3,}$/gm, '<hr style="border:none;border-top:1px solid var(--border-light);margin:16px 0;">');

  // Blockquote
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote style="border-left:3px solid var(--primary);padding:4px 12px;margin:8px 0;color:var(--text-secondary);background:var(--bg-hover);border-radius:0 4px 4px 0;">$1</blockquote>');

  // Paragraphs: double newline -> <br><br> (but don't add inside pre/code)
  // Split by double newlines and wrap in <p> tags (skip if already has block elements)
  var paragraphs = html.split(/\n\n+/);
  if (paragraphs.length > 1) {
    html = paragraphs.map(function(p) {
      p = p.trim();
      if (!p) return '';
      // Don't wrap if it already contains block elements
      if (/<(h[2-4]|pre|li|hr|blockquote)/.test(p)) return p;
      // Single newlines within a paragraph become <br>
      p = p.replace(/\n/g, '<br>');
      return '<p style="margin-bottom:8px;line-height:1.7;">' + p + '</p>';
    }).join('\n');
  } else {
    // Single paragraph: convert single newlines to <br>
    if (!/<(h[2-4]|pre|li|hr|blockquote|p)/.test(html)) {
      html = html.replace(/\n/g, '<br>');
    }
  }

  return html;
};

// ==================== V7.2: AI Service ====================
// Direct renderer-process fetch to OpenAI-compatible API
// API Key stored in localStorage, never touches main process

// Get AI configuration from localStorage
Utils.getAIConfig = function() {
  try {
    const config = JSON.parse(localStorage.getItem('aiConfig') || '{}');
    return {
      apiKey: config.apiKey || '',
      endpoint: config.endpoint || 'https://api.openai.com/v1/chat/completions',
      model: config.model || 'gpt-4o-mini'
    };
  } catch(e) {
    return { apiKey: '', endpoint: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' };
  }
};

// Save AI configuration to localStorage
Utils.saveAIConfig = function(config) {
  localStorage.setItem('aiConfig', JSON.stringify({
    apiKey: config.apiKey || '',
    endpoint: config.endpoint || 'https://api.openai.com/v1/chat/completions',
    model: config.model || 'gpt-4o-mini'
  }));
};

// Check if AI is configured (API key set and advanced mode on)
Utils.isAIConfigured = function() {
  if (!Utils.isAdvancedMode()) return false;
  const config = Utils.getAIConfig();
  return !!(config.apiKey && config.endpoint);
};

// Test AI connection — returns {success, message, model?}
Utils.aiTestConnection = async function() {
  const config = Utils.getAIConfig();
  if (!config.apiKey) return { success: false, message: '请先设置 API Key' };
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + config.apiKey
      },
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 5
      }),
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return { success: false, message: errData.error?.message || ('HTTP ' + response.status + ' ' + response.statusText) };
    }
    const data = await response.json();
    return { success: true, message: '连接成功', model: data.model || config.model };
  } catch(e) {
    return { success: false, message: e.name === 'AbortError' ? '连接超时，请检查网络或端点地址' : (e.message || '连接失败') };
  }
};

// V7.2: Track cumulative API token usage
Utils._tokenUsage = (function() {
  try {
    return JSON.parse(localStorage.getItem('aiTokenUsage') || '{"prompt":0,"completion":0,"total":0}');
  } catch(e) { return {prompt:0,completion:0,total:0}; }
})();

Utils.getTokenUsage = function() { return Utils._tokenUsage; };

Utils.resetTokenUsage = function() {
  Utils._tokenUsage = {prompt:0,completion:0,total:0};
  localStorage.setItem('aiTokenUsage', JSON.stringify(Utils._tokenUsage));
};

Utils._addTokenUsage = function(usage) {
  if (!usage) return;
  Utils._tokenUsage.prompt += usage.prompt_tokens || 0;
  Utils._tokenUsage.completion += usage.completion_tokens || 0;
  Utils._tokenUsage.total += usage.total_tokens || 0;
  try { localStorage.setItem('aiTokenUsage', JSON.stringify(Utils._tokenUsage)); } catch(e) {}
};

// Core: send chat completion request
Utils.aiChat = async function(messages, options) {
  options = options || {};
  const config = Utils.getAIConfig();
  if (!config.apiKey) throw new Error('请先在设置中配置 AI API Key');

  const controller = new AbortController();
  const timeoutMs = options.timeout || 30000;
  const timeout = setTimeout(function() { controller.abort(); }, timeoutMs);

  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + config.apiKey
      },
      body: JSON.stringify({
        model: config.model,
        messages: messages,
        temperature: options.temperature !== undefined ? options.temperature : 0.7,
        max_tokens: options.maxTokens || 2000
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      var errData = null;
      try { errData = await response.json(); } catch(ignore) {}
      throw new Error((errData && errData.error && errData.error.message) ? errData.error.message : ('API 请求失败 (HTTP ' + response.status + ')'));
    }

    var data = await response.json();
    // V7.2: Track token usage from response
    if (data.usage) {
      Utils._addTokenUsage(data.usage);
    }
    return data.choices[0].message.content;
  } finally {
    clearTimeout(timeout);
  }
};

// ===== AI Features =====

// ⑩ AI 解释填空术语
Utils.aiExplainTerm = async function(term, context) {
  var systemMsg = '你是 iDBetter 学习助手。用户在学习一段文本，需要你解释其中的关键词/短语。请用简洁的中文解释，不超过120字。如果该词有多种含义，优先解释在上下文中最相关的意思。直接给出解释，不要寒暄。';
  var userMsg = context
    ? '请解释词语"' + term + '"。它出现在以下上下文中：\n\n"' + context + '"\n\n请结合上下文给出准确解释。'
    : '请解释词语"' + term + '"的含义。';

  return await Utils.aiChat([
    { role: 'system', content: systemMsg },
    { role: 'user', content: userMsg }
  ], { temperature: 0.5, maxTokens: 300 });
};

// ⑪ AI 生成例句
Utils.aiGenerateExamples = async function(term, context) {
  var systemMsg = '你是 iDBetter 学习助手。请为指定词语生成2-3个实用的例句，帮助学习者理解该词的用法。每个例句一行，用"• "开头。直接给出例句，不要其他说明。';
  var userMsg = context
    ? '请为"' + term + '"生成例句。它出现在上下文中："' + context + '"'
    : '请为"' + term + '"生成例句。';

  return await Utils.aiChat([
    { role: 'system', content: systemMsg },
    { role: 'user', content: userMsg }
  ], { temperature: 0.8, maxTokens: 500 });
};

// ⑫ AI 智能出题 — 多题型 + 并行 + 缓存
Utils.aiGenerateQuiz = async function(cardContent, title, count, typeRatio) {
  count = count || 5;
  typeRatio = typeRatio || { fill: 3, choice: 3, dictation: 2, total: 8 };
  var totalQ = typeRatio.total || count;
  var fillCount = Math.round(totalQ * (typeRatio.fill || 3) / Math.max(1, (typeRatio.fill||3)+(typeRatio.choice||3)+(typeRatio.dictation||2)));
  var choiceCount = Math.round(totalQ * (typeRatio.choice || 3) / Math.max(1, (typeRatio.fill||3)+(typeRatio.choice||3)+(typeRatio.dictation||2)));
  var dictCount = totalQ - fillCount - choiceCount;
  if (dictCount < 0) { choiceCount += dictCount; dictCount = 0; }

  // Build prompts for parallel generation — 每次直接调用AI，不使用缓存
  var tasks = [];
  if (fillCount > 0) {
    tasks.push({ type: 'fill', count: fillCount, prompt: buildPrompt('fill', fillCount, cardContent, title) });
  }
  if (choiceCount > 0) {
    tasks.push({ type: 'choice', count: choiceCount, prompt: buildPrompt('choice', choiceCount, cardContent, title) });
  }
  if (dictCount > 0) {
    tasks.push({ type: 'dictation', count: dictCount, prompt: buildPrompt('dictation', dictCount, cardContent, title) });
  }

  // V7.2: Fast mode — shorter max_tokens for faster response
  var fastMode = (function(){try{return JSON.parse(localStorage.getItem('aiQuizSettings')||'{}').fastMode;}catch(e){return false;}})();
  var tokPerQ = fastMode ? 250 : 600;

  // Parallel API calls — each sub-type runs concurrently
  var results = await Promise.all(tasks.map(function(t) {
    return Utils.aiChat([
      { role: 'system', content: t.prompt.system },
      { role: 'user', content: t.prompt.user }
    ], { temperature: 0.8, maxTokens: Math.min(t.count * tokPerQ, 2000) }).then(function(r) {
      try { var m = r.match(/\[[\s\S]*\]/); if (m) { var p = JSON.parse(m[0]); return p.map(function(q) { q.type = t.type; return q; }); } } catch(e) {}
      return [];
    }).catch(function() { return []; });
  }));

  var questions = [];
  results.forEach(function(r) { questions = questions.concat(r); });
  if (questions.length === 0) throw new Error('AI 返回格式异常，请重试');

  return questions.slice(0, totalQ);

  function buildPrompt(type, count, content, title) {
    var sys = '', usr = '';
    if (type === 'fill') {
      sys = '你是智能出题助手。根据文本生成填空题。每题包含：原文句子(用___标记挖空位置)、答案、解析。返回JSON：[{"type":"fill","sentence":"含___的句子","answer":"答案","hint":"提示","explanation":"解析"}]';
      usr = '根据文本生成'+count+'道填空题。标题：'+(title||'无')+'\n内容：\n'+content.substring(0,3000);
    } else if (type === 'choice') {
      sys = '你是智能出题助手。生成选择题(4选项)。返回JSON：[{"type":"choice","question":"题干","options":["A.","B.","C.","D."],"answer":"A","explanation":"解析"}]';
      usr = '根据文本生成'+count+'道选择题。标题：'+(title||'无')+'\n内容：\n'+content.substring(0,3000);
    } else if (type === 'dictation') {
      sys = '你是智能出题助手。生成默写题，给出提示让用户默写原文关键句。返回JSON：[{"type":"dictation","hint":"提示语","answer":"完整默写答案","context":"上下文提示","explanation":"解析"}]';
      usr = '根据文本生成'+count+'道默写题。标题：'+(title||'无')+'\n内容：\n'+content.substring(0,3000);
    }
    return { system: sys, user: usr };
  }
};

// ⑫+ 错题聚焦出题 — 一半以上题目针对错题内容，其余来自文本其他部分
Utils.aiGenerateQuizFocused = async function(cardContent, title, count, typeRatio, wrongContents) {
  count = count || 8;
  typeRatio = typeRatio || { fill: 3, choice: 3, dictation: 2, total: 8 };
  var totalQ = typeRatio.total || count;
  var fillCount = Math.round(totalQ * (typeRatio.fill || 3) / Math.max(1, (typeRatio.fill||3)+(typeRatio.choice||3)+(typeRatio.dictation||2)));
  var choiceCount = Math.round(totalQ * (typeRatio.choice || 3) / Math.max(1, (typeRatio.fill||3)+(typeRatio.choice||3)+(typeRatio.dictation||2)));
  var dictCount = totalQ - fillCount - choiceCount;
  if (dictCount < 0) { choiceCount += dictCount; dictCount = 0; }

  // More than half questions target wrong content
  var focusCount = Math.ceil(totalQ * 0.6); // at least 60% focused on wrong content
  var otherCount = totalQ - focusCount;

  var wrongContentSummary = (wrongContents || []).join('\n---\n');

  // Build prompts
  var tasks = [];
  if (fillCount > 0) {
    tasks.push({ type: 'fill', count: fillCount, prompt: buildFocusedPrompt('fill', fillCount, cardContent, title, wrongContentSummary, focusCount, totalQ) });
  }
  if (choiceCount > 0) {
    tasks.push({ type: 'choice', count: choiceCount, prompt: buildFocusedPrompt('choice', choiceCount, cardContent, title, wrongContentSummary, focusCount, totalQ) });
  }
  if (dictCount > 0) {
    tasks.push({ type: 'dictation', count: dictCount, prompt: buildFocusedPrompt('dictation', dictCount, cardContent, title, wrongContentSummary, focusCount, totalQ) });
  }

  var fastMode = (function(){try{return JSON.parse(localStorage.getItem('aiQuizSettings')||'{}').fastMode;}catch(e){return false;}})();
  var tokPerQ = fastMode ? 250 : 600;

  var results = await Promise.all(tasks.map(function(t) {
    return Utils.aiChat([
      { role: 'system', content: t.prompt.system },
      { role: 'user', content: t.prompt.user }
    ], { temperature: 0.8, maxTokens: Math.min(t.count * tokPerQ, 2000) }).then(function(r) {
      try { var m = r.match(/\[[\s\S]*\]/); if (m) { var p = JSON.parse(m[0]); return p.map(function(q) { q.type = t.type; return q; }); } } catch(e) {}
      return [];
    }).catch(function() { return []; });
  }));

  var questions = [];
  results.forEach(function(r) { questions = questions.concat(r); });
  if (questions.length === 0) throw new Error('AI 返回格式异常，请重试');

  return questions.slice(0, totalQ);

  function buildFocusedPrompt(type, c, content, title, wrongSummary, focusCount, total) {
    var sys = '';
    if (type === 'fill') {
      sys = '你是智能出题助手。根据文本生成填空题。每题包含：原文句子(用___标记挖空位置)、答案、解析。返回JSON：[{"type":"fill","sentence":"含___的句子","answer":"答案","hint":"提示","explanation":"解析"}]';
    } else if (type === 'choice') {
      sys = '你是智能出题助手。生成选择题(4选项)。返回JSON：[{"type":"choice","question":"题干","options":["A.","B.","C.","D."],"answer":"A","explanation":"解析"}]';
    } else if (type === 'dictation') {
      sys = '你是智能出题助手。生成默写题，给出提示让用户默写原文关键句。返回JSON：[{"type":"dictation","hint":"提示语","answer":"完整默写答案","context":"上下文提示","explanation":"解析"}]';
    }
    var usr = '根据文本生成'+c+'道'+ (type==='fill'?'填空':type==='choice'?'选择':'默写')+'题。标题：'+(title||'无')+'\n' +
      '重要：总共'+total+'道题中至少有'+focusCount+'道必须围绕以下错题知识点出题：\n' +
      (wrongSummary || '（无错题内容）') + '\n' +
      '剩余'+(total-focusCount)+'道题可以从文本其他部分随机出题。所有题目不得超出文本范围。\n' +
      '文本内容：\n' + content.substring(0, 3000);
    return { system: sys, user: usr };
  }
};

// ⑩ AI 智能挖空
Utils.aiSmartBlanks = async function(cardContent, title, existingBlanks, userHint) {
  existingBlanks = existingBlanks || [];
  var existingRanges = existingBlanks.map(function(b) {
    return '[' + b.start + '-' + b.end + '] ' + cardContent.substring(b.start, b.end);
  }).join(', ');

  // ============ ① 预处理层：扫描禁止挖空的位置 ============
  var punctRegex = /[。，！？、；：""''…—（）《》【】,.\!\?\;\:\"\'\(\)\[\]\{\}\s\n\r\t]/g;
  var punctPositions = [];
  var m;
  while ((m = punctRegex.exec(cardContent)) !== null) {
    punctPositions.push(m.index);
  }
  // 常见中文虚词（助词、介词、连词、语气词等）
  var functionWords = ['的','了','在','是','和','与','或','但','而','且','也','都','就','才','又','还','就','把','被','让','给','向','对','从','到','用','以','为','所','者','之','着','过','得','地','呢','吗','吧','啊','嘛','哦','啦','呀','呵','嗯','唉'];
  var funcWordPositions = [];
  for (var i = 0; i < cardContent.length; i++) {
    var ch = cardContent[i];
    if (functionWords.indexOf(ch) !== -1) {
      // Check if this character is part of a meaningful word (heuristic: adjacent to alphanumeric)
      // For simplicity, mark standalone function characters as forbidden
      funcWordPositions.push(i);
    }
  }

  // Build forbidden position ranges for the prompt
  var allForbidden = punctPositions.concat(funcWordPositions).sort(function(a,b){return a-b;});
  var forbiddenRangesStr = '';
  if (allForbidden.length > 0) {
    // Deduplicate and group into ranges
    var dedup = [allForbidden[0]];
    for (var k = 1; k < allForbidden.length; k++) {
      if (allForbidden[k] !== allForbidden[k-1]) dedup.push(allForbidden[k]);
    }
    // Show first 60 forbidden positions to avoid too-long prompts
    var showList = dedup.slice(0, 60).map(function(pos) {
      return pos + '(' + cardContent[pos] + ')';
    }).join(', ');
    if (dedup.length > 60) showList += '...等共' + dedup.length + '个位置';
    forbiddenRangesStr = '\n\n## 🚫 代码预扫描的禁止挖空位置（绝对不能覆盖）：\n[' + showList + ']\n请确保所有挖空的 start 和 end 都不落在这些位置。虚空格换行符也不能挖。';
  }

  // ============ ② Prompt 层：强化约束 ============
  var systemMsg = '你是智能挖空助手。分析文本中最值得记忆的知识点，返回推荐的挖空位置。\n\n## ❌ 硬性禁止（违反任何一条则结果作废）：\n1. 绝对禁止挖标点符号(。，！？、；：引号括号省略号破折号)及空格换行\n2. 绝对禁止挖无意义的虚词/助词（的、了、在、是、和、与、或、但、而、且、也、都、就、才、又、还、把、被、让、给、向、对、从、到、用、以、为、所、者、之、着、过、得、地、呢、吗、吧、啊、嘛）\n3. 绝对禁止切割一个完整的词——如果"苹果"应该挖，不能只挖"苹"或"果"\n4. 绝对禁止挖不完整的碎片——挖空文本必须是语义完整的词或短语\n5. 禁止与已有挖空位置重叠（±3字符范围）\n\n## ✅ 挖空策略：\n1. 只挖完整的语义单位（完整词语或短语，不能切割）\n2. 类型均匀分配：核心概念~35%、关键动作~25%、修饰限定~20%、数字/名称~20%\n3. 每100字约3-5个空，每个空长度2-8个字\n4. 均匀分布全文，不要集中一段\n5. 挖掉后应产生"需要回忆"的效果，但不应完全无法推断';
  if (userHint && userHint.trim()) {
    systemMsg += '\n\n## ⚠️ 用户约束（最高优先级！逐条检查后返回）：\n' + userHint.trim() + '\n\n要求：\n- "不要挖X" = 绝对不能挖X，即使它是核心概念也要跳过\n- "多挖X" = X占比提升到50%以上\n- "少挖X" = X不超过总挖空数的15%\n- 返回前逐条检查所有约束，过滤违规项';
  }
  systemMsg += '\n\n返回纯JSON（不要markdown标记）：\n[{"start":整数,"end":整数,"text":"原文","reason":"理由10字内"}]';

  var userMsg = '请分析以下文本，推荐挖空位置：\n\n标题：' + (title || '无标题') + '\n内容：\n' + cardContent.substring(0, 4000);
  if (existingRanges) userMsg += '\n\n已有挖空（请避开）：' + existingRanges;
  if (forbiddenRangesStr) userMsg += forbiddenRangesStr;

  var result = await Utils.aiChat([
    { role: 'system', content: systemMsg }, { role: 'user', content: userMsg }
  ], { temperature: 0.3, maxTokens: 2000 }, userHint ? { timeout: 60000 } : {});

  // ============ ③ 后处理层：代码验证过滤 ============
  try {
    var jsonMatch = result.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      var parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed) && parsed.length > 0) {
        var punctCheckRegex = /[。，！？、；：""''…—（）《》【】,.\!\?\;\:\"\'\(\)\[\]\{\}\s\n\r\t]/;
        var funcWordCheckRegex = /^[的了在是和与或但而且也都就才又还把被让给向对从到用以所为者之着过得地呢吗吧啊嘛哦啦呀呵嗯唉]+$/;
        var filtered = parsed.filter(function(b) {
          // Basic range check
          if (typeof b.start !== 'number' || typeof b.end !== 'number') return false;
          if (b.start < 0 || b.end > cardContent.length || b.start >= b.end) return false;
          var text = cardContent.substring(b.start, b.end);
          // 过滤纯标点
          if (punctCheckRegex.test(text)) return false;
          // 过滤纯虚词
          if (funcWordCheckRegex.test(text.trim())) return false;
          // 过滤单个字符（除非是独立的单字实词）
          if (text.trim().length < 1) return false;
          // 过滤以虚词开头或结尾的（如"的苹果"、"我的"）
          var firstChar = text.trim()[0];
          var lastChar = text.trim()[text.trim().length - 1];
          var leadingFunc = functionWords.indexOf(firstChar) !== -1;
          var trailingFunc = functionWords.indexOf(lastChar) !== -1;
          if (leadingFunc || trailingFunc) return false;
          // 过滤与已有挖空重叠的
          for (var i = 0; i < existingBlanks.length; i++) {
            var eb = existingBlanks[i];
            if (Math.abs(b.start - eb.start) < 3 || Math.abs(b.end - eb.end) < 3) return false;
          }
          return true;
        });
        if (filtered.length > 0) return filtered;
      }
    }
  } catch(e) {}
  throw new Error('AI 返回格式异常，请重试');
};

// ⑪ AI 跟读评分
Utils.aiScoreReading = async function(originalText, recognizedText) {
  var systemMsg = '你是语音跟读评分助手。对比朗读与原文返回评分(0-100)。\n同音/近音字不严重，漏读扣分重。\n返回JSON：{"score":数字,"comment":"评语","fluency":"流畅/一般/生涩","errors":[{"original":"原文","spoken":"朗读","type":"同音/错读/漏读/多读","severity":"minor/moderate/major"}]}';
  var result = await Utils.aiChat([
    { role: 'system', content: systemMsg }, { role: 'user', content: '原文：' + originalText + '\n朗读：' + recognizedText }
  ], { temperature: 0.3, maxTokens: 500 });
  try { var m = result.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]); } catch(e) {}
  return { score: 80, comment: '（AI评分暂不可用）' };
};

// ⑤A AI 生成学习建议(每周)
Utils.aiWeeklySuggestion = async function(studyData) {
  var sys = '你是学习顾问。根据用户一周的学习数据，生成一条个性化建议(不超过100字)。重点指出薄弱环节和改进方向。直接返回建议文字。';
  var usr = '本周数据：总学习'+studyData.totalSeconds+'分钟，完成'+studyData.totalAnswers+'题，正确率'+studyData.accuracy+'%，薄弱点：'+studyData.weakAreas+'。连续学习'+studyData.streak+'天。';
  try {
    return await Utils.aiChat([{role:'system',content:sys},{role:'user',content:usr}],{temperature:0.7,maxTokens:200});
  } catch(e) { return '继续加油！坚持每天学习，进步就在不远处 💪'; }
};

// ⑤B AI 生成个性化鼓励语
Utils.aiEncouragement = async function(performanceData) {
  var sys = '你是学习鼓励助手。根据学习表现生成一句温暖的鼓励语(不超过40字)。直接返回鼓励语。';
  var usr = '本次正确率'+performanceData.pct+'%，连续正确'+performanceData.streak+'题，今日完成'+performanceData.todayCompleted+'题。';
  try {
    return await Utils.aiChat([{role:'system',content:sys},{role:'user',content:usr}],{temperature:0.9,maxTokens:100});
  } catch(e) { return performanceData.pct>=80?'太棒了！继续保持 🔥':performanceData.pct>=60?'不错！再练练会更好 💪':'加油！每一次错误都是进步 📚'; }
};

// ⑥ AI 预测遗忘临界点
Utils.aiPredictForgetting = async function(cardData) {
  var sys = '你是记忆分析助手。根据卡片的学习历史，预测下次遗忘概率超过30%的时间点(天)。返回JSON：{"predictedDays":数字,"risk":"low/medium/high","advice":"简短建议"}';
  var usr = '标题：'+(cardData.title||'')+'\nFSRS稳定性：'+(cardData.stability||0)+'天，难度：'+(cardData.difficulty||0)+'/10，复习次数：'+(cardData.reps||0)+'，错误次数：'+(cardData.lapses||0);
  try {
    var r = await Utils.aiChat([{role:'system',content:sys},{role:'user',content:usr}],{temperature:0.3,maxTokens:200});
    var m = r.match(/\{[\s\S]*\}/); if (m) return JSON.parse(m[0]);
  } catch(e) {}
  return { predictedDays: Math.max(1,Math.round((cardData.stability||3)*0.8)), risk:'medium', advice:'建议按FSRS排程复习' };
};

// ⑦ AI 生成提醒消息
Utils.aiReminderMessage = async function(context) {
  var sys = '你是学习提醒助手。生成一条温馨的学习提醒(不超过50字)。直接返回提醒文字。';
  var usr = '待复习：'+(context.reviewCount||0)+'张，今日已学'+(context.todayMinutes||0)+'分钟，连续'+(context.streak||0)+'天。';
  try {
    return await Utils.aiChat([{role:'system',content:sys},{role:'user',content:usr}],{temperature:0.8,maxTokens:150});
  } catch(e) { return '📚 该背诵了！今日待复习 '+(context.reviewCount||0)+' 张卡片'; }
};

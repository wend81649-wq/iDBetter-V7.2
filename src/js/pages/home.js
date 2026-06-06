/**
 * 首页模块 V7 — 奖励系统（灵动模式）
 */
const HomePage = {
  render() {
    this.checkGoalCelebration();
    const totalCards = Store.getTotalCards();
    const todayCompleted = Store.getTodayCompletedCount();
    const reviewCount = Store.getReviewCount();
    const overallProgress = Store.getOverallProgress();
    const lastStudyInfo = this._getLastStudyInfo();
    const todayStudySeconds = Store.getTodayStudySeconds();
    const totalStudySeconds = Store.getTotalStudySeconds();
    const recentCards = Store.getCards()
      .sort((a, b) => new Date(b.lastAccessTime || b.createTime) - new Date(a.lastAccessTime || a.createTime))
      .slice(0, 6);

    const progressPercent = totalCards > 0 ? Math.round((todayCompleted / totalCards) * 100) : 0;
    const isDynamic = Utils.isDynamicMode();

    // ===== Reward System UI (only in dynamic mode) =====
    let rewardHtml = '';
    if (isDynamic) {
      rewardHtml = this._renderRewardSection();
    }

    let recentCardsHtml = '';
    if (recentCards.length > 0) {
      recentCardsHtml = recentCards.map(card => {
        const progress = Store.getCardProgress(card);
        const tags = (card.tags || []).map(t => `<span class="tag">${Utils.escapeHtml(t)}</span>`).join('');
        const isDynamicCard = isDynamic ? 'dynamic-welcome-card' : '';
        return `
          <div class="card ${isDynamicCard}" data-card-id="${card.id}" onclick="HomePage.openCard('${card.id}')">
            <div class="card-title">${Utils.escapeHtml(card.title || I18n.t('noTitle'))}</div>
            <div class="card-meta">
              ${tags}
              <span>${Utils.formatDate(card.lastAccessTime || card.createTime)}</span>
            </div>
            <div class="card-progress">
              <div class="card-progress-bar" style="width:${progress}%"></div>
            </div>
          </div>
        `;
      }).join('');
    } else {
      recentCardsHtml = `
        <div class="empty-state">
          <div class="empty-icon">📝</div>
          <div class="empty-text">${I18n.t('noCards')}</div>
          <button class="btn btn-primary btn-round" onclick="HomePage.createCard()">+ ${I18n.t('newCard')}</button>
        </div>
      `;
    }

    return `
      <!-- 欢迎卡片 -->
      <div class="card" style="background: linear-gradient(135deg, #E8F7EF 0%, #D4F5E3 100%); border: none; margin-bottom: 24px;">
        <div style="display: flex; align-items: center; gap: 24px;">
          <div class="progress-ring" style="width:80px;height:80px;">
            <svg width="80" height="80" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke="#D5D5D5" stroke-width="6"/>
              <circle cx="40" cy="40" r="34" fill="none" stroke="#07C160" stroke-width="6"
                stroke-dasharray="${progressPercent * 2.136} 213.6" stroke-linecap="round"/>
            </svg>
            <div class="progress-ring-text" style="font-size:16px;">${progressPercent}%</div>
          </div>
          <div style="flex:1;">
            <div style="font-size:16px;font-weight:600;margin-bottom:4px;">${I18n.t('todayProgress')}</div>
            <div style="color:var(--text-secondary);font-size:13px;">
              ${I18n.t('completed')} <b style="color:var(--primary);">${todayCompleted}</b> / ${totalCards} ${I18n.t('unitCards')}
            </div>
            <div style="color:var(--text-secondary);font-size:13px;margin-top:4px;">
              ${reviewCount > 0
                ? `${I18n.t('reviewPending')} <b style="color:#FA5151;">${reviewCount}</b> ${I18n.t('cardsPendingReview')}`
                : I18n.t('noReviewNeeded')}
            </div>
          </div>
          <button class="btn btn-primary btn-round btn-lg" onclick="HomePage.continueStudy()">
            ${I18n.t('continueStudy')}
          </button>
        </div>
        <div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(0,0,0,0.08);display:flex;flex-wrap:wrap;gap:16px;font-size:12px;color:var(--text-secondary);">
          <div>
            ${I18n.t('overallMastery')}: <b style="color:var(--primary);">${overallProgress}%</b>
            <span style="font-size:10px;color:var(--text-hint);">（${I18n.t('allBlanksAccuracy')}）</span>
          </div>
          ${lastStudyInfo ? `
            <div style="cursor:pointer;text-decoration:underline;" onclick="HomePage.resumeLastStudy()">
              📍 ${I18n.t('lastStudiedDetail', { title: Utils.escapeHtml(lastStudyInfo.cardTitle), num: lastStudyInfo.blankNum })}
            </div>
          ` : ''}
        </div>
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(0,0,0,0.08);display:flex;flex-wrap:wrap;gap:16px;font-size:12px;color:var(--text-secondary);">
          <div>⏱ ${I18n.t('todayStudy')}: <b style="color:var(--primary);">${Utils.formatStudyTime(todayStudySeconds)}</b></div>
          <div>📊 ${I18n.t('totalStudy')}: <b style="color:var(--primary);">${Utils.formatStudyTime(totalStudySeconds)}</b></div>
        </div>
      </div>

      <!-- V7.2: 每日目标进度 -->
      ${this._renderDailyGoals(todayCompleted, totalCards, todayStudySeconds)}

      <!-- 奖励系统（灵动模式） -->
      ${rewardHtml}

      <!-- 快捷入口 -->
      <div style="display:flex;gap:16px;margin-bottom:24px;">
        <div class="card" style="flex:1;text-align:center;padding:20px;max-width:160px;"
             onclick="HomePage.createCard()">
          <div style="font-size:32px;margin-bottom:8px;">➕</div>
          <div style="font-size:14px;font-weight:500;">${I18n.t('newCard')}</div>
        </div>
        <div class="card" style="flex:1;text-align:center;padding:20px;max-width:160px;"
             onclick="App.navigateTo('library')">
          <div style="font-size:32px;margin-bottom:8px;">📁</div>
          <div style="font-size:14px;font-weight:500;">${I18n.t('myLibrary')}</div>
        </div>
      </div>

      <!-- 最近学习 -->
      <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:8px;">
          <h3 style="font-size:15px;font-weight:600;">${I18n.t('recentStudy')}</h3>
          <button class="btn btn-icon btn-sm" onclick="HomePage.refreshData()" title="${I18n.t('refresh')}" style="font-size:14px;padding:2px 6px;">🔄</button>
        </div>
        <button class="btn btn-text btn-sm" onclick="App.navigateTo('library')">${I18n.t('viewAll')}</button>
      </div>
      <div class="grid-auto">
        ${recentCardsHtml}
      </div>
    `;
  },

  // ===== Reward UI Rendering (灵动模式) =====
  _renderRewardSection() {
    const streak = Store.getStreak();
    const xp = Store.getXP();
    const levelInfo = Store.getLevelInfo(xp.level);
    const achievements = Store.getAchievements();
    const newAchievements = Store.getNewAchievements();
    const allAchievementDefs = Utils.ACHIEVEMENTS;

    // Next level progress
    const thresholds = [0, 200, 500, 1000, 2000, 3500, 5500, 8000, 11000, 15000, 20000, 26000, 33000, 41000, 50000, 60000, 75000, 90000, 110000, 150000];
    const currentThreshold = thresholds[xp.level - 1] || 0;
    const nextThreshold = thresholds[xp.level] || 150000;
    const xpInLevel = xp.total - currentThreshold;
    const xpForNext = nextThreshold - currentThreshold;
    const xpPercent = Math.min(100, Math.round((xpInLevel / xpForNext) * 100));

    // Streak
    const streakEmoji = Utils.getStreakEmoji(streak.current);

    // Heatmap (last 28 days)
    const heatmapHtml = this._renderHeatmap();

    // Achievements
    const unlockedIds = new Set(achievements);
    const badgeItems = Object.entries(allAchievementDefs).map(([id, def]) => {
      const isUnlocked = unlockedIds.has(id);
      const isNew = (newAchievements || []).includes(id);
      return `<div class="badge-item ${isUnlocked ? '' : 'locked'}" title="${def.desc}${isUnlocked ? '' : ' (未解锁)'}">
        <span class="badge-icon">${isUnlocked ? def.icon : '🔒'}</span>
        <span class="badge-name">${def.name}${isNew ? ' ✨' : ''}</span>
      </div>`;
    }).join('');

    return `
      <!-- 连续打卡 + 等级 -->
      <div style="display:flex;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
        <div class="streak-display" style="flex:1;min-width:160px;">
          <span class="streak-fire">${streakEmoji}</span>
          <div>
            <div style="font-size:18px;font-weight:700;color:#FF6B35;">${streak.current} 天</div>
            <div style="font-size:11px;color:var(--text-hint);">连续学习 · 最佳 ${streak.longest || 0} 天</div>
          </div>
        </div>
        <div class="level-display" style="flex:1.5;min-width:200px;">
          <span style="font-size:24px;">${levelInfo.name.split(' ')[0]}</span>
          <div style="flex:1;">
            <div style="display:flex;justify-content:space-between;font-size:12px;">
              <span class="level-badge">Lv.${xp.level} ${levelInfo.name}</span>
              <span style="font-size:11px;color:var(--text-hint);">${xp.total} XP</span>
            </div>
            <div class="xp-bar">
              <div class="xp-bar-fill" style="width:${xpPercent}%"></div>
            </div>
            <div style="font-size:10px;color:var(--text-hint);margin-top:2px;">距下一级还需 ${xpForNext - xpInLevel} XP</div>
          </div>
        </div>
      </div>

      <!-- 学习热力图 -->
      <div class="card mb-md" style="padding:12px;">
        <div style="font-size:13px;font-weight:600;margin-bottom:8px;color:var(--text-secondary);">📅 学习热力图（近28天）</div>
        ${heatmapHtml}
        <div style="display:flex;align-items:center;gap:4px;margin-top:4px;font-size:10px;color:var(--text-hint);justify-content:flex-end;">
          <span>少</span>
          <span style="width:12px;height:12px;border-radius:2px;background:var(--border-light);"></span>
          <span style="width:12px;height:12px;border-radius:2px;background:rgba(7,193,96,0.15);"></span>
          <span style="width:12px;height:12px;border-radius:2px;background:rgba(7,193,96,0.3);"></span>
          <span style="width:12px;height:12px;border-radius:2px;background:rgba(7,193,96,0.5);"></span>
          <span style="width:12px;height:12px;border-radius:2px;background:rgba(7,193,96,0.75);"></span>
          <span style="width:12px;height:12px;border-radius:2px;background:rgba(7,193,96,0.95);"></span>
          <span>多</span>
        </div>
      </div>

      <!-- 成就徽章 -->
      <div class="card mb-md" style="padding:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div style="font-size:13px;font-weight:600;color:var(--text-secondary);">🏅 成就徽章（${achievements.length}/${Object.keys(allAchievementDefs).length}）</div>
          ${(newAchievements || []).length > 0 ? `<button class="btn btn-text btn-sm" onclick="Store.clearNewAchievements();App.refresh();" style="color:var(--primary);">收起 🎉</button>` : ''}
        </div>
        <div class="badge-showcase">
          ${badgeItems}
        </div>
      </div>
    `;
  },

  _renderHeatmap() {
    const dailyStats = Store.getDailyStats();
    const today = new Date().toISOString().split('T')[0];
    const statMap = {};
    dailyStats.forEach(s => { statMap[s.date] = s.studySeconds || 0; });

    const cells = [];
    const todayDate = new Date();
    // Show last 4 weeks (28 days)
    for (let i = 27; i >= 0; i--) {
      const d = new Date(todayDate);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const seconds = statMap[dateStr] || 0;
      let level = 0;
      if (seconds > 0) {
        if (seconds >= 3600) level = 5;       // 1h+
        else if (seconds >= 1800) level = 4;   // 30min+
        else if (seconds >= 900) level = 3;    // 15min+
        else if (seconds >= 300) level = 2;    // 5min+
        else level = 1;
      }
      const isToday = dateStr === today;
      const dayLabel = d.getDate();
      cells.push(`<div class="heatmap-cell level-${level}${isToday ? ' today' : ''}" title="${dateStr}: ${Utils.formatStudyTime(seconds)}">${dayLabel}</div>`);
    }
    return `<div class="heatmap-container">${cells.join('')}</div>`;
  },

  init() {
    // Show any pending new achievements on home page load
    if (Utils.isDynamicMode()) {
      const newAch = Store.getNewAchievements();
      if (newAch && newAch.length > 0) {
        setTimeout(() => {
          newAch.forEach(id => {
            const def = Utils.ACHIEVEMENTS[id];
            if (def) Utils.showAchievementToast(def.icon, def.name, def.desc);
          });
          Store.clearNewAchievements();
          // Refresh to remove the "new" badge
          setTimeout(() => App.refresh(), 3500);
        }, 500);
      }
    }
  },

  refreshData() {
    Store.init(Store._username).then(() => {
      App.refresh();
      Utils.showToast(I18n.t('homeDataRefreshed'), 'success');
    });
  },

  createCard() {
    App.navigateTo('library');
    setTimeout(() => {
      if (typeof LibraryPage !== 'undefined' && LibraryPage.showNewCardModal) {
        LibraryPage.showNewCardModal();
      }
    }, 100);
  },

  openCard(cardId) {
    if (typeof EditorPage !== 'undefined') {
      EditorPage.openCard(cardId);
    }
  },

  continueStudy() {
    const lastId = Store.getLastStudyCardId();
    const saved = StudyPage._loadLegacyProgress();
    if (saved && saved.cardId) {
      const card = Store.getCard(saved.cardId);
      if (card) {
        StudyPage.openCard(saved.cardId, -1, saved.mode || 'dictation');
        return;
      }
    }
    if (lastId) {
      const card = Store.getCard(lastId);
      if (card) {
        StudyPage.openCard(lastId, -1, 'dictation');
        return;
      }
    }
    const cards = Store.getCards();
    if (cards.length > 0) {
      StudyPage.openCard(cards[0].id, -1, 'dictation');
    } else {
      Utils.showToast(I18n.t('noCards'), '');
    }
  },

  _getLastStudyInfo() {
    const progress = StudyPage._loadLegacyProgress();
    if (!progress || !progress.cardId) return null;
    const card = Store.getCard(progress.cardId);
    if (!card) return null;
    const sortedIdx = progress.currentBlankIndex;
    return {
      cardId: progress.cardId,
      cardTitle: card.title || I18n.t('noTitle'),
      blankNum: sortedIdx >= 0 ? sortedIdx + 1 : 1,
      mode: progress.mode || 'dictation'
    };
  },

  resumeLastStudy() {
    const info = this._getLastStudyInfo();
    if (info) {
      StudyPage.openCard(info.cardId, -1, info.mode);
    } else {
      this.continueStudy();
    }
  },

  // ========== V7.2: Daily Learning Goals ==========
  _getDailyGoals() {
    try {
      return JSON.parse(localStorage.getItem('dailyGoals') || '{"cards":10,"minutes":15,"enabled":true}');
    } catch(e) { return { cards: 10, minutes: 15, enabled: true }; }
  },

  _renderDailyGoals(todayCompleted, totalCards, todaySeconds) {
    const goals = this._getDailyGoals();
    if (!goals.enabled) return '';

    const cardsPct = goals.cards > 0 ? Math.min(100, Math.round((todayCompleted / goals.cards) * 100)) : 100;
    const minutesPct = goals.minutes > 0 ? Math.min(100, Math.round((todaySeconds / 60 / goals.minutes) * 100)) : 100;
    const cardsDone = todayCompleted >= goals.cards;
    const minutesDone = (todaySeconds / 60) >= goals.minutes;
    const allDone = (goals.cards > 0 || goals.minutes > 0) && cardsDone && minutesDone;

    // V7.2: Celebration trigger when all goals met
    if (allDone && !this._goalCelebrated && Utils.isDynamicMode()) {
      this._goalCelebrated = true;
      setTimeout(() => {
        Utils.showConfetti(15);
        Utils.playCompleteSound();
        Utils.showToast('🎯 今日目标全部达成！太棒了！', 'success');
      }, 500);
    }

    return `
      <div class="card mb-md" style="border-left:4px solid var(--primary);">
        <div style="font-size:14px;font-weight:600;margin-bottom:10px;">🎯 今日目标</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;">
          ${goals.cards > 0 ? `
          <div style="flex:1;min-width:120px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
              <span>📝 复习卡片</span>
              <b style="color:${cardsDone ? '#07C160' : 'var(--primary)'};">${todayCompleted}/${goals.cards}</b>
            </div>
            <div style="height:6px;background:var(--bg-hover);border-radius:3px;overflow:hidden;">
              <div style="height:100%;background:${cardsDone ? '#07C160' : 'var(--primary)'};border-radius:3px;transition:width 0.3s;width:${cardsPct}%;"></div>
            </div>
          </div>
          ` : ''}
          ${goals.minutes > 0 ? `
          <div style="flex:1;min-width:120px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
              <span>⏱️ 学习时长</span>
              <b style="color:${minutesDone ? '#07C160' : 'var(--primary)'};">${Math.floor(todaySeconds / 60)}/${goals.minutes}分钟</b>
            </div>
            <div style="height:6px;background:var(--bg-hover);border-radius:3px;overflow:hidden;">
              <div style="height:100%;background:${minutesDone ? '#07C160' : 'var(--primary)'};border-radius:3px;transition:width 0.3s;width:${minutesPct}%;"></div>
            </div>
          </div>
          ` : ''}
        </div>
        ${allDone ? '<div style="margin-top:8px;font-size:12px;color:#07C160;font-weight:600;">🏆 今日目标全部达成！</div>' : ''}
      </div>`;
  },

  // Reset goal celebration flag daily
  _goalCelebrated: false,
  _goalDate: null,
  checkGoalCelebration() {
    const today = new Date().toISOString().split('T')[0];
    if (this._goalDate !== today) {
      this._goalCelebrated = false;
      this._goalDate = today;
    }
  },
};

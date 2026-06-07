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
      return `<div class="badge-item ${isUnlocked ? '' : 'locked'}" title="${def.desc}${isUnlocked ? '' : ' (' + I18n.t('achievementLocked') + ')'}">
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
            <div style="font-size:18px;font-weight:700;color:#FF6B35;">${I18n.t('streakDays', { days: streak.current })}</div>
            <div style="font-size:11px;color:var(--text-hint);">${I18n.t('streakLabel')} · ${I18n.t('streakBest')} ${I18n.t('streakDays', { days: streak.longest || 0 })}</div>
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
            <div style="font-size:10px;color:var(--text-hint);margin-top:2px;">${I18n.t('nextLevelXP')} ${xpForNext - xpInLevel} XP</div>
          </div>
        </div>
      </div>

      <!-- V7.2: 学习热力图 + 成就徽章 并排布局 -->
      <div style="display:flex;gap:16px;margin-bottom:16px;">
        <!-- 左侧：学习热力图 -->
        <div class="card" style="flex:1;min-width:0;padding:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;gap:4px;">
            <div style="font-size:13px;font-weight:600;color:var(--text-secondary);">${I18n.t('heatmapTitle')}</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              <button class="btn btn-text btn-sm" onclick="HomePage._changeHeatmapSize('small')" title="小" style="font-size:12px;padding:1px 4px;">🔹</button>
              <button class="btn btn-text btn-sm" onclick="HomePage._changeHeatmapSize('medium')" title="中" style="font-size:14px;padding:1px 4px;">🔸</button>
              <button class="btn btn-text btn-sm" onclick="HomePage._changeHeatmapSize('large')" title="大" style="font-size:16px;padding:1px 4px;">🟦</button>
              <span style="color:var(--border);margin:0 2px;">|</span>
              <select onchange="HomePage._changeHeatmapScheme(this.value)" style="font-size:10px;padding:1px 2px;border:1px solid var(--border);border-radius:3px;background:var(--bg-card);color:var(--text-secondary);">
                <option value="forest">${I18n.t('heatmapSchemeForest')}</option>
                <option value="ocean">${I18n.t('heatmapSchemeOcean')}</option>
                <option value="sunset">${I18n.t('heatmapSchemeSunset')}</option>
                <option value="purple">${I18n.t('heatmapSchemePurple')}</option>
                <option value="cherry">${I18n.t('heatmapSchemeCherry')}</option>
                <option value="mint">${I18n.t('heatmapSchemeMint')}</option>
              </select>
            </div>
          </div>
          ${heatmapHtml}
          <div style="display:flex;align-items:center;gap:4px;margin-top:4px;font-size:10px;color:var(--text-hint);justify-content:flex-end;">
            <span>${I18n.t('heatmapLess')}</span>
            <span style="width:12px;height:12px;border-radius:2px;background:var(--bg-hover);"></span>
            ${(()=>{var heatSettings={};try{heatSettings=JSON.parse(localStorage.getItem('heatmapSettings')||'{"size":"medium","scheme":"forest"}');}catch(e){heatSettings={scheme:'forest'};}var schemes={forest:['rgba(7,193,96,0.1)','rgba(7,193,96,0.2)','rgba(7,193,96,0.35)','rgba(7,193,96,0.55)','rgba(7,193,96,0.8)'],ocean:['rgba(74,144,217,0.1)','rgba(74,144,217,0.2)','rgba(74,144,217,0.35)','rgba(74,144,217,0.55)','rgba(74,144,217,0.8)'],sunset:['rgba(255,140,0,0.1)','rgba(255,140,0,0.2)','rgba(255,140,0,0.35)','rgba(255,140,0,0.55)','rgba(255,140,0,0.8)'],purple:['rgba(124,58,237,0.1)','rgba(124,58,237,0.2)','rgba(124,58,237,0.35)','rgba(124,58,237,0.55)','rgba(124,58,237,0.8)'],cherry:['rgba(255,107,129,0.1)','rgba(255,107,129,0.2)','rgba(255,107,129,0.35)','rgba(255,107,129,0.55)','rgba(255,107,129,0.8)'],mint:['rgba(13,148,136,0.1)','rgba(13,148,136,0.2)','rgba(13,148,136,0.35)','rgba(13,148,136,0.55)','rgba(13,148,136,0.8)']};var c=schemes[heatSettings.scheme]||schemes.forest;return c.map(function(bg){return'<span style="width:12px;height:12px;border-radius:2px;background:'+bg+';"></span>';}).join('');})()}
            <span>${I18n.t('heatmapMore')}</span>
          </div>
        </div>

        <!-- 右侧：成就徽章 -->
        <div class="card" style="flex:1;min-width:0;padding:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <div style="font-size:13px;font-weight:600;color:var(--text-secondary);">${I18n.t('achievementTitle')}（${achievements.length}/${Object.keys(allAchievementDefs).length}）</div>
            ${(newAchievements || []).length > 0 ? `<button class="btn btn-text btn-sm" onclick="Store.clearNewAchievements();App.refresh();" style="color:var(--primary);">收起 🎉</button>` : ''}
          </div>
          <div class="badge-showcase">
            ${badgeItems}
          </div>
        </div>
      </div>
    `;
  },

  _renderHeatmap() {
    const dailyStats = Store.getDailyStats();
    const today = new Date().toISOString().split('T')[0];
    const statMap = {};
    dailyStats.forEach(s => { statMap[s.date] = s.studySeconds || 0; });

    // V7.2: Heatmap settings from localStorage
    var heatSettings = {};
    try { heatSettings = JSON.parse(localStorage.getItem('heatmapSettings')||'{"size":"medium","scheme":"forest"}'); } catch(e) {}
    var cellSize = heatSettings.size === 'small' ? 28 : heatSettings.size === 'large' ? 44 : 36;
    var scheme = heatSettings.scheme || 'forest';

    // V7.2: Multiple color schemes
    var schemes = {
      forest:  ['rgba(7,193,96,0.1)','rgba(7,193,96,0.2)','rgba(7,193,96,0.35)','rgba(7,193,96,0.55)','rgba(7,193,96,0.8)'],
      ocean:   ['rgba(74,144,217,0.1)','rgba(74,144,217,0.2)','rgba(74,144,217,0.35)','rgba(74,144,217,0.55)','rgba(74,144,217,0.8)'],
      sunset:  ['rgba(255,140,0,0.1)','rgba(255,140,0,0.2)','rgba(255,140,0,0.35)','rgba(255,140,0,0.55)','rgba(255,140,0,0.8)'],
      purple:  ['rgba(124,58,237,0.1)','rgba(124,58,237,0.2)','rgba(124,58,237,0.35)','rgba(124,58,237,0.55)','rgba(124,58,237,0.8)'],
      cherry:  ['rgba(255,107,129,0.1)','rgba(255,107,129,0.2)','rgba(255,107,129,0.35)','rgba(255,107,129,0.55)','rgba(255,107,129,0.8)'],
      mint:    ['rgba(13,148,136,0.1)','rgba(13,148,136,0.2)','rgba(13,148,136,0.35)','rgba(13,148,136,0.55)','rgba(13,148,136,0.8)']
    };
    var colors = schemes[scheme] || schemes.forest;

    const cells = [];
    const todayDate = new Date();
    // Show last 4 weeks (28 days), arranged by week
    var weekRows = [];
    var currentWeek = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(todayDate);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const seconds = statMap[dateStr] || 0;
      let level = 0;
      if (seconds > 0) {
        if (seconds >= 3600) level = 5;
        else if (seconds >= 1800) level = 4;
        else if (seconds >= 900) level = 3;
        else if (seconds >= 300) level = 2;
        else level = 1;
      }
      const isToday = dateStr === today;
      var bg = level > 0 ? colors[level-1] : 'var(--bg-hover)';
      var border = isToday ? '2px solid #FFD700' : '1px solid transparent';
      currentWeek.push('<div class="heatmap-cell-v2" style="width:'+cellSize+'px;height:'+cellSize+'px;background:'+bg+';border:'+border+';border-radius:4px;cursor:pointer;transition:transform 0.15s,box-shadow 0.15s;" title="'+dateStr+': '+Utils.formatStudyTime(seconds)+'" onmouseenter="this.style.transform=\'scale(1.25)\';this.style.boxShadow=\'0 2px 8px rgba(0,0,0,0.15)\';" onmouseleave="this.style.transform=\'scale(1)\';this.style.boxShadow=\'none\';">'+(cellSize>=32?'<span style="font-size:10px;line-height:'+cellSize+'px;display:block;text-align:center;color:'+(level>=4?'white':'var(--text-hint)')+';">'+d.getDate()+'</span>':'')+'</div>');
      if (currentWeek.length === 7 || i === 0) {
        weekRows.push('<div style="display:flex;gap:3px;justify-content:center;">'+currentWeek.join('')+'</div>');
        currentWeek = [];
      }
    }

    // V7.2: Render as compact week grid with day-of-week labels
    var dayLabels = I18n.t('weekDaysShort');
    var labelHtml = cellSize >= 32 ? '<div style="display:flex;gap:3px;justify-content:center;margin-bottom:2px;">'+dayLabels.map(function(l){return '<span style="width:'+cellSize+'px;font-size:9px;color:var(--text-hint);text-align:center;">'+l+'</span>';}).join('')+'</div>' : '';

    return '<div class="heatmap-container-v2" style="text-align:center;">'+labelHtml+weekRows.join('')+'</div>';
  },

  // V7.2: Change heatmap cell size
  _changeHeatmapSize(size) {
    var settings = {};
    try { settings = JSON.parse(localStorage.getItem('heatmapSettings')||'{"size":"medium","scheme":"forest"}'); } catch(e) {}
    settings.size = size;
    localStorage.setItem('heatmapSettings', JSON.stringify(settings));
    App.refresh();
  },
  // V7.2: Change heatmap color scheme
  _changeHeatmapScheme(scheme) {
    var settings = {};
    try { settings = JSON.parse(localStorage.getItem('heatmapSettings')||'{"size":"medium","scheme":"forest"}'); } catch(e) {}
    settings.scheme = scheme;
    localStorage.setItem('heatmapSettings', JSON.stringify(settings));
    App.refresh();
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
        Utils.showToast(I18n.t('dailyGoalsAllDoneToast'), 'success');
      }, 500);
    }

    return `
      <div class="card mb-md" style="border-left:4px solid var(--primary);">
        <div style="font-size:14px;font-weight:600;margin-bottom:10px;">${I18n.t('dailyGoalsTitle')}</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;">
          ${goals.cards > 0 ? `
          <div style="flex:1;min-width:120px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
              <span>${I18n.t('dailyGoalsCards')}</span>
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
              <span>${I18n.t('dailyGoalsMinutes')}</span>
              <b style="color:${minutesDone ? '#07C160' : 'var(--primary)'};">${Math.floor(todaySeconds / 60)}/${goals.minutes}${I18n.t('dailyGoalsMinutesUnit')}</b>
            </div>
            <div style="height:6px;background:var(--bg-hover);border-radius:3px;overflow:hidden;">
              <div style="height:100%;background:${minutesDone ? '#07C160' : 'var(--primary)'};border-radius:3px;transition:width 0.3s;width:${minutesPct}%;"></div>
            </div>
          </div>
          ` : ''}
        </div>
        ${allDone ? '<div style="margin-top:8px;font-size:12px;color:#07C160;font-weight:600;">' + I18n.t('dailyGoalsAllDone') + '</div>' : ''}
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

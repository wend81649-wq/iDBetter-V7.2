/**
 * 数据存储层 - 账号隔离
 */
const Store = {
  _data: null,
  _settings: null,
  _dataPath: '',
  _username: null,

  async init(username) {
    this._username = username;
    this._data = await window.electronAPI.loadData(username);
    this._settings = await window.electronAPI.loadSettings(username);
    this._dataPath = await window.electronAPI.getDataPath();
    // V7.2: Migrate existing blanks to FSRS format
    this.migrateBlanksToFSRS();
  },

  get username() { return this._username; },

  get data() { return this._data; },
  get settings() { return this._settings; },

  async saveData() {
    return await window.electronAPI.saveData(this._username, this._data);
  },

  async saveSettings() {
    return await window.electronAPI.saveSettings(this._username, this._settings);
  },

  async getDataPath() {
    this._dataPath = await window.electronAPI.getDataPath();
    return this._dataPath;
  },

  // ========== Card CRUD ==========
  getCards() { return this._data.cards || []; },

  getCard(id) { return (this._data.cards || []).find(c => c.id === id); },

  async addCard(card) {
    if (!this._data.cards) this._data.cards = [];
    this._data.cards.push(card);
    return this.saveData();
  },

  async updateCard(id, updates) {
    const idx = (this._data.cards || []).findIndex(c => c.id === id);
    if (idx === -1) return false;
    Object.assign(this._data.cards[idx], updates);
    return this.saveData();
  },

  async deleteCard(id) {
    this._data.cards = (this._data.cards || []).filter(c => c.id !== id);
    if (this._data.lastStudyCardId === id) {
      this._data.lastStudyCardId = null;
    }
    return this.saveData();
  },

  getCardProgress(card) {
    if (!card.blanks || card.blanks.length === 0) return 0;
    const completed = card.blanks.filter(b => b.correctCount > 0).length;
    return Math.round((completed / card.blanks.length) * 100);
  },

  getOverallProgress() {
    const cards = this.getCards();
    let totalCorrect = 0;
    let totalAttempts = 0;
    for (const card of cards) {
      for (const blank of (card.blanks || [])) {
        totalCorrect += blank.correctCount || 0;
        totalAttempts += (blank.correctCount || 0) + (blank.wrongCount || 0);
      }
    }
    return totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  },

  isCardCompletedToday(card) {
    if (!card.blanks || card.blanks.length === 0) return false;
    const today = new Date().toISOString().split('T')[0];
    return card.blanks.every(b => b.lastCorrectDate === today);
  },

  getTodayCompletedCount() {
    const cards = this.getCards();
    return cards.filter(c => this.isCardCompletedToday(c)).length;
  },

  getTotalCards() { return this.getCards().length; },

  // V7.2: FSRS-based review detection — checks per-blank due dates
  getCardsForReview() {
    const today = new Date().toISOString().split('T')[0];
    return this.getCards().filter(c => {
      // Check FSRS per-blank due dates first
      if (c.blanks && c.blanks.length > 0) {
        const hasFsrsDue = c.blanks.some(b => b.fsrs && b.fsrs.dueDate && b.fsrs.dueDate <= today);
        if (hasFsrsDue) return true;
        // If no FSRS blanks are due, check if card has no FSRS data and legacy date is due
        const hasFsrs = c.blanks.some(b => b.fsrs);
        if (!hasFsrs && c.nextReviewDate && c.nextReviewDate <= today) return true;
      }
      // Fallback: legacy behavior
      return c.nextReviewDate && c.nextReviewDate <= today;
    });
  },

  getReviewCount() { return this.getCardsForReview().length; },

  // V7.2: Migrate existing blanks to FSRS format
  migrateBlanksToFSRS() {
    let migrated = 0;
    for (const card of this.getCards()) {
      if (!card.blanks) continue;
      for (const blank of card.blanks) {
        if (!blank.fsrs) {
          blank.fsrs = Utils.fsrsInitBlank();
          // Estimate initial state from existing data
          if (blank.correctCount > 0) {
            blank.fsrs.state = 2; // Review
            blank.fsrs.reps = blank.correctCount;
            blank.fsrs.stability = Math.max(1, blank.correctCount * 3); // Rough estimate
            blank.fsrs.difficulty = blank.wrongCount > blank.correctCount ? 7 : 3;
            if (blank.lastCorrectDate) {
              blank.fsrs.lastReviewDate = blank.lastCorrectDate;
              // Set due date based on stability from last correct date
              const lastDate = new Date(blank.lastCorrectDate);
              const dueDate = new Date(lastDate);
              dueDate.setDate(dueDate.getDate() + Math.round(blank.fsrs.stability));
              blank.fsrs.dueDate = dueDate.toISOString().split('T')[0];
            }
          }
          migrated++;
        }
      }
    }
    if (migrated > 0) {
      this.saveData();
    }
    return migrated;
  },

  getReviewIntervals() { return this._data.reviewIntervals || [1, 3, 7, 15]; },

  async setReviewIntervals(intervals) {
    this._data.reviewIntervals = intervals;
    return this.saveData();
  },

  getLastStudyCardId() { return this._data.lastStudyCardId; },

  setLastStudyCardId(id) {
    this._data.lastStudyCardId = id;
    return this.saveData();
  },

  saveStudyProgress(cardId, blankIndex) {
    this._data.studyProgress = this._data.studyProgress || {};
    this._data.studyProgress[cardId] = blankIndex;
    this.saveData();
  },

  getStudyProgress(cardId) {
    const progress = (this._data.studyProgress || {})[cardId];
    return progress !== undefined ? progress : -1;
  },

  getWeakPoints() {
    const weakPoints = [];
    const cards = this.getCards();
    for (const card of cards) {
      if (!card.blanks) continue;
      for (let i = 0; i < card.blanks.length; i++) {
        const blank = card.blanks[i];
        const total = blank.correctCount + blank.wrongCount;
        if (total === 0) continue;
        const errorRate = blank.wrongCount / total;
        if (errorRate > 0.3) {
          weakPoints.push({
            cardId: card.id,
            cardTitle: card.title,
            blankIndex: i,
            text: card.content.substring(blank.start, blank.end),
            correctCount: blank.correctCount,
            wrongCount: blank.wrongCount,
            errorRate: Math.round(errorRate * 100),
            lastCorrectDate: blank.lastCorrectDate
          });
        }
      }
    }
    weakPoints.sort((a, b) => b.errorRate - a.errorRate);
    return weakPoints;
  },

  // Daily study stats
  getDailyStats() {
    return this._data.dailyStats || [];
  },

  recordDailyStat(studySeconds, totalAnswers, correctAnswers) {
    const today = new Date().toISOString().split('T')[0];
    if (!this._data.dailyStats) this._data.dailyStats = [];
    const existing = this._data.dailyStats.find(s => s.date === today);
    if (existing) {
      existing.studySeconds += studySeconds;
      existing.totalAnswers += totalAnswers;
      existing.correctAnswers += correctAnswers;
    } else {
      this._data.dailyStats.push({
        date: today,
        studySeconds,
        totalAnswers,
        correctAnswers
      });
    }
    // Keep only last 90 days
    if (this._data.dailyStats.length > 90) {
      this._data.dailyStats = this._data.dailyStats.slice(-90);
    }
    return this.saveData();
  },

  getTodayStudySeconds() {
    const today = new Date().toISOString().split('T')[0];
    const stats = this.getDailyStats();
    const todayStats = stats.find(s => s.date === today);
    return todayStats ? todayStats.studySeconds : 0;
  },

  getTotalStudySeconds() {
    const stats = this.getDailyStats();
    return stats.reduce((sum, s) => sum + (s.studySeconds || 0), 0);
  },

  async updateCardReviewSchedule(cardId) {
    const card = this.getCard(cardId);
    if (!card) return;
    const intervals = this.getReviewIntervals();
    if (!intervals || intervals.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    card.lastStudyDate = today;
    const nextInterval = intervals[0];
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + nextInterval);
    card.nextReviewDate = nextDate.toISOString().split('T')[0];
    return this.saveData();
  },

  // ========== Study Archives ==========
  saveArchive(cardId, archive) {
    if (!this._data.studyArchives) this._data.studyArchives = {};
    this._data.studyArchives[cardId] = archive;
    return this.saveData();
  },

  loadArchive(cardId) {
    return (this._data.studyArchives || {})[cardId] || null;
  },

  clearArchive(cardId) {
    if (this._data.studyArchives) {
      delete this._data.studyArchives[cardId];
      return this.saveData();
    }
  },

  hasArchive(cardId) {
    return !!((this._data.studyArchives || {})[cardId]);
  },

  // ========== Avatar stored in user data ==========
  async updateUserMeta(updates) {
    if (!this._data) return;
    Object.assign(this._data, updates);
    return this.saveData();
  },

  // ========== V7: Exam Results ==========
  getExamResults() {
    return this._data.examResults || [];
  },

  saveExamResult(result) {
    if (!this._data.examResults) this._data.examResults = [];
    this._data.examResults.push(result);
    // Keep last 50 results
    if (this._data.examResults.length > 50) {
      this._data.examResults = this._data.examResults.slice(-50);
    }
    return this.saveData();
  },

  deleteExamResult(index) {
    if (!this._data.examResults) return;
    if (index >= 0 && index < this._data.examResults.length) {
      this._data.examResults.splice(index, 1);
      return this.saveData();
    }
  },

  clearAllExamResults() {
    this._data.examResults = [];
    return this.saveData();
  },

  // ========== V7.2: AI Quiz Records ==========
  getQuizRecords() { return this._data.aiQuizRecords || []; },

  saveQuizRecord(record) {
    if (!this._data.aiQuizRecords) this._data.aiQuizRecords = [];
    this._data.aiQuizRecords.unshift(record); // newest first
    if (this._data.aiQuizRecords.length > 50) this._data.aiQuizRecords = this._data.aiQuizRecords.slice(0, 50);
    return this.saveData();
  },

  deleteQuizRecord(recordId) {
    if (!this._data.aiQuizRecords) return;
    this._data.aiQuizRecords = this._data.aiQuizRecords.filter(function(r) { return r.id !== recordId; });
    return this.saveData();
  },

  getQuizRecord(id) {
    return (this._data.aiQuizRecords || []).find(function(r) { return r.id === id; });
  },

  // ========== V7: Reward System (灵动模式) ==========
  _getReward() {
    if (!this._data.reward) {
      this._data.reward = {
        streak: { current: 0, longest: 0, lastStudyDate: null },
        xp: { total: 0, level: 1 },
        achievements: [],
        newAchievements: []
      };
    }
    // Ensure all sub-objects exist
    if (!this._data.reward.streak) this._data.reward.streak = { current: 0, longest: 0, lastStudyDate: null };
    if (!this._data.reward.xp) this._data.reward.xp = { total: 0, level: 1 };
    if (!this._data.reward.achievements) this._data.reward.achievements = [];
    if (!this._data.reward.newAchievements) this._data.reward.newAchievements = [];
    return this._data.reward;
  },

  getRewardData() {
    return this._getReward();
  },

  getStreak() {
    return this._getReward().streak;
  },

  getXP() {
    return this._getReward().xp;
  },

  getAchievements() {
    return this._getReward().achievements;
  },

  getNewAchievements() {
    return this._getReward().newAchievements;
  },

  clearNewAchievements() {
    this._getReward().newAchievements = [];
    return this.saveData();
  },

  async addXP(amount) {
    const xp = this._getReward().xp;
    const oldLevel = xp.level;
    xp.total += amount;
    // Level thresholds
    const thresholds = [0, 200, 500, 1000, 2000, 3500, 5500, 8000, 11000, 15000, 20000, 26000, 33000, 41000, 50000, 60000, 75000, 90000, 110000, 150000];
    for (let lvl = thresholds.length - 1; lvl >= 1; lvl--) {
      if (xp.total >= thresholds[lvl]) {
        xp.level = lvl + 1; // Level 1-based
        break;
      }
    }
    const leveledUp = xp.level > oldLevel;
    await this.saveData();
    return { xp: xp, leveledUp, oldLevel, newLevel: xp.level };
  },

  getLevelInfo(level) {
    const names = ['', '🌱 初学者', '📖 勤奋者', '✏️ 练习生', '🎯 专注者', '💪 进阶者',
                   '📚 学者', '🎓 博学者', '🧠 智者', '⚡ 精英', '💫 达人',
                   '🏅 专家', '🌟 大师', '💎 宗师', '🔮 贤者', '🏆 冠军',
                   '👑 传奇', '🌈 神话', '🚀 超凡', '🌠 至尊', '✨ 不朽'];
    const thresholds = [0, 200, 500, 1000, 2000, 3500, 5500, 8000, 11000, 15000, 20000, 26000, 33000, 41000, 50000, 60000, 75000, 90000, 110000, 150000, Infinity];
    return {
      name: names[level] || names[1],
      currentXP: this.getXP().total,
      nextLevelXP: thresholds[level] || Infinity
    };
  },

  async updateStreak() {
    const streak = this._getReward().streak;
    const today = new Date().toISOString().split('T')[0];
    if (streak.lastStudyDate === today) return streak; // Already recorded today
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (streak.lastStudyDate === yesterday) {
      streak.current++;
    } else if (streak.lastStudyDate && streak.lastStudyDate !== today) {
      streak.current = 1; // Reset streak
    } else {
      streak.current = Math.max(1, streak.current || 0);
    }
    streak.lastStudyDate = today;
    if (streak.current > (streak.longest || 0)) {
      streak.longest = streak.current;
    }
    await this.saveData();
    return streak;
  },

  async unlockAchievement(achievementId) {
    const reward = this._getReward();
    if (reward.achievements.includes(achievementId)) return null; // Already unlocked
    reward.achievements.push(achievementId);
    reward.newAchievements.push(achievementId);
    // Only keep last 5 new achievements
    if (reward.newAchievements.length > 5) {
      reward.newAchievements = reward.newAchievements.slice(-5);
    }
    await this.saveData();
    return achievementId;
  },

  hasAchievement(id) {
    return this._getReward().achievements.includes(id);
  }
};

/**
 * 薄弱点分析页面 + 考试记录 (V7)
 * 双标签：错题回顾 | 考试记录
 */
const WeakpointsPage = {
  _activeTab: 'weakpoints', // 'weakpoints' | 'examHistory' | 'aiQuizHistory'

  render() {
    const tabWeakClass = this._activeTab === 'weakpoints' ? 'tab-active' : '';
    const tabExamClass = this._activeTab === 'examHistory' ? 'tab-active' : '';
    const tabAIQuizClass = this._activeTab === 'aiQuizHistory' ? 'tab-active' : '';

    const tabBar = `
      <div style="display:flex;gap:0;margin-bottom:20px;border-bottom:2px solid var(--border);">
        <div class="tab-item ${tabWeakClass}" data-tab="weakpoints" onclick="WeakpointsPage.switchTab('weakpoints')"
             style="padding:10px 20px;cursor:pointer;font-size:14px;font-weight:600;color:${this._activeTab === 'weakpoints' ? 'var(--primary)' : 'var(--text-hint)'};border-bottom:${this._activeTab === 'weakpoints' ? '2px solid var(--primary)' : '2px solid transparent'};margin-bottom:-2px;transition:all 0.2s;">
          💕 ${I18n.t('weakpoints')}
        </div>
        <div class="tab-item ${tabExamClass}" data-tab="examHistory" onclick="WeakpointsPage.switchTab('examHistory')"
             style="padding:10px 20px;cursor:pointer;font-size:14px;font-weight:600;color:${this._activeTab === 'examHistory' ? 'var(--primary)' : 'var(--text-hint)'};border-bottom:${this._activeTab === 'examHistory' ? '2px solid var(--primary)' : '2px solid transparent'};margin-bottom:-2px;transition:all 0.2s;">
          📋 ${I18n.t('examHistory')}
        </div>
        <div class="tab-item ${tabAIQuizClass}" data-tab="aiQuizHistory" onclick="WeakpointsPage.switchTab('aiQuizHistory')"
             style="padding:10px 20px;cursor:pointer;font-size:14px;font-weight:600;color:${this._activeTab === 'aiQuizHistory' ? 'var(--primary)' : 'var(--text-hint)'};border-bottom:${this._activeTab === 'aiQuizHistory' ? '2px solid var(--primary)' : '2px solid transparent'};margin-bottom:-2px;transition:all 0.2s;">
          🤖 AI出题记录
        </div>
      </div>
    `;

    let contentHtml = '';
    if (this._activeTab === 'weakpoints') {
      contentHtml = this._renderWeakpointsTab();
    } else if (this._activeTab === 'examHistory') {
      contentHtml = this._renderExamHistoryTab();
    } else {
      contentHtml = this._renderAIQuizHistoryTab();
    }

    return tabBar + contentHtml;
  },

  switchTab(tab) {
    this._activeTab = tab;
    App.refresh();
  },

  // ==================== 错题回顾 Tab ====================

  _renderWeakpointsTab() {
    const weakPoints = Store.getWeakPoints();
    // V7.2: AI weekly suggestion
    var aiSuggestionHtml = '';
    if (Utils.isAdvancedMode() && Utils.isAIConfigured()) {
      var cachedSuggestion = '';
      try {
        var sugData = JSON.parse(localStorage.getItem('aiWeeklySuggestion')||'{}');
        var weekKey = new Date().toISOString().split('T')[0].substring(0,7)+'-W'+Math.ceil(new Date().getDate()/7);
        if (sugData.weekKey === weekKey && sugData.text) {
          cachedSuggestion = sugData.text;
        }
      } catch(e) {}
      if (cachedSuggestion) {
        aiSuggestionHtml = '<div class="card mb-md" style="border-left:4px solid #7C3AED;padding:12px;"><div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;"><span style="font-size:16px;">🧠</span><span style="font-size:13px;font-weight:600;">AI 学习建议</span></div><p style="font-size:12px;color:var(--text-secondary);line-height:1.6;">'+Utils.escapeHtml(cachedSuggestion)+'</p><button class="btn btn-text btn-sm" onclick="WeakpointsPage._refreshAISuggestion()" style="font-size:11px;color:var(--primary);">🔄 刷新建议</button></div>';
      } else {
        var getStats = function() {
          var totalSec = 0, totalAns = 0, correctAns = 0;
          var stats = Store.getDailyStats(); var now = new Date();
          for (var i = 0; i < 7; i++) { var d = new Date(now); d.setDate(d.getDate()-i); var ds = d.toISOString().split('T')[0]; var s = stats.find(function(x){return x.date===ds;}); if(s){totalSec+=s.studySeconds||0;totalAns+=s.totalAnswers||0;correctAns+=s.correctAnswers||0;} }
          var wps = Store.getWeakPoints(); var wa = wps.slice(0,5).map(function(w){return w.text;}).join('、')||'无';
          return {totalSeconds:totalSec,totalAnswers:totalAns,accuracy:totalAns>0?Math.round(correctAns/totalAns*100):0,weakAreas:wa,streak:Store.getStreak().current||0};
        };
        (function(self){
          var sd = getStats();
          Utils.aiWeeklySuggestion(sd).then(function(msg){
            var wk = new Date().toISOString().split('T')[0].substring(0,7)+'-W'+Math.ceil(new Date().getDate()/7);
            localStorage.setItem('aiWeeklySuggestion',JSON.stringify({weekKey:wk,text:msg}));
            App.refresh();
          }).catch(function(){});
        })(this);
      }
    }
    const cards = Store.getCards();
    const totalBlanks = cards.reduce((sum, c) => sum + (c.blanks ? c.blanks.length : 0), 0);
    const avgErrorRate = weakPoints.length > 0
      ? Math.round(weakPoints.reduce((sum, wp) => sum + wp.errorRate, 0) / weakPoints.length)
      : 0;

    let listHtml = '';
    if (weakPoints.length > 0) {
      listHtml = weakPoints.map(wp => `
        <div class="card" style="display:flex;align-items:center;gap:16px;padding:14px 16px;">
          <div style="flex:1;min-width:0;">
            <div style="font-size:14px;font-weight:500;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              ${Utils.escapeHtml(wp.cardTitle)}
            </div>
            <div style="font-size:13px;color:var(--text-secondary);margin-bottom:4px;">
              挖空: "${Utils.escapeHtml(Utils.truncateText(wp.text, 30))}"
            </div>
            <div class="card-meta" style="margin-bottom:4px;">
              <span>${I18n.t('correctUnit')} ${wp.correctCount} ${I18n.t('unitTimes')}</span>
              <span>${I18n.t('wrongUnit')} ${wp.wrongCount} ${I18n.t('unitTimes')}</span>
            </div>
            <div class="progress-bar">
              <div class="progress-bar-fill red" style="width:${wp.errorRate}%"></div>
            </div>
          </div>
          <div style="text-align:center;min-width:60px;">
            <div style="font-size:24px;font-weight:700;color:#FA5151;">${wp.errorRate}%</div>
            <div style="font-size:11px;color:var(--text-hint);">${I18n.t('errorRate')}</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="WeakpointsPage.reviewWeakPoint('${wp.cardId}', ${wp.blankIndex})">
            ${I18n.t('reviewNow')}
          </button>
        </div>
      `).join('');
    } else {
      listHtml = `
        <div class="empty-state">
          <div class="empty-icon">🎉</div>
          <div class="empty-text">${I18n.t('noWeakpoints')}</div>
          <div style="font-size:12px;color:var(--text-hint);">
            ${totalBlanks === 0 ? I18n.t('noWeakpointsHint2') : I18n.t('noWeakpointsHint')}
          </div>
        </div>
      `;
    }

    // Learning chart
    const chartHtml = this._renderLearningChart();

    return `
      <!-- V7.2: AI Weekly Suggestion -->
      ${aiSuggestionHtml}

      <!-- 学习趋势图表 -->
      <div class="card mb-md">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
          <h3 style="font-size:15px;font-weight:600;margin:0;">📈 ${I18n.t('learnTrend')}</h3>
          <button class="btn btn-icon btn-sm" onclick="WeakpointsPage.refreshData()" title="${I18n.t('refresh')}" style="font-size:14px;padding:2px 6px;">${I18n.t('refresh')}</button>
        </div>
        ${chartHtml}
      </div>

      <!-- 统计卡片 -->
      <div class="grid-3 mb-md">
        <div class="card" style="text-align:center;">
          <div style="font-size:28px;font-weight:700;color:#FA5151;">${weakPoints.length}</div>
          <div style="font-size:13px;color:var(--text-secondary);">${I18n.t('weakBlanksCount')}</div>
        </div>
        <div class="card" style="text-align:center;">
          <div style="font-size:28px;font-weight:700;color:var(--text-primary);">${totalBlanks}</div>
          <div style="font-size:13px;color:var(--text-secondary);">${I18n.t('totalBlanksCount')}</div>
        </div>
        <div class="card" style="text-align:center;">
          <div style="font-size:28px;font-weight:700;color:${avgErrorRate > 50 ? '#FA5151' : 'var(--primary)'};">${avgErrorRate}%</div>
          <div style="font-size:13px;color:var(--text-secondary);">${I18n.t('avgErrorRate')}</div>
        </div>
      </div>

      <!-- 说明 -->
      <div style="font-size:13px;color:var(--text-hint);margin-bottom:16px;">
        ${I18n.t('weakpointsDesc')}
      </div>

      <!-- 薄弱点列表 -->
      <div class="flex flex-col gap-sm">
        ${listHtml}
      </div>
    `;
  },

  _renderLearningChart() {
    const stats = Store.getDailyStats();
    const days = 14;
    const today = new Date();
    const labels = [];
    const studyData = [];
    const accuracyData = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const label = (d.getMonth() + 1) + '/' + d.getDate();
      labels.push(label);
      const dayStats = stats.find(s => s.date === dateStr);
      if (dayStats) {
        studyData.push(Math.round(dayStats.studySeconds / 60));
        accuracyData.push(dayStats.totalAnswers > 0
          ? Math.round((dayStats.correctAnswers / dayStats.totalAnswers) * 100)
          : null);
      } else {
        studyData.push(0);
        accuracyData.push(null);
      }
    }

    const maxStudy = Math.max(...studyData, 1);
    const chartW = 640, chartH = 160, padL = 38, padR = 8, padT = 14, padB = 28;
    const barW = Math.max(8, Math.floor((chartW - padL - padR) / days - 4));
    const barGap = Math.floor((chartW - padL - padR - barW * days) / (days + 1));

    // Bar chart for daily study time
    let barSvg = '';
    for (let i = 0; i < days; i++) {
      const barH = studyData[i] > 0 ? Math.max(2, (studyData[i] / maxStudy) * (chartH - padT - padB)) : 0;
      const x = padL + barGap + i * (barW + barGap);
      const y = chartH - padB - barH;
      const color = studyData[i] > 0 ? 'var(--primary)' : 'var(--border)';
      barSvg += `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="2" fill="${color}" opacity="0.85">
        <title>${labels[i]}: ${studyData[i]}分钟</title></rect>`;
    }

    // Y-axis labels
    barSvg += `<text x="${padL - 4}" y="${padT + 10}" text-anchor="end" font-size="10" fill="var(--text-hint)">${maxStudy}分</text>`;
    barSvg += `<text x="${padL - 4}" y="${chartH - padB + 4}" text-anchor="end" font-size="10" fill="var(--text-hint)">0</text>`;

    // X-axis date labels — show every day's date
    for (let i = 0; i < days; i++) {
      const x = padL + barGap + i * (barW + barGap) + barW / 2;
      barSvg += `<text x="${x}" y="${chartH - 4}" text-anchor="middle" font-size="8" fill="var(--text-hint)" transform="rotate(-45,${x},${chartH - 6})">${labels[i]}</text>`;
    }

    const barChartHtml = `
      <div style="font-size:12px;color:var(--text-secondary);margin-bottom:4px;">📊 ${I18n.t('dailyStudyTime')}</div>
      <svg width="100%" viewBox="0 0 ${chartW} ${chartH}" style="max-width:${chartW}px;overflow:visible;">
        <line x1="${padL}" y1="${chartH - padB}" x2="${chartW - padR}" y2="${chartH - padB}" stroke="var(--border)" stroke-width="1"/>
        ${barSvg}
      </svg>
    `;

    // Line chart for daily accuracy — smooth Bezier curve with prominent dots
    const validPoints = accuracyData.filter(v => v !== null);
    const maxAcc = validPoints.length > 0 ? Math.max(100, Math.max(...validPoints)) : 100;
    let linePath = '';
    let dotSvg = '';
    let prevX = null, prevY = null;
    let isNewSegment = true;
    for (let i = 0; i < days; i++) {
      if (accuracyData[i] === null) { prevX = null; prevY = null; isNewSegment = true; continue; }
      const x = padL + barGap + i * (barW + barGap) + barW / 2;
      const y = chartH - padB - (accuracyData[i] / maxAcc) * (chartH - padT - padB);
      if (isNewSegment) {
        linePath += `M${x},${y}`;
        isNewSegment = false;
      } else if (prevX !== null && prevY !== null) {
        const dx = x - prevX;
        const cp1x = prevX + dx * 0.5;
        const cp2x = x - dx * 0.5;
        linePath += ` C${cp1x},${prevY} ${cp2x},${y} ${x},${y}`;
      }
      prevX = x; prevY = y;
      dotSvg += `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--primary)" stroke="#fff" stroke-width="1.5">
        <title>${labels[i]}: ${accuracyData[i]}%</title></circle>`;
      dotSvg += `<text x="${x}" y="${y - 8}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--primary)">${accuracyData[i]}%</text>`;
    }

    let accYLabels = '';
    for (let pct = 0; pct <= 100; pct += 50) {
      const y = chartH - padB - (pct / maxAcc) * (chartH - padT - padB);
      accYLabels += `<text x="${padL - 4}" y="${y + 3}" text-anchor="end" font-size="10" fill="var(--text-hint)">${pct}%</text>`;
    }

    let accXLabels = '';
    for (let i = 0; i < days; i++) {
      if (accuracyData[i] === null) continue;
      const x = padL + barGap + i * (barW + barGap) + barW / 2;
      accXLabels += `<text x="${x}" y="${chartH - 4}" text-anchor="middle" font-size="8" fill="var(--text-hint)" transform="rotate(-45,${x},${chartH - 6})">${labels[i]}</text>`;
    }

    const lineChartHtml = (validPoints.length >= 2 && linePath) ? `
      <div style="font-size:12px;color:var(--text-secondary);margin-bottom:4px;margin-top:20px;">📈 ${I18n.t('dailyAccuracy')}</div>
      <svg width="100%" viewBox="0 0 ${chartW} ${chartH}" style="max-width:${chartW}px;overflow:visible;">
        <line x1="${padL}" y1="${chartH - padB}" x2="${chartW - padR}" y2="${chartH - padB}" stroke="var(--border)" stroke-width="1"/>
        ${accYLabels}
        ${accXLabels}
        <path d="${linePath} L${prevX},${chartH - padB} L${padL + barGap + barW/2},${chartH - padB} Z" fill="rgba(7,193,96,0.08)" stroke="none"/>
        <path d="${linePath}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        ${dotSvg}
      </svg>
    ` : (validPoints.length === 1 ? `<div style="font-size:12px;color:var(--text-hint);text-align:center;padding:20px;">📈 仅有1天数据，继续学习将生成曲线图表</div>` : `<div style="font-size:12px;color:var(--text-hint);text-align:center;padding:20px;">${I18n.t('noData')}</div>`);

    return barChartHtml + lineChartHtml;
  },

  // ==================== 考试记录 Tab ====================

  _renderExamHistoryTab() {
    const results = Store.getExamResults();
    if (!results || results.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <div class="empty-text">${I18n.t('examHistoryEmpty')}</div>
        </div>
      `;
    }

    // Reverse to show newest first
    const list = [...results].reverse();
    const rowsHtml = list.map((r, displayIdx) => {
      const realIdx = results.length - 1 - displayIdx;
      const date = new Date(r.date);
      const dateStr = date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) + ' ' +
                      date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      const timeStr = r.timeTaken >= 60
        ? Math.floor(r.timeTaken / 60) + '分' + (r.timeTaken % 60) + '秒'
        : r.timeTaken + '秒';
      let gradeEmoji;
      if (r.score >= 90) gradeEmoji = '🏆';
      else if (r.score >= 75) gradeEmoji = '👍';
      else if (r.score >= 60) gradeEmoji = '📚';
      else gradeEmoji = '💪';

      return `<div style="display:flex;align-items:center;padding:12px 14px;border-bottom:1px solid var(--border-light);gap:12px;background:var(--bg-card);border-radius:6px;margin-bottom:6px;">
        <div style="font-size:28px;min-width:36px;text-align:center;">${gradeEmoji}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${Utils.escapeHtml(r.cardTitle || I18n.t('noTitle'))}</div>
          <div style="font-size:11px;color:var(--text-hint);">
            ${dateStr} · ${timeStr} · ✅${r.correctCount}/${r.totalBlanks}
            ${r.violations > 0 ? ' · ⚠' + r.violations + '次违规' : ''}
          </div>
        </div>
        <div style="font-size:20px;font-weight:700;color:var(--primary);min-width:48px;text-align:center;">${r.score}<span style="font-size:13px;">分</span></div>
        <button class="btn btn-sm" onclick="WeakpointsPage._viewExamDetail(${realIdx})" style="font-size:11px;padding:4px 10px;background:var(--bg-hover);color:var(--text-secondary);border:1px solid var(--border);">${I18n.t('examHistoryView')}</button>
        <button class="btn btn-sm" onclick="WeakpointsPage._deleteExamRecord(${realIdx})" style="font-size:11px;padding:4px 10px;color:#FA5151;background:rgba(250,81,81,0.08);border:1px solid rgba(250,81,81,0.2);">${I18n.t('examHistoryDelete')}</button>
      </div>`;
    }).join('');

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
        <div>
          <span style="font-size:14px;font-weight:600;">共 ${results.length} 条记录</span>
        </div>
        <button class="btn btn-sm" onclick="WeakpointsPage._clearAllExamHistory()" style="font-size:11px;background:#FA5151;color:white;border:none;padding:4px 12px;">
          ${I18n.t('examHistoryClearAll')}
        </button>
      </div>
      <div style="max-height:500px;overflow-y:auto;">
        ${rowsHtml}
      </div>
    `;
  },

  _viewExamDetail(index) {
    const results = Store.getExamResults();
    if (!results || !results[index]) return;
    const r = results[index];
    const timeStr = r.timeTaken >= 60
      ? Math.floor(r.timeTaken / 60) + '分' + (r.timeTaken % 60) + '秒'
      : r.timeTaken + '秒';
    let gradeEmoji, gradeText;
    if (r.score >= 90) { gradeEmoji = '🏆'; gradeText = '优秀'; }
    else if (r.score >= 75) { gradeEmoji = '👍'; gradeText = '良好'; }
    else if (r.score >= 60) { gradeEmoji = '📚'; gradeText = '及格'; }
    else { gradeEmoji = '💪'; gradeText = '需努力'; }

    let detailsHtml = '';
    if (r.details && r.details.length > 0) {
      detailsHtml = `
        <div style="max-height:200px;overflow-y:auto;margin-top:8px;">
          <table style="width:100%;font-size:11px;border-collapse:collapse;">
            ${r.details.map((d, i) => `
              <tr style="border-bottom:1px solid var(--border-light);${d.isCorrect ? '' : 'background:rgba(250,81,81,0.05);'}">
                <td style="padding:4px 6px;color:var(--text-hint);">#${i + 1}</td>
                <td style="padding:4px 6px;${d.isCorrect ? 'color:#07C160;' : 'color:#FA5151;text-decoration:line-through;'}">${Utils.escapeHtml(d.userAnswer) || '(未作答)'}</td>
                <td style="padding:4px 6px;">${Utils.escapeHtml(d.correctAnswer)}</td>
                <td style="padding:4px 6px;text-align:center;">${d.isCorrect ? '✅' : '❌'}</td>
              </tr>
            `).join('')}
          </table>
        </div>
      `;
    }

    Utils.showModal('📋 考试详情', `
      <div style="text-align:center;padding:8px;">
        <div style="font-size:40px;">${gradeEmoji}</div>
        <div style="font-size:28px;font-weight:700;color:var(--primary);">${r.score}<span style="font-size:16px;">分</span> · ${gradeText}</div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${Utils.escapeHtml(r.cardTitle || '')}</div>
        <div style="font-size:11px;color:var(--text-hint);margin-top:8px;">
          ✅ ${r.correctCount}/${r.totalBlanks} · ⏱ ${timeStr} · ⚠ ${r.violations || 0}次违规
        </div>
        ${detailsHtml}
      </div>
    `, () => {}, I18n.t('confirm'));
  },

  _deleteExamRecord(index) {
    Utils.showModal(I18n.t('confirm'), `
      <p style="text-align:center;padding:8px;">${I18n.t('examHistoryDeleteConfirm')}</p>
    `, () => {
      Store.deleteExamResult(index);
      this._refreshExamHistory();
      Utils.showToast('考试记录已删除', 'success');
    }, I18n.t('confirm'));
  },

  _clearAllExamHistory() {
    const results = Store.getExamResults();
    if (!results || results.length === 0) return;
    Utils.showModal(I18n.t('confirm'), `
      <p style="text-align:center;padding:8px;">${I18n.t('examHistoryClearAllConfirm')}</p>
    `, () => {
      Store.clearAllExamResults();
      this._refreshExamHistory();
      Utils.showToast('全部考试记录已清空', 'success');
    }, I18n.t('confirm'));
  },

  _refreshExamHistory() {
    this._activeTab = 'examHistory';
    App.refresh();
  },

  // ==================== Common ====================

  init() {
    App.updateWeakpointsBadge();
  },

  refreshData() {
    App.refresh();
    Utils.showToast(I18n.t('weakpointsRefreshed'), 'success');
  },

  // V7.2: Refresh AI weekly suggestion
  _refreshAISuggestion() {
    if (!Utils.isAIConfigured()) { Utils.showToast('请先配置 AI API Key','error'); return; }
    Utils.showToast('⏳ AI 正在生成学习建议...','');
    var self = this;
    var getStats = function() {
      var totalSec = 0, totalAns = 0, correctAns = 0;
      var stats = Store.getDailyStats(); var now = new Date();
      for (var i = 0; i < 7; i++) { var d = new Date(now); d.setDate(d.getDate()-i); var ds = d.toISOString().split('T')[0]; var s = stats.find(function(x){return x.date===ds;}); if(s){totalSec+=s.studySeconds||0;totalAns+=s.totalAnswers||0;correctAns+=s.correctAnswers||0;} }
      var wps = Store.getWeakPoints(); var wa = wps.slice(0,5).map(function(w){return w.text;}).join('、')||'无';
      return {totalSeconds:totalSec,totalAnswers:totalAns,accuracy:totalAns>0?Math.round(correctAns/totalAns*100):0,weakAreas:wa,streak:Store.getStreak().current||0};
    };
    var sd = getStats();
    Utils.aiWeeklySuggestion(sd).then(function(msg) {
      var wk = new Date().toISOString().split('T')[0].substring(0,7)+'-W'+Math.ceil(new Date().getDate()/7);
      localStorage.setItem('aiWeeklySuggestion', JSON.stringify({weekKey: wk, text: msg}));
      App.refresh();
      Utils.showToast('✅ AI学习建议已更新','success');
    }).catch(function(err) {
      Utils.showToast('❌ '+Utils.escapeHtml(err.message||'生成失败'),'error');
    });
  },

  async reviewWeakPoint(cardId, blankIndex) {
    // V7.2 Fix: Use fresh session to avoid conflict with saved archive progress
    StudyPage.openCardWithMode(cardId, 'dictation', false, blankIndex, true);
  },

  // ==================== AI出题记录 Tab ====================

  _renderAIQuizHistoryTab() {
    var records = Store.getQuizRecords();
    if (!records || records.length === 0) {
      return '<div class="empty-state"><div class="empty-icon">🤖</div><div class="empty-text">暂无AI出题记录</div><div style="font-size:12px;color:var(--text-hint);">完成AI出题后可在此查看历史记录</div></div>';
    }
    var self = this;
    var html = records.map(function(r, i) {
      var types = (r.questions||[]).reduce(function(a,q){a[q.type||'choice']=(a[q.type||'choice']||0)+1;return a;},{});
      var typeStr = (types.fill?'📝'+types.fill:'' )+(types.choice?' 🔤'+types.choice:'' )+(types.dictation?' ✏️'+types.dictation:'');
      return '<div class="card" style="padding:12px;cursor:pointer;border-left:3px solid '+(r.pct>=80?'#07C160':r.pct>=60?'#FFC107':'#FA5151')+';margin-bottom:8px;" onclick="WeakpointsPage._viewAIQuizRecord(\''+r.id+'\')">'+
        '<div style="display:flex;align-items:center;justify-content:space-between;">'+
          '<div><div style="font-size:13px;font-weight:500;">'+Utils.escapeHtml(r.cardTitle||'未知卡片')+'</div>'+
          '<div style="font-size:11px;color:var(--text-hint);">'+Utils.formatDate(r.createdAt)+' · '+typeStr+' · '+(r.total||0)+'题</div></div>'+
          '<div style="text-align:right;"><div style="font-size:16px;font-weight:700;color:'+(r.pct>=80?'#07C160':r.pct>=60?'#FFC107':'#FA5151')+';">'+r.score+'/'+r.total+'</div>'+
          '<div style="font-size:11px;color:var(--text-hint);">'+(r.pct||0)+'%</div></div>'+
        '</div>'+
        '<div style="margin-top:6px;display:flex;gap:4px;">'+
          '<button class="btn btn-text btn-sm" onclick="event.stopPropagation();WeakpointsPage._deleteAIQuizRecord(\''+r.id+'\')" style="font-size:11px;color:#FA5151;">🗑 删除</button>'+
        '</div>'+
      '</div>';
    }).join('');

    var mergeBtn = records.length >= 2 ? '<button class="btn btn-sm" onclick="WeakpointsPage._mergeAIQuizRecords()" style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;font-size:12px;">🔄 汇总重新出题</button>' : '';

    return '<div><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;"><div><span style="font-size:14px;font-weight:600;">共 ' + records.length + ' 条记录</span></div>'+mergeBtn+'</div>'+
      '<div style="max-height:500px;overflow-y:auto;">'+html+'</div></div>';
  },

  _viewAIQuizRecord(id) {
    var r = Store.getQuizRecord(id);
    if (!r) return;
    var items = (r.questions||[]).map(function(q,i){
      var ua = (r.userAnswers||[])[i]||'未答';
      var isCorrect = q.type==='fill'||q.type==='dictation'
        ? (ua||'').replace(/\s+/g,'').toLowerCase() === (q.answer||'').replace(/\s+/g,'').toLowerCase()
        : ua === q.answer;
      return '<div style="padding:8px 12px;margin-bottom:6px;background:var(--bg-main);border-radius:8px;border-left:4px solid '+(isCorrect?'#07C160':'#FA5151')+';font-size:13px;">'+
        '<div style="font-weight:500;">'+(i+1)+'. '+Utils.escapeHtml((q.type==='fill'?q.sentence:q.type==='dictation'?q.hint:q.question)||'')+'</div>'+
        '<div style="margin-top:2px;font-size:11px;color:var(--text-hint);">答案: <b style="color:#07C160;">'+Utils.escapeHtml(q.answer||'')+'</b> | 你的: <b style="color:'+(isCorrect?'#07C160':'#FA5151')+';">'+Utils.escapeHtml(ua)+'</b></div>'+
        (q.explanation?'<div style="font-size:11px;color:var(--text-hint);margin-top:2px;">💡 '+Utils.escapeHtml(q.explanation)+'</div>':'')+
      '</div>';
    }).join('');
    Utils.showModal('📋 出题记录详情',
      '<div style="margin-bottom:8px;font-size:13px;"><b>'+Utils.escapeHtml(r.cardTitle||'')+'</b> · '+Utils.formatDate(r.createdAt)+' · 得分 '+r.score+'/'+r.total+' ('+(r.pct||0)+'%)</div>'+
      '<div style="max-height:50vh;overflow-y:auto;">'+items+'</div>',
      function(){}, '关闭');
  },

  _deleteAIQuizRecord(id) {
    Utils.showModal('确认删除','<p>确定删除这条AI出题记录吗？此操作不可恢复。</p>',function(){
      Store.deleteQuizRecord(id);
      WeakpointsPage._activeTab = 'aiQuizHistory';
      App.refresh();
      Utils.showToast('记录已删除','success');
    },'确认删除');
  },

  _mergeAIQuizRecords() {
    var records = Store.getQuizRecords();
    if (records.length < 2) { Utils.showToast('至少需要2条记录才能汇总','error'); return; }
    if (!Utils.isAIConfigured()) { Utils.showToast('请先配置 AI API Key','error'); return; }
    var allContent = records.map(function(r){return r.cardTitle+'\n'+(r.questions||[]).map(function(q){return q.question||q.sentence||q.hint||'';}).join('\n');}).join('\n\n');
    Utils.showToast('⏳ AI 正在基于'+records.length+'条记录汇总出题...','');
    var qs = (function(){try{return JSON.parse(localStorage.getItem('aiQuizSettings')||'{"count":8,"fill":3,"choice":3,"dictation":2}');}catch(e){return{count:8,fill:3,choice:3,dictation:2};}})();
    var self = this;
    Utils.aiGenerateQuiz(allContent, '汇总出题('+records.length+'条)', qs.count, {fill:qs.fill,choice:qs.choice,dictation:qs.dictation,total:qs.count}).then(function(questions){
      self._showMergedQuiz(questions);
    }).catch(function(err){Utils.showToast('❌ '+err.message,'error');});
  },

  _showMergedQuiz(questions) {
    var overlay = Utils.showModal('🔄 汇总出题 ('+questions.length+'题)','<div id="merged-quiz-content"></div>',function(){},'关闭');
    var answers = new Array(questions.length).fill(null);
    var idx = 0;
    var self = this;
    function renderQ(){
      if (idx>=questions.length){showResults();return;}
      var q=questions[idx];var typeLabel=q.type==='fill'?'📝 填空':q.type==='dictation'?'✏️ 默写':'🔤 选择';
      var body=overlay.querySelector('.modal-body');
      var qHtml='<div style="font-size:11px;color:var(--text-hint);margin-bottom:6px;">'+typeLabel+' · '+(idx+1)+'/'+questions.length+'</div>';
      if(q.type==='fill') qHtml+='<div style="font-size:14px;font-weight:600;margin-bottom:8px;">'+Utils.escapeHtml(q.sentence||q.question)+'</div>'+(q.hint?'<div style="font-size:12px;color:var(--text-hint);margin-bottom:6px;">💡 '+Utils.escapeHtml(q.hint)+'</div>':'')+'<input type="text" class="input" id="mq-input" placeholder="输入答案" style="width:100%;">';
      else if(q.type==='dictation') qHtml+='<div style="font-size:13px;color:var(--text-hint);margin-bottom:6px;">📝 '+Utils.escapeHtml(q.hint||'请默写')+'</div>'+(q.context?'<div style="font-size:12px;background:var(--bg-main);padding:6px;border-radius:4px;margin-bottom:6px;">'+Utils.escapeHtml(q.context)+'</div>':'')+'<textarea class="input" id="mq-input" placeholder="在此默写..." style="width:100%;min-height:60px;resize:vertical;"></textarea>';
      else qHtml+='<div style="font-size:14px;font-weight:600;margin-bottom:12px;">'+Utils.escapeHtml(q.question)+'</div><div class="flex flex-col gap-sm" id="mq-options">'+(q.options||[]).map(function(o,oi){return'<div class="mq-opt" data-letter="'+String.fromCharCode(65+oi)+'" style="padding:8px 12px;background:var(--bg-main);border:2px solid var(--border);border-radius:6px;cursor:pointer;font-size:13px;">'+Utils.escapeHtml(o)+'</div>';}).join('')+'</div>';
      if(body)body.innerHTML=qHtml;
      var footer=overlay.querySelector('.modal-footer');
      if(footer)footer.innerHTML='<button class="btn btn-secondary" id="mq-prev-btn" '+(idx===0?'disabled':'')+'>◀</button><button class="btn btn-primary" id="mq-next-btn">'+(idx>=questions.length-1?'查看结果':'下一题 ▶')+'</button>';
      if(q.type==='choice'){
        var opts=body?.querySelector('#mq-options');
        if(opts)opts.addEventListener('click',function(e){var el=e.target.closest('.mq-opt');if(!el)return;opts.querySelectorAll('.mq-opt').forEach(function(o){o.style.borderColor='var(--border)';});el.style.borderColor='var(--primary)';answers[idx]=el.dataset.letter;});
      }
      document.getElementById('mq-next-btn')?.addEventListener('click',function(){
        if(q.type==='fill'||q.type==='dictation'){var inp=document.getElementById('mq-input');if(inp)answers[idx]=inp.value.trim();}
        idx++;renderQ();
      });
      document.getElementById('mq-prev-btn')?.addEventListener('click',function(){if(idx>0){idx--;renderQ();}});
    }
    function showResults(){
      var correct=0;questions.forEach(function(q,i){var ua=answers[i]||'';var ca=q.answer||'';if(q.type==='choice'){if(ua===ca)correct++;}else{ua=ua.replace(/\s+/g,'').toLowerCase();ca=ca.replace(/\s+/g,'').toLowerCase();if(ua===ca||(ua.length>1&&ca.indexOf(ua)>=0))correct++;}});
      var pct=Math.round(correct/questions.length*100);
      var body=overlay.querySelector('.modal-body');if(body)body.innerHTML='<div style="text-align:center;padding:16px;"><div style="font-size:48px;margin-bottom:8px;">'+(pct>=80?'🎉':pct>=60?'👍':'📚')+'</div><div style="font-size:24px;font-weight:700;color:#4ade80;">'+pct+'%</div><div style="font-size:14px;color:var(--text-secondary);">'+correct+'/'+questions.length+' 正确</div><div style="margin-top:12px;"><button class="btn btn-primary" id="mq-save-btn" style="background:#07C160;color:white;border:none;">💾 保存记录</button></div></div>';
      var footer=overlay.querySelector('.modal-footer');if(footer)footer.innerHTML='<button class="btn btn-primary confirm-btn">关闭</button>';
      overlay.querySelector('.confirm-btn')?.addEventListener('click',function(){overlay.remove();});
      document.getElementById('mq-save-btn')?.addEventListener('click',function(){
        Store.saveQuizRecord({id:'q'+Date.now().toString(36),cardId:'merged',cardTitle:'汇总出题('+questions.length+'题)',createdAt:new Date().toISOString(),questions:questions,userAnswers:answers,score:correct,total:questions.length,pct:pct});
        Utils.showToast('💾 汇总出题记录已保存','success');
        var saveBtn=document.getElementById('mq-save-btn');if(saveBtn){saveBtn.disabled=true;saveBtn.textContent='✅ 已保存';}
      });
    }
    renderQ();
  },
};


/**
 * 薄弱点分析页面 + 考试记录 (V7)
 * 双标签：错题回顾 | 考试记录
 */
const WeakpointsPage = {
  _activeTab: 'weakpoints', // 'weakpoints' | 'examHistory'

  render() {
    const tabWeakClass = this._activeTab === 'weakpoints' ? 'tab-active' : '';
    const tabExamClass = this._activeTab === 'examHistory' ? 'tab-active' : '';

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
      </div>
    `;

    let contentHtml = '';
    if (this._activeTab === 'weakpoints') {
      contentHtml = this._renderWeakpointsTab();
    } else {
      contentHtml = this._renderExamHistoryTab();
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
          <button class="btn btn-sm" onclick="event.stopPropagation();WeakpointsPage.aiErrorQuiz()" style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;font-size:11px;">🤖 AI错题出题</button>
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

  async reviewWeakPoint(cardId, blankIndex) {
    StudyPage.openCard(cardId, blankIndex, 'dictation', true);
  },

  // V7.2: AI error-focused quiz
  async aiErrorQuiz() {
    if (!Utils.isAdvancedMode()) { Utils.showToast('请先开启高级模式','error'); return; }
    if (!Utils.isAIConfigured()) { Utils.showToast('请先配置 AI API Key','error'); return; }
    var wps = Store.getWeakPoints();
    if (wps.length === 0) { Utils.showToast('没有薄弱点，无需针对性出题','error'); return; }
    var errorContent = wps.map(function(wp,i){ return (i+1)+'. 卡片:'+(wp.cardTitle||'')+' 错误词:'+(wp.text||'')+' 错误率:'+(wp.errorRate||0)+'%'; }).join('\n');
    Utils.showToast('⏳ AI 正在针对薄弱点生成题目...','');
    try {
      var qs = (function(){try{return JSON.parse(localStorage.getItem('aiQuizSettings')||'{"count":8,"fill":3,"choice":3,"dictation":2}');}catch(e){return{count:8,fill:3,choice:3,dictation:2};}})();
      // Generate quiz focused on error content
      var systemMsg = '你是智能出题助手。用户有以下薄弱环节，请针对性出题帮助巩固。\n返回JSON数组，每题含type(fill/choice/dictation)、对应字段和explanation。';
      var userMsg = '薄弱点：\n'+errorContent.substring(0,3000)+'\n\n生成'+qs.count+'道针对性练习题。';
      var result = await Utils.aiChat([{role:'system',content:systemMsg},{role:'user',content:userMsg}],{temperature:0.8,maxTokens:3000});
      var questions = []; try { var m = result.match(/\[[\s\S]*\]/); if(m) questions = JSON.parse(m[0]); } catch(e){}
      if (questions.length===0) throw new Error('AI返回为空');
      // Show quiz
      StudyPage._quizData = questions;
      StudyPage._quizIndex = 0;
      StudyPage._quizAnswers = new Array(questions.length).fill(null);
      var overlay = Utils.showModal('🎯 错题强化 ('+questions.length+'题)','<div id="err-quiz-content"></div>',function(){},'关闭');
      // Use a simplified quiz flow
      StudyPage._renderQuizQuestion(overlay);
    } catch(err) { Utils.showToast('❌ '+Utils.escapeHtml(err.message||'出题失败'),'error'); }
  }
};

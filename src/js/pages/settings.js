/**
 * Settings Page - Study UI customization + Review intervals
 */
const SettingsPage = {
  _reminderData: {
    list: [{ id: 'r1', enabled: true, hour: 9, minute: 0, daysOfWeek: [1,2,3,4,5], message: '' }],
    intervalReminder: { enabled: false, intervalMinutes: 30, message: '' }
  },

  render() {
    const settings = Store.settings;

    // Font family options
    const fontOptions = [
      '微软雅黑', '宋体', '黑体', '楷体', '仿宋',
      'Consolas', 'Courier New', 'Arial', 'Times New Roman'
    ].map(f => `<option value="${f}" ${settings.studyFontFamily === f ? 'selected' : ''}>${f}</option>`).join('');

    return `
      <div style="max-width:700px;margin:0 auto;">

        <!-- Study Appearance -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('studyAppearance')}</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:16px;">
            ${I18n.t('appearanceNote')}
          </p>

          <div class="flex flex-col gap-md">
            <!-- Dark Mode Toggle + Follow System (V7.2) -->
            <div style="padding:12px 0;border-bottom:1px solid var(--border-light);margin-bottom:4px;">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <div>
                  <div style="font-size:14px;font-weight:500;color:var(--text-primary);">${I18n.t('darkMode')}</div>
                  <div style="font-size:12px;color:var(--text-hint);">${I18n.t('darkModeDesc')}</div>
                </div>
                <label class="toggle-switch" id="dark-mode-toggle-wrapper">
                  <input type="checkbox" id="setting-dark-mode" ${settings.darkMode ? 'checked' : ''} onchange="SettingsPage.toggleDarkMode(this.checked)">
                  <span class="toggle-slider"></span>
                </label>
              </div>
              <!-- V7.2: Follow system option -->
              <div style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;color:var(--text-hint);">
                <input type="checkbox" id="setting-dark-follow-system" onchange="SettingsPage.toggleDarkFollowSystem(this.checked)" ${localStorage.getItem('darkFollowSystem') === '1' ? 'checked' : ''}>
                <span>🌓 跟随系统自动切换</span>
              </div>
            </div>
            <!-- Language -->
            <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--border-light);margin-bottom:4px;">
              <div>
                <div style="font-size:14px;font-weight:500;color:var(--text-primary);">${I18n.t('language')}</div>
                <div style="font-size:12px;color:var(--text-hint);">${I18n.t('languageDesc')}</div>
              </div>
              <div class="select-wrapper" style="width:140px;">
                <select id="setting-language" onchange="SettingsPage.changeLanguage(this.value)">
                  <option value="zh-CN" ${I18n._lang === 'zh-CN' ? 'selected' : ''}>${I18n.t('switchLangZh')}</option>
                  <option value="en-US" ${I18n._lang === 'en-US' ? 'selected' : ''}>${I18n.t('switchLangEn')}</option>
                </select>
              </div>
            </div>
            <!-- Font Size -->
            <div>
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">
                ${I18n.t('fontSize')}: <b id="font-size-val">${settings.studyFontSize}px</b>
              </label>
              <div style="display:flex;align-items:center;gap:12px;">
                <span style="font-size:12px;color:var(--text-hint);">12px</span>
                <input type="range" class="flex-1" id="setting-font-size"
                       min="12" max="32" step="1" value="${settings.studyFontSize}"
                       oninput="SettingsPage.updateFontSize(this.value)">
                <span style="font-size:12px;color:var(--text-hint);">32px</span>
                <input type="number" class="input input-number" id="setting-font-size-num"
                       min="12" max="32" value="${settings.studyFontSize}"
                       onchange="SettingsPage.updateFontSizeNum(this.value)">
              </div>
            </div>

            <!-- Font Color -->
            <div>
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">
                ${I18n.t('fontColor')}: <span id="font-color-val" style="display:inline-block;width:16px;height:16px;background:${settings.studyFontColor};border:1px solid var(--border);border-radius:2px;vertical-align:middle;"></span>
              </label>
              <div style="display:flex;align-items:center;gap:12px;">
                <input type="color" id="setting-font-color" value="${settings.studyFontColor}"
                       onchange="SettingsPage.updateFontColor(this.value)">
                <input type="text" class="input" id="setting-font-color-text"
                       value="${settings.studyFontColor}" style="width:100px;"
                       onchange="SettingsPage.updateFontColorText(this.value)">
              </div>
            </div>

            <!-- Font Family -->
            <div>
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">${I18n.t('fontFamily')}</label>
              <div class="select-wrapper">
                <select id="setting-font-family" onchange="SettingsPage.updateFontFamily(this.value)">
                  ${fontOptions}
                </select>
              </div>
            </div>

            <!-- Paragraph Spacing -->
            <div>
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">
                ${I18n.t('paragraphSpacing')}: <b id="para-margin-val">${settings.studyParagraphMargin}px</b>
              </label>
              <div style="display:flex;align-items:center;gap:12px;">
                <span style="font-size:12px;color:var(--text-hint);">0px</span>
                <input type="range" class="flex-1" id="setting-para-margin"
                       min="0" max="40" step="2" value="${settings.studyParagraphMargin}"
                       oninput="SettingsPage.updateParagraphMargin(this.value)">
                <span style="font-size:12px;color:var(--text-hint);">40px</span>
                <input type="number" class="input input-number" id="setting-para-margin-num"
                       min="0" max="40" value="${settings.studyParagraphMargin}"
                       onchange="SettingsPage.updateParagraphMarginNum(this.value)">
              </div>
            </div>

            <!-- Line Height -->
            <div>
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">
                ${I18n.t('lineHeight')}: <b id="line-height-val">${settings.studyLineHeight.toFixed(1)}</b>
              </label>
              <div style="display:flex;align-items:center;gap:12px;">
                <span style="font-size:12px;color:var(--text-hint);">1.0</span>
                <input type="range" class="flex-1" id="setting-line-height"
                       min="1.0" max="2.5" step="0.1" value="${settings.studyLineHeight}"
                       oninput="SettingsPage.updateLineHeight(this.value)">
                <span style="font-size:12px;color:var(--text-hint);">2.5</span>
                <input type="number" class="input input-number" id="setting-line-height-num"
                       min="1.0" max="2.5" step="0.1" value="${settings.studyLineHeight}"
                       onchange="SettingsPage.updateLineHeightNum(this.value)">
              </div>
            </div>

            <!-- V6: Smart Blank Density Range -->
            <div style="margin-top:8px;">
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:2px;">
                ${I18n.t('smartBlankDensity')}
              </label>
              <span style="font-size:11px;color:var(--text-hint);display:block;margin-bottom:10px;">${I18n.t('smartBlankDensityDesc')}</span>
              <!-- Min ratio -->
              <div style="margin-bottom:12px;">
                <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">
                  ${I18n.t('smartBlankMinRatio')}: <b id="smart-min-val">${settings.smartBlankMinRatio || 10}%</b>
                </label>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span style="font-size:11px;color:var(--text-hint);">5%</span>
                  <input type="range" class="flex-1" id="setting-smart-min"
                         min="5" max="40" step="5" value="${settings.smartBlankMinRatio || 10}"
                         oninput="SettingsPage.updateSmartBlankMin(this.value)">
                  <span style="font-size:11px;color:var(--text-hint);">40%</span>
                </div>
              </div>
              <!-- Max ratio -->
              <div>
                <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">
                  ${I18n.t('smartBlankMaxRatio')}: <b id="smart-max-val">${settings.smartBlankMaxRatio || 50}%</b>
                </label>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span style="font-size:11px;color:var(--text-hint);">20%</span>
                  <input type="range" class="flex-1" id="setting-smart-max"
                         min="20" max="80" step="5" value="${settings.smartBlankMaxRatio || 50}"
                         oninput="SettingsPage.updateSmartBlankMax(this.value)">
                  <span style="font-size:11px;color:var(--text-hint);">80%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Preview -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px;">${I18n.t('preview')}</h3>
          <div id="preview-area" style="padding:16px;background:var(--bg-main);border-radius:var(--radius-sm);
               font-size:${settings.studyFontSize}px;
               color:${settings.studyFontColor};
               font-family:${settings.studyFontFamily}, 'Microsoft YaHei', sans-serif;
               line-height:${settings.studyLineHeight};">
            <p style="margin-bottom:${settings.studyParagraphMargin}px;">
              ${I18n.t('previewText1')}
            </p>
            <p style="margin-bottom:${settings.studyParagraphMargin}px;">
              ${I18n.t('previewText2')}
            </p>
            <p>
              ${I18n.t('previewText3')} <span style="color:var(--primary);border-bottom:2px solid var(--primary);">______</span> ${I18n.t('previewText4')}
            </p>
          </div>
        </div>

        <!-- V7.2: FSRS Algorithm (replaces old Review Intervals) -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🧠 FSRS 智能复习排程</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:12px;">
            FSRS（自由间隔重复排程）基于你的复习表现动态计算每张卡片的下次复习时间。相比固定间隔，FSRS 能更精准地对抗遗忘曲线。
          </p>
          <div id="fsrs-stats" style="font-size:13px;color:var(--text-secondary);line-height:1.8;">
            ${(() => {
              const stats = Utils.fsrsGetStats(Store.getCards());
              const avgStability = Utils.fsrsGetAverageStability(Store.getCards());
              return `
                <div style="display:flex;gap:12px;flex-wrap:wrap;">
                  <span>🆕 新卡片: <b>${stats.new}</b></span>
                  <span>📖 学习中: <b>${stats.learning}</b></span>
                  <span>✅ 已掌握: <b>${stats.review}</b></span>
                  <span>🔄 重学中: <b>${stats.relearning}</b></span>
                </div>
                <div style="margin-top:8px;font-size:12px;color:var(--text-hint);">
                  平均稳定性: <b>${avgStability.toFixed(1)}</b> 天 · 平均难度: <b>${(stats.avgDifficulty / 10).toFixed(2)}</b>
                </div>
              `;
            })()}
          </div>
          <div style="margin-top:8px;font-size:11px;color:var(--text-hint);">
            💡 FSRS 会根据你的每次回答自动调整复习计划，无需手动设置间隔。
          </div>
        </div>

        <!-- Learning Reminder (V7 Enhanced) -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('learningReminder')}</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:12px;">${I18n.t('reminderDesc')}</p>
          <div id="reminder-list-container">
            <!-- Reminders will be rendered dynamically -->
          </div>
          <button class="btn btn-secondary btn-sm" id="btn-add-reminder" style="margin-top:8px;">+ 添加提醒</button>

          <!-- Interval Reminder -->
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
              <div>
                <div style="font-size:14px;font-weight:500;">⏱️ 间隔提醒</div>
                <div style="font-size:12px;color:var(--text-hint);">学习时段内每隔N分钟提醒一次</div>
              </div>
              <label class="toggle-switch">
                <input type="checkbox" id="setting-interval-enabled" onchange="SettingsPage.saveReminder()">
                <span class="toggle-slider"></span>
              </label>
            </div>
            <div style="padding:4px 0;" id="interval-settings">
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">间隔时间（分钟）</label>
              <div style="display:flex;gap:8px;align-items:center;">
                <input type="range" class="flex-1" id="setting-interval-minutes" min="5" max="120" step="5" value="30"
                       oninput="document.getElementById('interval-min-val').textContent=this.value+'分钟';SettingsPage.saveReminder()">
                <b id="interval-min-val" style="min-width:50px;">30分钟</b>
              </div>
              <label style="font-size:13px;color:var(--text-secondary);display:block;margin-top:8px;margin-bottom:4px;">间隔提醒消息</label>
              <input type="text" class="input" id="setting-interval-message" placeholder="休息一下，继续来学习吧！" onchange="SettingsPage.saveReminder()" style="width:100%;">
              <!-- V7.2: Force popup option -->
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;margin-top:4px;border-top:1px solid var(--border-light);">
                <div>
                  <span style="font-size:13px;color:var(--text-secondary);">🔔 强制弹窗提醒</span>
                  <div style="font-size:11px;color:var(--text-hint);">提醒时窗口强制前置，即使你在使用其他应用</div>
                </div>
                <label class="toggle-switch" style="flex-shrink:0;">
                  <input type="checkbox" id="setting-force-popup" onchange="SettingsPage.saveReminder()">
                  <span class="toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- Dynamic Mode -->
        <div class="card mb-md">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;">
            <div>
              <div style="font-size:14px;font-weight:500;">✨ 开启灵动模式（动画与鼓励语）</div>
              <div style="font-size:12px;color:var(--text-hint);">可爱的图标、学习鼓励语、按钮动效、每日问候</div>
            </div>
            <label class="toggle-switch" style="flex-shrink:0;">
              <input type="checkbox" id="setting-dynamic-mode" onchange="SettingsPage.toggleDynamicMode(this.checked)" ${document.body.classList.contains('dynamic-mode')?'checked':''}>
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div id="dynamic-sound-row" style="display:${document.body.classList.contains('dynamic-mode')?'':'none'};align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--border-light);">
            <span style="font-size:13px;color:var(--text-secondary);">🔊 提示音效</span>
            <label class="toggle-switch" style="flex-shrink:0;">
              <input type="checkbox" id="setting-dynamic-sound" onchange="SettingsPage.toggleDynamicSound(this.checked)" ${localStorage.getItem('dynamicSound')!=='0'?'checked':''}>
              <span class="toggle-slider"></span>
            </label>
          </div>
          <!-- V7.2: Color preset themes (only visible in dynamic mode) -->
          <div id="dynamic-theme-row" style="display:${document.body.classList.contains('dynamic-mode')?'':'none'};padding:8px 0;border-top:1px solid var(--border-light);">
            <div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px;">🎨 配色预设皮肤</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;" id="theme-presets">
              ${(() => {
                const presets = [
                  { id: 'wechat', name: '微信绿', primary: '#07C160', bg: '#F5F5F5', cardBg: '#FFFFFF', text: '#111111', border: '#E5E5E5' },
                  { id: 'ocean', name: '深海蓝', primary: '#4A90D9', bg: '#F0F4F8', cardBg: '#FFFFFF', text: '#1A2332', border: '#D6E0EB' },
                  { id: 'sunset', name: '暖阳橙', primary: '#FF8C00', bg: '#FFF8F0', cardBg: '#FFFFFF', text: '#2D1B00', border: '#F0DCC8' },
                  { id: 'cherry', name: '樱花粉', primary: '#FF6B81', bg: '#FFF5F7', cardBg: '#FFFFFF', text: '#2D1B22', border: '#FADDE2' },
                  { id: 'forest', name: '森林绿', primary: '#2E7D32', bg: '#F1F8F2', cardBg: '#FFFFFF', text: '#0D2818', border: '#C8E6C9' },
                  { id: 'mono', name: '极简黑白', primary: '#333333', bg: '#FAFAFA', cardBg: '#FFFFFF', text: '#111111', border: '#DDDDDD' },
                  { id: 'purple', name: '星空紫', primary: '#7C3AED', bg: '#F8F5FF', cardBg: '#FFFFFF', text: '#1A1033', border: '#E0D4F5' },
                  { id: 'teal', name: '薄荷青', primary: '#0D9488', bg: '#F0FDFA', cardBg: '#FFFFFF', text: '#0F1F1C', border: '#CCFBF1' }
                ];
                const current = localStorage.getItem('colorPreset') || 'wechat';
                return presets.map(p => `
                  <div class="theme-preset-swatch ${p.id === current ? 'theme-active' : ''}" data-preset="${p.id}"
                       style="cursor:pointer;width:32px;height:32px;border-radius:50%;background:${p.primary};border:3px solid ${p.id === current ? 'var(--text-primary)' : 'transparent'};transition:all 0.15s;position:relative;"
                       title="${p.name}"
                       onclick="SettingsPage.applyColorPreset('${p.id}')">
                    ${p.id === current ? '<span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:white;font-size:14px;">✓</span>' : ''}
                  </div>
                `).join('');
              })()}
            </div>
            <div style="font-size:11px;color:var(--text-hint);margin-top:6px;" id="theme-preset-name">
              当前：${(() => {
                const names = { wechat: '微信绿', ocean: '深海蓝', sunset: '暖阳橙', cherry: '樱花粉', forest: '森林绿', mono: '极简黑白', purple: '星空紫', teal: '薄荷青' };
                return names[localStorage.getItem('colorPreset') || 'wechat'] || '微信绿';
              })()}
            </div>
          </div>
        </div>

        <!-- V7.2: Advanced Mode + AI Settings -->
        <div class="card mb-md">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;">
            <div>
              <div style="font-size:14px;font-weight:500;">🔬 高级模式</div>
              <div style="font-size:12px;color:var(--text-hint);">开启后可使用 AI 助手、语音跟读评分等实验性功能</div>
            </div>
            <label class="toggle-switch" style="flex-shrink:0;">
              <input type="checkbox" id="setting-advanced-mode" onchange="SettingsPage.toggleAdvancedMode(this.checked)" ${Utils.isAdvancedMode()?'checked':''}>
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div id="advanced-mode-panel" style="display:${Utils.isAdvancedMode()?'':'none'};border-top:1px solid var(--border-light);padding-top:8px;">
            <div style="font-size:12px;color:var(--text-hint);margin-bottom:12px;">
              ⚠️ AI 功能需要联网并使用你自己的 API 额度。API Key 仅保存在本地，不会上传到任何服务器。
            </div>
            <!-- AI API Configuration -->
            <div style="background:var(--bg-main);border-radius:8px;padding:12px;margin-bottom:8px;">
              <div style="font-size:13px;font-weight:600;margin-bottom:10px;">🤖 AI API 配置</div>
              ${(() => {
                const aiCfg = Utils.getAIConfig();
                return `
                <div style="margin-bottom:8px;">
                  <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">API 端点地址</label>
                  <input type="text" class="input" id="ai-endpoint" value="${Utils.escapeHtml(aiCfg.endpoint)}" placeholder="https://api.openai.com/v1/chat/completions" style="width:100%;font-size:12px;">
                  <div style="font-size:10px;color:var(--text-hint);margin-top:2px;">兼容 OpenAI 接口格式，支持第三方代理</div>
                </div>
                <div style="margin-bottom:8px;">
                  <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">API Key</label>
                  <div style="display:flex;gap:8px;">
                    <input type="password" class="input" id="ai-apikey" value="${Utils.escapeHtml(aiCfg.apiKey)}" placeholder="sk-..." style="flex:1;font-size:12px;">
                    <button class="btn btn-text btn-sm" id="btn-toggle-apikey-vis" style="font-size:18px;padding:0 4px;min-width:32px;" title="显示/隐藏">👁</button>
                  </div>
                  <div style="font-size:10px;color:var(--text-hint);margin-top:2px;">密钥仅保存在浏览器本地存储中</div>
                </div>
                <div style="margin-bottom:10px;">
                  <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">模型名称</label>
                  <input type="text" class="input" id="ai-model" value="${Utils.escapeHtml(aiCfg.model)}" placeholder="gpt-4o-mini" style="width:100%;font-size:12px;">
                  <div style="font-size:10px;color:var(--text-hint);margin-top:2px;">推荐: gpt-4o-mini（性价比最高）| deepseek-chat | gpt-3.5-turbo</div>
                </div>
                <div style="display:flex;gap:8px;align-items:center;">
                  <button class="btn btn-primary btn-sm" id="btn-save-ai-config">💾 保存配置</button>
                  <button class="btn btn-secondary btn-sm" id="btn-test-ai-connection">🔗 测试连接</button>
                  <span id="ai-test-result" style="font-size:12px;"></span>
                </div>
                `;
              })()}
            </div>
          </div>
        </div>

        <!-- V7: Exam Mode Settings -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">📝 ${I18n.t('examSettings')}</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:16px;">${I18n.t('examSettingsDesc')}</p>
          <div>
            <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">
              ${I18n.t('examTimeLimit')}: <b id="exam-time-val">${Store.settings.examTimeLimit || 30}${I18n.t('examMinutes')}</b>
            </label>
            <div style="display:flex;align-items:center;gap:12px;">
              <span style="font-size:12px;color:var(--text-hint);">5${I18n.t('examMinutes')}</span>
              <input type="range" class="flex-1" id="setting-exam-time"
                     min="5" max="120" step="5" value="${Store.settings.examTimeLimit || 30}"
                     oninput="SettingsPage.updateExamTime(this.value)">
              <span style="font-size:12px;color:var(--text-hint);">120${I18n.t('examMinutes')}</span>
              <input type="number" class="input input-number" id="setting-exam-time-num"
                     min="5" max="120" value="${Store.settings.examTimeLimit || 30}"
                     onchange="SettingsPage.updateExamTimeNum(this.value)" style="width:60px;">
            </div>
          </div>
        </div>

        <!-- V7.2: Daily Learning Goals -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🎯 每日学习目标</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:12px;">设置每日学习目标，首页将追踪进度并在达成时庆祝</p>
          ${(() => {
            const goals = (() => { try { return JSON.parse(localStorage.getItem('dailyGoals') || '{"cards":10,"minutes":15,"enabled":true}'); } catch(e) { return {cards:10,minutes:15,enabled:true}; } })();
            return `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);">
              <span style="font-size:13px;color:var(--text-secondary);">启用目标追踪</span>
              <label class="toggle-switch" style="flex-shrink:0;">
                <input type="checkbox" id="setting-goal-enabled" onchange="SettingsPage.saveDailyGoals()" ${goals.enabled ? 'checked' : ''}>
                <span class="toggle-slider"></span>
              </label>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);">
              <span style="font-size:13px;color:var(--text-secondary);">📝 每日复习卡片数</span>
              <input type="number" class="input input-number" id="setting-goal-cards" min="1" max="200" value="${goals.cards || 10}" onchange="SettingsPage.saveDailyGoals()" style="width:70px;text-align:center;">
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
              <span style="font-size:13px;color:var(--text-secondary);">⏱️ 每日学习时长（分钟）</span>
              <input type="number" class="input input-number" id="setting-goal-minutes" min="1" max="480" value="${goals.minutes || 15}" onchange="SettingsPage.saveDailyGoals()" style="width:70px;text-align:center;">
            </div>
            `;
          })()}
        </div>

        <!-- V7.2: Keyboard Shortcuts -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">⌨️ 快捷键设置</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:12px;">预设学习快捷键，可在学习界面直接使用</p>
          <div style="font-size:13px;color:var(--text-secondary);line-height:2;">
            ${[
              ['空格', '显示/隐藏答案', 'Space'],
              ['←', '上一个填空', 'ArrowLeft'],
              ['→', '下一个填空', 'ArrowRight'],
              ['Esc', '退出全屏/学习', 'Escape'],
              ['Enter', '提交答案 / 跳到错题', 'Enter']
            ].map(([key, desc]) => `
              <div style="display:flex;align-items:center;gap:12px;padding:6px 0;border-bottom:1px solid var(--border-light);">
                <span style="background:var(--bg-hover);border:1px solid var(--border);border-radius:4px;padding:2px 10px;font-family:Consolas,monospace;font-size:12px;min-width:60px;text-align:center;">${key}</span>
                <span style="flex:1;">${desc}</span>
              </div>
            `).join('')}
          </div>
          <div style="margin-top:8px;font-size:11px;color:var(--text-hint);">
            💡 更多自定义快捷键功能将在后续版本开放
          </div>
        </div>

        <!-- V7.2: Desktop Floating Window -->
        <div class="card mb-md">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;">
            <div>
              <div style="font-size:14px;font-weight:500;">🪟 桌面悬浮窗</div>
              <div style="font-size:12px;color:var(--text-hint);">桌面置顶小窗口，随时查看学习进度</div>
            </div>
            <label class="toggle-switch" style="flex-shrink:0;">
              <input type="checkbox" id="setting-float-window" onchange="SettingsPage.toggleFloatWindow(this.checked)">
              <span class="toggle-slider"></span>
            </label>
          </div>
          <div style="font-size:11px;color:var(--text-hint);padding:4px 0;">
            💡 悬浮窗始终置顶于其他窗口之上，可拖拽移动位置
          </div>
        </div>

        <!-- Listen Mode Theme -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🎧 听读模式主题</h3>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
            <span style="font-size:13px;color:var(--text-secondary);">背景颜色</span>
            <input type="color" id="setting-listen-bg" value="#1a1a2e" onchange="SettingsPage.saveListenTheme()">
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
            <span style="font-size:13px;color:var(--text-secondary);">字体颜色</span>
            <input type="color" id="setting-listen-text" value="#e0e0e0" onchange="SettingsPage.saveListenTheme()">
          </div>
          <button class="btn btn-sm" id="btn-reset-listen-theme" style="margin-top:4px;">恢复默认</button>
        </div>

        <!-- UI Custom Colors -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🎨 界面配色</h3>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
            <span style="font-size:13px;color:var(--text-secondary);">主色调</span>
            <input type="color" id="setting-ui-primary" value="#07C160" onchange="SettingsPage.saveUIColors()">
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
            <span style="font-size:13px;color:var(--text-secondary);">背景色</span>
            <input type="color" id="setting-ui-bg" value="#F5F5F5" onchange="SettingsPage.saveUIColors()">
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
            <span style="font-size:13px;color:var(--text-secondary);">卡片背景</span>
            <input type="color" id="setting-ui-card-bg" value="#FFFFFF" onchange="SettingsPage.saveUIColors()">
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
            <span style="font-size:13px;color:var(--text-secondary);">文字主色</span>
            <input type="color" id="setting-ui-text" value="#111111" onchange="SettingsPage.saveUIColors()">
          </div>
          <button class="btn btn-sm" id="btn-reset-ui-colors" style="margin-top:4px;">恢复默认</button>
        </div>

        <!-- Data Storage -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px;">${I18n.t('dataStorage')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;">
            ${I18n.t('currentPath')}<br><span style="font-family:Consolas,monospace;font-size:12px;word-break:break-all;" id="storage-path-text">${Utils.escapeHtml(Store._dataPath)}</span>
          </div>
          <button class="btn btn-secondary btn-sm" id="btn-change-path">${I18n.t('changePath')}</button>
          <p style="font-size:11px;color:var(--text-hint);margin-top:8px;">
            ${I18n.t('changePathNote')}
          </p>
        </div>

        <!-- Export Settings -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px;">📤 ${I18n.t('exportSettings')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;">
            ${I18n.t('exportPath')}：<br><span style="font-family:Consolas,monospace;font-size:12px;word-break:break-all;" id="export-path-text">${Utils.escapeHtml(localStorage.getItem('lastExportPath') || I18n.t('exportPathNotSet'))}</span>
          </div>
          <button class="btn btn-secondary btn-sm" id="btn-change-export-path">${I18n.t('changeExportPath')}</button>
          <p style="font-size:11px;color:var(--text-hint);margin-top:8px;">
            ${I18n.t('exportPathHint')}
          </p>
        </div>

        <!-- Account Management -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px;">${I18n.t('accountManagement')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;">
            ${I18n.t('currentAccount')}<b>${Utils.escapeHtml(Store.username || '')}</b>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" id="btn-change-avatar">${I18n.t('changeAvatar')}</button>
            <button class="btn btn-secondary btn-sm" id="btn-change-password">${I18n.t('changePassword')}</button>
            <button class="btn btn-secondary btn-sm" id="btn-change-security">修改密保</button>
            <button class="btn btn-sm" id="btn-delete-account" style="background:#FA5151;color:white;border:none;">${I18n.t('deleteAccount')}</button>
          </div>
          <p style="font-size:11px;color:var(--text-hint);margin-top:8px;">
            ${I18n.t('deleteAccountWarning')}
          </p>
        </div>

        <!-- Help -->
        <div class="card mb-md">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div>
              <h3 style="font-size:15px;font-weight:600;">${I18n.t('help')}</h3>
              <p style="font-size:12px;color:var(--text-hint);">查看使用说明和常见问题</p>
            </div>
            <button class="btn btn-primary" id="btn-open-help">${I18n.t('help')}</button>
          </div>
        </div>

        <!-- About -->
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:12px;">${I18n.t('about')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.8;">
            <div><b>iDBetter</b> V7.2.0</div>
            <div>${I18n.t('developer')}</div>
            <div>${I18n.t('totalCardsLabel')}${Store.getTotalCards()} ${I18n.t('unitCards')}</div>
            <div>${I18n.t('currentAccountLabel')}<b>${Utils.escapeHtml(Store.username || '')}</b></div>
            <div>${I18n.t('userIdLabel')}<span style="font-family:Consolas,monospace;font-size:11px;">${Utils.escapeHtml(Store.data.userId || '')}</span></div>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button class="btn btn-secondary btn-sm" id="btn-devtools">${I18n.t('devtools')}</button>
            <button class="btn btn-secondary btn-sm" id="btn-feedback">${I18n.t('sendFeedback')}</button>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    // Change avatar handler - use in-renderer file picker
    document.getElementById('btn-change-avatar')?.addEventListener('click', () => {
      App.uploadAvatar();
    });

    // Change password handler
    document.getElementById('btn-change-password')?.addEventListener('click', () => {
      Utils.showModal(I18n.t('changePasswordTitle'), `
        <div class="flex flex-col gap-md">
          <p style="font-size:13px;color:var(--text-secondary);">${I18n.t('currentAccount')}<b>${Utils.escapeHtml(Store.username)}</b></p>
          <div>
            <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('oldPassword')}</label>
            <input type="password" class="input" id="change-old-password" placeholder="${I18n.t('oldPasswordPlaceholder')}" autocomplete="off">
          </div>
          <div>
            <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('newPassword')}</label>
            <input type="password" class="input" id="change-new-password" placeholder="${I18n.t('newPasswordPlaceholder')}" autocomplete="off">
          </div>
          <div>
            <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('confirmNewPassword')}</label>
            <input type="password" class="input" id="change-new-password-confirm" placeholder="${I18n.t('confirmNewPasswordPlaceholder')}" autocomplete="off">
          </div>
        </div>
      `, async (overlay) => {
        const oldPwd = overlay.querySelector('#change-old-password').value;
        const newPwd = overlay.querySelector('#change-new-password').value;
        const confirmPwd = overlay.querySelector('#change-new-password-confirm').value;
        if (!newPwd) {
          Utils.showToast(I18n.t('newPasswordRequired'), 'error');
          return false;
        }
        if (newPwd !== confirmPwd) {
          Utils.showToast(I18n.t('passwordMismatch'), 'error');
          return false;
        }
        const result = await window.electronAPI.changePassword(Store.username, oldPwd, newPwd);
        if (result.success) {
          Utils.showToast(I18n.t('passwordChanged'), 'success');
        } else {
          Utils.showToast(result.error || I18n.t('passwordChangeFailed'), 'error');
          return false;
        }
      }, I18n.t('confirmChange'));
    });

    // Modify security question handler
    document.getElementById('btn-change-security')?.addEventListener('click', async () => {
      // Get current security info and account list to check if password exists
      const info = await window.electronAPI.getSecurityQuestion(Store.username);
      const accounts = await window.electronAPI.listAccounts();
      const account = accounts.find(a => a.username === Store.username);
      const hasSecurity = info && info.success;
      const hasPassword = account && account.hasPassword;
      Utils.showModal('修改密保问题', `
        <div class="flex flex-col gap-md">
          ${hasSecurity ? `<p style="font-size:13px;color:var(--text-secondary);">当前密保问题：<b>${Utils.escapeHtml(info.question)}</b></p>` : '<p style="font-size:13px;color:var(--text-hint);">当前未设置密保问题</p>'}
          <div>
            <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">密保问题（自定义）</label>
            <input type="text" class="input" id="new-security-question" placeholder="输入你的密保问题，如：我的小学名称是？" value="${hasSecurity ? Utils.escapeHtml(info.question) : ''}" autocomplete="off" style="width:100%;">
            <div style="font-size:11px;color:var(--text-hint);margin-top:2px;">可手动输入任意问题</div>
          </div>
          <div>
            <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">密保答案</label>
            <input type="text" class="input" id="new-security-answer" placeholder="输入答案" autocomplete="off">
          </div>
          ${hasPassword ? '<div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">当前密码（验证身份）</label><input type="password" class="input" id="security-verify-password" placeholder="输入当前密码" autocomplete="off"></div>' : ''}
        </div>
      `, async (overlay) => {
        const question = overlay.querySelector('#new-security-question')?.value.trim() || '';
        const answer = overlay.querySelector('#new-security-answer')?.value.trim() || '';
        if (question && !answer) { Utils.showToast('请输入密保答案', 'error'); return false; }
        if (!question && answer) { Utils.showToast('请输入密保问题', 'error'); return false; }
        const password = overlay.querySelector('#security-verify-password')?.value || '';
        const result = await window.electronAPI.updateSecurity(Store.username, question, answer, password);
        if (result.success) {
          Utils.showToast(question ? '密保问题已更新' : '密保问题已清除', 'success');
        } else {
          Utils.showToast(result.error || '修改失败', 'error');
          return false;
        }
      }, '确认修改');
    });

    // Delete account handler
    document.getElementById('btn-delete-account')?.addEventListener('click', () => {
      Utils.showModal(I18n.t('deleteAccount'), `
        <p style="color:#FA5151;font-weight:500;margin-bottom:12px;">${I18n.t('deleteAccountDanger')}</p>
        <p>${I18n.t('deleteAccountConfirmMsg')}</p>
        <p style="margin-top:8px;">${I18n.t('currentAccount')}<b>${Utils.escapeHtml(Store.username)}</b></p>
      `, async () => {
        Utils.showToast(I18n.t('deletingAccount'), '');
        const result = await window.electronAPI.deleteAccount(Store.username);
        if (result.success) {
          Utils.showToast(I18n.t('accountDeleted'), 'success');
          App._currentUsername = null;
          App.showLoginModal(true);
        } else {
          Utils.showToast(I18n.t('deleteAccountFailed') + (result.error || I18n.t('unknownError')), 'error');
        }
      }, I18n.t('confirmDelete'));
    });

    document.getElementById('btn-change-export-path')?.addEventListener('click', async () => {
      const folder = await window.electronAPI.selectFolder();
      if (!folder) return;
      localStorage.setItem('lastExportPath', folder);
      const el = document.getElementById('export-path-text');
      if (el) el.textContent = folder;
      Utils.showToast(I18n.t('exportPathUpdated'), I18n.t('success'));
    });

    document.getElementById('btn-change-path')?.addEventListener('click', async () => {
      const folder = await window.electronAPI.selectFolder();
      if (!folder) return;
      Utils.showModal(I18n.t('changePath'), `
        <p>${I18n.t('confirmChangePath')}<br><b>${Utils.escapeHtml(folder)}</b></p>
        <p style="margin-top:8px;font-size:12px;color:var(--text-hint);">${I18n.t('confirmChangePathNote')}</p>
      `, async () => {
        const result = await window.electronAPI.setDataPath(folder);
        if (result.success) {
          Utils.showToast(I18n.t('pathChanged'), 'success');
          App.updateStoragePath();
          // Refresh display
          const el = document.getElementById('storage-path-text');
          if (el) el.textContent = folder;
        } else {
          Utils.showToast(I18n.t('pathChangeFailed') + result.error, 'error');
        }
      }, I18n.t('confirm'));
    });

    // DevTools button
    // Open help as modal
    document.getElementById('btn-open-help')?.addEventListener('click', () => {
      const helpHtml = HelpPage.render();
      Utils.showModal(I18n.t('help'), `<div style="max-height:70vh;overflow-y:auto;">${helpHtml}</div>`, () => {}, I18n.t('close'));
    });

    document.getElementById('btn-devtools')?.addEventListener('click', () => {
      window.electronAPI.openDevTools();
    });

    // Feedback button — opens native mail client
    document.getElementById('btn-feedback')?.addEventListener('click', () => {
      window.electronAPI.openExternal('mailto:wend81649@gmail.com?subject=' + encodeURIComponent(I18n.t('feedbackSubject')) + '&body=' + encodeURIComponent(I18n.t('feedbackBody')));
    });

    // Load and populate reminder settings
    this.loadReminderData().then(() => this._populateReminderFields());
    this._populateListenTheme();
    this._populateUIColors();
    this._restoreFloatWindow();

    // Add reminder button
    document.getElementById('btn-add-reminder')?.addEventListener('click', () => this._addReminder());
    // Listen theme handlers
    document.getElementById('btn-reset-listen-theme')?.addEventListener('click', () => {
      document.getElementById('setting-listen-bg').value = '#1a1a2e';
      document.getElementById('setting-listen-text').value = '#e0e0e0';
      this.saveListenTheme();
    });
    document.getElementById('btn-reset-ui-colors')?.addEventListener('click', () => {
      document.getElementById('setting-ui-primary').value = '#07C160';
      document.getElementById('setting-ui-bg').value = '#F5F5F5';
      document.getElementById('setting-ui-card-bg').value = '#FFFFFF';
      document.getElementById('setting-ui-text').value = '#111111';
      this.saveUIColors();
    });

    // ---- V7.2: AI API Configuration handlers ----
    document.getElementById('btn-save-ai-config')?.addEventListener('click', () => {
      const apiKey = document.getElementById('ai-apikey')?.value.trim() || '';
      const endpoint = document.getElementById('ai-endpoint')?.value.trim() || 'https://api.openai.com/v1/chat/completions';
      const model = document.getElementById('ai-model')?.value.trim() || 'gpt-4o-mini';
      Utils.saveAIConfig({ apiKey, endpoint, model });
      Utils.showToast('✅ AI 配置已保存', 'success');
    });

    document.getElementById('btn-test-ai-connection')?.addEventListener('click', async () => {
      // Save current config first
      const apiKey = document.getElementById('ai-apikey')?.value.trim() || '';
      const endpoint = document.getElementById('ai-endpoint')?.value.trim() || 'https://api.openai.com/v1/chat/completions';
      const model = document.getElementById('ai-model')?.value.trim() || 'gpt-4o-mini';
      Utils.saveAIConfig({ apiKey, endpoint, model });

      const resultEl = document.getElementById('ai-test-result');
      if (resultEl) {
        resultEl.textContent = '⏳ 测试中...';
        resultEl.style.color = 'var(--text-hint)';
      }
      const result = await Utils.aiTestConnection();
      if (resultEl) {
        resultEl.textContent = result.success ? '✅ ' + result.message : '❌ ' + result.message;
        resultEl.style.color = result.success ? '#07C160' : '#FA5151';
      }
    });

    document.getElementById('btn-toggle-apikey-vis')?.addEventListener('click', () => {
      const input = document.getElementById('ai-apikey');
      const btn = document.getElementById('btn-toggle-apikey-vis');
      if (input && btn) {
        const isHidden = input.type === 'password';
        input.type = isHidden ? 'text' : 'password';
        btn.textContent = isHidden ? '🙈' : '👁';
      }
    });

  },

  async loadReminderData() {
    if (window.electronAPI && window.electronAPI.loadReminder) {
      try { this._reminderData = await window.electronAPI.loadReminder(); } catch (e) { /* keep defaults */ }
      // Ensure defaults
      if (!this._reminderData.list) this._reminderData.list = [{ id: 'r1', enabled: true, hour: 9, minute: 0, daysOfWeek: [1,2,3,4,5], message: '' }];
      if (!this._reminderData.intervalReminder) this._reminderData.intervalReminder = { enabled: false, intervalMinutes: 30, message: '' };
    }
  },

  _generateReminderId() {
    return 'r' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  },

  _renderReminderList() {
    const container = document.getElementById('reminder-list-container');
    if (!container) return;
    const list = this._reminderData.list || [];
    const dayNames = ['', '一', '二', '三', '四', '五', '六', '日'];
    container.innerHTML = list.map((r, idx) => `
      <div class="reminder-item" data-reminder-idx="${idx}" style="padding:12px 0;border-bottom:1px solid var(--border-light);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:14px;font-weight:500;">📅 提醒 ${idx + 1}</span>
            <label class="toggle-switch" style="width:36px;height:20px;">
              <input type="checkbox" ${r.enabled ? 'checked' : ''} onchange="SettingsPage._updateReminder(${idx}, 'enabled', this.checked);SettingsPage.saveReminder()">
              <span class="toggle-slider"></span>
            </label>
          </div>
          ${list.length > 1 ? `<button class="btn btn-icon btn-sm" onclick="SettingsPage._removeReminder(${idx})" style="color:#FA5151;" title="删除提醒">✕</button>` : ''}
        </div>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
          <input type="number" class="input input-number" value="${r.hour}" min="0" max="23" style="width:50px;" onchange="SettingsPage._updateReminder(${idx}, 'hour', parseInt(this.value));SettingsPage.saveReminder()">
          <span>:</span>
          <input type="number" class="input input-number" value="${r.minute}" min="0" max="59" style="width:50px;" onchange="SettingsPage._updateReminder(${idx}, 'minute', parseInt(this.value));SettingsPage.saveReminder()">
          <span style="font-size:12px;color:var(--text-hint);margin-left:4px;">时:分</span>
        </div>
        <div style="margin-bottom:8px;">
          <span style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">重复日期（不选=每天）</span>
          <div style="display:flex;gap:4px;flex-wrap:wrap;">
            ${[1,2,3,4,5,6,7].map(d => {
              const active = (r.daysOfWeek || []).includes(d);
              return `<span class="tag" style="cursor:pointer;${active ? 'background:var(--primary);color:white;' : ''}"
                    onclick="SettingsPage._toggleReminderDay(${idx}, ${d})">周${dayNames[d]}</span>`;
            }).join('')}
          </div>
        </div>
        <div>
          <input type="text" class="input" value="${Utils.escapeHtml(r.message || '')}" placeholder="自定义提醒消息（支持 {count}）"
                 onchange="SettingsPage._updateReminder(${idx}, 'message', this.value);SettingsPage.saveReminder()" style="width:100%;font-size:12px;">
        </div>
      </div>
    `).join('');
  },

  _updateReminder(idx, field, value) {
    if (!this._reminderData.list) return;
    if (idx >= 0 && idx < this._reminderData.list.length) {
      this._reminderData.list[idx][field] = value;
    }
  },

  _toggleReminderDay(idx, day) {
    if (!this._reminderData.list) return;
    const r = this._reminderData.list[idx];
    if (!r) return;
    if (!r.daysOfWeek) r.daysOfWeek = [];
    const pos = r.daysOfWeek.indexOf(day);
    if (pos > -1) {
      r.daysOfWeek.splice(pos, 1);
    } else {
      r.daysOfWeek.push(day);
      r.daysOfWeek.sort();
    }
    this._renderReminderList();
    this.saveReminder();
  },

  _removeReminder(idx) {
    if (!this._reminderData.list) return;
    if (this._reminderData.list.length <= 1) {
      Utils.showToast('至少保留一个提醒', 'error');
      return;
    }
    this._reminderData.list.splice(idx, 1);
    this._renderReminderList();
    this.saveReminder();
    Utils.showToast('提醒已删除', 'success');
  },

  _addReminder() {
    if (!this._reminderData.list) this._reminderData.list = [];
    if (this._reminderData.list.length >= 5) {
      Utils.showToast('最多支持5个提醒', 'error');
      return;
    }
    this._reminderData.list.push({
      id: this._generateReminderId(),
      enabled: true, hour: 12, minute: 0, daysOfWeek: [], message: ''
    });
    this._renderReminderList();
    this.saveReminder();
    Utils.showToast('新提醒已添加', 'success');
  },

  _populateReminderFields() {
    this._renderReminderList();
    const d = this._reminderData;
    // Interval reminder
    const ir = d.intervalReminder || {};
    const irEnabled = document.getElementById('setting-interval-enabled');
    const irMin = document.getElementById('setting-interval-minutes');
    const irMsg = document.getElementById('setting-interval-message');
    if (irEnabled) irEnabled.checked = ir.enabled || false;
    if (irMin) irMin.value = ir.intervalMinutes || 30;
    if (irMsg) irMsg.value = ir.message || '';
    const minVal = document.getElementById('interval-min-val');
    if (minVal) minVal.textContent = (ir.intervalMinutes || 30) + '分钟';
    // V7.2: Restore force popup
    const forcePopup = document.getElementById('setting-force-popup');
    if (forcePopup) forcePopup.checked = d.forcePopup || false;
  },

  async saveReminder() {
    // Read current reminder list from DOM
    const list = this._reminderData.list || [];
    const d = {
      list: list,
      intervalReminder: {
        enabled: document.getElementById('setting-interval-enabled')?.checked || false,
        intervalMinutes: parseInt(document.getElementById('setting-interval-minutes')?.value) || 30,
        message: document.getElementById('setting-interval-message')?.value || ''
      },
      forcePopup: document.getElementById('setting-force-popup')?.checked || false,
      currentUser: Store.username
    };
    this._reminderData = d;
    if (window.electronAPI && window.electronAPI.saveReminder) {
      await window.electronAPI.saveReminder(d);
      Utils.showToast(I18n.t('reminderSaved'), 'success');
    }
    // Update interval display
    const minVal = document.getElementById('interval-min-val');
    const minInput = document.getElementById('setting-interval-minutes');
    if (minVal && minInput) minVal.textContent = (parseInt(minInput.value) || 30) + '分钟';
  },

  updateFontSize(value) {
    const numVal = parseInt(value);
    document.getElementById('font-size-val').textContent = numVal + 'px';
    document.getElementById('setting-font-size-num').value = numVal;
    Store.settings.studyFontSize = numVal;
    Store.saveSettings();
    this.updatePreview();
  },

  updateFontSizeNum(value) {
    const numVal = Math.max(12, Math.min(32, parseInt(value) || 16));
    document.getElementById('font-size-val').textContent = numVal + 'px';
    document.getElementById('setting-font-size').value = numVal;
    document.getElementById('setting-font-size-num').value = numVal;
    Store.settings.studyFontSize = numVal;
    Store.saveSettings();
    this.updatePreview();
  },

  updateFontColor(value) {
    document.getElementById('font-color-val').style.background = value;
    document.getElementById('setting-font-color-text').value = value;
    Store.settings.studyFontColor = value;
    Store.saveSettings();
    this.updatePreview();
  },

  updateFontColorText(value) {
    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
      document.getElementById('font-color-val').style.background = value;
      document.getElementById('setting-font-color').value = value;
      Store.settings.studyFontColor = value;
      Store.saveSettings();
      this.updatePreview();
    }
  },

  updateFontFamily(value) {
    Store.settings.studyFontFamily = value;
    Store.saveSettings();
    this.updatePreview();
  },

  updateParagraphMargin(value) {
    const numVal = parseInt(value);
    document.getElementById('para-margin-val').textContent = numVal + 'px';
    document.getElementById('setting-para-margin-num').value = numVal;
    Store.settings.studyParagraphMargin = numVal;
    Store.saveSettings();
    this.updatePreview();
  },

  updateParagraphMarginNum(value) {
    const numVal = Math.max(0, Math.min(40, parseInt(value) || 12));
    document.getElementById('para-margin-val').textContent = numVal + 'px';
    document.getElementById('setting-para-margin').value = numVal;
    document.getElementById('setting-para-margin-num').value = numVal;
    Store.settings.studyParagraphMargin = numVal;
    Store.saveSettings();
    this.updatePreview();
  },

  updateLineHeight(value) {
    const numVal = parseFloat(value);
    document.getElementById('line-height-val').textContent = numVal.toFixed(1);
    document.getElementById('setting-line-height-num').value = numVal;
    Store.settings.studyLineHeight = numVal;
    Store.saveSettings();
    this.updatePreview();
  },

  updateLineHeightNum(value) {
    const numVal = Math.max(1.0, Math.min(2.5, parseFloat(value) || 1.6));
    document.getElementById('line-height-val').textContent = numVal.toFixed(1);
    document.getElementById('setting-line-height').value = numVal;
    document.getElementById('setting-line-height-num').value = numVal;
    Store.settings.studyLineHeight = numVal;
    Store.saveSettings();
    this.updatePreview();
  },

  // V6: 智能挖空最小密度
  updateSmartBlankMin(value) {
    const numVal = Math.max(5, Math.min(40, parseInt(value) || 10));
    // 确保 min <= max
    const maxVal = Store.settings.smartBlankMaxRatio || 50;
    const clamped = Math.min(numVal, maxVal);
    document.getElementById('smart-min-val').textContent = clamped + '%';
    document.getElementById('setting-smart-min').value = clamped;
    Store.settings.smartBlankMinRatio = clamped;
    Store.saveSettings();
  },

  // V6: 智能挖空最大密度
  updateSmartBlankMax(value) {
    const numVal = Math.max(20, Math.min(80, parseInt(value) || 50));
    // 确保 max >= min
    const minVal = Store.settings.smartBlankMinRatio || 10;
    const clamped = Math.max(numVal, minVal);
    document.getElementById('smart-max-val').textContent = clamped + '%';
    document.getElementById('setting-smart-max').value = clamped;
    Store.settings.smartBlankMaxRatio = clamped;
    Store.saveSettings();
  },

  updatePreview() {
    const preview = document.getElementById('preview-area');
    if (!preview) return;
    const s = Store.settings;
    preview.style.fontSize = s.studyFontSize + 'px';
    preview.style.color = s.studyFontColor;
    preview.style.fontFamily = s.studyFontFamily + ', Microsoft YaHei, sans-serif';
    preview.style.lineHeight = s.studyLineHeight;
    const paragraphs = preview.querySelectorAll('p');
    paragraphs.forEach(p => {
      p.style.marginBottom = s.studyParagraphMargin + 'px';
    });
  },

  // V7.2: FSRS replaces manual interval management — old interval functions removed

  changeLanguage(lang) {
    I18n.setLanguage(lang);
    App.refresh();
    const toastKey = lang === 'zh-CN' ? 'switchedToZh' : 'switchedToEn';
    Utils.showToast(I18n.t(toastKey), 'success');
  },

  toggleDarkMode(enabled) {
    if (enabled) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
    Store.settings.darkMode = enabled;
    Store.saveSettings();
  },

  // V7.2: Dark mode follow system
  _darkSystemListener: null,
  toggleDarkFollowSystem(enabled) {
    localStorage.setItem('darkFollowSystem', enabled ? '1' : '0');
    const toggleEl = document.getElementById('setting-dark-mode');
    const wrapperEl = document.getElementById('dark-mode-toggle-wrapper');

    if (enabled) {
      // Disable manual toggle, apply system preference
      if (toggleEl) toggleEl.disabled = true;
      if (wrapperEl) wrapperEl.style.opacity = '0.5';

      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const applySystemTheme = (e) => {
        if (e.matches) {
          document.body.classList.add('dark-theme');
          Store.settings.darkMode = true;
        } else {
          document.body.classList.remove('dark-theme');
          Store.settings.darkMode = false;
        }
        Store.saveSettings();
      };
      applySystemTheme(mq); // Apply immediately
      this._darkSystemListener = (e) => applySystemTheme(e);
      mq.addEventListener('change', this._darkSystemListener);
    } else {
      // Re-enable manual toggle
      if (toggleEl) toggleEl.disabled = false;
      if (wrapperEl) wrapperEl.style.opacity = '';
      if (this._darkSystemListener) {
        window.matchMedia('(prefers-color-scheme: dark)').removeEventListener('change', this._darkSystemListener);
        this._darkSystemListener = null;
      }
    }
    Utils.showToast(enabled ? '🌓 已开启跟随系统主题' : '已切换为手动模式', 'success');
  },

  _refreshPreserveScroll() {
    const scrollY = document.querySelector('.content-body')?.scrollTop || window.scrollY;
    App.refresh();
    requestAnimationFrame(() => {
      const body = document.querySelector('.content-body');
      if (body) body.scrollTop = scrollY;
      window.scrollTo(0, scrollY);
    });
  },

  // ---- Listen Theme ----
  _populateListenTheme() {
    try {
      const t = JSON.parse(localStorage.getItem('listenTheme') || '{}');
      if (t.bg) document.getElementById('setting-listen-bg').value = t.bg;
      if (t.textColor) document.getElementById('setting-listen-text').value = t.textColor;
    } catch(e){}
  },
  saveListenTheme() {
    const bg = document.getElementById('setting-listen-bg')?.value || '#1a1a2e';
    const textColor = document.getElementById('setting-listen-text')?.value || '#e0e0e0';
    localStorage.setItem('listenTheme', JSON.stringify({ bg, textColor }));
    Utils.showToast('听读主题已保存', 'success');
  },

  // ---- Dynamic Mode ----
  toggleDynamicMode(enabled) {
    if (enabled) {
      document.body.classList.add('dynamic-mode');
      localStorage.setItem('dynamicMode', '1');
    } else {
      document.body.classList.remove('dynamic-mode');
      localStorage.setItem('dynamicMode', '0');
    }
    // Show/hide sound row + theme row
    const soundRow = document.getElementById('dynamic-sound-row');
    const themeRow = document.getElementById('dynamic-theme-row');
    if (soundRow) soundRow.style.display = enabled ? '' : 'none';
    if (themeRow) themeRow.style.display = enabled ? '' : 'none';
    I18n.updateSidebar();
    Utils.showToast(enabled ? '✨ 灵动模式已开启' : '灵动模式已关闭', 'success');
  },
  toggleDynamicSound(enabled) {
    localStorage.setItem('dynamicSound', enabled ? '1' : '0');
  },

  // ---- V7.2: Color Preset Themes ----
  _colorPresets: {
    wechat:  { name: '微信绿', primary: '#07C160', bg: '#F5F5F5', cardBg: '#FFFFFF', text: '#111111', border: '#E5E5E5', hover: '#F0F0F0' },
    ocean:   { name: '深海蓝', primary: '#4A90D9', bg: '#F0F4F8', cardBg: '#FFFFFF', text: '#1A2332', border: '#D6E0EB', hover: '#E3EBF3' },
    sunset:  { name: '暖阳橙', primary: '#FF8C00', bg: '#FFF8F0', cardBg: '#FFFFFF', text: '#2D1B00', border: '#F0DCC8', hover: '#FDEBD6' },
    cherry:  { name: '樱花粉', primary: '#FF6B81', bg: '#FFF5F7', cardBg: '#FFFFFF', text: '#2D1B22', border: '#FADDE2', hover: '#FCE8EC' },
    forest:  { name: '森林绿', primary: '#2E7D32', bg: '#F1F8F2', cardBg: '#FFFFFF', text: '#0D2818', border: '#C8E6C9', hover: '#E0F0E2' },
    mono:    { name: '极简黑白', primary: '#333333', bg: '#FAFAFA', cardBg: '#FFFFFF', text: '#111111', border: '#DDDDDD', hover: '#EEEEEE' },
    purple:  { name: '星空紫', primary: '#7C3AED', bg: '#F8F5FF', cardBg: '#FFFFFF', text: '#1A1033', border: '#E0D4F5', hover: '#F0E8FF' },
    teal:    { name: '薄荷青', primary: '#0D9488', bg: '#F0FDFA', cardBg: '#FFFFFF', text: '#0F1F1C', border: '#CCFBF1', hover: '#E0F8F4' }
  },

  applyColorPreset(presetId) {
    const preset = this._colorPresets[presetId];
    if (!preset) return;
    const root = document.documentElement;
    root.style.setProperty('--primary', preset.primary);
    root.style.setProperty('--bg-main', preset.bg);
    root.style.setProperty('--bg-card', preset.cardBg);
    root.style.setProperty('--text-primary', preset.text);
    root.style.setProperty('--border', preset.border);
    root.style.setProperty('--border-light', preset.border);
    root.style.setProperty('--bg-hover', preset.hover);
    localStorage.setItem('colorPreset', presetId);

    // Update swatch selection
    document.querySelectorAll('.theme-preset-swatch').forEach(function(el) {
      var isActive = el.dataset.preset === presetId;
      el.classList.toggle('theme-active', isActive);
      el.style.borderColor = isActive ? 'var(--text-primary)' : 'transparent';
      // Update checkmark
      if (isActive) {
        if (!el.querySelector('span')) {
          var check = document.createElement('span');
          check.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:white;font-size:14px;';
          check.textContent = '✓';
          el.appendChild(check);
        }
      } else {
        var existing = el.querySelector('span');
        if (existing) existing.remove();
      }
    });

    // Update name label
    var nameEl = document.getElementById('theme-preset-name');
    if (nameEl) nameEl.textContent = '当前：' + preset.name;

    Utils.showToast('🎨 已切换至「' + preset.name + '」主题', 'success');
  },

  // ---- V7.2: Advanced Mode ----
  toggleAdvancedMode(enabled) {
    Utils.setAdvancedMode(enabled);
    const panelEl = document.getElementById('advanced-mode-panel');
    if (panelEl) panelEl.style.display = enabled ? '' : 'none';
    Utils.showToast(enabled ? '🔬 高级模式已开启 — AI 助手等功能已启用' : '高级模式已关闭', 'success');
  },

  // ---- UI Custom Colors ----
  _populateUIColors() {
    try {
      const c = JSON.parse(localStorage.getItem('uiColors') || '{}');
      if (c.primary) document.getElementById('setting-ui-primary').value = c.primary;
      if (c.bg) document.getElementById('setting-ui-bg').value = c.bg;
      if (c.cardBg) document.getElementById('setting-ui-card-bg').value = c.cardBg;
      if (c.text) document.getElementById('setting-ui-text').value = c.text;
    } catch(e){}
    this._applyUIColors();
  },
  saveUIColors() {
    const p = document.getElementById('setting-ui-primary')?.value || '#07C160';
    const bg = document.getElementById('setting-ui-bg')?.value || '#F5F5F5';
    const cb = document.getElementById('setting-ui-card-bg')?.value || '#FFFFFF';
    const t = document.getElementById('setting-ui-text')?.value || '#111111';
    localStorage.setItem('uiColors', JSON.stringify({primary:p, bg, cardBg:cb, text:t}));
    this._applyUIColors();
    Utils.showToast('界面配色已更新', 'success');
  },
  _applyUIColors() {
    try {
      const c = JSON.parse(localStorage.getItem('uiColors') || '{}');
      const root = document.documentElement;
      if (c.primary) root.style.setProperty('--primary', c.primary);
      if (c.bg) root.style.setProperty('--bg-main', c.bg);
      if (c.cardBg) root.style.setProperty('--bg-card', c.cardBg);
      if (c.text) root.style.setProperty('--text-primary', c.text);
    } catch(e){}
  },

  // ---- V7.2: Desktop Floating Window ----
  toggleFloatWindow(enabled) {
    localStorage.setItem('floatWindowEnabled', enabled ? '1' : '0');
    if (enabled) {
      window.electronAPI.openFloatingWindow();
      Utils.showToast('🪟 桌面悬浮窗已打开', 'success');
    } else {
      window.electronAPI.closeFloatingWindow();
      Utils.showToast('悬浮窗已关闭', 'success');
    }
  },

  _restoreFloatWindow() {
    if (localStorage.getItem('floatWindowEnabled') === '1') {
      window.electronAPI.openFloatingWindow().catch(() => {});
    }
    // Restore toggle state
    const toggle = document.getElementById('setting-float-window');
    if (toggle) {
      toggle.checked = localStorage.getItem('floatWindowEnabled') === '1';
    }
  },

  // ---- V7.2: Daily Learning Goals ----
  saveDailyGoals() {
    const enabled = document.getElementById('setting-goal-enabled')?.checked !== false;
    const cards = parseInt(document.getElementById('setting-goal-cards')?.value) || 10;
    const minutes = parseInt(document.getElementById('setting-goal-minutes')?.value) || 15;
    localStorage.setItem('dailyGoals', JSON.stringify({ enabled, cards: Math.max(1, cards), minutes: Math.max(1, minutes) }));
    Utils.showToast('🎯 每日目标已保存', 'success');
  },

  // V7: Exam time limit settings
  updateExamTime(value) {
    const numVal = Math.max(5, Math.min(120, parseInt(value) || 30));
    document.getElementById('exam-time-val').textContent = numVal + I18n.t('examMinutes');
    document.getElementById('setting-exam-time-num').value = numVal;
    Store.settings.examTimeLimit = numVal;
    Store.saveSettings();
  },
  updateExamTimeNum(value) {
    const numVal = Math.max(5, Math.min(120, parseInt(value) || 30));
    document.getElementById('exam-time-val').textContent = numVal + I18n.t('examMinutes');
    document.getElementById('setting-exam-time').value = numVal;
    document.getElementById('setting-exam-time-num').value = numVal;
    Store.settings.examTimeLimit = numVal;
    Store.saveSettings();
  }
};

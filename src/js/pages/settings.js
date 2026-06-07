/**
 * Settings Page V7.2 — 按功能分7组排布
 */
const SettingsPage = {
  _reminderData: {
    list: [{ id: 'r1', enabled: true, hour: 9, minute: 0, daysOfWeek: [1,2,3,4,5], message: '' }],
    intervalReminder: { enabled: false, intervalMinutes: 30, message: '' }
  },

  render() {
    const settings = Store.settings;

    const fontOptions = [
      '微软雅黑', '宋体', '黑体', '楷体', '仿宋',
      'Consolas', 'Courier New', 'Arial', 'Times New Roman'
    ].map(f => `<option value="${f}" ${settings.studyFontFamily === f ? 'selected' : ''}>${f}</option>`).join('');

    return `
      <div style="max-width:700px;margin:0 auto;">

        <!-- ═══════════ 📖 学习设置 ═══════════ -->
        <div class="card mb-md" style="border-left:4px solid var(--primary);">
          <div style="font-size:11px;color:var(--primary);font-weight:600;margin-bottom:12px;text-transform:uppercase;letter-spacing:1px;">📖 学习设置</div>

          <!-- Study Appearance -->
          <h3 style="font-size:15px;font-weight:600;margin-bottom:4px;">${I18n.t('studyAppearance')}</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:16px;">${I18n.t('appearanceNote')}</p>
          <div class="flex flex-col gap-md" style="padding-bottom:4px;">
            <!-- Language -->
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);">
              <div><div style="font-size:13px;font-weight:500;color:var(--text-primary);">${I18n.t('language')}</div><div style="font-size:11px;color:var(--text-hint);">${I18n.t('languageDesc')}</div></div>
              <div class="select-wrapper" style="width:140px;"><select id="setting-language" onchange="SettingsPage.changeLanguage(this.value)"><option value="zh-CN" ${I18n._lang==='zh-CN'?'selected':''}>${I18n.t('switchLangZh')}</option><option value="en-US" ${I18n._lang==='en-US'?'selected':''}>${I18n.t('switchLangEn')}</option></select></div>
            </div>
            <!-- Font Size -->
            <div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">${I18n.t('fontSize')}: <b id="font-size-val">${settings.studyFontSize}px</b></label>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:12px;color:var(--text-hint);">12px</span><input type="range" class="flex-1" id="setting-font-size" min="12" max="32" step="1" value="${settings.studyFontSize}" oninput="SettingsPage.updateFontSize(this.value)"><span style="font-size:12px;color:var(--text-hint);">32px</span><input type="number" class="input input-number" id="setting-font-size-num" min="12" max="32" value="${settings.studyFontSize}" onchange="SettingsPage.updateFontSizeNum(this.value)"></div></div>
            <!-- Font Color -->
            <div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">${I18n.t('fontColor')}: <span id="font-color-val" style="display:inline-block;width:16px;height:16px;background:${settings.studyFontColor};border:1px solid var(--border);border-radius:2px;vertical-align:middle;"></span></label>
              <div style="display:flex;align-items:center;gap:12px;"><input type="color" id="setting-font-color" value="${settings.studyFontColor}" onchange="SettingsPage.updateFontColor(this.value)"><input type="text" class="input" id="setting-font-color-text" value="${settings.studyFontColor}" style="width:100px;" onchange="SettingsPage.updateFontColorText(this.value)"></div></div>
            <!-- Font Family -->
            <div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">${I18n.t('fontFamily')}</label><div class="select-wrapper"><select id="setting-font-family" onchange="SettingsPage.updateFontFamily(this.value)">${fontOptions}</select></div></div>
            <!-- Paragraph Spacing -->
            <div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">${I18n.t('paragraphSpacing')}: <b id="para-margin-val">${settings.studyParagraphMargin}px</b></label>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:12px;color:var(--text-hint);">0px</span><input type="range" class="flex-1" id="setting-para-margin" min="0" max="40" step="2" value="${settings.studyParagraphMargin}" oninput="SettingsPage.updateParagraphMargin(this.value)"><span style="font-size:12px;color:var(--text-hint);">40px</span><input type="number" class="input input-number" id="setting-para-margin-num" min="0" max="40" value="${settings.studyParagraphMargin}" onchange="SettingsPage.updateParagraphMarginNum(this.value)"></div></div>
            <!-- Line Height -->
            <div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">${I18n.t('lineHeight')}: <b id="line-height-val">${settings.studyLineHeight.toFixed(1)}</b></label>
              <div style="display:flex;align-items:center;gap:12px;"><span style="font-size:12px;color:var(--text-hint);">1.0</span><input type="range" class="flex-1" id="setting-line-height" min="1.0" max="2.5" step="0.1" value="${settings.studyLineHeight}" oninput="SettingsPage.updateLineHeight(this.value)"><span style="font-size:12px;color:var(--text-hint);">2.5</span><input type="number" class="input input-number" id="setting-line-height-num" min="1.0" max="2.5" step="0.1" value="${settings.studyLineHeight}" onchange="SettingsPage.updateLineHeightNum(this.value)"></div></div>
            <!-- Smart Blank Density -->
            <div style="margin-top:4px;"><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:2px;">${I18n.t('smartBlankDensity')}</label><span style="font-size:11px;color:var(--text-hint);display:block;margin-bottom:10px;">${I18n.t('smartBlankDensityDesc')}</span>
              <div style="margin-bottom:12px;"><label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('smartBlankMinRatio')}: <b id="smart-min-val">${settings.smartBlankMinRatio||10}%</b></label><div style="display:flex;align-items:center;gap:8px;"><span style="font-size:11px;color:var(--text-hint);">5%</span><input type="range" class="flex-1" id="setting-smart-min" min="5" max="40" step="5" value="${settings.smartBlankMinRatio||10}" oninput="SettingsPage.updateSmartBlankMin(this.value)"><span style="font-size:11px;color:var(--text-hint);">40%</span></div></div>
              <div><label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('smartBlankMaxRatio')}: <b id="smart-max-val">${settings.smartBlankMaxRatio||50}%</b></label><div style="display:flex;align-items:center;gap:8px;"><span style="font-size:11px;color:var(--text-hint);">20%</span><input type="range" class="flex-1" id="setting-smart-max" min="20" max="80" step="5" value="${settings.smartBlankMaxRatio||50}" oninput="SettingsPage.updateSmartBlankMax(this.value)"><span style="font-size:11px;color:var(--text-hint);">80%</span></div></div>
            </div>
          </div>

          <!-- Preview -->
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
            <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">${I18n.t('preview')}</h3>
            <div id="preview-area" style="padding:16px;background:var(--bg-main);border-radius:var(--radius-sm);font-size:${settings.studyFontSize}px;color:${settings.studyFontColor};font-family:${settings.studyFontFamily},'Microsoft YaHei',sans-serif;line-height:${settings.studyLineHeight};"><p style="margin-bottom:${settings.studyParagraphMargin}px;">${I18n.t('previewText1')}</p><p style="margin-bottom:${settings.studyParagraphMargin}px;">${I18n.t('previewText2')}</p><p>${I18n.t('previewText3')} <span style="color:var(--primary);border-bottom:2px solid var(--primary);">______</span> ${I18n.t('previewText4')}</p></div>
          </div>

          <!-- FSRS -->
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
            <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">🧠 FSRS 智能复习排程</h3>
            <p style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">FSRS 基于你的复习表现动态计算每张卡片的下次复习时间。</p>
            <div id="fsrs-stats" style="font-size:13px;color:var(--text-secondary);line-height:1.8;">${(()=>{const s=Utils.fsrsGetStats(Store.getCards());const a=Utils.fsrsGetAverageStability(Store.getCards());return'<div style="display:flex;gap:12px;flex-wrap:wrap;"><span>🆕 新卡片: <b>'+s.new+'</b></span><span>📖 学习中: <b>'+s.learning+'</b></span><span>✅ 已掌握: <b>'+s.review+'</b></span><span>🔄 重学中: <b>'+s.relearning+'</b></span></div><div style="margin-top:8px;font-size:12px;color:var(--text-hint);">平均稳定性: <b>'+a.toFixed(1)+'</b> 天 · 平均难度: <b>'+(s.avgDifficulty/10).toFixed(2)+'</b></div>';})()}</div>
            <div style="margin-top:8px;font-size:11px;color:var(--text-hint);">💡 FSRS 会根据你的每次回答自动调整复习计划，无需手动设置间隔。</div>
          </div>

          <!-- Exam Settings -->
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
            <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">📝 ${I18n.t('examSettings')}</h3>
            <p style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">${I18n.t('examSettingsDesc')}</p>
            <div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">${I18n.t('examTimeLimit')}: <b id="exam-time-val">${Store.settings.examTimeLimit||30}${I18n.t('examMinutes')}</b></label><div style="display:flex;align-items:center;gap:12px;"><span style="font-size:12px;color:var(--text-hint);">5${I18n.t('examMinutes')}</span><input type="range" class="flex-1" id="setting-exam-time" min="5" max="120" step="5" value="${Store.settings.examTimeLimit||30}" oninput="SettingsPage.updateExamTime(this.value)"><span style="font-size:12px;color:var(--text-hint);">120${I18n.t('examMinutes')}</span><input type="number" class="input input-number" id="setting-exam-time-num" min="5" max="120" value="${Store.settings.examTimeLimit||30}" onchange="SettingsPage.updateExamTimeNum(this.value)" style="width:60px;"></div></div>
          </div>

          <!-- Keyboard Shortcuts (customizable) -->
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
            <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">⌨️ 快捷键设置</h3>
            <p style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">点击输入框后按下想要的按键即可自定义快捷键</p>
            <div style="font-size:13px;color:var(--text-secondary);line-height:2.2;" id="shortcut-list">
              ${(()=>{const defs=[['显示/隐藏答案','reveal','Space'],['上一个填空','prev','ArrowLeft'],['下一个填空','next','ArrowRight'],['退出全屏/学习','exit','Escape'],['提交答案/跳到错题','submit','Enter']];const saved=(()=>{try{return JSON.parse(localStorage.getItem('shortcuts')||'{}');}catch(e){return{};}})();return defs.map(([label,id,def])=>{const key=saved[id]||def;return'<div style="display:flex;align-items:center;gap:12px;padding:4px 0;border-bottom:1px solid var(--border-light);"><span style="flex:1;min-width:120px;font-size:13px;">'+label+'</span><input type="text" class="input shortcut-input" data-shortcut="'+id+'" value="'+key+'" readonly style="width:100px;text-align:center;font-family:Consolas,monospace;font-size:12px;cursor:pointer;background:var(--bg-hover);" onclick="SettingsPage._startShortcutCapture(this)" title="点击后按下新按键"><button class="btn btn-text btn-sm" onclick="SettingsPage._resetShortcut(\''+id+'\',\''+def+'\')" style="font-size:11px;">↩</button></div>';}).join('');})()}
            </div>
            <div style="margin-top:6px;font-size:11px;color:var(--text-hint);">💡 点击输入框后按下新按键即可自定义。点击 ↩ 恢复默认。</div>
          </div>
        </div>

        <!-- ═══════════ 🎯 每日目标与提醒 ═══════════ -->
        <div class="card mb-md" style="border-left:4px solid #FFC107;">
          <div style="font-size:11px;color:#FFC107;font-weight:600;margin-bottom:12px;text-transform:uppercase;letter-spacing:1px;">🎯 每日目标与提醒</div>

          <!-- Daily Goals -->
          <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">🎯 每日学习目标</h3>
          <p style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">设置每日学习目标，首页将追踪进度并在达成时庆祝</p>
          ${(()=>{const g=(()=>{try{return JSON.parse(localStorage.getItem('dailyGoals')||'{"cards":10,"minutes":15,"enabled":true}');}catch(e){return{cards:10,minutes:15,enabled:true};}})();return'<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-light);"><span style="font-size:13px;color:var(--text-secondary);">启用目标追踪</span><label class="toggle-switch" style="flex-shrink:0;"><input type="checkbox" id="setting-goal-enabled" onchange="SettingsPage.saveDailyGoals()" '+(g.enabled?'checked':'')+'><span class="toggle-slider"></span></label></div><div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-light);"><span style="font-size:13px;color:var(--text-secondary);">📝 每日复习卡片数</span><input type="number" class="input input-number" id="setting-goal-cards" min="1" max="200" value="'+(g.cards||10)+'" onchange="SettingsPage.saveDailyGoals()" style="width:70px;text-align:center;"></div><div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;"><span style="font-size:13px;color:var(--text-secondary);">⏱️ 每日学习时长（分钟）</span><input type="number" class="input input-number" id="setting-goal-minutes" min="1" max="480" value="'+(g.minutes||15)+'" onchange="SettingsPage.saveDailyGoals()" style="width:70px;text-align:center;"></div>';})()}

          <!-- Learning Reminder -->
          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
            <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">${I18n.t('learningReminder')}</h3>
            <p style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">${I18n.t('reminderDesc')}</p>
            <div id="reminder-list-container"></div>
            <button class="btn btn-secondary btn-sm" id="btn-add-reminder" style="margin-top:8px;">+ 添加提醒</button>
            <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;"><div><div style="font-size:14px;font-weight:500;">⏱️ 间隔提醒</div><div style="font-size:12px;color:var(--text-hint);">学习时段内每隔N分钟提醒一次</div></div><label class="toggle-switch"><input type="checkbox" id="setting-interval-enabled" onchange="SettingsPage.saveReminder()"><span class="toggle-slider"></span></label></div>
              <div style="padding:4px 0;" id="interval-settings">
                <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">间隔时间（分钟）</label>
                <div style="display:flex;gap:8px;align-items:center;"><input type="range" class="flex-1" id="setting-interval-minutes" min="5" max="120" step="5" value="30" oninput="document.getElementById('interval-min-val').textContent=this.value+'分钟';SettingsPage.saveReminder()"><b id="interval-min-val" style="min-width:50px;">30分钟</b></div>
                <label style="font-size:13px;color:var(--text-secondary);display:block;margin-top:8px;margin-bottom:4px;">间隔提醒消息</label>
                <input type="text" class="input" id="setting-interval-message" placeholder="休息一下，继续来学习吧！" onchange="SettingsPage.saveReminder()" style="width:100%;">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;margin-top:4px;border-top:1px solid var(--border-light);"><div><span style="font-size:13px;color:var(--text-secondary);">🔔 强制弹窗提醒</span><div style="font-size:11px;color:var(--text-hint);">提醒时窗口强制前置，即使你在使用其他应用</div></div><label class="toggle-switch" style="flex-shrink:0;"><input type="checkbox" id="setting-force-popup" onchange="SettingsPage.saveReminder()"><span class="toggle-slider"></span></label></div>
              </div>
            </div>
          </div>
        </div>

        <!-- ═══════════ ✨ 灵动模式 ═══════════ -->
        <div class="card mb-md" style="border-left:4px solid #FF6B81;">
          <div style="font-size:11px;color:#FF6B81;font-weight:600;margin-bottom:12px;text-transform:uppercase;letter-spacing:1px;">✨ 灵动模式</div>

          <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;">
            <div><div style="font-size:14px;font-weight:500;">✨ 开启灵动模式（动画与鼓励语）</div><div style="font-size:12px;color:var(--text-hint);">可爱的图标、学习鼓励语、按钮动效、每日问候</div></div>
            <label class="toggle-switch" style="flex-shrink:0;"><input type="checkbox" id="setting-dynamic-mode" onchange="SettingsPage.toggleDynamicMode(this.checked)" ${document.body.classList.contains('dynamic-mode')?'checked':''}><span class="toggle-slider"></span></label>
          </div>
          <div id="dynamic-sound-row" style="display:${document.body.classList.contains('dynamic-mode')?'':'none'};align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--border-light);"><span style="font-size:13px;color:var(--text-secondary);">🔊 提示音效</span><label class="toggle-switch" style="flex-shrink:0;"><input type="checkbox" id="setting-dynamic-sound" onchange="SettingsPage.toggleDynamicSound(this.checked)" ${localStorage.getItem('dynamicSound')!=='0'?'checked':''}><span class="toggle-slider"></span></label></div>
          <div id="dynamic-theme-row" style="display:${document.body.classList.contains('dynamic-mode')?'':'none'};padding:8px 0;border-top:1px solid var(--border-light);">
            <div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px;">🎨 配色预设皮肤</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;" id="theme-presets">
              ${(()=>{const presets=[{id:'wechat',name:'微信绿',primary:'#07C160',bg:'#F5F5F5',cardBg:'#FFFFFF',text:'#111111',border:'#E5E5E5'},{id:'ocean',name:'深海蓝',primary:'#4A90D9',bg:'#F0F4F8',cardBg:'#FFFFFF',text:'#1A2332',border:'#D6E0EB'},{id:'sunset',name:'暖阳橙',primary:'#FF8C00',bg:'#FFF8F0',cardBg:'#FFFFFF',text:'#2D1B00',border:'#F0DCC8'},{id:'cherry',name:'樱花粉',primary:'#FF6B81',bg:'#FFF5F7',cardBg:'#FFFFFF',text:'#2D1B22',border:'#FADDE2'},{id:'forest',name:'森林绿',primary:'#2E7D32',bg:'#F1F8F2',cardBg:'#FFFFFF',text:'#0D2818',border:'#C8E6C9'},{id:'mono',name:'极简黑白',primary:'#333333',bg:'#FAFAFA',cardBg:'#FFFFFF',text:'#111111',border:'#DDDDDD'},{id:'purple',name:'星空紫',primary:'#7C3AED',bg:'#F8F5FF',cardBg:'#FFFFFF',text:'#1A1033',border:'#E0D4F5'},{id:'teal',name:'薄荷青',primary:'#0D9488',bg:'#F0FDFA',cardBg:'#FFFFFF',text:'#0F1F1C',border:'#CCFBF1'}];const cur=localStorage.getItem('colorPreset')||'wechat';return presets.map(p=>'<div class="theme-preset-swatch '+(p.id===cur?'theme-active':'')+'" data-preset="'+p.id+'" style="cursor:pointer;width:32px;height:32px;border-radius:50%;background:'+p.primary+';border:3px solid '+(p.id===cur?'var(--text-primary)':'transparent')+';transition:all 0.15s;position:relative;" title="'+p.name+'" onclick="SettingsPage.applyColorPreset(\''+p.id+'\')">'+(p.id===cur?'<span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:white;font-size:14px;">✓</span>':'')+'</div>').join('');})()}
            </div>
            <div style="font-size:11px;color:var(--text-hint);margin-top:6px;" id="theme-preset-name">当前：${(()=>{const n={wechat:'微信绿',ocean:'深海蓝',sunset:'暖阳橙',cherry:'樱花粉',forest:'森林绿',mono:'极简黑白',purple:'星空紫',teal:'薄荷青'};return n[localStorage.getItem('colorPreset')||'wechat']||'微信绿';})()}</div>
          </div>
        </div>

        <!-- ═══════════ 🔬 高级模式 ═══════════ -->
        <div class="card mb-md" style="border-left:4px solid #7C3AED;">
          <div style="font-size:11px;color:#7C3AED;font-weight:600;margin-bottom:12px;text-transform:uppercase;letter-spacing:1px;">🔬 高级模式</div>

          <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;">
            <div><div style="font-size:14px;font-weight:500;">🔬 高级模式</div><div style="font-size:12px;color:var(--text-hint);">开启后可使用 AI 助手、语音跟读评分等实验性功能</div></div>
            <label class="toggle-switch" style="flex-shrink:0;"><input type="checkbox" id="setting-advanced-mode" onchange="SettingsPage.toggleAdvancedMode(this.checked)" ${Utils.isAdvancedMode()?'checked':''}><span class="toggle-slider"></span></label>
          </div>
          <div id="advanced-mode-panel" style="display:${Utils.isAdvancedMode()?'':'none'};border-top:1px solid var(--border-light);padding-top:8px;">
            <div style="font-size:12px;color:var(--text-hint);margin-bottom:12px;">⚠️ AI 功能需要联网并使用你自己的 API 额度。API Key 仅保存在本地，不会上传到任何服务器。</div>
            <!-- AI API Configuration -->
            <div style="background:var(--bg-main);border-radius:8px;padding:12px;margin-bottom:8px;">
              <div style="font-size:13px;font-weight:600;margin-bottom:10px;">🤖 AI API 配置</div>
              <!-- Service provider quick select -->
              <div style="margin-bottom:8px;">
                <label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">服务商快捷选择</label>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${['deepseek','openai','dashscope','custom'].map(p=>'<span class="tag ai-provider-tag" data-provider="'+p+'" style="cursor:pointer;" onclick="SettingsPage._selectAIProvider(\''+p+'\')">'+(p==='deepseek'?'DeepSeek':p==='openai'?'OpenAI':p==='dashscope'?'阿里云百炼':'自定义')+'</span>').join('')}
                </div>
              </div>
              ${(()=>{const aiCfg=Utils.getAIConfig();return'<div style="margin-bottom:8px;"><label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">API 端点地址</label><input type="text" class="input" id="ai-endpoint" value="'+Utils.escapeHtml(aiCfg.endpoint)+'" placeholder="https://api.openai.com/v1/chat/completions" style="width:100%;font-size:12px;"><div style="font-size:10px;color:var(--text-hint);margin-top:2px;">OpenAI兼容格式: /v1/chat/completions</div></div><div style="margin-bottom:8px;"><label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">API Key</label><div style="display:flex;gap:8px;"><input type="password" class="input" id="ai-apikey" value="'+Utils.escapeHtml(aiCfg.apiKey)+'" placeholder="sk-..." style="flex:1;font-size:12px;"><button class="btn btn-text btn-sm" id="btn-toggle-apikey-vis" style="font-size:18px;padding:0 4px;min-width:32px;" title="显示/隐藏">👁</button></div><div style="font-size:10px;color:var(--text-hint);margin-top:2px;">密钥仅保存在浏览器本地存储中</div></div><div style="margin-bottom:10px;"><label style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">模型名称</label><input type="text" class="input" id="ai-model" value="'+Utils.escapeHtml(aiCfg.model)+'" placeholder="deepseek-chat" style="width:100%;font-size:12px;"><div style="font-size:10px;color:var(--text-hint);margin-top:2px;">推荐: deepseek-chat(速度最快) | gpt-4o-mini | qwen-plus</div></div><div style="display:flex;gap:8px;align-items:center;"><button class="btn btn-primary btn-sm" id="btn-save-ai-config">💾 保存配置</button><button class="btn btn-secondary btn-sm" id="btn-test-ai-connection">🔗 测试连接</button><span id="ai-test-result" style="font-size:12px;"></span></div>';})()}
            </div>
            <!-- V7.2: Token Usage Display -->
            <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-light);">
              <div style="font-size:13px;font-weight:600;margin-bottom:8px;">📊 API Token 用量</div>
              <div style="display:flex;gap:12px;font-size:12px;color:var(--text-secondary);flex-wrap:wrap;">
                ${(()=>{var u=Utils.getTokenUsage();return'<div style="flex:1;min-width:90px;text-align:center;padding:8px;background:var(--bg-main);border-radius:8px;"><div style="font-size:16px;font-weight:700;color:var(--primary);">'+(u.prompt/1000).toFixed(1)+'K</div><div style="font-size:10px;color:var(--text-hint);">Prompt Tokens</div></div><div style="flex:1;min-width:90px;text-align:center;padding:8px;background:var(--bg-main);border-radius:8px;"><div style="font-size:16px;font-weight:700;color:#FF6B35;">'+(u.completion/1000).toFixed(1)+'K</div><div style="font-size:10px;color:var(--text-hint);">Completion Tokens</div></div><div style="flex:1;min-width:90px;text-align:center;padding:8px;background:var(--bg-main);border-radius:8px;"><div style="font-size:16px;font-weight:700;color:#7C3AED;">'+(u.total/1000).toFixed(1)+'K</div><div style="font-size:10px;color:var(--text-hint);">总计 Tokens</div></div>';})()}
              </div>
              <div style="margin-top:8px;display:flex;gap:8px;align-items:center;">
                <span style="font-size:11px;color:var(--text-hint);">
                  ${(()=>{var u=Utils.getTokenUsage();if(u.total===0)return'尚未使用API';var estCostDeepSeek=(u.total/1000000*0.14).toFixed(4);var estCostGPT=(u.total/1000000*0.15).toFixed(4);return'预估费用：DeepSeek ≈ $'+estCostDeepSeek+' / GPT-4o-mini ≈ $'+estCostGPT;})()}
                </span>
                <button class="btn btn-text btn-sm" onclick="Utils.resetTokenUsage();App.refresh();" style="font-size:11px;color:#FA5151;">🔄 重置计数</button>
              </div>
            </div>

            <!-- AI Quiz generation settings -->
            <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-light);">
              <div style="font-size:13px;font-weight:600;margin-bottom:8px;">📝 AI 出题设置</div>
              ${(()=>{const qs=(()=>{try{return JSON.parse(localStorage.getItem('aiQuizSettings')||'{"count":8,"fill":3,"choice":3,"dictation":2,"fastMode":false}');}catch(e){return{count:8,fill:3,choice:3,dictation:2,fastMode:false};}})();return'<div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-light);"><span style="font-size:13px;color:var(--text-secondary);">📋 每次生成总题数</span><input type="number" class="input input-number" id="ai-quiz-count" min="3" max="30" value="'+qs.count+'" onchange="SettingsPage.saveAIQuizSettings()" style="width:60px;text-align:center;"></div><div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-light);"><span style="font-size:13px;color:var(--text-secondary);">📝 填空题数</span><input type="number" class="input input-number" id="ai-quiz-fill" min="0" max="15" value="'+qs.fill+'" onchange="SettingsPage.saveAIQuizSettings()" style="width:60px;text-align:center;"></div><div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-light);"><span style="font-size:13px;color:var(--text-secondary);">🔤 选择题数</span><input type="number" class="input input-number" id="ai-quiz-choice" min="0" max="15" value="'+qs.choice+'" onchange="SettingsPage.saveAIQuizSettings()" style="width:60px;text-align:center;"></div><div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border-light);"><span style="font-size:13px;color:var(--text-secondary);">✏️ 默写题数</span><input type="number" class="input input-number" id="ai-quiz-dictation" min="0" max="15" value="'+qs.dictation+'" onchange="SettingsPage.saveAIQuizSettings()" style="width:60px;text-align:center;"></div><div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;"><span style="font-size:13px;color:var(--text-secondary);">⚡ 快速模式（减少等待时间）</span><label class="toggle-switch" style="flex-shrink:0;"><input type="checkbox" id="ai-quiz-fast" onchange="SettingsPage.saveAIQuizSettings()" '+(qs.fastMode?'checked':'')+'><span class="toggle-slider"></span></label></div>';})()}
            </div>
          </div>

          <!-- Desktop Floating Window -->
          <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-light);">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;">
              <div><div style="font-size:14px;font-weight:500;">🪟 桌面悬浮窗</div><div style="font-size:12px;color:var(--text-hint);">桌面置顶小窗口，随时查看学习进度</div></div>
              <label class="toggle-switch" style="flex-shrink:0;"><input type="checkbox" id="setting-float-window" onchange="SettingsPage.toggleFloatWindow(this.checked)"><span class="toggle-slider"></span></label>
            </div>
            <div style="font-size:11px;color:var(--text-hint);">💡 悬浮窗始终置顶于其他窗口之上，可拖拽移动位置</div>
          </div>
        </div>

        <!-- ═══════════ 🎨 界面自定义 ═══════════ -->
        <div class="card mb-md" style="border-left:4px solid #0D9488;">
          <div style="font-size:11px;color:#0D9488;font-weight:600;margin-bottom:12px;text-transform:uppercase;letter-spacing:1px;">🎨 界面自定义</div>

          <!-- Dark Mode -->
          <div style="padding:8px 0;border-bottom:1px solid var(--border-light);margin-bottom:4px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div><div style="font-size:14px;font-weight:500;color:var(--text-primary);">${I18n.t('darkMode')}</div><div style="font-size:12px;color:var(--text-hint);">${I18n.t('darkModeDesc')}</div></div>
              <label class="toggle-switch" id="dark-mode-toggle-wrapper"><input type="checkbox" id="setting-dark-mode" ${settings.darkMode?'checked':''} onchange="SettingsPage.toggleDarkMode(this.checked)"><span class="toggle-slider"></span></label>
            </div>
            <div style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;color:var(--text-hint);"><input type="checkbox" id="setting-dark-follow-system" onchange="SettingsPage.toggleDarkFollowSystem(this.checked)" ${localStorage.getItem('darkFollowSystem')==='1'?'checked':''}><span>🌓 跟随系统自动切换</span></div>
          </div>

          <!-- UI Custom Colors -->
          <div style="padding:8px 0;border-bottom:1px solid var(--border-light);">
            <h3 style="font-size:13px;font-weight:600;margin-bottom:8px;">🎨 自定义配色</h3>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;"><span style="font-size:13px;color:var(--text-secondary);">主色调</span><input type="color" id="setting-ui-primary" value="#07C160" onchange="SettingsPage.saveUIColors()"></div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;"><span style="font-size:13px;color:var(--text-secondary);">背景色</span><input type="color" id="setting-ui-bg" value="#F5F5F5" onchange="SettingsPage.saveUIColors()"></div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;"><span style="font-size:13px;color:var(--text-secondary);">卡片背景</span><input type="color" id="setting-ui-card-bg" value="#FFFFFF" onchange="SettingsPage.saveUIColors()"></div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;"><span style="font-size:13px;color:var(--text-secondary);">文字主色</span><input type="color" id="setting-ui-text" value="#111111" onchange="SettingsPage.saveUIColors()"></div>
            <button class="btn btn-sm" id="btn-reset-ui-colors" style="margin-top:4px;">恢复默认</button>
          </div>

          <!-- Listen Mode Theme -->
          <div>
            <h3 style="font-size:13px;font-weight:600;margin-bottom:8px;">🎧 听读模式主题</h3>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;"><span style="font-size:13px;color:var(--text-secondary);">背景颜色</span><input type="color" id="setting-listen-bg" value="#1a1a2e" onchange="SettingsPage.saveListenTheme()"></div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;"><span style="font-size:13px;color:var(--text-secondary);">字体颜色</span><input type="color" id="setting-listen-text" value="#e0e0e0" onchange="SettingsPage.saveListenTheme()"></div>
            <button class="btn btn-sm" id="btn-reset-listen-theme" style="margin-top:4px;">恢复默认</button>
          </div>
        </div>

        <!-- ═══════════ 📂 数据管理 ═══════════ -->
        <div class="card mb-md" style="border-left:4px solid #4A90D9;">
          <div style="font-size:11px;color:#4A90D9;font-weight:600;margin-bottom:12px;text-transform:uppercase;letter-spacing:1px;">📂 数据管理</div>

          <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">${I18n.t('dataStorage')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px;">${I18n.t('currentPath')}<br><span style="font-family:Consolas,monospace;font-size:12px;word-break:break-all;" id="storage-path-text">${Utils.escapeHtml(Store._dataPath)}</span></div>
          <button class="btn btn-secondary btn-sm" id="btn-change-path">${I18n.t('changePath')}</button>
          <p style="font-size:11px;color:var(--text-hint);margin-top:8px;">${I18n.t('changePathNote')}</p>

          <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border-light);">
            <h3 style="font-size:14px;font-weight:600;margin-bottom:8px;">📤 ${I18n.t('exportSettings')}</h3>
            <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px;">${I18n.t('exportPath')}：<br><span style="font-family:Consolas,monospace;font-size:12px;word-break:break-all;" id="export-path-text">${Utils.escapeHtml(localStorage.getItem('lastExportPath')||I18n.t('exportPathNotSet'))}</span></div>
            <button class="btn btn-secondary btn-sm" id="btn-change-export-path">${I18n.t('changeExportPath')}</button>
            <p style="font-size:11px;color:var(--text-hint);margin-top:8px;">${I18n.t('exportPathHint')}</p>
          </div>
        </div>

        <!-- ═══════════ 👤 账户管理 ═══════════ -->
        <div class="card mb-md" style="border-left:4px solid #333;">
          <div style="font-size:11px;color:#333;font-weight:600;margin-bottom:12px;text-transform:uppercase;letter-spacing:1px;">👤 账户管理</div>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px;">${I18n.t('currentAccount')}<b>${Utils.escapeHtml(Store.username||'')}</b></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" id="btn-change-avatar">${I18n.t('changeAvatar')}</button>
            <button class="btn btn-secondary btn-sm" id="btn-change-password">${I18n.t('changePassword')}</button>
            <button class="btn btn-secondary btn-sm" id="btn-change-security">修改密保</button>
            <button class="btn btn-sm" id="btn-delete-account" style="background:#FA5151;color:white;border:none;">${I18n.t('deleteAccount')}</button>
          </div>
          <p style="font-size:11px;color:var(--text-hint);margin-top:8px;">${I18n.t('deleteAccountWarning')}</p>
        </div>

        <!-- ═══════════ ℹ️ 其他 ═══════════ -->
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
            <div><h3 style="font-size:15px;font-weight:600;">${I18n.t('help')}</h3><p style="font-size:12px;color:var(--text-hint);">查看使用说明和常见问题</p></div>
            <button class="btn btn-primary" id="btn-open-help">${I18n.t('help')}</button>
          </div>
          <div style="border-top:1px solid var(--border-light);padding-top:12px;">
            <h3 style="font-size:15px;font-weight:600;margin-bottom:8px;">${I18n.t('about')}</h3>
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.8;">
              <div><b>iDBetter</b> V7.2.0</div><div>${I18n.t('developer')}</div><div>${I18n.t('totalCardsLabel')}${Store.getTotalCards()} ${I18n.t('unitCards')}</div>
            </div>
            <div style="display:flex;gap:8px;margin-top:12px;">
              <button class="btn btn-secondary btn-sm" id="btn-devtools">${I18n.t('devtools')}</button>
              <button class="btn btn-secondary btn-sm" id="btn-feedback">${I18n.t('sendFeedback')}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  init() {
    document.getElementById('btn-change-avatar')?.addEventListener('click', () => { App.uploadAvatar(); });
    document.getElementById('btn-change-password')?.addEventListener('click', () => {
      Utils.showModal(I18n.t('changePasswordTitle'), '<div class="flex flex-col gap-md"><p style="font-size:13px;color:var(--text-secondary);">'+I18n.t('currentAccount')+'<b>'+Utils.escapeHtml(Store.username)+'</b></p><div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">'+I18n.t('oldPassword')+'</label><input type="password" class="input" id="change-old-password" placeholder="'+I18n.t('oldPasswordPlaceholder')+'" autocomplete="off"></div><div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">'+I18n.t('newPassword')+'</label><input type="password" class="input" id="change-new-password" placeholder="'+I18n.t('newPasswordPlaceholder')+'" autocomplete="off"></div><div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">'+I18n.t('confirmNewPassword')+'</label><input type="password" class="input" id="change-new-password-confirm" placeholder="'+I18n.t('confirmNewPasswordPlaceholder')+'" autocomplete="off"></div></div>', async(overlay)=>{const o=overlay.querySelector('#change-old-password').value;const n=overlay.querySelector('#change-new-password').value;const c=overlay.querySelector('#change-new-password-confirm').value;if(!n){Utils.showToast(I18n.t('newPasswordRequired'),'error');return false;}if(n!==c){Utils.showToast(I18n.t('passwordMismatch'),'error');return false;}const r=await window.electronAPI.changePassword(Store.username,o,n);if(r.success){Utils.showToast(I18n.t('passwordChanged'),'success');}else{Utils.showToast(r.error||I18n.t('passwordChangeFailed'),'error');return false;}},I18n.t('confirmChange'));
    });
    document.getElementById('btn-change-security')?.addEventListener('click', async()=>{const i=await window.electronAPI.getSecurityQuestion(Store.username);const a=await window.electronAPI.listAccounts();const ac=a.find(a=>a.username===Store.username);const hs=i&&i.success;const hp=ac&&ac.hasPassword;Utils.showModal('修改密保问题','<div class="flex flex-col gap-md">'+(hs?'<p style="font-size:13px;color:var(--text-secondary);">当前密保问题：<b>'+Utils.escapeHtml(i.question)+'</b></p>':'<p style="font-size:13px;color:var(--text-hint);">当前未设置密保问题</p>')+'<div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">密保问题（自定义）</label><input type="text" class="input" id="new-security-question" placeholder="输入你的密保问题" value="'+(hs?Utils.escapeHtml(i.question):'')+'" autocomplete="off" style="width:100%;"></div><div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">密保答案</label><input type="text" class="input" id="new-security-answer" placeholder="输入答案" autocomplete="off"></div>'+(hp?'<div><label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">当前密码（验证身份）</label><input type="password" class="input" id="security-verify-password" placeholder="输入当前密码" autocomplete="off"></div>':'')+'</div>',async(overlay)=>{const q=overlay.querySelector('#new-security-question')?.value.trim()||'';const ans=overlay.querySelector('#new-security-answer')?.value.trim()||'';if(q&&!ans){Utils.showToast('请输入密保答案','error');return false;}if(!q&&ans){Utils.showToast('请输入密保问题','error');return false;}const pw=overlay.querySelector('#security-verify-password')?.value||'';const r=await window.electronAPI.updateSecurity(Store.username,q,ans,pw);if(r.success){Utils.showToast(q?'密保问题已更新':'密保问题已清除','success');}else{Utils.showToast(r.error||'修改失败','error');return false;}},'确认修改');});
    document.getElementById('btn-delete-account')?.addEventListener('click',()=>{Utils.showModal(I18n.t('deleteAccount'),'<p style="color:#FA5151;font-weight:500;margin-bottom:12px;">'+I18n.t('deleteAccountDanger')+'</p><p>'+I18n.t('deleteAccountConfirmMsg')+'</p><p style="margin-top:8px;">'+I18n.t('currentAccount')+'<b>'+Utils.escapeHtml(Store.username)+'</b></p>',async()=>{Utils.showToast(I18n.t('deletingAccount'),'');const r=await window.electronAPI.deleteAccount(Store.username);if(r.success){Utils.showToast(I18n.t('accountDeleted'),'success');App._currentUsername=null;App.showLoginModal(true);}else{Utils.showToast(I18n.t('deleteAccountFailed')+(r.error||I18n.t('unknownError')),'error');}},I18n.t('confirmDelete'));});
    document.getElementById('btn-change-export-path')?.addEventListener('click',async()=>{const f=await window.electronAPI.selectFolder();if(!f)return;localStorage.setItem('lastExportPath',f);const e=document.getElementById('export-path-text');if(e)e.textContent=f;Utils.showToast(I18n.t('exportPathUpdated'),I18n.t('success'));});
    document.getElementById('btn-change-path')?.addEventListener('click',async()=>{const f=await window.electronAPI.selectFolder();if(!f)return;Utils.showModal(I18n.t('changePath'),'<p>'+I18n.t('confirmChangePath')+'<br><b>'+Utils.escapeHtml(f)+'</b></p><p style="margin-top:8px;font-size:12px;color:var(--text-hint);">'+I18n.t('confirmChangePathNote')+'</p>',async()=>{const r=await window.electronAPI.setDataPath(f);if(r.success){Utils.showToast(I18n.t('pathChanged'),'success');App.updateStoragePath();const e=document.getElementById('storage-path-text');if(e)e.textContent=f;}else{Utils.showToast(I18n.t('pathChangeFailed')+r.error,'error');}},I18n.t('confirm'));});
    document.getElementById('btn-open-help')?.addEventListener('click',()=>{try{const h=HelpPage.render();Utils.showModal(I18n.t('help'),'<div style="max-height:70vh;overflow-y:auto;">'+h+'</div>',()=>{},I18n.t('close'));}catch(e){Utils.showToast('帮助页面加载失败: '+e.message,'error');}});
    document.getElementById('btn-devtools')?.addEventListener('click',()=>{window.electronAPI.openDevTools();});
    document.getElementById('btn-feedback')?.addEventListener('click',()=>{window.electronAPI.openExternal('mailto:wend81649@gmail.com?subject='+encodeURIComponent(I18n.t('feedbackSubject'))+'&body='+encodeURIComponent(I18n.t('feedbackBody')));});
    this.loadReminderData().then(()=>this._populateReminderFields());
    this._populateListenTheme();
    this._restoreColorPreset(); // V7.2 Fix: restore color preset instead of raw uiColors
    this._restoreFloatWindow();
    document.getElementById('btn-add-reminder')?.addEventListener('click',()=>this._addReminder());
    document.getElementById('btn-reset-listen-theme')?.addEventListener('click',()=>{document.getElementById('setting-listen-bg').value='#1a1a2e';document.getElementById('setting-listen-text').value='#e0e0e0';this.saveListenTheme();});
    document.getElementById('btn-reset-ui-colors')?.addEventListener('click',()=>{document.getElementById('setting-ui-primary').value='#07C160';document.getElementById('setting-ui-bg').value='#F5F5F5';document.getElementById('setting-ui-card-bg').value='#FFFFFF';document.getElementById('setting-ui-text').value='#111111';this.saveUIColors();});
    // AI handlers
    document.getElementById('btn-save-ai-config')?.addEventListener('click',()=>{const ak=document.getElementById('ai-apikey')?.value.trim()||'';const ep=document.getElementById('ai-endpoint')?.value.trim()||'https://api.openai.com/v1/chat/completions';const md=document.getElementById('ai-model')?.value.trim()||'gpt-4o-mini';Utils.saveAIConfig({apiKey:ak,endpoint:ep,model:md});Utils.showToast('✅ AI 配置已保存','success');});
    document.getElementById('btn-test-ai-connection')?.addEventListener('click',async()=>{const ak=document.getElementById('ai-apikey')?.value.trim()||'';const ep=document.getElementById('ai-endpoint')?.value.trim()||'https://api.openai.com/v1/chat/completions';const md=document.getElementById('ai-model')?.value.trim()||'gpt-4o-mini';Utils.saveAIConfig({apiKey:ak,endpoint:ep,model:md});const el=document.getElementById('ai-test-result');if(el){el.textContent='⏳ 测试中...';el.style.color='var(--text-hint)';}const r=await Utils.aiTestConnection();if(el){el.textContent=r.success?'✅ '+r.message:'❌ '+r.message;el.style.color=r.success?'#07C160':'#FA5151';}});
    document.getElementById('btn-toggle-apikey-vis')?.addEventListener('click',()=>{const i=document.getElementById('ai-apikey');const b=document.getElementById('btn-toggle-apikey-vis');if(i&&b){const h=i.type==='password';i.type=h?'text':'password';b.textContent=h?'🙈':'👁';}});
  },

  // ---- Reminder ----
  async loadReminderData(){if(window.electronAPI&&window.electronAPI.loadReminder){try{this._reminderData=await window.electronAPI.loadReminder();}catch(e){}if(!this._reminderData.list)this._reminderData.list=[{id:'r1',enabled:true,hour:9,minute:0,daysOfWeek:[1,2,3,4,5],message:''}];if(!this._reminderData.intervalReminder)this._reminderData.intervalReminder={enabled:false,intervalMinutes:30,message:''};}},
  _generateReminderId(){return'r'+Date.now()+'_'+Math.random().toString(36).substr(2,5);},
  _renderReminderList(){const c=document.getElementById('reminder-list-container');if(!c)return;const l=this._reminderData.list||[];const dayNames=['','一','二','三','四','五','六','日'];c.innerHTML=l.map((r,i)=>'<div class="reminder-item" data-reminder-idx="'+i+'" style="padding:12px 0;border-bottom:1px solid var(--border-light);"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;"><div style="display:flex;align-items:center;gap:8px;"><span style="font-size:14px;font-weight:500;">📅 提醒 '+(i+1)+'</span><label class="toggle-switch" style="width:36px;height:20px;"><input type="checkbox" '+(r.enabled?'checked':'')+' onchange="SettingsPage._updateReminder('+i+',\'enabled\',this.checked);SettingsPage.saveReminder()"><span class="toggle-slider"></span></label></div>'+(l.length>1?'<button class="btn btn-icon btn-sm" onclick="SettingsPage._removeReminder('+i+')" style="color:#FA5151;" title="删除提醒">✕</button>':'')+'</div><div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;"><input type="number" class="input input-number" value="'+r.hour+'" min="0" max="23" style="width:50px;" onchange="SettingsPage._updateReminder('+i+',\'hour\',parseInt(this.value));SettingsPage.saveReminder()"><span>:</span><input type="number" class="input input-number" value="'+r.minute+'" min="0" max="59" style="width:50px;" onchange="SettingsPage._updateReminder('+i+',\'minute\',parseInt(this.value));SettingsPage.saveReminder()"><span style="font-size:12px;color:var(--text-hint);margin-left:4px;">时:分</span></div><div style="margin-bottom:8px;"><span style="font-size:12px;color:var(--text-secondary);display:block;margin-bottom:4px;">重复日期（不选=每天）</span><div style="display:flex;gap:4px;flex-wrap:wrap;">'+[1,2,3,4,5,6,7].map(function(day){var a=(r.daysOfWeek||[]).indexOf(day)>=0;return'<span class="tag" style="cursor:pointer;'+(a?'background:var(--primary);color:white;':'')+'" onclick="SettingsPage._toggleReminderDay('+i+','+day+')">周'+dayNames[day]+'</span>';}).join('')+'</div></div><div><input type="text" class="input" value="'+Utils.escapeHtml(r.message||'')+'" placeholder="自定义提醒消息（支持 {count}）" onchange="SettingsPage._updateReminder('+i+',\'message\',this.value);SettingsPage.saveReminder()" style="width:100%;font-size:12px;"></div></div>').join('');},
  _updateReminder(i,f,v){if(!this._reminderData.list)return;if(i>=0&&i<this._reminderData.list.length)this._reminderData.list[i][f]=v;},
  _toggleReminderDay(i,d){if(!this._reminderData.list)return;const r=this._reminderData.list[i];if(!r)return;if(!r.daysOfWeek)r.daysOfWeek=[];const p=r.daysOfWeek.indexOf(d);if(p>-1)r.daysOfWeek.splice(p,1);else{r.daysOfWeek.push(d);r.daysOfWeek.sort();}this._renderReminderList();this.saveReminder();},
  _removeReminder(i){if(!this._reminderData.list)return;if(this._reminderData.list.length<=1){Utils.showToast('至少保留一个提醒','error');return;}this._reminderData.list.splice(i,1);this._renderReminderList();this.saveReminder();Utils.showToast('提醒已删除','success');},
  _addReminder(){if(!this._reminderData.list)this._reminderData.list=[];if(this._reminderData.list.length>=5){Utils.showToast('最多支持5个提醒','error');return;}this._reminderData.list.push({id:this._generateReminderId(),enabled:true,hour:12,minute:0,daysOfWeek:[],message:''});this._renderReminderList();this.saveReminder();Utils.showToast('新提醒已添加','success');},
  _populateReminderFields(){this._renderReminderList();const d=this._reminderData;const ir=d.intervalReminder||{};const ie=document.getElementById('setting-interval-enabled');const im=document.getElementById('setting-interval-minutes');const ig=document.getElementById('setting-interval-message');if(ie)ie.checked=ir.enabled||false;if(im)im.value=ir.intervalMinutes||30;if(ig)ig.value=ir.message||'';const mv=document.getElementById('interval-min-val');if(mv)mv.textContent=(ir.intervalMinutes||30)+'分钟';const fp=document.getElementById('setting-force-popup');if(fp)fp.checked=d.forcePopup||false;},
  async saveReminder(){const l=this._reminderData.list||[];const d={list:l,intervalReminder:{enabled:document.getElementById('setting-interval-enabled')?.checked||false,intervalMinutes:parseInt(document.getElementById('setting-interval-minutes')?.value)||30,message:document.getElementById('setting-interval-message')?.value||''},forcePopup:document.getElementById('setting-force-popup')?.checked||false,currentUser:Store.username};this._reminderData=d;if(window.electronAPI&&window.electronAPI.saveReminder){await window.electronAPI.saveReminder(d);Utils.showToast(I18n.t('reminderSaved'),'success');}const mv=document.getElementById('interval-min-val');const mi=document.getElementById('setting-interval-minutes');if(mv&&mi)mv.textContent=(parseInt(mi.value)||30)+'分钟';},

  // ---- Font/Style ----
  updateFontSize(v){const n=parseInt(v);document.getElementById('font-size-val').textContent=n+'px';document.getElementById('setting-font-size-num').value=n;Store.settings.studyFontSize=n;Store.saveSettings();this.updatePreview();},
  updateFontSizeNum(v){const n=Math.max(12,Math.min(32,parseInt(v)||16));document.getElementById('font-size-val').textContent=n+'px';document.getElementById('setting-font-size').value=n;document.getElementById('setting-font-size-num').value=n;Store.settings.studyFontSize=n;Store.saveSettings();this.updatePreview();},
  updateFontColor(v){document.getElementById('font-color-val').style.background=v;document.getElementById('setting-font-color-text').value=v;Store.settings.studyFontColor=v;Store.saveSettings();this.updatePreview();},
  updateFontColorText(v){if(/^#[0-9a-fA-F]{6}$/.test(v)){document.getElementById('font-color-val').style.background=v;document.getElementById('setting-font-color').value=v;Store.settings.studyFontColor=v;Store.saveSettings();this.updatePreview();}},
  updateFontFamily(v){Store.settings.studyFontFamily=v;Store.saveSettings();this.updatePreview();},
  updateParagraphMargin(v){const n=parseInt(v);document.getElementById('para-margin-val').textContent=n+'px';document.getElementById('setting-para-margin-num').value=n;Store.settings.studyParagraphMargin=n;Store.saveSettings();this.updatePreview();},
  updateParagraphMarginNum(v){const n=Math.max(0,Math.min(40,parseInt(v)||12));document.getElementById('para-margin-val').textContent=n+'px';document.getElementById('setting-para-margin').value=n;document.getElementById('setting-para-margin-num').value=n;Store.settings.studyParagraphMargin=n;Store.saveSettings();this.updatePreview();},
  updateLineHeight(v){const n=parseFloat(v);document.getElementById('line-height-val').textContent=n.toFixed(1);document.getElementById('setting-line-height-num').value=n;Store.settings.studyLineHeight=n;Store.saveSettings();this.updatePreview();},
  updateLineHeightNum(v){const n=Math.max(1.0,Math.min(2.5,parseFloat(v)||1.6));document.getElementById('line-height-val').textContent=n.toFixed(1);document.getElementById('setting-line-height').value=n;document.getElementById('setting-line-height-num').value=n;Store.settings.studyLineHeight=n;Store.saveSettings();this.updatePreview();},
  updateSmartBlankMin(v){const n=Math.max(5,Math.min(40,parseInt(v)||10));const mx=Store.settings.smartBlankMaxRatio||50;const c=Math.min(n,mx);document.getElementById('smart-min-val').textContent=c+'%';document.getElementById('setting-smart-min').value=c;Store.settings.smartBlankMinRatio=c;Store.saveSettings();},
  updateSmartBlankMax(v){const n=Math.max(20,Math.min(80,parseInt(v)||50));const mn=Store.settings.smartBlankMinRatio||10;const c=Math.max(n,mn);document.getElementById('smart-max-val').textContent=c+'%';document.getElementById('setting-smart-max').value=c;Store.settings.smartBlankMaxRatio=c;Store.saveSettings();},
  updatePreview(){const p=document.getElementById('preview-area');if(!p)return;const s=Store.settings;p.style.fontSize=s.studyFontSize+'px';p.style.color=s.studyFontColor;p.style.fontFamily=s.studyFontFamily+", 'Microsoft YaHei', sans-serif";p.style.lineHeight=s.studyLineHeight;p.querySelectorAll('p').forEach(el=>{el.style.marginBottom=s.studyParagraphMargin+'px';});},
  changeLanguage(l){I18n.setLanguage(l);App.refresh();Utils.showToast(I18n.t(l==='zh-CN'?'switchedToZh':'switchedToEn'),'success');},
  toggleDarkMode(e){if(e)document.body.classList.add('dark-theme');else document.body.classList.remove('dark-theme');Store.settings.darkMode=e;Store.saveSettings();},
  _darkSystemListener:null,
  toggleDarkFollowSystem(e){localStorage.setItem('darkFollowSystem',e?'1':'0');const t=document.getElementById('setting-dark-mode');const w=document.getElementById('dark-mode-toggle-wrapper');if(e){if(t)t.disabled=true;if(w)w.style.opacity='0.5';const mq=window.matchMedia('(prefers-color-scheme:dark)');const a=ev=>{if(ev.matches){document.body.classList.add('dark-theme');Store.settings.darkMode=true;}else{document.body.classList.remove('dark-theme');Store.settings.darkMode=false;}Store.saveSettings();};a(mq);this._darkSystemListener=ev=>a(ev);mq.addEventListener('change',this._darkSystemListener);}else{if(t)t.disabled=false;if(w)w.style.opacity='';if(this._darkSystemListener){window.matchMedia('(prefers-color-scheme:dark)').removeEventListener('change',this._darkSystemListener);this._darkSystemListener=null;}}Utils.showToast(e?'🌓 已开启跟随系统主题':'已切换为手动模式','success');},

  // ---- Listen Theme ----
  _populateListenTheme(){try{const t=JSON.parse(localStorage.getItem('listenTheme')||'{}');if(t.bg)document.getElementById('setting-listen-bg').value=t.bg;if(t.textColor)document.getElementById('setting-listen-text').value=t.textColor;}catch(e){}},
  saveListenTheme(){const b=document.getElementById('setting-listen-bg')?.value||'#1a1a2e';const c=document.getElementById('setting-listen-text')?.value||'#e0e0e0';localStorage.setItem('listenTheme',JSON.stringify({bg:b,textColor:c}));Utils.showToast('听读主题已保存','success');},

  // ---- Dynamic Mode ----
  toggleDynamicMode(e){if(e){document.body.classList.add('dynamic-mode');localStorage.setItem('dynamicMode','1');}else{document.body.classList.remove('dynamic-mode');localStorage.setItem('dynamicMode','0');}const s=document.getElementById('dynamic-sound-row');const tr=document.getElementById('dynamic-theme-row');if(s)s.style.display=e?'':'none';if(tr)tr.style.display=e?'':'none';I18n.updateSidebar();Utils.showToast(e?'✨ 灵动模式已开启':'灵动模式已关闭','success');},
  toggleDynamicSound(e){localStorage.setItem('dynamicSound',e?'1':'0');},

  // ---- V7.2: Color Preset Themes ----
  _colorPresets:{wechat:{name:'微信绿',primary:'#07C160',bg:'#F5F5F5',cardBg:'#FFFFFF',text:'#111111',border:'#E5E5E5',hover:'#F0F0F0'},ocean:{name:'深海蓝',primary:'#4A90D9',bg:'#F0F4F8',cardBg:'#FFFFFF',text:'#1A2332',border:'#D6E0EB',hover:'#E3EBF3'},sunset:{name:'暖阳橙',primary:'#FF8C00',bg:'#FFF8F0',cardBg:'#FFFFFF',text:'#2D1B00',border:'#F0DCC8',hover:'#FDEBD6'},cherry:{name:'樱花粉',primary:'#FF6B81',bg:'#FFF5F7',cardBg:'#FFFFFF',text:'#2D1B22',border:'#FADDE2',hover:'#FCE8EC'},forest:{name:'森林绿',primary:'#2E7D32',bg:'#F1F8F2',cardBg:'#FFFFFF',text:'#0D2818',border:'#C8E6C9',hover:'#E0F0E2'},mono:{name:'极简黑白',primary:'#333333',bg:'#FAFAFA',cardBg:'#FFFFFF',text:'#111111',border:'#DDDDDD',hover:'#EEEEEE'},purple:{name:'星空紫',primary:'#7C3AED',bg:'#F8F5FF',cardBg:'#FFFFFF',text:'#1A1033',border:'#E0D4F5',hover:'#F0E8FF'},teal:{name:'薄荷青',primary:'#0D9488',bg:'#F0FDFA',cardBg:'#FFFFFF',text:'#0F1F1C',border:'#CCFBF1',hover:'#E0F8F4'}},
  applyColorPreset(pid){const p=this._colorPresets[pid];if(!p)return;const r=document.documentElement;r.style.setProperty('--primary',p.primary);r.style.setProperty('--bg-main',p.bg);r.style.setProperty('--bg-card',p.cardBg);r.style.setProperty('--text-primary',p.text);r.style.setProperty('--border',p.border);r.style.setProperty('--border-light',p.border);r.style.setProperty('--bg-hover',p.hover);localStorage.setItem('colorPreset',pid);localStorage.removeItem('uiColors');document.querySelectorAll('.theme-preset-swatch').forEach(el=>{const a=el.dataset.preset===pid;el.classList.toggle('theme-active',a);el.style.borderColor=a?'var(--text-primary)':'transparent';if(a){if(!el.querySelector('span')){const s=document.createElement('span');s.style.cssText='position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:white;font-size:14px;';s.textContent='✓';el.appendChild(s);}}else{const s=el.querySelector('span');if(s)s.remove();}});const ne=document.getElementById('theme-preset-name');if(ne)ne.textContent='当前：'+p.name;Utils.showToast('🎨 已切换至「'+p.name+'」主题','success');},

  // V7.2 Fix: restore color preset without wiping uiColors if no preset is set
  _restoreColorPreset(){const pid=localStorage.getItem('colorPreset');if(pid&&pid!=='wechat'&&this._colorPresets[pid]){const p=this._colorPresets[pid];const r=document.documentElement;r.style.setProperty('--primary',p.primary);r.style.setProperty('--bg-main',p.bg);r.style.setProperty('--bg-card',p.cardBg);r.style.setProperty('--text-primary',p.text);r.style.setProperty('--border',p.border);r.style.setProperty('--border-light',p.border);r.style.setProperty('--bg-hover',p.hover);}else if(!pid){this._applyUIColorsSafe();}},
  _applyUIColorsSafe(){try{const c=JSON.parse(localStorage.getItem('uiColors')||'{}');const r=document.documentElement;const pid=localStorage.getItem('colorPreset')||'wechat';if(pid==='wechat'||!pid){if(c.primary)r.style.setProperty('--primary',c.primary);if(c.bg)r.style.setProperty('--bg-main',c.bg);if(c.cardBg)r.style.setProperty('--bg-card',c.cardBg);if(c.text)r.style.setProperty('--text-primary',c.text);}}catch(e){}},

  // ---- Advanced Mode ----
  toggleAdvancedMode(e){Utils.setAdvancedMode(e);const p=document.getElementById('advanced-mode-panel');if(p)p.style.display=e?'':'none';Utils.showToast(e?'🔬 高级模式已开启 — AI 助手等功能已启用':'高级模式已关闭','success');},

  // ---- V7.2: AI Provider Quick Select ----
  _selectAIProvider(p){const configs={deepseek:{endpoint:'https://api.deepseek.com/v1/chat/completions',model:'deepseek-chat'},openai:{endpoint:'https://api.openai.com/v1/chat/completions',model:'gpt-4o-mini'},dashscope:{endpoint:'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',model:'qwen-plus'},custom:{endpoint:'',model:''}};const c=configs[p]||configs.custom;if(c.endpoint){const ei=document.getElementById('ai-endpoint');if(ei)ei.value=c.endpoint;}if(c.model){const mi=document.getElementById('ai-model');if(mi)mi.value=c.model;}document.querySelectorAll('.ai-provider-tag').forEach(el=>{el.style.background=el.dataset.provider===p?'var(--primary)':'';el.style.color=el.dataset.provider===p?'white':'';});},

  // ---- UI Custom Colors ----
  saveUIColors(){const p=document.getElementById('setting-ui-primary')?.value||'#07C160';const bg=document.getElementById('setting-ui-bg')?.value||'#F5F5F5';const cb=document.getElementById('setting-ui-card-bg')?.value||'#FFFFFF';const t=document.getElementById('setting-ui-text')?.value||'#111111';localStorage.setItem('uiColors',JSON.stringify({primary:p,bg:bg,cardBg:cb,text:t}));localStorage.removeItem('colorPreset');this._applyUIColorsRaw(p,bg,cb,t);Utils.showToast('界面配色已更新','success');},
  _applyUIColorsRaw(p,bg,cb,t){const r=document.documentElement;r.style.setProperty('--primary',p);r.style.setProperty('--bg-main',bg);r.style.setProperty('--bg-card',cb);r.style.setProperty('--text-primary',t);},

  // ---- Floating Window ----
  toggleFloatWindow(e){localStorage.setItem('floatWindowEnabled',e?'1':'0');if(e){window.electronAPI.openFloatingWindow();Utils.showToast('🪟 桌面悬浮窗已打开','success');setTimeout(function(){if(Store.data){var today=new Date().toISOString().split('T')[0];var cards=Store.getCards();var reviewCount=Store.getReviewCount();var todayCompleted=cards.filter(function(c){return c.blanks&&c.blanks.length>0&&c.blanks.every(function(b){return b.lastCorrectDate===today;});}).length;var todaySeconds=Store.getTodayStudySeconds();window.electronAPI.updateFloatingWindow({reviewCount:reviewCount,todayCompleted:todayCompleted,todaySeconds:todaySeconds,totalCards:cards.length});}},800);}else{window.electronAPI.closeFloatingWindow();Utils.showToast('悬浮窗已关闭','success');}},
  _restoreFloatWindow(){var enabled=localStorage.getItem('floatWindowEnabled')==='1';var t=document.getElementById('setting-float-window');if(t)t.checked=enabled;if(enabled){window.electronAPI.isFloatingWindowOpen().then(function(isOpen){if(!isOpen){window.electronAPI.openFloatingWindow().catch(function(){});}}).catch(function(){});}},

  // ---- AI Quiz Settings ----
  saveAIQuizSettings(){var c=parseInt(document.getElementById('ai-quiz-count')?.value)||8;var f=parseInt(document.getElementById('ai-quiz-fill')?.value)||3;var ch=parseInt(document.getElementById('ai-quiz-choice')?.value)||3;var d=parseInt(document.getElementById('ai-quiz-dictation')?.value)||2;var fm=document.getElementById('ai-quiz-fast')?.checked||false;localStorage.setItem('aiQuizSettings',JSON.stringify({count:c,fill:f,choice:ch,dictation:d,fastMode:fm}));Utils.showToast('AI出题设置已保存','success');},

  // ---- Daily Goals ----
  saveDailyGoals(){const e=document.getElementById('setting-goal-enabled')?.checked!==false;const c=parseInt(document.getElementById('setting-goal-cards')?.value)||10;const m=parseInt(document.getElementById('setting-goal-minutes')?.value)||15;localStorage.setItem('dailyGoals',JSON.stringify({enabled:e,cards:Math.max(1,c),minutes:Math.max(1,m)}));Utils.showToast('🎯 每日目标已保存','success');},

  // ---- V7.2: Customizable Shortcuts ----
  _shortcutCapturing:null,
  _startShortcutCapture(el){if(this._shortcutCapturing){this._shortcutCapturing.style.outline='';}this._shortcutCapturing=el;el.style.outline='2px solid var(--primary)';el.value='按下按键...';const handler=e=>{e.preventDefault();let key=e.key;if(key===' ')key='Space';if(key.length===1)key=key.toUpperCase();el.value=key;el.style.outline='';this._shortcutCapturing=null;const id=el.dataset.shortcut;const saved=(()=>{try{return JSON.parse(localStorage.getItem('shortcuts')||'{}');}catch(e){return{};}})();saved[id]=key;localStorage.setItem('shortcuts',JSON.stringify(saved));document.removeEventListener('keydown',handler);Utils.showToast('⌨️ 快捷键已更新: '+key,'success');};document.addEventListener('keydown',handler);el.focus();el.addEventListener('blur',()=>{if(this._shortcutCapturing===el){const saved=(()=>{try{return JSON.parse(localStorage.getItem('shortcuts')||'{}');}catch(e){return{};}})();el.value=saved[el.dataset.shortcut]||el.dataset.shortcut||el.value;el.style.outline='';this._shortcutCapturing=null;document.removeEventListener('keydown',handler);}});},
  _resetShortcut(id,def){const saved=(()=>{try{return JSON.parse(localStorage.getItem('shortcuts')||'{}');}catch(e){return{};}})();saved[id]=def;localStorage.setItem('shortcuts',JSON.stringify(saved));const el=document.querySelector('.shortcut-input[data-shortcut="'+id+'"]');if(el)el.value=def;Utils.showToast('↩ 快捷键已恢复默认','success');},
  getShortcut(id,def){try{const s=JSON.parse(localStorage.getItem('shortcuts')||'{}');return s[id]||def;}catch(e){return def;}},

  // ---- Exam ----
  updateExamTime(v){const n=Math.max(5,Math.min(120,parseInt(v)||30));document.getElementById('exam-time-val').textContent=n+I18n.t('examMinutes');document.getElementById('setting-exam-time-num').value=n;Store.settings.examTimeLimit=n;Store.saveSettings();},
  updateExamTimeNum(v){const n=Math.max(5,Math.min(120,parseInt(v)||30));document.getElementById('exam-time-val').textContent=n+I18n.t('examMinutes');document.getElementById('setting-exam-time').value=n;document.getElementById('setting-exam-time-num').value=n;Store.settings.examTimeLimit=n;Store.saveSettings();}
};

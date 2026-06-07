/**
 * Help page - updated for V7 features
 */
const HelpPage = {
  render() {
    const FAQ_ITEMS = [
      ['helpQ1', 'helpA1'],
      ['helpQ2', 'helpA2'],
      ['helpQ3', 'helpA3'],
      ['helpQ4', 'helpA4'],
      ['helpQ5', 'helpA5'],
      ['helpQ6', 'helpA6'],
      ['helpQ7', 'helpA7'],
      ['helpQ8', 'helpA8'],
      ['helpQ9', 'helpA9'],
      ['helpQ10', 'helpA10'],
      ['helpQ11', 'helpA11'],
      ['helpQ12', 'helpA12'],
      ['helpQ13', 'helpA13'],
      ['helpQ14', 'helpA14'],
      ['helpQ15', 'helpA15'],
      ['helpQ16', 'helpA16'],
      ['helpQ17', 'helpA17'],
      ['helpQ18', 'helpA18']
    ];

    const faqHtml = FAQ_ITEMS.map(([q, a]) => `
      <p style="margin-bottom:8px;"><strong>${I18n.t(q)}</strong></p>
      <p style="margin-bottom:16px;">${I18n.t(a)}</p>
    `).join('');

    return `
      <div style="max-width:750px;margin:0 auto;">

        <!-- Quick Start -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpQuickStart')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpStep1Title')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpStep1Text')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpStep2Title')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpStep2Text')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpStep3Title')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpStep3Text')}</p>

          </div>
        </div>

        <!-- Study Modes -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpStudyModes')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpReciteVsDictation')}</strong></p>
            <div style="display:flex;gap:16px;margin-bottom:16px;">
              <div style="flex:1;padding:12px;background:var(--bg-main);border-radius:8px;border:1px solid var(--border-light);">
                <p style="font-weight:600;margin-bottom:6px;color:var(--primary);">${I18n.t('helpReciteTitle')}</p>
                <p>${I18n.t('helpReciteText')}</p>
                <p style="font-size:12px;color:var(--text-hint);margin-top:4px;">${I18n.t('helpReciteHint')}</p>
              </div>
              <div style="flex:1;padding:12px;background:var(--bg-main);border-radius:8px;border:1px solid var(--border-light);">
                <p style="font-weight:600;margin-bottom:6px;color:#FA5151;">${I18n.t('helpDictationTitle')}</p>
                <p>${I18n.t('helpDictationText')}</p>
                <p style="font-size:12px;color:var(--text-hint);margin-top:4px;">${I18n.t('helpDictationHint')}</p>
              </div>
            </div>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpNavModeTitle')}</strong></p>
            <div style="display:flex;gap:16px;margin-bottom:16px;">
              <div style="flex:1;padding:12px;background:var(--bg-main);border-radius:8px;border:1px solid var(--border-light);">
                <p style="font-weight:600;margin-bottom:6px;">${I18n.t('helpSingleModeTitle')}</p>
                <p>${I18n.t('helpSingleModeText')}</p>
                <p style="font-size:12px;color:var(--text-hint);margin-top:4px;">${I18n.t('helpSingleModeHint')}</p>
              </div>
              <div style="flex:1;padding:12px;background:var(--bg-main);border-radius:8px;border:1px solid var(--border-light);">
                <p style="font-weight:600;margin-bottom:6px;">${I18n.t('helpAutoModeTitle')}</p>
                <p>${I18n.t('helpAutoModeText')}</p>
                <p style="font-size:12px;color:var(--text-hint);margin-top:4px;">${I18n.t('helpAutoModeHint')}</p>
              </div>
            </div>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpSubmitTitle')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpSubmitText')}</p>

          </div>
        </div>

        <!-- V7 Two-Step Study Entry -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpTwoStepStudyTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpTwoStepStudyText')}</p>
          </div>
        </div>

        <!-- Resume & Restart -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpArchiveTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpArchiveMechanism')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpArchiveMechanismText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpResume')}</strong></p>
            <p style="margin-bottom:12px;">${I18n.t('helpResumeText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpRestart')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpRestartText')}</p>

          </div>
        </div>

        <!-- Tips & Tricks -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpTips')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpNavPrevNext')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpNavPrevNextText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpRevealAnswer')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpRevealAnswerText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpShowAll')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpShowAllText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpFullscreen')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpFullscreenText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpRetry')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpRetryText')}</p>

          </div>
        </div>

        <!-- V7 Wrong Answer Jump -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpWrongJumpTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpWrongJumpText')}</p>
          </div>
        </div>

        <!-- V7 Dynamic Mode Celebrations -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpDynamicCelebrateTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpDynamicCelebrateText')}</p>
          </div>
        </div>

        <!-- V7 Exam Mode -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpExamModeTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpExamModeText')}</p>
          </div>
        </div>

        <!-- V7 Anti-Cheat -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpAntiCheatTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpAntiCheatText')}</p>
          </div>
        </div>

        <!-- Card Sharing & Import -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpExportImport')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpExport')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpExportText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpImport')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpImportText')}</p>

          </div>
        </div>

        <!-- Review Intervals -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpReviewInterval')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpReviewIntervalText')}</p>
          </div>
        </div>

        <!-- Dark Mode -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpDarkMode')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpDarkModeText')}</p>
          </div>
        </div>

        <!-- Study Statistics / Charts -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpDataStats')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpStudyTime')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpStudyTimeText')}</p>

            <p style="margin-bottom:12px;"><strong>📈 学习曲线图表</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpBezierChartText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpWeakpointsFeature')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpWeakpointsFeatureText')}</p>

          </div>
        </div>

        <!-- V7 Analytics Page -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpAnalyticsPageTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpAnalyticsPageText')}</p>
          </div>
        </div>

        <!-- V7 Exam History -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpExamHistoryTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpExamHistoryText')}</p>
          </div>
        </div>

        <!-- Card Sorting & Batch Import -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpCardSort')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpCardSort')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpCardSortText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpBatchImport')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpBatchImportText')}</p>

          </div>
        </div>

        <!-- Language Switching -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpLanguage')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpLanguageText')}</p>
          </div>
        </div>

        <!-- Custom Avatar -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpAvatar')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpAvatarText')}</p>
          </div>
        </div>

        <!-- V6 Smart Blank -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpSmartBlankTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpSmartBlankText')}</p>
          </div>
        </div>

        <!-- V6 Dashed Hint -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpDashedHintTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpDashedHintText')}</p>
          </div>
        </div>

        <!-- V6 Smart Blank Density Settings -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpSmartBlankDensityTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpSmartBlankDensityText')}</p>
          </div>
        </div>

        <!-- Auto Import -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpAutoImportTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpAutoImportText')}</p>
          </div>
        </div>

        <!-- Sidebar Collapse -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpSidebarFixTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpSidebarFixText')}</p>
          </div>
        </div>

        <!-- V7.1 Logout -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpLogoutTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpLogoutText')}</p>
          </div>
        </div>

        <!-- V7.1 New Account Registration -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpRegisterTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpRegisterText')}</p>
          </div>
        </div>

        <!-- V7.1 Fullscreen Fix -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpFullscreenFixTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpFullscreenFixText')}</p>
          </div>
        </div>

        <!-- Password Recovery -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpPasswordRecoveryTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpPasswordRecoveryText')}</p>
          </div>
        </div>

        <!-- Listen Mode -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpListenModeTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">${I18n.t('helpListenModeText')}</p>
          </div>
        </div>

        <!-- V7.2: Advanced Mode & AI Features -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🔬 高级模式与 AI 助手（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>🔬 开启高级模式</strong></p>
            <p style="margin-bottom:16px;">在设置页「高级模式」开关下方，可以配置 AI API 参数。需要填写：API 端点地址（兼容 OpenAI 格式）、API Key、模型名称。推荐使用 gpt-4o-mini（性价比最高）。配置保存在本地浏览器存储中，不会上传到任何服务器。</p>

            <p style="margin-bottom:12px;"><strong>🤖 AI 解释术语</strong></p>
            <p style="margin-bottom:16px;">在学习页面，当填空被显示答案后，答案旁边会出现 🤖 和 📝 小图标。点击 🤖 可以让 AI 解释这个词语的含义（结合上下文）。适合遇到不认识的词汇时快速查阅。</p>

            <p style="margin-bottom:12px;"><strong>📝 AI 生成例句</strong></p>
            <p style="margin-bottom:16px;">点击填空答案旁的 📝 图标，AI 会生成 2-3 个包含该词语的实用例句，帮助学习者通过语境理解词汇用法。</p>

            <p style="margin-bottom:12px;"><strong>🎯 AI 智能出题</strong></p>
            <p style="margin-bottom:16px;">学习页面底部工具栏有「🎯 AI 智能出题」按钮。点击后 AI 会根据当前卡片内容自动生成 5 道选择题（含解析）。你可以逐题作答，系统会统计正确率并显示详细结果。适合学完一张卡片后自测掌握程度。全屏学习模式同样支持此功能。</p>

            <p style="margin-bottom:12px;"><strong>⚠️ 注意事项</strong></p>
            <p style="margin-bottom:16px;">AI 功能需要联网使用，每次调用会消耗你的 API 额度。建议使用性价比高的模型（如 gpt-4o-mini 或 deepseek-chat）以控制成本。API Key 仅保存在本地，不会上传到任何第三方服务器。</p>

          </div>
        </div>

        <!-- V7.2: FSRS Smart Review -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🧠 FSRS 智能复习排程（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">FSRS（Free Spaced Repetition Scheduler）是一种基于记忆科学的智能复习算法。不同于传统的固定间隔（如第1/3/7/15天复习），FSRS 会根据你每次的回答表现动态调整复习时间。</p>

            <p style="margin-bottom:12px;"><strong>评分体系</strong></p>
            <p style="margin-bottom:16px;">每次回答后系统自动打分：4分=一次答对、3分=重试答对、2分=混淆字/近似正确、1分=完全错误。FSRS 根据这些评分计算每个填空的难度（Difficulty）和稳定性（Stability），从而推算最佳复习时间。</p>

            <p style="margin-bottom:12px;"><strong>四状态卡片</strong></p>
            <p style="margin-bottom:16px;">🆕 新卡片（New）→ 📖 学习中（Learning）→ ✅ 已掌握（Review）→ 🔄 重学中（Relearning）。你可以在设置页的 FSRS 卡片中查看各状态的卡片数量、平均稳定性和平均难度。</p>

            <p style="margin-bottom:12px;"><strong>遗忘曲线</strong></p>
            <p style="margin-bottom:16px;">FSRS 基于遗忘曲线原理，在记忆即将消退时安排复习，以达到最佳记忆效果。你不需要手动设置复习间隔，系统会自动优化。</p>
          </div>
        </div>

        <!-- V7.2: System Tray & Status Bar -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">📌 系统托盘与状态栏（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>系统托盘最小化</strong></p>
            <p style="margin-bottom:16px;">点击关闭按钮后，iDBetter 不会退出，而是最小化到系统托盘（任务栏右下角）。右键点击托盘图标可显示窗口或退出程序。这样可以保持 iDBetter 在后台运行，不占用任务栏空间。</p>

            <p style="margin-bottom:12px;"><strong>侧边栏状态角标</strong></p>
            <p style="margin-bottom:16px;">左侧导航栏底部新增状态栏，显示待复习卡片数（红色）和今日已完成卡片数（绿色），让学习进度一目了然。</p>

          </div>
        </div>

        <!-- V7.2: Keyboard Shortcuts -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">⌨️ 快捷键系统（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">学习过程中可以使用以下快捷键提升效率：</p>
            <div style="margin-bottom:16px;line-height:2.2;">
              <div><b>空格</b> — 显示/隐藏当前填空答案</div>
              <div><b>← 左箭头</b> — 切换到上一个填空</div>
              <div><b>→ 右箭头</b> — 切换到下一个填空</div>
              <div><b>Esc</b> — 退出全屏学习模式</div>
              <div><b>Enter</b> — 提交答案 / 所有填空完成后跳到错题位置</div>
            </div>
            <p style="font-size:12px;color:var(--text-hint);">快捷键详情可在设置页「快捷键设置」卡片中查看。</p>
          </div>
        </div>

        <!-- V7.2: Dictation Smart Correction -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">✏️ 默写智能纠错（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">默写模式下，系统会智能识别中文常见混淆字（如「的/得/地」「在/再」「做/作」等 30+ 对），并给出温馨的区分提示。混淆字答错时显示橙色 ⚠ 标记和提示，而不是硬性错误，帮助你更精准地掌握汉字用法。</p>
          </div>
        </div>

        <!-- V7.2: Dark Mode Follow System -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🌓 暗色跟随系统（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">在设置页暗色模式下方勾选「跟随系统自动切换」，iDBetter 会根据你的操作系统主题设置自动切换暗色/亮色模式。勾选后手动切换将被禁用，取消勾选即可恢复手动控制。</p>
          </div>
        </div>

        <!-- V7.2: Color Preset Themes -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🎨 配色预设皮肤（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">开启灵动模式后，在设置页「配色预设皮肤」区域可以一键切换 8 种主题配色：微信绿（默认）、深海蓝、暖阳橙、樱花粉、森林绿、极简黑白、星空紫、薄荷青。每种主题会同步更新主色调、背景色、卡片背景、文字颜色等界面元素。</p>
          </div>
        </div>

        <!-- V7.2: Force Popup Reminder -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🔔 强制弹窗提醒（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">在设置页学习提醒卡片的「强制弹窗提醒」选项中，可以开启提醒时窗口强制前置功能。开启后，当学习提醒触发时，iDBetter 窗口会自动弹出到所有窗口最前方，即使你正在使用其他应用也能看到提醒。窗口前置状态会在 10 秒后自动恢复。</p>
          </div>
        </div>

        <!-- V7.2: Desktop Floating Window -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🪟 桌面悬浮窗（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">在设置页开启「桌面悬浮窗」后，桌面会显示一个始终置顶的小窗口，实时展示待复习卡片数、今日已完成数和今日学习时长。悬浮窗可拖拽移动位置，点击「打开 iDBetter」按钮可快速回到主窗口。适合在学习间隙随时查看进度。</p>
          </div>
        </div>

        <!-- V7.2: Tags System -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🏷️ 标签系统（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">编辑器页面新增标签输入框，输入逗号分隔的标签即可为卡片添加标签（如：圣经、人物、旧约）。资料库页面支持按标签筛选卡片，点击标签即可过滤显示对应卡片。标签会显示在每张卡片的详情中，方便分类管理。</p>
          </div>
        </div>

        <!-- V7.2: Daily Goals -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🎯 每日学习目标（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">在设置页可设定每日复习卡片数目标和学习时长目标。首页会显示两个进度条实时追踪今日完成情况。当全部目标达成后，会有撒花🎉和提示音庆祝。每日目标会自动重置，帮助你养成持续学习的习惯。</p>
          </div>
        </div>

        <!-- V7.2: Markdown Editing -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">📝 Markdown 编辑（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">编辑器底部工具栏新增「MD」按钮，点击可切换 Markdown 渲染预览模式。支持标题（# ## ###）、粗体（**文字**）、斜体（*文字*）、行内代码（\`代码\`）、代码块、列表、引用等基础 Markdown 语法。卡片内容在编辑和学习时均可渲染 Markdown 格式，让排版更清晰美观。</p>
          </div>
        </div>

        <!-- V7.2: AI Quiz System -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🎯 AI 智能出题系统（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>多题型出题</strong></p>
            <p style="margin-bottom:16px;">AI 智能出题支持三种题型：📝 填空题（在原文中挖空）、🔤 选择题（4选1）、✏️ 默写题（根据提示写出完整内容）。在设置页「AI 出题设置」中可以调整每次生成的总题数及各题型数量比例。</p>

            <p style="margin-bottom:12px;"><strong>保存与历史记录</strong></p>
            <p style="margin-bottom:16px;">完成 AI 出题答题后，可以保存记录。首页「AI 出题记录」区域会展示历史保存的题目，包含得分、题型、日期等信息。点击记录可查看每题详情（类似考试模式详情页）。不需要的记录可以一键删除。</p>

            <p style="margin-bottom:12px;"><strong>汇总重新出题</strong></p>
            <p style="margin-bottom:16px;">在 AI 出题记录区域点击「汇总重新出题」，AI 会将所有已保存题目的内容汇总分析，重新生成一套综合练习题，帮助全面巩固知识点。</p>

            <p style="margin-bottom:12px;"><strong>资料库直接出题</strong></p>
            <p style="margin-bottom:16px;">资料库每张卡片下方新增「🤖 AI 出题」按钮，无需进入学习页即可直接对卡片内容生成题目。</p>

            <p style="margin-bottom:12px;"><strong>速度优化</strong></p>
            <p style="margin-bottom:16px;">不同题型并行生成，每次调用 AI 实时生成最新题目。推荐使用 deepseek-chat 模型，出题速度提升 3-5 倍（约 3-8 秒）。</p>

          </div>
        </div>

        <!-- V7.2: AI Smart Features -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🧠 AI 智能学习增强（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>💡 AI 学习建议</strong></p>
            <p style="margin-bottom:16px;">AI 根据近一周的学习数据（正确率、薄弱点、学习时长）生成个性化学习建议，帮助你发现需要重点关注的领域，优化学习策略。</p>

            <p style="margin-bottom:12px;"><strong>🌟 AI 个性化鼓励</strong></p>
            <p style="margin-bottom:16px;">完成学习后，AI 根据当次表现生成独一无二的鼓励语，比预设的随机句子更贴心、更有针对性。</p>

            <p style="margin-bottom:12px;"><strong>📈 AI 遗忘预测</strong></p>
            <p style="margin-bottom:16px;">结合 FSRS 算法和用户学习历史，AI 预测卡片遗忘临界点，提醒你在遗忘前及时复习，提高记忆效率。</p>

            <p style="margin-bottom:12px;"><strong>🔔 AI 智能提醒</strong></p>
            <p style="margin-bottom:16px;">学习提醒和间隔提醒可由 AI 动态生成消息内容，根据当前学习状态（待复习数、已学时长、连续天数）定制个性化提醒文案。</p>

          </div>
        </div>

        <!-- V7.2: Voice Follow-Read Scoring -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">🎤 语音跟读评分（V7.2 新增）</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            <p style="margin-bottom:12px;">学习页面新增「🎤 跟读评分」按钮。点击后系统会逐句朗读卡片内容，你需要跟读每句话。语音识别会比对你的发音与原文的匹配度，逐句给出准确率评分（⭐）。完成所有句子后，系统会展示总体评分和每句详情，帮助你精准提升语言发音。</p>
          </div>
        </div>

        <!-- V7.2.1: Recent Improvements -->
        <div class="card mb-md">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpV721UpdateTitle')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpV721LayoutTitle')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpV721LayoutText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpV721AnimTitle')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpV721AnimText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpV721AIProgTitle')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpV721AIProgText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpV721QuizFixTitle')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpV721QuizFixText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpV721UIFixTitle')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpV721UIFixText')}</p>

            <p style="margin-bottom:12px;"><strong>${I18n.t('helpV721DiscTitle')}</strong></p>
            <p style="margin-bottom:16px;">${I18n.t('helpV721DiscText')}</p>

          </div>
        </div>

        <!-- FAQ -->
        <div class="card">
          <h3 style="font-size:15px;font-weight:600;margin-bottom:16px;">${I18n.t('helpFAQ')}</h3>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.9;">
            ${faqHtml}
          </div>
        </div>

      </div>
    `;
  },

  init() {
    // Help page is static, no event listeners needed
  }
};

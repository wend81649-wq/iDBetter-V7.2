/**
 * 主应用控制器
 */
const App = {
  currentPage: 'home',
  sidebarCollapsed: false,
  isMaximized: false,
  _currentUsername: null,

  async init() {
    this.initSidebar();
    // Restore sidebar collapsed state from localStorage
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      this.sidebarCollapsed = localStorage.getItem('sidebarCollapsed') !== 'false'; // default: true
      if (this.sidebarCollapsed) {
        sidebar.style.width = '60px';
        sidebar.style.minWidth = '60px';
        sidebar.classList.add('collapsed');
      } else {
        sidebar.classList.remove('collapsed');
      }
      // Restore custom sidebar width
      const savedWidth = parseInt(localStorage.getItem('sidebarWidth'));
      if (!isNaN(savedWidth) && !this.sidebarCollapsed) {
        sidebar.style.width = savedWidth + 'px';
        sidebar.style.minWidth = savedWidth + 'px';
        this._sidebarCustomWidth = savedWidth;
      }
    }
    this.initResizer();
    this.initWindowState();
    // Listen for reminder toast from main process
    window.electronAPI.onReminderTriggered?.((data) => {
      // V7.2: Try AI-generated message first
      if (Utils.isAdvancedMode() && Utils.isAIConfigured() && !data.isInterval) {
        var cachedMsg = '';
        try {
          var aiMsgData = JSON.parse(localStorage.getItem('aiReminderMsg_'+data.hour+'_'+data.minute)||'{}');
          var today = new Date().toISOString().split('T')[0];
          if (aiMsgData.date === today && aiMsgData.text) {
            cachedMsg = aiMsgData.text;
          }
        } catch(e) {}
        if (cachedMsg) {
          Utils.showReminderToast(cachedMsg, data.count);
          return;
        }
        // Generate new AI message asynchronously for next time
        if (Store.data) {
          var ctx = { reviewCount: Store.getReviewCount(), todayMinutes: Math.round((Store.getTodayStudySeconds()||0)/60), streak: Store.getStreak().current||0 };
          Utils.aiReminderMessage(ctx).then(function(msg) {
            var today = new Date().toISOString().split('T')[0];
            localStorage.setItem('aiReminderMsg_'+data.hour+'_'+data.minute, JSON.stringify({date: today, text: msg}));
          }).catch(function() {});
        }
      }
      Utils.showReminderToast(data.body, data.count);
    });
    window.electronAPI.onNavigate?.((page) => {
      this.navigateTo(page);
    });
    // Listen for auto-import toast
    window.electronAPI.onAutoImportToast?.((data) => {
      Utils.showToast(data.message, data.type || 'success');
    });
    // V7.2 Fix: Respond to floating window data requests from main process
    window.electronAPI.onFloatRequestData?.(() => {
      if (Store.data) {
        try {
          var today = new Date().toISOString().split('T')[0];
          var cards = Store.getCards();
          var reviewCount = Store.getReviewCount();
          var todayCompleted = cards.filter(function(c) {
            return c.blanks && c.blanks.length > 0 && c.blanks.every(function(b) { return b.lastCorrectDate === today; });
          }).length;
          var todaySeconds = Store.getTodayStudySeconds();
          window.electronAPI.updateFloatingWindow({
            reviewCount: reviewCount, todayCompleted: todayCompleted,
            todaySeconds: todaySeconds, totalCards: cards.length
          });
        } catch(e) { /* silent */ }
      }
    });
    // Apply saved UI custom colors
    try {
      const c = JSON.parse(localStorage.getItem('uiColors') || '{}');
      const root = document.documentElement;
      if (c.primary) root.style.setProperty('--primary', c.primary);
      if (c.bg) root.style.setProperty('--bg-main', c.bg);
      if (c.cardBg) root.style.setProperty('--bg-card', c.cardBg);
      if (c.text) root.style.setProperty('--text-primary', c.text);
    } catch(e){}
    // Restore dynamic mode
    if (localStorage.getItem('dynamicMode') === '1') {
      document.body.classList.add('dynamic-mode');
    }
    // V7.2: Restore advanced mode
    if (localStorage.getItem('advancedMode') === '1') {
      document.body.classList.add('advanced-mode');
    }
    // V7.2: Dark mode follow system — init listener if enabled
    if (localStorage.getItem('darkFollowSystem') === '1') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const apply = (e) => {
        if (e.matches) { document.body.classList.add('dark-theme'); }
        else { document.body.classList.remove('dark-theme'); }
      };
      apply(mq);
      mq.addEventListener('change', apply);
      App._darkSystemListener = apply;
    }
    // V7.2: Restore floating window
    if (localStorage.getItem('floatWindowEnabled') === '1') {
      setTimeout(() => {
        window.electronAPI.openFloatingWindow().catch(() => {});
      }, 2000); // Delay to let main window fully load
    }
    // V7.2: Periodic float window data sync
    this._startFloatUpdateInterval();
    // V7.2: Restore color preset theme
    this._restoreColorPreset();
    await this.checkLogin();
  },

  // V7.2: Push data to floating window every 15 seconds
  _floatUpdateInterval: null,
  _startFloatUpdateInterval() {
    if (this._floatUpdateInterval) clearInterval(this._floatUpdateInterval);
    this._floatUpdateInterval = setInterval(() => {
      if (localStorage.getItem('floatWindowEnabled') === '1' && Store.data) {
        try {
          var today = new Date().toISOString().split('T')[0];
          var cards = Store.getCards();
          var reviewCount = Store.getReviewCount();
          var todayCompleted = cards.filter(function(c) {
            return c.blanks && c.blanks.length > 0 && c.blanks.every(function(b) { return b.lastCorrectDate === today; });
          }).length;
          var todaySeconds = Store.getTodayStudySeconds();
          window.electronAPI.updateFloatingWindow({
            reviewCount: reviewCount, todayCompleted: todayCompleted,
            todaySeconds: todaySeconds, totalCards: cards.length
          });
        } catch(e) { /* silent */ }
      }
    }, 15000);
  },

  // V7.2: Restore color preset from localStorage
  _restoreColorPreset() {
    const presetId = localStorage.getItem('colorPreset');
    if (!presetId || presetId === 'wechat') return; // 'wechat' is default
    const presets = {
      ocean:   { primary: '#4A90D9', bg: '#F0F4F8', cardBg: '#FFFFFF', text: '#1A2332', border: '#D6E0EB', hover: '#E3EBF3' },
      sunset:  { primary: '#FF8C00', bg: '#FFF8F0', cardBg: '#FFFFFF', text: '#2D1B00', border: '#F0DCC8', hover: '#FDEBD6' },
      cherry:  { primary: '#FF6B81', bg: '#FFF5F7', cardBg: '#FFFFFF', text: '#2D1B22', border: '#FADDE2', hover: '#FCE8EC' },
      forest:  { primary: '#2E7D32', bg: '#F1F8F2', cardBg: '#FFFFFF', text: '#0D2818', border: '#C8E6C9', hover: '#E0F0E2' },
      mono:    { primary: '#333333', bg: '#FAFAFA', cardBg: '#FFFFFF', text: '#111111', border: '#DDDDDD', hover: '#EEEEEE' },
      purple:  { primary: '#7C3AED', bg: '#F8F5FF', cardBg: '#FFFFFF', text: '#1A1033', border: '#E0D4F5', hover: '#F0E8FF' },
      teal:    { primary: '#0D9488', bg: '#F0FDFA', cardBg: '#FFFFFF', text: '#0F1F1C', border: '#CCFBF1', hover: '#E0F8F4' }
    };
    const preset = presets[presetId];
    if (!preset) return;
    const root = document.documentElement;
    root.style.setProperty('--primary', preset.primary);
    root.style.setProperty('--bg-main', preset.bg);
    root.style.setProperty('--bg-card', preset.cardBg);
    root.style.setProperty('--text-primary', preset.text);
    root.style.setProperty('--border', preset.border);
    root.style.setProperty('--border-light', preset.border);
    root.style.setProperty('--bg-hover', preset.hover);
  },

  async checkLogin() {
    const accounts = await window.electronAPI.listAccounts();
    if (accounts.length === 0) {
      this.showLoginModal(true);
    } else {
      this.showAccountSelectModal();
    }
  },

  showLoginModal(isFirstTime) {
    const msg = isFirstTime
      ? I18n.t('welcomeFirst')
      : I18n.t('welcomeLogin');

    const modal = Utils.showModal(I18n.t('loginTitle'), `
      <div class="flex flex-col gap-md">
        <p style="font-size:13px;color:var(--text-secondary);">${msg}</p>
        <div>
          <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('username')}</label>
          <input type="text" class="input" id="login-username" placeholder="${I18n.t('inputUsername')}" autocomplete="off">
        </div>
        <div>
          <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('password')}</label>
          <input type="password" class="input" id="login-password" placeholder="${I18n.t('inputPassword')}" autocomplete="off">
        </div>
        ${isFirstTime ? `
        <div>
          <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('confirmPassword')}</label>
          <input type="password" class="input" id="login-password-confirm" placeholder="${I18n.t('inputPasswordAgain')}" autocomplete="off">
        </div>
        <div>
          <label class="toggle-label" style="display:flex;align-items:center;gap:6px;cursor:pointer;margin-bottom:8px;">
            <input type="checkbox" id="login-enable-security" onchange="document.getElementById('security-fields').style.display=this.checked?'':'none'">
            <span style="font-size:13px;color:var(--text-secondary);">设置密保问题（用于找回密码）</span>
          </label>
          <div id="security-fields" style="display:none;">
            <input type="text" class="input" id="login-security-question" placeholder="输入密保问题，如：我的小学名称是？" autocomplete="off" style="width:100%;margin-bottom:6px;">
            <input type="text" class="input" id="login-security-answer" placeholder="密保答案" autocomplete="off">
            <div style="font-size:11px;color:var(--text-hint);margin-top:2px;">可自定义输入任意密保问题和答案</div>
          </div>
        </div>
        ` : ''}
      </div>
    `, async (overlay) => {
      const username = overlay.querySelector('#login-username').value.trim();
      const password = overlay.querySelector('#login-password').value;
      if (!username) {
        Utils.showToast(I18n.t('usernameRequired'), 'error');
        return false;
      }
      if (isFirstTime) {
        if (!password) {
          Utils.showToast(I18n.t('passwordRequired'), 'error');
          return false;
        }
        const confirmPwd = overlay.querySelector('#login-password-confirm').value;
        if (password !== confirmPwd) {
          Utils.showToast(I18n.t('passwordMismatch'), 'error');
          return false;
        }
        const securityQuestion = overlay.querySelector('#login-security-question')?.value || '';
        const securityAnswer = overlay.querySelector('#login-security-answer')?.value.trim() || '';
        const result = await window.electronAPI.register(username, password, securityQuestion, securityAnswer);
        if (result.success) {
          await this.loginAs(result.account.username);
        } else {
          Utils.showToast(result.error || I18n.t('registerFailed'), 'error');
          return false;
        }
      } else {
        const accounts = await window.electronAPI.listAccounts();
        const existing = accounts.find(a => a.username === username);
        if (existing) {
          const result = await window.electronAPI.login(username, password);
          if (result.success) {
            await this.loginAs(result.account.username);
          } else {
            Utils.showToast(result.error || I18n.t('loginFailed'), 'error');
            return false;
          }
        } else {
          if (!password) {
            Utils.showToast(I18n.t('passwordRequired'), 'error');
            return false;
          }
          const result = await window.electronAPI.register(username, password);
          if (result.success) {
            await this.loginAs(result.account.username);
          } else {
            Utils.showToast(result.error || I18n.t('registerFailed'), 'error');
            return false;
          }
        }
      }
    }, isFirstTime ? I18n.t('register') : I18n.t('enter'));

    setTimeout(() => {
      const input = document.getElementById('login-username');
      if (input) {
        input.focus();
        const pwdInput = document.getElementById('login-password');
        const confirmInput = document.getElementById('login-password-confirm');
        const submitOnEnter = (e) => {
          if (e.key === 'Enter') {
            const confirmBtn = document.querySelector('#modal-container .confirm-btn');
            if (confirmBtn) confirmBtn.click();
          }
        };
        input.addEventListener('keydown', submitOnEnter);
        if (pwdInput) pwdInput.addEventListener('keydown', submitOnEnter);
        if (confirmInput) confirmInput.addEventListener('keydown', submitOnEnter);
      }
    }, 100);
  },

  async showAccountSelectModal() {
    const accounts = await window.electronAPI.listAccounts();

    if (accounts.length === 1 && !accounts[0].hasPassword) {
      const result = await window.electronAPI.login(accounts[0].username, '');
      if (result.success) {
        await this.loginAs(result.account.username);
        return;
      }
    }

    const accountsHtml = accounts.map(a => `
      <div class="card" style="margin-bottom:8px;cursor:pointer;"
           onclick="App.selectAccount('${Utils.escapeHtml(a.username)}', ${a.hasPassword})">
        <div style="font-weight:500;">${Utils.escapeHtml(a.username)}</div>
        <div style="font-size:12px;color:var(--text-hint);">${I18n.t('createdOn')} ${Utils.formatDate(a.createTime)}${a.hasPassword ? ' · ' + I18n.t('passwordProtected') : ''}</div>
      </div>
    `).join('');

    Utils.showModal(I18n.t('selectAccount'), `
      <div class="flex flex-col gap-md">
        <p style="font-size:13px;color:var(--text-secondary);">${I18n.t('selectAccountHint')}</p>
        <div>${accountsHtml}</div>
        <button class="btn btn-secondary" style="width:100%;" id="new-account-btn">${I18n.t('newAccount')}</button>
      </div>
    `, () => {}, I18n.t('close'));

    const overlay = document.querySelector('#modal-container .modal-overlay');
    if (overlay) {
      const cancelBtn = overlay.querySelector('.cancel-btn');
      if (cancelBtn) {
        cancelBtn.textContent = I18n.t('otherAccount');
        cancelBtn.addEventListener('click', () => {
          overlay.remove();
          this.showLoginModal(false);
        });
      }
      const newAccountBtn = overlay.querySelector('#new-account-btn');
      if (newAccountBtn) {
        newAccountBtn.addEventListener('click', () => {
          overlay.remove();
          this.showLoginModal(true);  // V7 fix: same as first-time registration
        });
      }
    }
  },

  async selectAccount(username, hasPassword) {
    const overlay = document.querySelector('#modal-container .modal-overlay');
    if (overlay) overlay.remove();

    if (hasPassword) {
      this._showPasswordPrompt(username);
    } else {
      const result = await window.electronAPI.login(username, '');
      if (result.success) {
        await this.loginAs(result.account.username);
      } else {
        Utils.showToast(result.error || I18n.t('loginFailed'), 'error');
      }
    }
  },

  _showPasswordPrompt(username) {
    const modal = Utils.showModal(I18n.t('enterPassword'), `
      <div class="flex flex-col gap-md">
        <p style="font-size:13px;color:var(--text-secondary);">${I18n.t('passwordVerify')} <b>${Utils.escapeHtml(username)}</b></p>
        <div>
          <input type="password" class="input" id="account-password-input" placeholder="${I18n.t('inputPassword')}" autocomplete="off">
        </div>
        <p style="text-align:right;margin-top:4px;">
          <span style="font-size:11px;color:var(--primary);cursor:pointer;text-decoration:underline;"
                id="forgot-password-link">忘记密码？</span>
        </p>
      </div>
    `, async (overlay) => {
      const password = overlay.querySelector('#account-password-input').value;
      const result = await window.electronAPI.login(username, password);
      if (result.success) {
        await this.loginAs(result.account.username);
      } else {
        Utils.showToast(result.error || I18n.t('passwordWrong'), 'error');
        return false;
      }
    }, I18n.t('enter'));

    setTimeout(() => {
      const input = document.getElementById('account-password-input');
      if (input) {
        input.focus();
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const confirmBtn = document.querySelector('#modal-container .confirm-btn');
            if (confirmBtn) confirmBtn.click();
          }
        });
      }
      // Forgot password link handler
      const forgotLink = document.getElementById('forgot-password-link');
      if (forgotLink) {
        forgotLink.addEventListener('click', () => {
          // Close current modal
          const currentOverlay = document.querySelector('#modal-container .modal-overlay');
          if (currentOverlay) currentOverlay.remove();
          // Show password reset flow
          this._showPasswordReset(username);
        });
      }
    }, 100);
  },

  async _showPasswordReset(username) {
    // Step 1: Get security question
    const qResult = await window.electronAPI.getSecurityQuestion(username);
    if (!qResult.success) {
      Utils.showToast(qResult.error || I18n.t('cannotGetSecurityQuestion'), 'error');
      return;
    }

    Utils.showModal(I18n.t('forgotPassword'), `
      <div class="flex flex-col gap-md">
        <p style="font-size:13px;color:var(--text-secondary);">
          ${I18n.t('username')}：<b>${Utils.escapeHtml(username)}</b>
        </p>
        <p style="font-size:13px;color:var(--text-secondary);">
          ${I18n.t('securityQuestionTitle')}：<b>${Utils.escapeHtml(qResult.question)}</b>
        </p>
        <div>
          <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('securityAnswer')}</label>
          <input type="text" class="input" id="reset-answer" placeholder="${I18n.t('inputYourAnswer')}" autocomplete="off">
        </div>
        <div>
          <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('inputNewPassword')}</label>
          <input type="password" class="input" id="reset-new-password" placeholder="${I18n.t('inputNewPassword')}" autocomplete="off">
        </div>
        <div>
          <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:4px;">${I18n.t('confirmNewPassword')}</label>
          <input type="password" class="input" id="reset-confirm-password" placeholder="${I18n.t('confirmNewPassword')}" autocomplete="off">
        </div>
      </div>
    `, async (overlay) => {
      const answer = overlay.querySelector('#reset-answer').value.trim();
      const newPwd = overlay.querySelector('#reset-new-password').value;
      const confirmPwd = overlay.querySelector('#reset-confirm-password').value;
      if (!answer) { Utils.showToast(I18n.t('pleaseEnterSecurityAnswer'), 'error'); return false; }
      if (!newPwd) { Utils.showToast(I18n.t('newPasswordRequired'), 'error'); return false; }
      if (newPwd !== confirmPwd) { Utils.showToast(I18n.t('passwordMismatch'), 'error'); return false; }
      const result = await window.electronAPI.resetPassword(username, newPwd, answer);
      if (result.success) {
        Utils.showToast(I18n.t('passwordResetSuccess'), 'success');
      } else {
        Utils.showToast(result.error || I18n.t('resetFailed'), 'error');
        return false;
      }
    }, I18n.t('confirmReset'));
  },

  async loginAs(username, password = '') {
    if (password) {
      const result = await window.electronAPI.login(username, password);
      if (!result.success) {
        Utils.showToast(result.error || I18n.t('loginFailed'), 'error');
        return;
      }
    }
    this._currentUsername = username;
    await Store.init(username);
    I18n.init();
    await this.updateAvatarDisplay();
    if (Store.settings.darkMode) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
    this.navigateTo('home');
    this.updateStoragePath();
    this.updateWeakpointsBadge();
    this.updateStatusBar(); // V7.2
    this.updateAlwaysOnTopBtn();
  },

  isAdmin() {
    return this._currentUsername === 'adminiDbetter';
  },

  async switchAccount() {
    const accounts = await window.electronAPI.listAccounts();
    const isAdmin = this.isAdmin();

    const accountsHtml = accounts
      .filter(a => a.username !== this._currentUsername)
      .map(a => `
        <div class="card" style="margin-bottom:8px;${isAdmin ? 'position:relative;' : ''}"
             ${isAdmin ? '' : `onclick="App.selectAccount('${Utils.escapeHtml(a.username)}', ${a.hasPassword})"`}>
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <div style="flex:1;${!isAdmin ? 'cursor:pointer;' : ''}" ${isAdmin ? '' : `onclick="App.selectAccount('${Utils.escapeHtml(a.username)}', ${a.hasPassword})"`}>
              <div style="font-weight:500;">${Utils.escapeHtml(a.username)}</div>
              <div style="font-size:12px;color:var(--text-hint);">${a.hasPassword ? I18n.t('passwordProtected') : I18n.t('noPassword')}</div>
            </div>
            ${isAdmin ? `<button class="btn btn-sm" style="background:#FA5151;color:white;border:none;flex-shrink:0;font-size:11px;padding:4px 10px;" onclick="App._adminDeleteAccount('${Utils.escapeHtml(a.username)}')">🗑 ${I18n.t('delete')}</button>` : ''}
          </div>
        </div>
      `).join('');

    Utils.showModal(I18n.t('switchAccount'), `
      <div class="flex flex-col gap-md">
        <p style="font-size:13px;color:var(--text-secondary);">${I18n.t('currentAccount')}<b>${Utils.escapeHtml(this._currentUsername)}</b></p>
        ${accountsHtml || '<p style="color:var(--text-hint);">' + I18n.t('noCardsYet') + '</p>'}
        <button class="btn btn-secondary" style="width:100%;" id="new-account-btn2">${I18n.t('newAccount')}</button>
      </div>
    `, (overlay) => {}, I18n.t('close'));

    setTimeout(() => {
      const btn = document.getElementById('new-account-btn2');
      if (btn) {
        btn.addEventListener('click', () => {
          const overlay = document.querySelector('#modal-container .modal-overlay');
          if (overlay) overlay.remove();
          this.showLoginModal(true);  // V7 fix: same as first-time registration
        });
      }
    }, 100);
  },

  // V7: Admin delete any account
  async _adminDeleteAccount(username) {
    Utils.showModal(I18n.t('deleteAccount'), `
      <p style="color:#FA5151;font-weight:500;margin-bottom:12px;">⚠️ ${I18n.t('deleteAccountDanger')}</p>
      <p>${I18n.t('confirmDeleteAccount', { name: Utils.escapeHtml(username) })}</p>
      <p style="margin-top:8px;font-size:12px;color:var(--text-hint);">${I18n.t('deleteAccountWarning')}</p>
    `, async () => {
      const result = await window.electronAPI.deleteAnyAccount(username, this._currentUsername);
      if (result.success) {
        Utils.showToast(`账号 "${username}" ${I18n.t('accountDeleted')}`, 'success');
        // Refresh the switch account modal
        const overlay = document.querySelector('#modal-container .modal-overlay');
        if (overlay) overlay.remove();
        this.switchAccount();
      } else {
        Utils.showToast(result.error || I18n.t('deleteAccountFailed') + (result.error || ''), 'error');
        return false;
      }
    }, I18n.t('confirmDelete'));
  },

  // V7: Logout - return to account select screen
  logout() {
    Utils.showModal(I18n.t('logout'), `
      <p style="font-size:14px;color:var(--text-primary);text-align:center;">${I18n.t('logoutConfirm')}</p>
    `, async () => {
      // V7.1 fix: Save all data before clearing state to prevent data loss
      if (typeof StudyPage !== 'undefined' && StudyPage._sessionStartTime) {
        StudyPage._recordSessionStats();
      }
      // V7.1: Single saveData call (StudyPage._recordSessionStats already saves internally,
      // so this is a safety net that catches case where session was never started)
      if (Store._username && Store._data && !(typeof StudyPage !== 'undefined' && StudyPage._sessionStartTime)) {
        try { await Store.saveData(); } catch(e) { /* silent */ }
      }
      // V7.1: Clear onerror handler BEFORE changing img src to prevent accidental avatar deletion
      const avatarImg = document.getElementById('sidebar-avatar-img');
      if (avatarImg) {
        avatarImg.onerror = null;
        avatarImg.src = '';
        avatarImg.style.display = 'none';
      }
      // V7.1 fix: Clear all state and DOM immediately to prevent interaction with stale page
      this._currentUsername = null;
      Store._username = null;
      Store._data = null;
      Store._settings = null;
      // Clear content area — remove all page content and event listeners
      const contentArea = document.getElementById('content-area');
      if (contentArea) contentArea.innerHTML = '';
      // Clear sidebar user info
      const usernameEl = document.getElementById('sidebar-username-display');
      if (usernameEl) usernameEl.textContent = '';
      const avatarPlaceholder = document.getElementById('sidebar-avatar-placeholder');
      if (avatarPlaceholder) avatarPlaceholder.style.display = '';
      this.showAccountSelectModal();
    }, I18n.t('logout'));
  },

  initSidebar() {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const page = item.dataset.page;
        if (page) this.navigateTo(page);
      });
    });

    const sidebar = document.getElementById('sidebar');
    sidebar.addEventListener('mouseenter', () => {
      if (this.sidebarCollapsed) {
        // Clear any inline width styles so CSS .collapsed removal takes effect
        sidebar.style.width = '';
        sidebar.style.minWidth = '';
        sidebar.classList.remove('collapsed');
      }
    });
    sidebar.addEventListener('mouseleave', () => {
      if (this.sidebarCollapsed) {
        // Force collapse via inline styles to override any resizer-set width
        sidebar.style.width = '60px';
        sidebar.style.minWidth = '60px';
        sidebar.classList.add('collapsed');
      }
    });

    // Double-click sidebar to pin/unpin
    sidebar.addEventListener('dblclick', (e) => {
      if (e.target === sidebar || e.target.closest('.sidebar-header') || e.target.closest('.sidebar-nav')) {
        this.sidebarCollapsed = !this.sidebarCollapsed;
        localStorage.setItem('sidebarCollapsed', this.sidebarCollapsed ? 'true' : 'false');
        if (this.sidebarCollapsed) {
          sidebar.style.width = '60px';
          sidebar.style.minWidth = '60px';
          sidebar.classList.add('collapsed');
        } else {
          // Restore custom width if set, otherwise let CSS handle it
          if (this._sidebarCustomWidth) {
            sidebar.style.width = this._sidebarCustomWidth + 'px';
            sidebar.style.minWidth = this._sidebarCustomWidth + 'px';
          } else {
            sidebar.style.width = '';
            sidebar.style.minWidth = '';
          }
          sidebar.classList.remove('collapsed');
        }
      }
    });

    // Avatar click to upload
    document.getElementById('sidebar-avatar')?.addEventListener('click', () => {
      if (this._currentUsername) this.uploadAvatar();
    });

    this.checkSidebarState();
    window.addEventListener('resize', () => this.checkSidebarState());
  },

  checkSidebarState() {
    const sidebar = document.getElementById('sidebar');
    // Only force-collapse on very small screens
    if (window.innerWidth < 400) {
      if (!this.sidebarCollapsed) {
        this.sidebarCollapsed = true;
        sidebar.style.width = '60px';
        sidebar.style.minWidth = '60px';
        sidebar.classList.add('collapsed');
      }
      return;
    }
    // Maintain user preference (default: collapsed)
    if (this.sidebarCollapsed && !sidebar.classList.contains('collapsed')) {
      sidebar.style.width = '60px';
      sidebar.style.minWidth = '60px';
      sidebar.classList.add('collapsed');
    } else if (!this.sidebarCollapsed && sidebar.classList.contains('collapsed')) {
      if (this._sidebarCustomWidth) {
        sidebar.style.width = this._sidebarCustomWidth + 'px';
        sidebar.style.minWidth = this._sidebarCustomWidth + 'px';
      } else {
        sidebar.style.width = '';
        sidebar.style.minWidth = '';
      }
      sidebar.classList.remove('collapsed');
    }
  },

  initResizer() {
    const sidebar = document.getElementById('sidebar');
    const resizer = document.getElementById('sidebar-resizer');
    let isResizing = false, startX, startWidth;

    resizer.addEventListener('mousedown', (e) => {
      // Auto-expand sidebar when dragging starts
      if (App.sidebarCollapsed) {
        App.sidebarCollapsed = false;
        sidebar.style.width = '';
        sidebar.style.minWidth = '';
        sidebar.classList.remove('collapsed');
      }
      isResizing = true;
      startX = e.clientX;
      startWidth = sidebar.offsetWidth;
      resizer.classList.add('active');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isResizing) return;
      let newWidth = startWidth + e.clientX - startX;
      newWidth = Math.max(160, Math.min(300, newWidth));
      sidebar.style.width = newWidth + 'px';
      sidebar.style.minWidth = newWidth + 'px';
    });

    document.addEventListener('mouseup', () => {
      if (isResizing) {
        isResizing = false;
        // Store custom sidebar width for collapse/expand cycle
        App._sidebarCustomWidth = sidebar.offsetWidth;
        localStorage.setItem('sidebarWidth', sidebar.offsetWidth);
        resizer.classList.remove('active');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    });
  },

  initWindowState() {
    window.electronAPI.getWindowState().then(state => {
      this.isMaximized = state === 'maximized';
      this.updateMaxBtn();
    });
    window.electronAPI.onWindowStateChanged((state) => {
      this.isMaximized = state === 'maximized';
      this.updateMaxBtn();
    });
    window.electronAPI.onStudyWindowClosed(() => {
      this.refresh();
    });
  },

  updateMaxBtn() {
    const btn = document.getElementById('titlebar-max-btn');
    if (btn) {
      btn.textContent = this.isMaximized ? '❐' : '□';
      btn.title = this.isMaximized ? I18n.t('restore') : I18n.t('maximize');
    }
  },

  async navigateTo(page) {
    if (!this._currentUsername) return;
    // V7: Block navigation during exam mode
    if (typeof ExamMode !== 'undefined' && ExamMode.isActive()) {
      Utils.showToast(I18n.t('examCannotSwitchPage'), 'error');
      return;
    }
    if (typeof StudyPage !== 'undefined' && StudyPage._sessionStartTime) {
      StudyPage._recordSessionStats();
    }
    this.currentPage = page;

    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    const contentArea = document.getElementById('content-area');
    let headerHtml = '', bodyHtml = '';

    switch (page) {
      case 'home':
        headerHtml = '<h2>' + I18n.t('home') + '</h2>';
        bodyHtml = HomePage.render();
        break;
      case 'library':
        headerHtml = '<h2>' + I18n.t('library') + '</h2>';
        bodyHtml = LibraryPage.render();
        break;
      case 'weakpoints':
        headerHtml = '<h2>' + I18n.t('weakpoints') + '</h2>';
        bodyHtml = WeakpointsPage.render();
        break;
      case 'settings':
        headerHtml = '<h2>' + I18n.t('settings') + '</h2>';
        bodyHtml = SettingsPage.render();
        break;
      case 'help':
        headerHtml = '<h2>❓ ' + I18n.t('help') + '</h2>';
        bodyHtml = HelpPage.render();
        break;
    }

    contentArea.innerHTML = `
      <div class="content-header">
        ${headerHtml}
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:12px;color:var(--text-secondary);">${Utils.escapeHtml(this._currentUsername)}</span>
        </div>
      </div>
      <div class="content-body">${bodyHtml}</div>
    `;

    setTimeout(() => {
      switch (page) {
        case 'home': HomePage.init(); break;
        case 'library': LibraryPage.init(); break;
        case 'weakpoints': WeakpointsPage.init(); break;
        case 'settings': SettingsPage.init(); break;
        case 'help': HelpPage.init(); break;
      }
    }, 0);
  },

  async updateStoragePath() {
    const el = document.getElementById('storage-path-display');
    if (el) {
      const dp = await Store.getDataPath();
      el.textContent = I18n.t('storageLabel') + dp;
    }
  },

  updateWeakpointsBadge() {
    const badge = document.getElementById('weakpoints-badge');
    if (!badge) return;
    const count = Store.getWeakPoints().length;
    if (count > 0) {
      badge.textContent = count;
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  },

  // V7.2: Update sidebar status bar with review/today counts
  updateStatusBar() {
    const reviewCount = Store.getReviewCount();
    const todayCount = Store.getTodayCompletedCount();
    const reviewEl = document.getElementById('status-review-count');
    const todayEl = document.getElementById('status-today-count');
    if (reviewEl) reviewEl.innerHTML = '📝 待复习 <b style="color:#FA5151;">' + reviewCount + '</b>';
    if (todayEl) todayEl.innerHTML = '✅ 今日 <b style="color:#07C160;">' + todayCount + '</b>';
  },

  async updateAlwaysOnTopBtn() {
    const btn = document.getElementById('titlebar-pin-btn');
    if (btn) {
      const state = await window.electronAPI.getAlwaysOnTop();
      btn.textContent = state ? '📌' : '📍';
      btn.title = state ? I18n.t('windowUnpinned') : I18n.t('windowPinned');
    }
  },

  async toggleAlwaysOnTop() {
    const newState = await window.electronAPI.toggleAlwaysOnTop();
    const btn = document.getElementById('titlebar-pin-btn');
    if (btn) {
      btn.textContent = newState ? '📌' : '📍';
      btn.title = newState ? I18n.t('windowUnpinned') : I18n.t('windowPinned');
    }
    Utils.showToast(newState ? I18n.t('windowPinned') : I18n.t('windowUnpinned'), 'success');
  },

  async updateAvatarDisplay() {
    const username = this._currentUsername;
    if (!username) return;
    const userData = Store.data;
    let avatarData = userData ? userData.avatar : null;
    // Ensure base64 has data:image prefix
    if (avatarData && !avatarData.startsWith('data:')) {
      avatarData = 'data:image/jpeg;base64,' + avatarData;
    }
    const imgEl = document.getElementById('sidebar-avatar-img');
    const placeholderEl = document.getElementById('sidebar-avatar-placeholder');
    const usernameEl = document.getElementById('sidebar-username-display');
    if (usernameEl) usernameEl.textContent = username;
    if (imgEl) {
      // V7.1: Clear previous onerror to prevent stale handler from firing
      imgEl.onerror = null;
      if (avatarData) {
        imgEl.src = avatarData;
        imgEl.style.display = '';
        imgEl.style.opacity = '1';
        if (placeholderEl) placeholderEl.style.display = 'none';
        imgEl.onerror = () => {
          // V7.1 fix: Only log warning, do NOT auto-delete avatar data
          // Previous code would permanently erase avatar on any load error
          console.warn('[Avatar] 头像图片加载失败，将在下次登录时重试。未删除数据。');
          imgEl.src = '';
          imgEl.style.display = 'none';
          if (placeholderEl) placeholderEl.style.display = '';
        };
      } else {
        imgEl.src = '';
        imgEl.style.display = 'none';
        if (placeholderEl) placeholderEl.style.display = '';
        imgEl.onerror = null;
      }
    }
  },

  uploadAvatar() {
    if (!this._currentUsername) {
      Utils.showToast(I18n.t('pleaseLoginFirst'), 'error');
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/jpg';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      // Show loading state immediately
      const imgEl = document.getElementById('sidebar-avatar-img');
      const placeholderEl = document.getElementById('sidebar-avatar-placeholder');
      if (imgEl && placeholderEl) {
        placeholderEl.style.display = 'none';
        imgEl.style.display = '';
        imgEl.style.opacity = '0.5';
      }

      const reader = new FileReader();
      reader.onload = async (ev) => {
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          const maxSize = 200;
          let w = img.width, h = img.height;
          if (w > h) {
            if (w > maxSize) { h *= maxSize / w; w = maxSize; }
          } else {
            if (h > maxSize) { w *= maxSize / h; h = maxSize; }
          }
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          const base64 = canvas.toDataURL('image/jpeg', 0.8);
          await Store.updateUserMeta({ avatar: base64 });
          await this.updateAvatarDisplay();
          Utils.showToast(I18n.t('avatarUpdated'), 'success');
        };
        img.onerror = () => {
          if (imgEl) imgEl.style.opacity = '1';
          Utils.showToast(I18n.t('avatarLoadFailed'), 'error');
        };
        img.src = ev.target.result;
      };
      reader.onerror = () => {
        if (imgEl) imgEl.style.opacity = '1';
        Utils.showToast(I18n.t('imageReadError'), 'error');
      };
      reader.readAsDataURL(file);
    };
    input.click();
  },

  refresh() {
    if (this._currentUsername) {
      this.navigateTo(this.currentPage);
      this.updateWeakpointsBadge();
      this.updateStatusBar(); // V7.2
      I18n.updateSidebar();
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Ensure data is saved before window closes
window.addEventListener('beforeunload', () => {
  if (Store._username && Store._data) {
    try {
      // Synchronous save attempt via IPC (may not complete, but best-effort)
      window.electronAPI.saveData(Store._username, Store._data);
    } catch (e) { /* silent */ }
  }
  // Save dynamic mode state
  if (document.body.classList.contains('dynamic-mode')) {
    localStorage.setItem('dynamicMode', '1');
  }
  // Save dark mode state
  if (document.body.classList.contains('dark-theme')) {
    localStorage.setItem('darkModeOnExit', '1');
  } else {
    localStorage.setItem('darkModeOnExit', '0');
  }
});

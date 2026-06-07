const { app, BrowserWindow, ipcMain, screen, dialog, Notification, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Password utilities (PBKDF2 with 100000 iterations)
const PBKDF2_ITERATIONS = 100000;
const PBKDF2_KEYLEN = 64;
const PBKDF2_DIGEST = 'sha512';

function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, PBKDF2_DIGEST).toString('hex');
}
function generateSalt() {
  return crypto.randomBytes(32).toString('hex');
}
function hashAnswer(answer, salt) {
  return crypto.pbkdf2Sync(answer, salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, PBKDF2_DIGEST).toString('hex');
}
// Legacy hash for backward compatibility
function hashPasswordLegacy(password, salt) {
  return crypto.createHash('sha256').update(password + salt).digest('hex');
}

// Lazy-load heavy modules with fallback resolution for packaged app
let _mammoth = null;
let _pdfParse = null;
function getMammoth() {
  if (_mammoth) return _mammoth;
  try { _mammoth = require('mammoth'); } catch (e) {
    try { _mammoth = require(path.join(__dirname, 'node_modules', 'mammoth')); } catch (e2) {
      throw new Error('mammoth 模块未安装，请运行 npm install');
    }
  }
  return _mammoth;
}
function getPdfParse() {
  if (_pdfParse) return _pdfParse;
  try { _pdfParse = require('pdf-parse'); } catch (e) {
    try { _pdfParse = require(path.join(__dirname, 'node_modules', 'pdf-parse')); } catch (e2) {
      throw new Error('pdf-parse 模块未安装，请运行 npm install');
    }
  }
  return _pdfParse;
}

let mainWindow = null;
let fullscreenStudyWindow = null;
let reminderTimer = null;
let lastReminderMinute = -1;
let tray = null; // V7.2: System tray
let floatingWindow = null; // V7.2: Desktop floating window
let userDataPath = ''; // initialized in app.whenReady()

function initDataPath() {
  try {
    userDataPath = path.join(app.getPath('appData'), 'iDBetter');
  } catch (e) {
    userDataPath = path.join(process.cwd(), 'iDBetter-Data');
  }
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getUserDir(username) {
  return path.join(userDataPath, 'users', username);
}

function getUserDataPath(username) {
  return path.join(getUserDir(username), 'data.json');
}

function getUserSettingsPath(username) {
  return path.join(getUserDir(username), 'settings.json');
}

function getAccountsFilePath() {
  return path.join(userDataPath, 'accounts.json');
}

function getAppConfigPath() {
  return path.join(userDataPath, 'app_config.json');
}

function loadJSON(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    }
  } catch (e) { console.error('Load error:', filePath, e.message); }
  return null;
}

function saveJSON(filePath, data) {
  ensureDir(path.dirname(filePath));
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (e) { console.error('Save error:', filePath, e.message); return false; }
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function getDefaultData(userId) {
  return {
    userId,
    reviewIntervals: [1, 3, 7, 15],
    cards: [],
    lastStudyCardId: null
  };
}

function getDefaultSettings() {
  return {
    studyFontSize: 16,
    studyFontColor: '#111111',
    studyFontFamily: '微软雅黑',
    studyParagraphMargin: 12,
    studyLineHeight: 1.6,
    darkMode: false,
    smartBlankMinRatio: 10,   // V6: 智能挖空最小比例
    smartBlankMaxRatio: 50,   // V6: 智能挖空最大比例
    examTimeLimit: 30         // V7: 考试时间限制（分钟）
  };
}

function getDefaultAppConfig() {
  return {
    alwaysOnTop: false,
    dataPath: userDataPath
  };
}

// ===================== Auto-Import .idbcard =====================
function getAutoImportTrackPath() {
  return path.join(userDataPath, 'autoimport_track.json');
}

function loadAutoImportTrack() {
  try {
    const p = getAutoImportTrackPath();
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8'));
    }
  } catch (e) { /* ignore */ }
  return { importedHashes: [], importedFiles: [] };
}

function saveAutoImportTrack(track) {
  ensureDir(userDataPath);
  fs.writeFileSync(getAutoImportTrackPath(), JSON.stringify(track, null, 2), 'utf-8');
}

function autoImportCards() {
  const execDir = path.dirname(process.execPath);
  const autoImportDir = path.join(execDir, 'AutoImport');
  if (!fs.existsSync(autoImportDir)) return 0;

  let files;
  try {
    files = fs.readdirSync(autoImportDir).filter(f => f.endsWith('.idbcard'));
  } catch (e) { return 0; }
  if (files.length === 0) return 0;

  const track = loadAutoImportTrack();
  const accounts = loadJSON(getAccountsFilePath()) || [];
  let imported = 0;

  for (const file of files) {
    const filePath = path.join(autoImportDir, file);
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const fileHash = crypto.createHash('sha256').update(content).digest('hex');

      // Skip if already imported
      if (track.importedHashes.includes(fileHash) || track.importedFiles.includes(file)) {
        continue;
      }

      const importData = JSON.parse(content);
      if (!importData.card || !importData.card.content) continue;

      const src = importData.card;
      const title = src.title || '';

      // Check for title duplicates across all accounts
      let titleExists = false;
      for (const acc of accounts) {
        const userData = loadJSON(getUserDataPath(acc.username));
        if (userData && userData.cards) {
          if (userData.cards.some(c => c.title === title && title !== '')) {
            titleExists = true;
            break;
          }
        }
      }

      if (titleExists && title) {
        if (mainWindow) {
          mainWindow.webContents.send('autoimport:toast', {
            message: `"${title}" 已存在，请修改文件名后重试`,
            type: 'error'
          });
        }
        continue;
      }

      // Import into each account
      if (accounts.length === 0) continue;
      for (let i = 0; i < accounts.length; i++) {
        const acc = accounts[i];
        const userData = loadJSON(getUserDataPath(acc.username));
        if (!userData) continue;
        if (!userData.cards) userData.cards = [];

        const newCard = {
          id: generateUUID(),
          title: title || src.content.substring(0, 20).trim(),
          content: src.content,
          tags: src.tags || [],
          blanks: (src.blanks || []).map(b => ({
            start: b.start,
            end: b.end,
            correctCount: 0,
            wrongCount: 0,
            lastCorrectDate: null
          })),
          lastStudyDate: null,
          nextReviewDate: null,
          createTime: new Date().toISOString(),
          lastAccessTime: new Date().toISOString()
        };

        userData.cards.push(newCard);
        saveJSON(getUserDataPath(acc.username), userData);
      }

      track.importedHashes.push(fileHash);
      track.importedFiles.push(file);
      imported++;
    } catch (e) {
      console.error('Auto-import error for', file, e.message);
    }
  }

  if (imported > 0) {
    saveAutoImportTrack(track);
  }
  return imported;
}

// ===================== Reminder Checker (V7 Enhanced) =====================
function getReminderPath() {
  return path.join(userDataPath, 'reminder.json');
}

function getDefaultReminders() {
  return {
    list: [
      { id: 'r1', enabled: true, hour: 9, minute: 0, daysOfWeek: [1,2,3,4,5], message: '' },
      { id: 'r2', enabled: false, hour: 20, minute: 0, daysOfWeek: [], message: '' }
    ],
    intervalReminder: { enabled: false, intervalMinutes: 30, message: '' },
    currentUser: ''
  };
}

function loadReminder() {
  try {
    const p = getReminderPath();
    if (fs.existsSync(p)) {
      const data = JSON.parse(fs.readFileSync(p, 'utf-8'));
      // Migrate old single-reminder format to new list format
      if (data.enabled !== undefined && !data.list) {
        const migrated = getDefaultReminders();
        migrated.list[0] = {
          id: 'r1', enabled: data.enabled,
          hour: data.hour || 9, minute: data.minute || 0,
          daysOfWeek: [], message: data.message || ''
        };
        migrated.currentUser = data.currentUser || '';
        return migrated;
      }
      // Ensure all default fields exist
      if (!data.list) data.list = getDefaultReminders().list;
      if (!data.intervalReminder) data.intervalReminder = getDefaultReminders().intervalReminder;
      return data;
    }
  } catch (e) { /* ignore */ }
  return getDefaultReminders();
}

let reminderFlashTimer = null;
let lastReminderChecks = {}; // Track last triggered minute per reminder

function startReminderChecker() {
  if (reminderTimer) clearInterval(reminderTimer);
  reminderTimer = setInterval(() => {
    if (!mainWindow) return;
    try {
      const data = loadReminder();
      if (!data.currentUser && !data.list) return;

      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const dayOfWeek = now.getDay(); // 0=Sunday -> convert to 1=Monday...7=Sunday
      const dow = dayOfWeek === 0 ? 7 : dayOfWeek;

      // Check each reminder in the list
      const reminders = data.list || [];
      for (const r of reminders) {
        if (!r.enabled) continue;
        const reminderMinutes = (r.hour || 9) * 60 + (r.minute || 0);
        const rKey = r.id || 'default';

        // Check days: empty daysOfWeek = every day
        const daysOk = !r.daysOfWeek || r.daysOfWeek.length === 0 || r.daysOfWeek.includes(dow);
        if (!daysOk) continue;

        if (currentMinutes === reminderMinutes && lastReminderChecks[rKey] !== currentMinutes) {
          lastReminderChecks[rKey] = currentMinutes;
          triggerReminder(data, r);
        }
      }

      // Check interval reminder
      const ir = data.intervalReminder;
      if (ir && ir.enabled && ir.intervalMinutes > 0) {
        const irKey = 'interval';
        const intervalMin = ir.intervalMinutes;
        if (currentMinutes % intervalMin === 0 && lastReminderChecks[irKey] !== currentMinutes) {
          lastReminderChecks[irKey] = currentMinutes;
          triggerIntervalReminder(data, ir);
        }
      }

      // Reset last checks when minute changes
      for (const key in lastReminderChecks) {
        if (Math.abs(currentMinutes - lastReminderChecks[key]) > 1) {
          delete lastReminderChecks[key];
        }
      }
    } catch (e) { /* silent */ }
  }, 30000); // check every 30 seconds
}

function triggerReminder(data, reminder) {
  let count = 0;
  const currentUser = data.currentUser;
  if (currentUser) {
    const userData = loadJSON(getUserDataPath(currentUser));
    if (userData && userData.cards) {
      const today = new Date().toISOString().split('T')[0];
      count = userData.cards.filter(c => c.nextReviewDate && c.nextReviewDate <= today).length;
    }
  }
  const body = (reminder.message || '📚 该背诵了！今日待复习 {count} 张卡片').replace('{count}', count);

  // Desktop notification (bottom-right, like WeChat)
  const notification = new Notification({
    title: 'iDBetter 学习提醒',
    body: body,
    icon: path.join(__dirname, 'build', 'iconbook.ico'),
    urgency: 'normal',
    silent: false
  });
  notification.on('click', () => {
    stopTaskbarFlash();
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
      mainWindow.webContents.send('navigate', 'home');
    }
  });
  notification.show();

  // Continuous taskbar flash until user activates window
  startTaskbarFlash();

  // Toast popup in renderer (bottom-right style)
  if (mainWindow) {
    mainWindow.webContents.send('reminder:trigger', { body, count, hour: reminder.hour, minute: reminder.minute });
    // V7.2: Force popup — bring window to front
    if (data.forcePopup) {
      const wasOnTop = mainWindow.isAlwaysOnTop();
      mainWindow.show();
      mainWindow.setAlwaysOnTop(true);
      mainWindow.focus();
      if (!wasOnTop) {
        setTimeout(() => { if (mainWindow) mainWindow.setAlwaysOnTop(false); }, 10000);
      }
    }
  }
}

function triggerIntervalReminder(data, ir) {
  let count = 0;
  const currentUser = data.currentUser;
  if (currentUser) {
    const userData = loadJSON(getUserDataPath(currentUser));
    if (userData && userData.cards) {
      const today = new Date().toISOString().split('T')[0];
      count = userData.cards.filter(c => c.nextReviewDate && c.nextReviewDate <= today).length;
    }
  }
  const body = (ir.message || '⏰ 休息一下，继续来学习吧！今日待复习 {count} 张卡片').replace('{count}', count);

  const notification = new Notification({
    title: 'iDBetter 学习提醒',
    body: body,
    icon: path.join(__dirname, 'build', 'iconbook.ico'),
    urgency: 'low',
    silent: true
  });
  notification.on('click', () => {
    stopTaskbarFlash();
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
      mainWindow.webContents.send('navigate', 'home');
    }
  });
  notification.show();

  startTaskbarFlash();

  if (mainWindow) {
    mainWindow.webContents.send('reminder:trigger', { body, count, isInterval: true });
    // V7.2: Force popup — bring window to front
    if (data.forcePopup) {
      const wasOnTop = mainWindow.isAlwaysOnTop();
      mainWindow.show();
      mainWindow.setAlwaysOnTop(true);
      mainWindow.focus();
      if (!wasOnTop) {
        setTimeout(() => { if (mainWindow) mainWindow.setAlwaysOnTop(false); }, 10000);
      }
    }
  }
}

function startTaskbarFlash() {
  if (reminderFlashTimer) return; // Already flashing
  if (!mainWindow) return;
  mainWindow.flashFrame(true);
  // Stop flashing when window is focused
  const stopOnFocus = () => {
    stopTaskbarFlash();
  };
  mainWindow.once('focus', stopOnFocus);
  // Auto-stop after 5 minutes to avoid annoying the user
  reminderFlashTimer = setTimeout(() => {
    stopTaskbarFlash();
  }, 5 * 60 * 1000);
}

function stopTaskbarFlash() {
  if (reminderFlashTimer) {
    clearTimeout(reminderFlashTimer);
    reminderFlashTimer = null;
  }
  if (mainWindow) {
    mainWindow.flashFrame(false);
  }
}

// ===================== Window Management =====================

// V7.2 Fix: Helper to show both main and floating windows
// V7.3: Moved to module scope so both tray and IPC handlers can call it
function showAllWindows() {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      // Restore from any state: minimized, hidden, or both
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
    // If floating window exists and was hidden (during minimize-to-tray), restore it
    if (floatingWindow && !floatingWindow.isDestroyed()) {
      if (floatingWindow.isMinimized()) floatingWindow.restore();
      floatingWindow.show();
    }
    // V7.2 Fix: If floatingWindow was destroyed but should be enabled, recreate it
    if ((!floatingWindow || floatingWindow.isDestroyed()) && mainWindow && !mainWindow.isDestroyed()) {
      // Check if floating window was enabled before hiding
      mainWindow.webContents.executeJavaScript('localStorage.getItem("floatWindowEnabled")')
        .then(function(val) {
          if (val === '1') {
            floatingWindow = null;
            createFloatingWindow();
          }
        })
        .catch(function() {});
      }
  } catch (err) {
    console.error('[showAllWindows] Error:', err);
  }
}

// V7.2: Create system tray icon
function createTray() {
  if (tray) return;

  // Use the app icon, fall back to a simple 16x16 generated icon
  const iconPath = path.join(__dirname, 'build', 'iconbook.ico');
  let trayIcon;
  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    trayIcon = trayIcon.resize({ width: 16, height: 16 });
  } catch (e) {
    // Fallback: create a simple green icon
    trayIcon = nativeImage.createEmpty();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('iDBetter');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        showAllWindows();
      }
    },
    { type: 'separator' },
    {
      label: '退出 iDBetter',
      click: () => {
        app.isQuitting = true;
        if (floatingWindow && !floatingWindow.isDestroyed()) {
          floatingWindow.close();
          floatingWindow = null;
        }
        if (tray) {
          tray.destroy();
          tray = null;
        }
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);

  // Double-click tray icon to show window
  tray.on('double-click', () => {
    showAllWindows();
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'iDBetter',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false,
    backgroundColor: '#F5F5F5',
    frame: false,
    autoHideMenuBar: true
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    // Apply saved alwaysOnTop
    const cfg = loadJSON(getAppConfigPath()) || getDefaultAppConfig();
    if (cfg.alwaysOnTop) {
      mainWindow.setAlwaysOnTop(true);
    }
  });

  mainWindow.on('maximize', () => {
    mainWindow.webContents.send('window-state-changed', 'maximized');
  });

  mainWindow.on('unmaximize', () => {
    mainWindow.webContents.send('window-state-changed', 'normal');
  });

  // V7: Fullscreen state change events
  mainWindow.on('enter-full-screen', () => {
    mainWindow.webContents.send('fullscreen-changed', true);
  });

  mainWindow.on('leave-full-screen', () => {
    mainWindow.webContents.send('fullscreen-changed', false);
  });

  // V7.2: Close dialog — ask user to minimize to tray or quit
  mainWindow.on('close', (event) => {
    if (tray && !app.isQuitting) {
      event.preventDefault();
      const result = dialog.showMessageBoxSync(mainWindow, {
        type: 'question',
        title: 'iDBetter',
        message: '是否退出 iDBetter？',
        detail: '你可以选择最小化到系统托盘（后台运行），或彻底退出程序。',
        buttons: ['最小化到托盘', '退出程序', '取消'],
        defaultId: 0,
        cancelId: 2,
        noLink: true
      });
      if (result === 0) {
        // V7.2 Fix: Minimize to tray — hide both main window and floating window
        if (floatingWindow && !floatingWindow.isDestroyed()) {
          floatingWindow.hide();
        }
        mainWindow.hide();
      } else if (result === 1) {
        // V7.2 Fix: Quit properly — close all windows, destroy tray, then quit
        app.isQuitting = true;
        if (floatingWindow && !floatingWindow.isDestroyed()) {
          floatingWindow.close();
          floatingWindow = null;
        }
        if (tray) {
          tray.destroy();
          tray = null;
        }
        // Force quit — after destroying tray, close event won't be prevented
        mainWindow.close();
      }
      // result === 2: Cancel — do nothing
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createFullscreenStudyWindow(cardData) {
  if (fullscreenStudyWindow) {
    fullscreenStudyWindow.focus();
    fullscreenStudyWindow.webContents.send('study:card-data', cardData);
    return;
  }

  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  fullscreenStudyWindow = new BrowserWindow({
    width, height,
    minWidth: 800,
    minHeight: 600,
    title: 'iDBetter - 背诵模式',
    frame: false,
    fullscreenable: true,
    backgroundColor: '#1a1a2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false,
    parent: mainWindow
  });

  fullscreenStudyWindow.loadFile(path.join(__dirname, 'src', 'study-fullscreen.html'));

  fullscreenStudyWindow.once('ready-to-show', () => {
    fullscreenStudyWindow.show();
    fullscreenStudyWindow.webContents.send('study:card-data', cardData);
  });

  fullscreenStudyWindow.on('closed', () => {
    fullscreenStudyWindow = null;
    if (mainWindow) {
      mainWindow.webContents.send('study:window-closed');
    }
  });
}

// V7.2: Desktop floating window
function createFloatingWindow() {
  if (floatingWindow) {
    floatingWindow.focus();
    return;
  }

  floatingWindow = new BrowserWindow({
    width: 190,
    height: 210,
    minWidth: 170,
    maxWidth: 220,
    minHeight: 180,
    maxHeight: 250,
    title: 'iDBetter 悬浮窗',
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    hasShadow: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false
  });

  floatingWindow.loadFile(path.join(__dirname, 'src', 'floating-window.html'));

  floatingWindow.once('ready-to-show', () => {
    floatingWindow.show();
    // Position at bottom-right of screen
    const { width: sw, height: sh } = screen.getPrimaryDisplay().workArea;
    floatingWindow.setPosition(sw - 210, sh - 250);
    // Request initial data
    updateFloatingWindow();
  });

  // V7.2 Fix: Disable system right-click menu on floating window
  floatingWindow.hookWindowMessage(0x007B, () => { floatingWindow.setEnabled(false); floatingWindow.setEnabled(true); });

  floatingWindow.on('closed', () => {
    floatingWindow = null;
    // Notify main window
    if (mainWindow) {
      mainWindow.webContents.send('float:closed');
    }
  });
}

function updateFloatingWindow() {
  if (!floatingWindow || !mainWindow) return;

  // V7.2 Fix: Request data from renderer via IPC instead of executeJavaScript
  // The renderer will respond via 'float:updateData' IPC handler
  mainWindow.webContents.send('float:requestData');

  // Also try executeJavaScript as fallback
  mainWindow.webContents.executeJavaScript(`
    (function() {
      try {
        var Store = window.Store;
        if (!Store || !Store.data) return null;
        var today = new Date().toISOString().split('T')[0];
        var cards = Store.getCards();
        var reviewCount = 0;
        try { reviewCount = Store.getReviewCount(); } catch(e) {}
        var todayCompleted = 0;
        try {
          todayCompleted = cards.filter(function(c) {
            return c.blanks && c.blanks.length > 0 && c.blanks.every(function(b) { return b.lastCorrectDate === today; });
          }).length;
        } catch(e) {}
        var todaySeconds = 0;
        try { todaySeconds = Store.getTodayStudySeconds(); } catch(e) {}
        return { reviewCount: reviewCount, todayCompleted: todayCompleted, todaySeconds: todaySeconds, totalCards: cards.length };
      } catch(e) { return null; }
    })()
  `).then(data => {
    if (data && floatingWindow && !floatingWindow.isDestroyed()) {
      floatingWindow.webContents.send('float:update', data);
    }
  }).catch(() => {});
}

// Called by renderer to push data directly to floating window
function pushToFloatingWindow(data) {
  if (floatingWindow && !floatingWindow.isDestroyed()) {
    floatingWindow.webContents.send('float:update', data);
  }
}

// ===================== IPC Handlers =====================

function setupIPC() {
  // ---- Account Management ----
  ipcMain.handle('accounts:list', () => {
    const accounts = loadJSON(getAccountsFilePath()) || [];
    // Strip sensitive data, add hasPassword flag
    return accounts.map(a => ({
      username: a.username,
      userId: a.userId,
      createTime: a.createTime,
      hasPassword: !!(a.passwordHash && a.salt)
    }));
  });

  ipcMain.handle('accounts:register', (event, { username, password, securityQuestion, securityAnswer }) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    if (accounts.find(a => a.username === username)) {
      return { success: false, error: '用户名已存在' };
    }
    const salt = generateSalt();
    const answerSalt = securityAnswer ? generateSalt() : '';
    const account = {
      username,
      userId: generateUUID(),
      passwordHash: password ? hashPassword(password, salt) : '',
      salt: password ? salt : '',
      securityQuestion: securityQuestion || '',
      securityAnswerHash: securityAnswer ? hashAnswer(securityAnswer, answerSalt) : '',
      securityAnswerSalt: securityAnswer ? answerSalt : '',
      createTime: new Date().toISOString()
    };
    accounts.push(account);
    saveJSON(getAccountsFilePath(), accounts);
    // Initialize user data
    saveJSON(getUserDataPath(username), getDefaultData(account.userId));
    saveJSON(getUserSettingsPath(username), getDefaultSettings());
    return { success: true, account };
  });

  ipcMain.handle('accounts:login', (event, { username, password }) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const account = accounts.find(a => a.username === username);
    if (!account) {
      return { success: false, error: '账号不存在' };
    }
    // If account has a password, verify it
    if (account.passwordHash && account.salt) {
      if (!password) {
        return { success: false, error: '请输入密码' };
      }
      // Try PBKDF2 first
      let computedHash = hashPassword(password, account.salt);
      if (computedHash !== account.passwordHash) {
        // Try legacy SHA-256 for backward compatibility
        const legacyHash = hashPasswordLegacy(password, account.salt);
        if (legacyHash === account.passwordHash) {
          // Auto-migrate to PBKDF2
          const newSalt = generateSalt();
          account.passwordHash = hashPassword(password, newSalt);
          account.salt = newSalt;
          saveJSON(getAccountsFilePath(), accounts);
        } else {
          return { success: false, error: '密码错误' };
        }
      }
    } else {
      // Legacy account (no password) — allow login with empty or any password
      // Upgrade: if a password is provided, set it for future logins
      if (password) {
        const salt = generateSalt();
        account.passwordHash = hashPassword(password, salt);
        account.salt = salt;
        saveJSON(getAccountsFilePath(), accounts);
      }
    }
    return { success: true, account };
  });

  ipcMain.handle('accounts:delete', (event, { username }) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const idx = accounts.findIndex(a => a.username === username);
    if (idx === -1) {
      return { success: false, error: '账号不存在' };
    }
    accounts.splice(idx, 1);
    saveJSON(getAccountsFilePath(), accounts);
    const userDir = getUserDir(username);
    try {
      if (fs.existsSync(userDir)) {
        fs.rmSync(userDir, { recursive: true, force: true });
      }
    } catch (e) {
      console.error('Failed to delete user data:', e.message);
    }
    return { success: true };
  });

  // V7: Admin delete any account (adminiDbetter only)
  ipcMain.handle('accounts:deleteAny', (event, { username, adminUsername }) => {
    // Only adminiDbetter can delete other accounts
    if (adminUsername !== 'adminiDbetter') {
      return { success: false, error: '无权限' };
    }
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const idx = accounts.findIndex(a => a.username === username);
    if (idx === -1) {
      return { success: false, error: '账号不存在' };
    }
    if (username === adminUsername) {
      return { success: false, error: '不能删除自己' };
    }
    accounts.splice(idx, 1);
    saveJSON(getAccountsFilePath(), accounts);
    const userDir = getUserDir(username);
    try {
      if (fs.existsSync(userDir)) {
        fs.rmSync(userDir, { recursive: true, force: true });
      }
    } catch (e) {
      console.error('Failed to delete user data:', e.message);
    }
    return { success: true };
  });

  // Change password
  ipcMain.handle('accounts:changePassword', (event, { username, oldPassword, newPassword }) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const account = accounts.find(a => a.username === username);
    if (!account) {
      return { success: false, error: '账号不存在' };
    }
    // Verify old password
    if (account.passwordHash && account.salt) {
      if (!oldPassword) {
        return { success: false, error: '请输入旧密码' };
      }
      let oldHash = hashPassword(oldPassword, account.salt);
      // Fall back to legacy SHA-256 if PBKDF2 doesn't match
      if (oldHash !== account.passwordHash) {
        oldHash = hashPasswordLegacy(oldPassword, account.salt);
      }
      if (oldHash !== account.passwordHash) {
        return { success: false, error: '旧密码错误' };
      }
    }
    // Set new password
    if (!newPassword) {
      return { success: false, error: '新密码不能为空' };
    }
    const salt = generateSalt();
    account.passwordHash = hashPassword(newPassword, salt);
    account.salt = salt;
    saveJSON(getAccountsFilePath(), accounts);
    return { success: true };
  });

  // Get security question for a username
  ipcMain.handle('accounts:getSecurityQuestion', (event, username) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const account = accounts.find(a => a.username === username);
    if (!account) {
      return { success: false, error: '账号不存在' };
    }
    if (!account.securityQuestion) {
      return { success: false, error: '该账号未设置密保问题，无法找回密码' };
    }
    return { success: true, question: account.securityQuestion };
  });

  // Verify security answer
  ipcMain.handle('accounts:verifySecurityAnswer', (event, { username, answer }) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const account = accounts.find(a => a.username === username);
    if (!account) {
      return { success: false, error: '账号不存在' };
    }
    if (!account.securityAnswerHash || !account.securityAnswerSalt) {
      return { success: false, error: '未设置密保' };
    }
    const computedHash = hashAnswer(answer, account.securityAnswerSalt);
    if (computedHash !== account.securityAnswerHash) {
      return { success: false, error: '密保答案错误' };
    }
    return { success: true };
  });

  // Reset password after verifying security answer
  ipcMain.handle('accounts:resetPassword', (event, { username, newPassword, answer }) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const account = accounts.find(a => a.username === username);
    if (!account) {
      return { success: false, error: '账号不存在' };
    }
    // Re-verify answer
    if (account.securityAnswerHash && account.securityAnswerSalt) {
      const computedHash = hashAnswer(answer, account.securityAnswerSalt);
      if (computedHash !== account.securityAnswerHash) {
        return { success: false, error: '密保答案错误' };
      }
    } else {
      return { success: false, error: '未设置密保' };
    }
    // Set new password
    if (!newPassword) {
      return { success: false, error: '新密码不能为空' };
    }
    const salt = generateSalt();
    account.passwordHash = hashPassword(newPassword, salt);
    account.salt = salt;
    saveJSON(getAccountsFilePath(), accounts);
    return { success: true };
  });

  // Update security question/answer
  ipcMain.handle('accounts:updateSecurity', (event, { username, question, answer, password }) => {
    let accounts = loadJSON(getAccountsFilePath()) || [];
    const account = accounts.find(a => a.username === username);
    if (!account) {
      return { success: false, error: '账号不存在' };
    }
    // If account has password, verify it first
    if (account.passwordHash && account.salt) {
      if (!password) {
        return { success: false, error: '请输入当前密码验证身份' };
      }
      let computedHash = hashPassword(password, account.salt);
      // Fall back to legacy SHA-256
      if (computedHash !== account.passwordHash) {
        computedHash = hashPasswordLegacy(password, account.salt);
      }
      if (computedHash !== account.passwordHash) {
        return { success: false, error: '密码错误' };
      }
    }
    // Update security question
    if (question && answer) {
      const answerSalt = generateSalt();
      account.securityQuestion = question;
      account.securityAnswerHash = hashAnswer(answer, answerSalt);
      account.securityAnswerSalt = answerSalt;
    } else {
      // Clear security question
      account.securityQuestion = '';
      account.securityAnswerHash = '';
      account.securityAnswerSalt = '';
    }
    saveJSON(getAccountsFilePath(), accounts);
    return { success: true };
  });

  // ---- Data Operations (account-scoped) ----
  ipcMain.handle('data:load', (event, username) => {
    if (!username) return null;
    let data = loadJSON(getUserDataPath(username));
    if (!data) {
      const accounts = loadJSON(getAccountsFilePath()) || [];
      const account = accounts.find(a => a.username === username);
      data = getDefaultData(account ? account.userId : generateUUID());
      saveJSON(getUserDataPath(username), data);
    }
    if (!data.reviewIntervals) data.reviewIntervals = [1, 3, 7, 15];
    if (!data.cards) data.cards = [];
    if (!data.lastStudyCardId) data.lastStudyCardId = null;
    if (!data.dailyStats) data.dailyStats = [];
    return data;
  });

  ipcMain.handle('data:save', (event, username, data) => {
    if (!username) return false;
    return saveJSON(getUserDataPath(username), data);
  });

  // Settings (account-scoped)
  ipcMain.handle('settings:load', (event, username) => {
    if (!username) return getDefaultSettings();
    let settings = loadJSON(getUserSettingsPath(username));
    if (!settings) {
      settings = getDefaultSettings();
      saveJSON(getUserSettingsPath(username), settings);
    }
    return settings;
  });

  ipcMain.handle('settings:save', (event, username, settings) => {
    if (!username) return false;
    return saveJSON(getUserSettingsPath(username), settings);
  });

  // ---- App Config ----
  ipcMain.handle('app:getConfig', () => {
    return loadJSON(getAppConfigPath()) || getDefaultAppConfig();
  });

  ipcMain.handle('app:saveConfig', (event, config) => {
    return saveJSON(getAppConfigPath(), config);
  });

  ipcMain.handle('app:getDataPath', () => {
    const cfg = loadJSON(getAppConfigPath()) || getDefaultAppConfig();
    return cfg.dataPath || userDataPath;
  });

  ipcMain.handle('app:setDataPath', async (event, newPath) => {
    // Migrate all data to new path
    const oldPath = userDataPath;
    if (oldPath === newPath) return { success: true };

    try {
      ensureDir(newPath);
      // Copy all files recursively
      copyDirSync(oldPath, newPath);
      // Update config
      const cfg = loadJSON(getAppConfigPath()) || getDefaultAppConfig();
      cfg.dataPath = newPath;
      saveJSON(getAppConfigPath(), cfg);
      userDataPath = newPath;
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('dialog:selectFolder', async () => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory'],
      title: '选择数据存储文件夹'
    });
    return result.canceled ? null : result.filePaths[0];
  });

  ipcMain.handle('dialog:saveFile', async (event, { defaultName, filters }) => {
    if (!mainWindow) return null;
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName,
      filters: filters || [{ name: 'iDBetter卡片', extensions: ['idbcard'] }]
    });
    return result.canceled ? null : result.filePath;
  });

  ipcMain.handle('file:write', async (event, { filePath, content }) => {
    try {
      fs.writeFileSync(filePath, content, 'utf-8');
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('file:read', async (event, filePath) => {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return { success: true, content };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ---- Window actions ----
  ipcMain.handle('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
      } else {
        mainWindow.maximize();
      }
    }
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow) mainWindow.close();
  });

  ipcMain.handle('window:unmaximize', () => {
    if (mainWindow) mainWindow.unmaximize();
  });

  ipcMain.handle('window:isMaximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false;
  });

  ipcMain.handle('window:getState', () => {
    if (!mainWindow) return 'normal';
    return mainWindow.isMaximized() ? 'maximized' : 'normal';
  });

  ipcMain.handle('window:toggleAlwaysOnTop', () => {
    if (!mainWindow) return false;
    const newState = !mainWindow.isAlwaysOnTop();
    mainWindow.setAlwaysOnTop(newState);
    const cfg = loadJSON(getAppConfigPath()) || getDefaultAppConfig();
    cfg.alwaysOnTop = newState;
    saveJSON(getAppConfigPath(), cfg);
    return newState;
  });

  ipcMain.handle('window:getAlwaysOnTop', () => {
    if (!mainWindow) return false;
    return mainWindow.isAlwaysOnTop();
  });

  // V7: Real fullscreen (not maximize toggle)
  ipcMain.handle('window:enterFullscreen', () => {
    if (mainWindow) {
      mainWindow.setFullScreen(true);
      return true;
    }
    return false;
  });

  ipcMain.handle('window:exitFullscreen', () => {
    if (mainWindow) {
      mainWindow.setFullScreen(false);
      return true;
    }
    return false;
  });

  // V7.1: Window bounds control (for study fullscreen resize support)
  ipcMain.handle('window:getBounds', () => {
    if (!mainWindow) return null;
    const bounds = mainWindow.getBounds();
    return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  });

  ipcMain.handle('window:setBounds', (event, bounds) => {
    if (!mainWindow || !bounds) return false;
    // Keep window in normal state (not maximized) so edges are draggable
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    }
    mainWindow.setBounds({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height
    });
    return true;
  });

  ipcMain.handle('window:getWorkArea', () => {
    const workArea = screen.getPrimaryDisplay().workArea;
    return { x: workArea.x, y: workArea.y, width: workArea.width, height: workArea.height };
  });

  // ---- Fullscreen Study ----
  // V7.2: FSRS algorithm (duplicated from utils.js for main process)
  const FSRS_W = [0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61];
  const FSRS_REQUESTED_RETENTION = 0.9;

  function fsrsInitBlank() {
    return { state: 0, difficulty: 0, stability: 0, reps: 0, lapses: 0, lastReviewDate: null, dueDate: null };
  }

  function fsrsInitDifficulty(rating) {
    let D = FSRS_W[4] - FSRS_W[5] * (rating - 3);
    return Math.max(1, Math.min(10, D));
  }

  function fsrsInitStability(rating) {
    return Math.max(0.01, Math.min(36500, FSRS_W[rating - 1] || 2.4));
  }

  function fsrsNextD(D, rating) {
    D = D - FSRS_W[6] * (rating - 3);
    D = FSRS_W[7] * FSRS_W[4] + (1 - FSRS_W[7]) * D;
    return Math.max(1, Math.min(10, D));
  }

  function fsrsNextS(S, D, rating) {
    if (rating === 1) {
      return Math.max(0.01, FSRS_W[8] * Math.pow(D, -FSRS_W[9]) * Math.pow(S, FSRS_W[10]));
    }
    const hardFactor = rating === 2 ? FSRS_W[15] : 1;
    const easyFactor = rating === 4 ? FSRS_W[16] : 1;
    const growth = 1 + FSRS_W[11] * Math.pow(11 - D, FSRS_W[14]) * Math.pow(S, -FSRS_W[12]) * (Math.exp(FSRS_W[13]) - 1);
    S = S * growth * hardFactor * easyFactor;
    return Math.max(0.01, Math.min(36500, S));
  }

  function fsrsInterval(S) {
    if (S <= 0) return 1;
    const n = FSRS_W[13];
    const decay = FSRS_W[12];
    const interval = S * (Math.pow(FSRS_REQUESTED_RETENTION, -1 / n) - 1) / decay;
    return Math.max(1, Math.min(365, Math.round(interval)));
  }

  function fsrsSchedule(blank, rating) {
    if (!blank.fsrs) blank.fsrs = fsrsInitBlank();
    const fsrs = blank.fsrs;
    const today = new Date().toISOString().split('T')[0];
    fsrs.lastReviewDate = today;
    fsrs.reps = (fsrs.reps || 0) + 1;

    let D = fsrs.difficulty || fsrsInitDifficulty(rating);
    if (fsrs.reps > 1) D = fsrsNextD(D, rating);
    fsrs.difficulty = D;

    let S = fsrs.stability || fsrsInitStability(rating);
    if (fsrs.reps > 1) S = fsrsNextS(S, D, rating);
    fsrs.stability = S;

    if (rating === 1) {
      fsrs.state = 3;
      fsrs.lapses = (fsrs.lapses || 0) + 1;
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      fsrs.dueDate = tomorrow.toISOString().split('T')[0];
    } else {
      fsrs.state = fsrs.reps >= 2 ? 2 : 1;
      const interval = fsrsInterval(S);
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + Math.max(1, Math.round(interval)));
      fsrs.dueDate = dueDate.toISOString().split('T')[0];
    }
    return fsrs;
  }

  ipcMain.handle('study:open', (event, cardData) => {
    createFullscreenStudyWindow(cardData);
    return true;
  });

  ipcMain.handle('study:close', () => {
    if (fullscreenStudyWindow) {
      fullscreenStudyWindow.close();
    }
    return true;
  });

  ipcMain.handle('study:answer', async (event, { cardId, blankIndex, isCorrect, username, rating }) => {
    const data = loadJSON(getUserDataPath(username));
    if (!data) return null;

    const card = data.cards.find(c => c.id === cardId);
    if (!card || !card.blanks || !card.blanks[blankIndex]) return null;

    if (isCorrect) {
      card.blanks[blankIndex].correctCount++;
      card.blanks[blankIndex].lastCorrectDate = new Date().toISOString().split('T')[0];
    } else {
      card.blanks[blankIndex].wrongCount++;
    }

    // V7.2: FSRS scheduling per-blank (replaces static intervals)
    const fsrsRating = rating || (isCorrect ? 3 : 1); // Default: 3=Good, 1=Again
    fsrsSchedule(card.blanks[blankIndex], fsrsRating);

    // Update card-level next review date to earliest blank due date
    const today = new Date().toISOString().split('T')[0];
    let earliestDue = null;
    for (const blank of (card.blanks || [])) {
      if (blank.fsrs && blank.fsrs.dueDate) {
        if (!earliestDue || blank.fsrs.dueDate < earliestDue) {
          earliestDue = blank.fsrs.dueDate;
        }
      }
    }
    // If no blanks have FSRS due dates, check old-format nextReviewDate
    if (!earliestDue) {
      // Fallback: use legacy logic for cards without FSRS data
      const allCorrect = card.blanks.length > 0 && card.blanks.every(b => b.correctCount > 0);
      if (allCorrect) {
        const intervals = data.reviewIntervals || [1, 3, 7, 15];
        const completed = card.blanks.filter(b => b.lastCorrectDate).length;
        const nextInterval = intervals[Math.min(completed - 1, intervals.length - 1)] || intervals[intervals.length - 1];
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + nextInterval);
        earliestDue = nextDate.toISOString().split('T')[0];
      }
    }

    if (earliestDue) {
      card.lastStudyDate = today;
      card.nextReviewDate = earliestDue;
    }

    saveJSON(getUserDataPath(username), data);
    return card.blanks[blankIndex];
  });

  // ---- File Import (PDF/Word) ----
  ipcMain.handle('file:parse', async (event, filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    try {
      if (ext === '.txt') {
        return { success: true, text: fs.readFileSync(filePath, 'utf-8') };
      } else if (ext === '.pdf') {
        const pdfParse = getPdfParse();
        const buffer = fs.readFileSync(filePath);
        const data = await pdfParse(buffer);
        return { success: true, text: data.text };
      } else if (ext === '.docx') {
        const mammoth = getMammoth();
        const result = await mammoth.extractRawText({ path: filePath });
        return { success: true, text: result.value };
      } else if (ext === '.doc') {
        return { success: false, error: '.doc 格式暂不支持，请转换为 .docx 后导入' };
      }
      return { success: false, error: '不支持的文件格式' };
    } catch (e) {
      let hint = '';
      if (e.message) {
        if (e.message.includes('mammoth') || e.message.includes('pdf-parse') || e.message.includes('Cannot find module')) {
          hint = '。请运行 npm install mammoth pdf-parse 安装所需依赖';
        }
      }
      return { success: false, error: e.message + hint };
    }
  });

  ipcMain.handle('dialog:openFiles', async (event, filters) => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile', 'multiSelections'],
      filters: filters || [
        { name: 'iDBetter卡片', extensions: ['idbcard', 'json'] }
      ]
    });
    if (result.canceled) return null;
    return result.filePaths.map(fp => ({ filePath: fp, fileName: path.basename(fp) }));
  });

  ipcMain.handle('dialog:openFile', async (event, filters) => {
    if (!mainWindow) return null;
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: filters || [
        { name: '文档文件', extensions: ['pdf', 'docx', 'doc', 'txt'] }
      ]
    });
    if (result.canceled) return null;
    const filePath = result.filePaths[0];
    const stat = fs.statSync(filePath);
    if (stat.size > 50 * 1024 * 1024) {
      return { error: '文件大小超过50MB限制' };
    }
    return { filePath, fileName: path.basename(filePath), size: stat.size };
  });

  // ---- Reminder ----
  ipcMain.handle('reminder:load', () => {
    return loadReminder();
  });

  ipcMain.handle('reminder:save', (event, data) => {
    try {
      ensureDir(userDataPath);
      fs.writeFileSync(getReminderPath(), JSON.stringify(data, null, 2), 'utf-8');
      // Reset reminder checker to pick up changes
      lastReminderChecks = {};
      return true;
    } catch (e) { return false; }
  });


  // ---- DevTools ----
  ipcMain.on('open-devtools', () => {
    const win = BrowserWindow.getFocusedWindow();
    if (win) win.webContents.openDevTools();
  });

  // ---- External links ----
  ipcMain.handle('open-external', (event, url) => {
    const { shell } = require('electron');
    return shell.openExternal(url);
  });

  // ---- V7.2: Floating Window ----
  ipcMain.handle('float:open', () => {
    createFloatingWindow();
    // Update floating window data after a short delay
    setTimeout(() => updateFloatingWindow(), 1000);
    return true;
  });

  ipcMain.on('float:close', () => {
    if (floatingWindow) {
      floatingWindow.close();
      floatingWindow = null;
    }
    // V7.2 Fix: Notify main window to update floatWindowEnabled in localStorage
    if (mainWindow) {
      mainWindow.webContents.executeJavaScript(`
        localStorage.setItem('floatWindowEnabled', '0');
        var cb = document.getElementById('setting-float-window');
        if (cb) cb.checked = false;
      `).catch(() => {});
    }
  });

  ipcMain.on('float:requestUpdate', () => {
    updateFloatingWindow();
  });

  ipcMain.on('float:openApp', () => {
    try {
      showAllWindows();
      if (mainWindow && mainWindow.webContents && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('navigate', 'home');
        mainWindow.focus();
      }
    } catch (err) {
      console.error('[float:openApp] Error:', err);
    }
  });

  ipcMain.handle('float:isOpen', () => {
    return floatingWindow !== null && !floatingWindow.isDestroyed();
  });

  // Update floating window data — can receive data from renderer or pull
  ipcMain.handle('float:updateData', (event, data) => {
    if (data) {
      // Renderer pushed data directly
      pushToFloatingWindow(data);
    } else {
      updateFloatingWindow();
    }
    return true;
  });
}

// Helper: recursive directory copy
function copyDirSync(src, dest) {
  ensureDir(dest);
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// V7.2 Fix: Single instance lock — prevent duplicate app launch
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // Someone tried to run a second instance — show dialog
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.focus();
      } else {
        // Window is hidden (in tray) — ask user
        dialog.showMessageBox(mainWindow, {
          type: 'question',
          title: 'iDBetter 已在运行',
          message: 'iDBetter 已在系统托盘中运行',
          detail: '你想要打开已有窗口，还是新建一个学习窗口？',
          buttons: ['打开已有窗口', '新建窗口', '取消'],
          defaultId: 0,
          cancelId: 2,
          noLink: true
        }).then(result => {
          if (result.response === 0) {
            // Open existing window
            mainWindow.show();
            mainWindow.focus();
          } else if (result.response === 1) {
            // Create new window
            createWindow();
          }
        });
      }
    }
  });
}

app.whenReady().then(() => {
  initDataPath();
  setupIPC();
  const autoImportCount = autoImportCards();
  createWindow();
  createTray(); // V7.2: Create system tray
  startReminderChecker();

  // Notify about auto-import after window is ready
  if (autoImportCount > 0) {
    mainWindow.once('ready-to-show', () => {
      setTimeout(() => {
        mainWindow.webContents.send('autoimport:toast', {
          message: `已自动导入 ${autoImportCount} 张卡片`,
          type: 'success'
        });
      }, 1500);
    });
  }

  app.on('activate', () => {
    // V7.2: If window exists but is hidden (tray mode), show it
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    } else if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
      createTray();
    }
  });
});

// V7.2: Track quit state for tray close-vs-quit distinction
app.isQuitting = false;
app.on('before-quit', () => {
  app.isQuitting = true;
});

// V7.2: Only stay in tray when user chose minimize-to-tray, quit normally otherwise
app.on('window-all-closed', () => {
  // If user explicitly chose to quit (app.isQuitting), let the app quit
  if (app.isQuitting) {
    app.quit();
  }
  // Otherwise: stay running in system tray (user chose minimize to tray, then closed floating window)
});

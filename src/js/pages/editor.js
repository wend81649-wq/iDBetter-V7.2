/**
 * 编辑器页面 V6 — 编辑挖空 + 底部样式工具栏
 *
 * 智能挖空算法 (V6 升级版):
 *   市场调研参考:
 *     - Anki/SuperMemo: 间隔重复语境填空，规则+知识库方案
 *     - BERT MLM (bert-base-chinese): Masked Language Modeling 预测挖空位置
 *     - 华侨大学专利 CN117437096A: 三阶段出题(语料筛选→分词挖空→干扰项生成)
 *     - Storyfier (UIST'23): LLM生成故事+填空，但学习效果待验证
 *     - CQG (UMass Lowell): WordNet+Transformer生成多词干扰项
 *   本实现采用: 字典+规则+词性标注 + 词长偏好(2字最优,3字少量,4字极少) + 虚词边界过滤
 *   特点: 无需外部NLP依赖，纯前端实现，支持圣经关键词识别
 *
 * 新增：精准智能挖空算法 (分词+词性标注+圣经关键词识别) + 虚线提示手动挖空(去重叠)
 */
const EditorPage = {
  _cardId: null,
  _editSettings: null, // local edit settings
  _editMode: 'blanks', // 'blanks' = read-only blanks view, 'text' = contenteditable text editing
  _manualBlankMode: false, // true = manual blank marking mode (auto-mark on selection)
  _dashedHintMode: false, // V6: 虚线提示模式
  _dashedHintSuggestions: [], // V6: 虚线提示的建议位置
  _originalBlanks: null, // snapshot for cancellation

  // ============== V6 圣经关键词字典 ==============
  // 权重范围 0-100，数值越高越优先挖空
  _BIBLE_KEYWORDS: {
    // 神学核心词 (Theological core) — 最高优先级 (90-100)
    '上帝': 100, '神': 95, '耶和华': 100, '主': 90, '耶稣': 100, '基督': 100,
    '圣灵': 100, '救恩': 95, '恩典': 95, '信心': 90, '悔改': 90, '救赎': 95,
    '公义': 85, '慈爱': 85, '怜悯': 85, '圣洁': 85, '荣耀': 85, '恩惠': 80,
    '国度': 80, '永生': 90, '复活': 90, '十字架': 95, '宝血': 90, '约': 75,
    '教会': 80, '使徒': 80, '先知': 80, '门徒': 80, '福音': 90, '律法': 80,
    '应许': 80, '约柜': 85, '圣所': 80, '至圣所': 85, '会幕': 80, '圣殿': 80,
    // 圣经人物 (85-95)
    '亚伯拉罕': 90, '以撒': 85, '雅各': 90, '约瑟': 85, '摩西': 90, '亚伦': 80,
    '约书亚': 85, '大卫': 90, '所罗门': 85, '以利亚': 85, '以赛亚': 85, '耶利米': 80,
    '但以理': 85, '约拿': 80, '彼得': 85, '约翰': 85, '保罗': 90, '马利亚': 85,
    '施洗约翰': 90, '犹大': 80, '亚当': 80, '夏娃': 80, '挪亚': 85, '约伯': 85,
    '参孙': 75, '撒母耳': 80, '以利沙': 75, '尼希米': 75, '以斯拉': 75,
    // 圣经地名 (80-90)
    '耶路撒冷': 90, '以色列': 85, '犹大': 80, '迦南': 85, '埃及': 80, '巴比伦': 85,
    '伯利恒': 85, '拿撒勒': 80, '加利利': 80, '约旦河': 80, '西奈山': 85, '各各他': 90,
    '橄榄山': 80, '客西马尼': 85,
    // 关键动词 (75-90)
    '创造': 85, '拯救': 90, '相信': 80, '信靠': 85, '跟随': 75, '顺服': 80,
    '敬拜': 85, '祷告': 80, '传扬': 70, '见证': 75, '应许': 80, '立约': 85,
    '赐福': 85, '赦免': 90, '称义': 85, '成圣': 80, '重生': 85, '受洗': 80,
    '赞美': 75, '感谢': 70, '侍奉': 75, '奉献': 75, '差遣': 80, '呼召': 80,
    '拣选': 85, '保守': 70, '看顾': 75, '引导': 70, '牧养': 75, '喂养': 70,
    '钉十字架': 90, '死里复活': 95, '升天': 80, '再来': 85, '审判': 85,
    '吩咐': 70, '诫命': 80, '遵行': 75, '谨守': 75, '违背': 70, '犯罪': 75,
    '行善': 65, '相爱': 70, '饶恕': 80, '和好': 75, '合一': 70,
    // 关键名词/概念 (70-85)
    '圣经': 80, '话语': 75, '真道': 80, '真理': 80, '生命': 75, '光': 65,
    '平安': 75, '喜乐': 70, '盼望': 80, '爱心': 75, '良善': 70, '温柔': 65,
    '节制': 65, '忍耐': 70, '谦卑': 75, '智慧': 70, '能力': 65, '权柄': 75,
    '天国': 85, '天堂': 80, '地狱': 75, '天使': 80, '魔鬼': 80, '撒但': 85,
    '试探': 75, '得胜': 80, '冠冕': 70, '赏赐': 70, '产业': 65,
  },

  // V6: 通用中文词性模式匹配 (用于非圣经文本)
  _POS_PATTERNS: {
    nounSuffixes: ['子', '儿', '头', '者', '家', '员', '性', '度', '法', '学', '论', '主义', '处', '所', '器', '品', '物'],
    verbMarkers: ['了', '着', '过', '在', '正在', '已经', '将要'],
    adjSuffixes: ['的', '美', '好', '大', '小', '多', '少', '高', '低', '新', '旧'],
    functionWords: new Set([
      '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
      '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
      '自己', '这', '他', '她', '它', '们', '那', '些', '所', '以', '之', '与', '而',
      '且', '但', '或', '若', '被', '把', '从', '让', '对', '向', '跟', '给', '为',
      '吗', '吧', '呢', '啊', '嘛', '哦', '嗯', '哈', '呵', '还', '又', '再', '才',
      '只', '可', '能', '会', '将', '已', '曾', '没', '未', '非', '似', '如', '同',
      '因', '所', '以', '故', '则', '乃', '便', '即', '虽', '然', '虽则', '虽然',
      '按', '照', '据', '根', '关', '对', '当', '随', '沿', '顺', '除', '替', '为',
      '至', '于', '自', '从', '由', '打', '往', '朝', '离', '距',
    ]),
    // V6: 序数/编号模式 — 这些词即使在有效汉字中也不应被挖空
    ordinalPrefixes: new Set([
      '第', '首', '次', '末', '初',
    ]),
    // V6: 中文数字 (作为序号时不应挖空)
    chineseNumerals: new Set([
      '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
      '零', '百', '千', '万', '亿', '两', '廿', '卅', '卌',
    ]),
  },

  // ============== V6: 统一的可挖空字符判断正则 ==============
  // 包含所有不应挖空的字符：空白、标点、数字、序号符号等
  // 不可挖空的字符集：空白、所有标点、数字、序号符号
  // 使用函数动态构建正则，避免 Unicode 引号解析问题
  _IGNORABLE_CHAR_REGEX: (function() {
    const chars = [
      '\\s',             // 所有空白
      '\\d',             // 数字
      '\\n', '\\r', '\\t', // 控制字符
      // 常见中英文标点（逐字列出，避免 Unicode 歧义）
      '\\.', ',', '!', '\\?', ';', ':', "'", '"', '\\(', '\\)', '\\[', '\\]', '\\{', '\\}', '<', '>',
      '\\u3000', // 全角空格
      '\\uFF0C', // ，
      '\\u3002', // 。
      '\\uFF01', // ！
      '\\uFF1F', // ？
      '\\u3001', // 、
      '\\uFF1B', // ；
      '\\uFF1A', // ：
      '\\u2236', // ∶
      '\\u201C', // "
      '\\u201D', // "
      '\\u2018', // '
      '\\u2019', // '
      '\\uFF08', // （
      '\\uFF09', // ）
      '\\u300A', // 《
      '\\u300B', // 》
      '\\u3010', // 【
      '\\u3011', // 】
      '\\u3014', // 〔
      '\\u3015', // 〕
      '\\u2026', // …
      '\\uFF5E', // ～
      '\\u2014', // —
      '\\u2015', // ―
      '\\u2016', // ‖
      '\\u3003', // 〃
      '\\u3006', // 〆
      // 圈号数字 ①-⑳ (U+2460-U+2473)
      '\\u2460-\\u2473',
      // 罗马数字 Ⅰ-Ⅻ (U+2160-U+216B)
      '\\u2160-\\u216B',
      // Dingbat 数字 ❶-➓ (U+2776-U+2793)
      '\\u2776-\\u2793',
    ];
    return new RegExp('[' + chars.join('') + ']');
  })(),

  // ============== V6: 判断短语是否为应忽略的编号/序号模式 ==============
  _isOrdinalOrNumberPattern(phrase, position, fullText) {
    // 1. 纯数字/序号符号 (如 "1."、"①"、"⑴")
    if (/^[\d①-⑳Ⅰ-Ⅻ❶-➓]+[\.\、\．\。\:\：\s]?$/.test(phrase)) return true;

    // 2. 经文编号模式 (如 "1:1", "12:31", "1：1")
    if (/^\d+[\:\：]\d+$/.test(phrase)) return true;

    // 3. "第X" 模式 (如 "第一", "第二", "第三")
    if (phrase.length >= 2 && this._POS_PATTERNS.ordinalPrefixes.has(phrase[0])) {
      const rest = phrase.substring(1);
      if ([...rest].every(c => this._POS_PATTERNS.chineseNumerals.has(c) || /\d/.test(c))) {
        return true;
      }
    }

    // 4. 中文序号开头 (如 "一、", "二、", "三.")
    if (phrase.length >= 1 && this._POS_PATTERNS.chineseNumerals.has(phrase[0])) {
      if (phrase.length === 1) return true; // 单个中文数字
      const after = phrase.substring(1);
      if (/^[\.\、\．\。\:\：\s]/.test(after)) return true; // 数字+标点
    }

    // 5. 句首的纯中文数字 (如 "十二"、"三十")
    if (position === 0 || (position > 0 && /[\n\r\。\！\？\.\!\?]/.test(fullText[position - 1]))) {
      if ([...phrase].every(c => this._POS_PATTERNS.chineseNumerals.has(c))) return true;
    }

    return false;
  },

  // ============== V6: 智能分词引擎 ==============
  // 基于字典+规则的中文分词 (无需外部依赖)
  _segmentText(text) {
    const words = [];
    const chars = [...text]; // 使用扩展运算符正确处理 Unicode
    let i = 0;

    while (i < chars.length) {
      const ch = chars[i];

      // 跳过空白、标点、数字、序号符号
      if (this._IGNORABLE_CHAR_REGEX.test(ch)) {
        i++;
        continue;
      }

      // 尝试最长匹配(4→2字)查询圣经词典
      let matched = null;
      for (let len = 4; len >= 2; len--) {
        if (i + len > chars.length) continue;
        const candidate = chars.slice(i, i + len).join('');
        if (this._BIBLE_KEYWORDS[candidate] !== undefined) {
          matched = { word: candidate, len, weight: this._BIBLE_KEYWORDS[candidate], type: 'bible' };
          break;
        }
      }

      if (matched) {
        // 检查匹配到的词是否为应忽略的编号/序号
        if (!this._isOrdinalOrNumberPattern(matched.word, i, text)) {
          words.push(matched);
        }
        i += matched.len;
      } else {
        // 收集连续的汉字组成短语
        const start = i;
        while (i < chars.length && !this._IGNORABLE_CHAR_REGEX.test(chars[i])) {
          i++;
        }
        const phrase = chars.slice(start, i).join('');

        // 过滤编号/序号模式
        if (phrase.length >= 2 && !this._isOrdinalOrNumberPattern(phrase, start, text)) {
          const subWords = this._segmentPhrase(phrase);
          for (const sw of subWords) {
            // 再次过滤子词
            if (!this._isOrdinalOrNumberPattern(sw.word, start, text)) {
              words.push({ ...sw, startOffset: start });
            }
          }
        }
      }
    }

    return words;
  },

  // 对连续汉字短语进行基于规则的切分（最长匹配优先）
  _segmentPhrase(phrase) {
    const chars = [...phrase];
    const result = [];
    let j = 0;

    while (j < chars.length) {
      // 尝试最长匹配：4→1 字查圣经词典
      let matched = false;
      for (let len = Math.min(4, chars.length - j); len >= 1; len--) {
        const candidate = chars.slice(j, j + len).join('');
        if (this._BIBLE_KEYWORDS[candidate] !== undefined) {
          result.push({ word: candidate, len, weight: this._BIBLE_KEYWORDS[candidate], type: 'bible' });
          j += len;
          matched = true;
          break;
        }
      }
      if (matched) continue;

      // 没有字典匹配，取2字（只剩1字则取1字）
      const take = Math.min(2, chars.length - j);
      const chunk = chars.slice(j, j + take).join('');
      result.push({ word: chunk, len: take, weight: 0, type: 'general' });
      j += take;
    }

    return result;
  },

  // ============== V6: 词性判断 ==============
  // 基于规则推断词的角色类别
  _classifyWord(word, context) {
    // 1. 优先查圣经关键词词典
    if (this._BIBLE_KEYWORDS[word] !== undefined) {
      const w = this._BIBLE_KEYWORDS[word];
      // 根据权重范围推断词性
      if (w >= 85) return 'core';      // 核心词
      if (w >= 70) return 'noun';      // 名词/概念词
      return 'general';                 // 一般词
    }

    // 2. 基于词缀规则判断
    const lastChar = word[word.length - 1];
    const firstChar = word[0];

    // 名词性后缀
    if (this._POS_PATTERNS.nounSuffixes.some(s => word.endsWith(s))) {
      return 'noun';
    }

    // 形容词：以"的"结尾的常见形容词模式
    if (lastChar === '的' && word.length >= 2) {
      return 'adjective';
    }

    // 动词：常见动词模式
    if (['着', '了', '过'].includes(lastChar)) {
      return 'verb';
    }

    // 基于上下文判断（前后是否动词标记）
    if (context && this._POS_PATTERNS.verbMarkers.some(m => context.includes(m))) {
      return 'verb';
    }

    return 'unknown';
  },

  // ============== V6: 关键词评分引擎 ==============
  // 综合评分：词典权重 + 词频分析(TF-IDF思想) + 位置权重
  _scoreCandidates(text, wordsWithPos) {
    const textClean = text.replace(/\s/g, '');
    const totalLen = textClean.length || 1;

    // 1. 统计词频
    const freqMap = {};
    for (const w of wordsWithPos) {
      freqMap[w.word] = (freqMap[w.word] || 0) + 1;
    }

    const uniqueWords = Object.keys(freqMap).length || 1;

    // 2. 综合评分
    const scored = wordsWithPos.map((w, idx) => {
      let score = 0;

      // a) 词典权重 (0-100)
      score += w.weight || 0;

      // b) 词性加分
      switch (w.type) {
        case 'core': score += 50; break;   // 核心词
        case 'noun': score += 35; break;    // 名词
        case 'verb': score += 30; break;    // 动词
        case 'adjective': score += 20; break;
        case 'bible': score += 40; break;   // 圣经词典匹配
        default: score += 10;
      }

      // c) TF-IDF 启发式: 低频但有意义的词得分更高 (但不是最低频)
      const freq = freqMap[w.word] || 1;
      const tfidfScore = (1 / freq) * Math.log(uniqueWords / freq + 1) * 10;
      score += Math.min(tfidfScore, 30);

      // d) 位置权重: 靠前和靠后的词略高 (首尾原则)
      const position = (w.startOffset || idx) / totalLen;
      if (position < 0.15 || position > 0.85) {
        score += 10; // 段落开头结尾的词更关键
      }

      // e) V6升级 词长偏好: 2字最优(最符合中文挖空习惯), 3字少量, 4字极少
      const wordLen = w.word.length;
      if (wordLen === 2) {
        score += 15;       // 2字词最优
      } else if (wordLen === 3) {
        score += 5;        // 3字词少量
      } else if (wordLen === 4) {
        score += -5;       // 4字词惩罚（除非词典权重很高才保留）
      } else if (wordLen === 1) {
        score += -25;      // 单字词强惩罚（几乎不挖空，除非极高词典权重）
      }

      return { ...w, score, freq };
    });

    // 3. 按分数排序
    scored.sort((a, b) => b.score - a.score);

    return scored;
  },

  // ============== V6: 去重 & 分布优化 ==============
  // 确保挖空不会聚集，均匀分布
  _distributeBlanks(scored, targetCount, textLength) {
    const selected = [];
    const usedRanges = new Set();
    const minGap = Math.max(3, Math.floor(textLength / (targetCount * 2))); // 最小间距

    for (const candidate of scored) {
      if (selected.length >= targetCount) break;

      // 检查是否与已选位置过于接近
      const pos = candidate.startOffset || 0;
      let tooClose = false;
      for (const range of usedRanges) {
        if (Math.abs(pos - range) < minGap) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      selected.push(candidate);
      usedRanges.add(pos);
    }

    return selected;
  },

  openCard(cardId, mode = 'edit') {
    const card = Store.getCard(cardId);
    if (!card) { Utils.showToast(I18n.t('cardNotFound'), 'error'); return; }

    Store.updateCard(cardId, { lastAccessTime: new Date().toISOString() });
    Store.setLastStudyCardId(cardId);

    this._cardId = cardId;
    this._editSettings = { ...Store.settings };
    this._manualBlankMode = false;
    this._dashedHintMode = false;  // V6
    this._dashedHintSuggestions = [];  // V6
    this._originalBlanks = JSON.parse(JSON.stringify(card.blanks || []));

    this.renderEditMode();
  },

  renderEditMode() {
    const card = Store.getCard(this._cardId);
    if (!card) return;

    // Save scroll position from the ACTUAL scrollable element (not .content-body)
    const oldScrollEl = document.getElementById('edit-scroll-container');
    const scrollTop = oldScrollEl ? oldScrollEl.scrollTop : 0;

    const es = this._editSettings || Store.settings;
    const content = card.content;
    const blanks = card.blanks || [];
    const sortedBlanks = [...blanks].sort((a, b) => a.start - b.start);

    // V6: 虚线提示模式 — 计算建议挖空位置
    if (this._dashedHintMode) {
      this._dashedHintSuggestions = this._computeDashedHints(content, blanks);
    }

    // Build HTML with blank highlights (V6: also with dashed hints)
    let textHtml = '';
    let lastEnd = 0;
    const hints = this._dashedHintMode ? (this._dashedHintSuggestions || []) : [];
    let hintIdx = 0;

    for (const blank of sortedBlanks) {
      // Process text between last blank and this blank, including dashed hints
      if (blank.start > lastEnd) {
        const segment = content.substring(lastEnd, blank.start);
        if (this._dashedHintMode) {
          textHtml += this._renderSegmentWithHints(segment, lastEnd, hints, hintIdx);
        } else {
          textHtml += Utils.escapeHtml(segment);
        }
      }
      textHtml += `<span class="blank-marked" data-blank-start="${blank.start}" data-blank-end="${blank.end}">${Utils.escapeHtml(content.substring(blank.start, blank.end))}</span>`;
      lastEnd = blank.end;
    }
    if (lastEnd < content.length) {
      const segment = content.substring(lastEnd);
      if (this._dashedHintMode) {
        textHtml += this._renderSegmentWithHints(segment, lastEnd, hints, hintIdx);
      } else {
        textHtml += Utils.escapeHtml(segment);
      }
    }

    const fontOptions = ['微软雅黑', '宋体', '黑体', '楷体', '仿宋', 'Consolas', 'Arial']
      .map(f => `<option value="${f}" ${es.studyFontFamily === f ? 'selected' : ''}>${f}</option>`).join('');

    const contentArea = document.getElementById('content-area');
    contentArea.innerHTML = `
      <div class="content-header">
        <div style="display:flex;align-items:center;gap:12px;">
          <button class="btn btn-icon" onclick="App.navigateTo('library')" title="${I18n.t('back')}">${I18n.t('back')}</button>
          <h2 style="font-size:16px;">${I18n.t('editBlanksTitle')} - ${Utils.escapeHtml(card.title || I18n.t('noTitle'))}</h2>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" id="btn-clear-blanks"
                  ${blanks.length === 0 ? 'disabled' : ''}>${I18n.t('clearAllBlanks')}</button>
        </div>
      </div>
      <!-- V7.2: Tag editor row -->
      <div style="padding:6px 0;display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--border-light);">
        <span style="font-size:12px;color:var(--text-secondary);white-space:nowrap;">🏷️ 标签：</span>
        <input type="text" class="input" id="edit-tags-input" value="${Utils.escapeHtml((card.tags || []).join(', '))}" placeholder="用逗号分隔多个标签，如：圣经, 人物, 旧约" style="flex:1;font-size:12px;min-width:200px;" onchange="EditorPage.saveTags()">
        <span style="font-size:11px;color:var(--text-hint);white-space:nowrap;">💡 逗号分隔</span>
      </div>
      <div class="content-body" style="display:flex;flex-direction:column;height:calc(100% - 64px);padding-bottom:0;">
        <!-- Main text area -->
        <div style="flex:1;overflow-y:auto;padding-bottom:16px;" id="edit-scroll-container">
          <div style="max-width:850px;margin:0 auto;">
            <div style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">
              ${this._editMode === 'blanks'
                ? '💡 ' + I18n.t('blanksModeHint')
                : '📝 ' + I18n.t('textModeHint')}
            </div>
            <div id="edit-text-container" ${this._editMode === 'text' ? 'contenteditable="true"' : ''} style="line-height:${es.studyLineHeight};font-size:${es.studyFontSize}px;color:${es.studyFontColor};font-family:${es.studyFontFamily},'Microsoft YaHei',sans-serif;white-space:pre-wrap;word-break:break-word;padding:20px;border:1px solid var(--border);border-radius:var(--radius-md);background:var(--bg-card);min-height:350px;${this._editMode === 'text' ? 'outline:2px solid var(--primary);' : ''}">${textHtml || '<span style="color:var(--text-hint);">' + I18n.t('emptyContent') + '</span>'}</div>
            ${sortedBlanks.length > 0 ? `<div style="margin-top:8px;font-size:12px;color:var(--text-hint);">${I18n.t('markedBlanksCount')} <b style="color:var(--primary);">${sortedBlanks.length}</b> ${I18n.t('unitBlanksMarked')}</div>` : ''}
            ${this._manualBlankMode ? `<div style="margin-top:8px;font-size:13px;color:var(--primary);font-weight:500;background:var(--primary-light);padding:8px 12px;border-radius:var(--radius-sm);">✂️ ${I18n.t('manualBlankModeOn')}</div>` : ''}
            ${this._dashedHintMode ? `<div style="margin-top:8px;font-size:13px;color:var(--primary);font-weight:500;background:var(--primary-light);padding:8px 12px;border-radius:var(--radius-sm);">💡 ${I18n.t('dashedHintModeOn')}</div>` : ''}
          </div>
        </div>
        <!-- 应用/取消按钮 (所有编辑模式均显示) -->
        <div style="flex-shrink:0;display:flex;justify-content:flex-end;gap:8px;padding:8px 16px;border-top:1px solid var(--border-light);background:var(--bg-main);" id="et-action-bar">
          <button class="btn btn-secondary btn-sm" id="et-cancel-btn">${I18n.t('cancel')}</button>
          <button class="btn btn-primary btn-sm" id="et-apply-btn">${I18n.t('apply')}</button>
        </div>
        <!-- Floating toolbar (hidden by default) -->
        <div id="float-toolbar" class="hidden" style="position:fixed;background:white;border:1px solid var(--border);border-radius:var(--radius-md);box-shadow:var(--shadow-md);padding:4px;z-index:500;display:flex;gap:4px;">
          <button class="btn btn-primary btn-sm" id="float-mark-blank">${I18n.t('markBlank')}</button>
          <button class="btn btn-secondary btn-sm" id="float-unmark-blank">${I18n.t('unmarkBlank')}</button>
        </div>
        <!-- Bottom style toolbar -->
        <div style="flex-shrink:0;border-top:1px solid var(--border-light);padding:10px 16px;background:var(--bg-main);display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <button class="btn btn-sm" id="et-text-mode"
                  style="${this._editMode === 'text' ? 'background:var(--primary);color:white;' : 'background:var(--bg-card);'}">📝 ${I18n.t('textEdit')}</button>
          <button class="btn btn-sm" id="et-manual-blank"
                  style="${this._manualBlankMode ? 'background:var(--primary);color:white;' : 'background:var(--bg-card);'}">✂️ ${I18n.t('manualBlank')}</button>
          <!-- V6: 虚线提示模式 -->
          <button class="btn btn-sm" id="et-dashed-hint"
                  style="${this._dashedHintMode ? 'background:var(--primary);color:white;' : 'background:var(--bg-card);'}">💡 ${I18n.t('dashedHint')}</button>
          <button class="btn btn-secondary btn-sm" id="btn-smart-blank">🤖 ${I18n.t('smartBlank')}</button>
          <!-- V7.2: AI smart blanks -->
          <button class="btn btn-sm" id="btn-ai-blank" style="background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;font-weight:500;">🤖 AI 挖空</button>
          <!-- V7.2: Markdown preview toggle -->
          <button class="btn btn-sm" id="btn-toggle-markdown" style="background:var(--bg-card);font-family:Consolas,monospace;" title="Markdown渲染预览">📝 MD</button>
          <span style="width:1px;height:20px;background:var(--border);"></span>
          <span style="font-size:12px;color:var(--text-hint);white-space:nowrap;">${I18n.t('font')}</span>
          <input type="range" id="et-font-size" min="12" max="32" value="${es.studyFontSize}" style="width:80px;" oninput="EditorPage.onEditFontSize(this.value)">
          <input type="number" id="et-font-size-num" class="input input-number" min="12" max="32" value="${es.studyFontSize}" onchange="EditorPage.onEditFontSize(this.value)">
          <input type="color" id="et-font-color" value="${es.studyFontColor}" onchange="EditorPage.onEditFontColor(this.value)" style="width:30px;height:24px;border:none;cursor:pointer;">
          <div class="select-wrapper">
            <select id="et-font-family" onchange="EditorPage.onEditFontFamily(this.value)" style="min-width:100px;font-size:12px;padding:4px 24px 4px 8px;">
              ${fontOptions}
            </select>
          </div>
          <span style="font-size:12px;color:var(--text-hint);white-space:nowrap;margin-left:8px;">${I18n.t('paraMargin')}</span>
          <input type="range" id="et-para-margin" min="0" max="40" value="${es.studyParagraphMargin}" style="width:60px;" oninput="EditorPage.onEditParaMargin(this.value)">
          <input type="number" id="et-para-margin-num" class="input input-number" min="0" max="40" value="${es.studyParagraphMargin}" onchange="EditorPage.onEditParaMargin(this.value)">
          <span style="font-size:12px;color:var(--text-hint);white-space:nowrap;">${I18n.t('lineHeight')}</span>
          <input type="range" id="et-line-height" min="1.0" max="2.5" step="0.1" value="${es.studyLineHeight}" style="width:60px;" oninput="EditorPage.onEditLineHeight(this.value)">
          <input type="number" id="et-line-height-num" class="input input-number" min="1.0" max="2.5" step="0.1" value="${es.studyLineHeight}" onchange="EditorPage.onEditLineHeight(this.value)">
        </div>
      </div>
    `;

    this.initEditEvents(card);

    // Restore scroll position on the actual scrollable element
    if (scrollTop > 0) {
      const restoreScroll = () => {
        const newScrollEl = document.getElementById('edit-scroll-container');
        if (newScrollEl) {
          newScrollEl.scrollTop = scrollTop;
        }
      };
      requestAnimationFrame(() => {
        restoreScroll();
        setTimeout(restoreScroll, 100);
      });
    }
  },

  // ---- Bottom toolbar handlers ----
  onEditFontSize(val) {
    const v = Math.max(12, Math.min(32, parseInt(val) || 16));
    this._editSettings.studyFontSize = v;
    Store.settings.studyFontSize = v;
    Store.saveSettings();
    this.applyEditStyle();
    // Sync number inputs
    const num = document.getElementById('et-font-size-num');
    const range = document.getElementById('et-font-size');
    if (num) num.value = v;
    if (range) range.value = v;
  },

  onEditFontColor(val) {
    this._editSettings.studyFontColor = val;
    Store.settings.studyFontColor = val;
    Store.saveSettings();
    this.applyEditStyle();
  },

  onEditFontFamily(val) {
    this._editSettings.studyFontFamily = val;
    Store.settings.studyFontFamily = val;
    Store.saveSettings();
    this.applyEditStyle();
  },

  onEditParaMargin(val) {
    const v = Math.max(0, Math.min(40, parseInt(val) || 12));
    this._editSettings.studyParagraphMargin = v;
    Store.settings.studyParagraphMargin = v;
    Store.saveSettings();
    const num = document.getElementById('et-para-margin-num');
    const range = document.getElementById('et-para-margin');
    if (num) num.value = v;
    if (range) range.value = v;
  },

  onEditLineHeight(val) {
    const v = Math.max(1.0, Math.min(2.5, parseFloat(val) || 1.6));
    this._editSettings.studyLineHeight = v;
    Store.settings.studyLineHeight = v;
    Store.saveSettings();
    const num = document.getElementById('et-line-height-num');
    const range = document.getElementById('et-line-height');
    if (num) num.value = v;
    if (range) range.value = v;
  },

  applyEditStyle() {
    const es = this._editSettings || Store.settings;
    const container = document.getElementById('edit-text-container');
    if (container) {
      container.style.fontSize = es.studyFontSize + 'px';
      container.style.color = es.studyFontColor;
      container.style.fontFamily = es.studyFontFamily + ",'Microsoft YaHei',sans-serif";
      container.style.lineHeight = es.studyLineHeight;
    }
  },

  // ---- Edit events ----
  initEditEvents(card) {
    const container = document.getElementById('edit-text-container');
    if (!container) return;

    // ---- Mode buttons ----
    const textModeBtn = document.getElementById('et-text-mode');
    const manualBlankBtn = document.getElementById('et-manual-blank');
    if (textModeBtn) {
      textModeBtn.addEventListener('click', () => {
        if (this._editMode === 'text') {
          // Exit text mode → return to blanks view
          this.toggleEditMode(card);
        } else {
          // Enter text mode
          this._manualBlankMode = false;
          this._editMode = 'text';
          this.renderEditMode();
        }
      });
    }
    if (manualBlankBtn) {
      manualBlankBtn.addEventListener('click', () => {
        if (this._manualBlankMode) {
          this._manualBlankMode = false;
          this._dashedHintMode = false;  // V6: 互斥
          this.renderEditMode();
        } else {
          this._manualBlankMode = true;
          this._dashedHintMode = false;  // V6: 互斥
          this._editMode = 'blanks'; // manual blank uses read-only container
          this.renderEditMode();
        }
      });
    }

    // ---- V6: 虚线提示模式按钮 ----
    const dashedHintBtn = document.getElementById('et-dashed-hint');
    if (dashedHintBtn) {
      dashedHintBtn.addEventListener('click', () => {
        if (this._dashedHintMode) {
          this._dashedHintMode = false;
          this._dashedHintSuggestions = [];
          this.renderEditMode();
        } else {
          this._dashedHintMode = true;
          this._manualBlankMode = false;  // 互斥
          this._editMode = 'blanks';
          this.renderEditMode();
        }
      });
    }

    // ---- Smart blank button ----
    const smartBtn = document.getElementById('btn-smart-blank');
    if (smartBtn) {
      smartBtn.addEventListener('click', () => this.showSmartBlankModal(card));
    }

    // ---- V7.2: AI Smart Blanks ----
    const aiBlankBtn = document.getElementById('btn-ai-blank');
    if (aiBlankBtn) {
      aiBlankBtn.addEventListener('click', () => this._showAISmartBlanks(card));
    }

    // ---- V7.2: Markdown preview toggle ----
    const mdBtn = document.getElementById('btn-toggle-markdown');
    if (mdBtn) {
      mdBtn.addEventListener('click', () => this.toggleMarkdownPreview());
      // Apply saved state
      if (localStorage.getItem('editorMarkdownPreview') === '1') {
        mdBtn.style.background = 'var(--primary)';
        mdBtn.style.color = 'white';
        this._applyMarkdownPreview();
      }
    }

    // ---- Clear blanks button ----
    const clearBtn = document.getElementById('btn-clear-blanks');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (!card.blanks || card.blanks.length === 0) return;
        const scrollEl = document.getElementById('edit-scroll-container');
        const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
        Utils.showModal(I18n.t('confirmClearTitle'), `<p>${I18n.t('confirmClearBlanks')}</p>`, () => {
          Store.updateCard(this._cardId, { blanks: [] }).then(() => {
            Utils.showToast(I18n.t('blanksCleared'), 'success');
            this.renderEditMode();
            if (scrollTop > 0) {
              const restoreScroll = () => {
                const newScrollEl = document.getElementById('edit-scroll-container');
                if (newScrollEl) { newScrollEl.scrollTop = scrollTop; }
              };
              requestAnimationFrame(() => {
                restoreScroll();
                setTimeout(restoreScroll, 100);
              });
            }
          });
        }, I18n.t('confirmClear'));
      });
    }

    // ---- Apply / Cancel buttons (manual blank mode) ----
    const applyBtn = document.getElementById('et-apply-btn');
    const cancelBtn = document.getElementById('et-cancel-btn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => this.applyAndStudy(card));
    }
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.cancelAndRevert(card));
    }

    // ---- Text edit mode: contenteditable auto-save ----
    if (this._editMode === 'text' && !this._manualBlankMode) {
      if (container) {
        let saveTimeout = null;
        container.addEventListener('input', () => {
          clearTimeout(saveTimeout);
          saveTimeout = setTimeout(async () => {
            const newContent = container.innerText || '';
            if (newContent && newContent !== card.content) {
              // V6 fix: 仅保存内容，不清除挖空。挖空在退出文本模式时智能调整。
              await Store.updateCard(this._cardId, { content: newContent });
            }
          }, 800);
        });
      }
      return;
    }

    // ---- Manual blank mode: contextmenu-based mark/unmark ----
    if (this._manualBlankMode) {
      container.style.userSelect = 'text';
      container.style.cursor = 'text';

      container.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !sel.toString().trim()) {
          Utils.showToast(I18n.t('selectTextFirst'), '');
          return;
        }
        const range = sel.getRangeAt(0);
        const isBlank = this.isSelectionInBlank(container, range);
        const items = isBlank
          ? [{ label: I18n.t('unmarkBlank'), onClick: () => { this.unmarkBlankByRange(card, range); sel.removeAllRanges(); } }]
          : [{ label: I18n.t('markBlank'), onClick: () => { this.markBlankByRange(card, range); sel.removeAllRanges(); } }];
        items.push({ label: I18n.t('cancel'), onClick: () => {} });
        Utils.showContextMenu(items, e.clientX, e.clientY);
      });

      // Mouse drag to select → floating toolbar
      const floatToolbar2 = document.getElementById('float-toolbar');
      container.addEventListener('mouseup', (e) => {
        setTimeout(() => {
          const sel = window.getSelection();
          if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !sel.toString().trim()) {
            floatToolbar2.classList.add('hidden');
            return;
          }
          const range = sel.getRangeAt(0);
          const isBlank = this.isSelectionInBlank(container, range);
          // Configure toolbar buttons
          const markBtn = document.getElementById('float-mark-blank');
          const unmarkBtn = document.getElementById('float-unmark-blank');
          if (markBtn) {
            const newMarkBtn = markBtn.cloneNode(true);
            markBtn.parentNode.replaceChild(newMarkBtn, markBtn);
            newMarkBtn.addEventListener('click', () => {
              this.markBlankByRange(card, range);
              floatToolbar2.classList.add('hidden');
              sel.removeAllRanges();
            });
          }
          if (unmarkBtn) {
            const newUnmarkBtn = unmarkBtn.cloneNode(true);
            unmarkBtn.parentNode.replaceChild(newUnmarkBtn, unmarkBtn);
            newUnmarkBtn.addEventListener('click', () => {
              if (isBlank) {
                this.unmarkBlankByRange(card, range);
              } else {
                this.markBlankByRange(card, range);
              }
              floatToolbar2.classList.add('hidden');
              sel.removeAllRanges();
            });
            newUnmarkBtn.textContent = isBlank ? I18n.t('unmarkBlank') : I18n.t('markBlank');
          }
          const rect = range.getBoundingClientRect();
          floatToolbar2.style.left = Math.min(rect.left + rect.width / 2 - 80, window.innerWidth - 200) + 'px';
          floatToolbar2.style.top = (rect.bottom + 8) + 'px';
          floatToolbar2.classList.remove('hidden');
          floatToolbar2.style.display = 'flex';
        }, 30);
      });

      // Hide toolbar when clicking outside
      document.addEventListener('mousedown', (e) => {
        const ft = document.getElementById('float-toolbar');
        if (ft && !container.contains(e.target) && !ft.contains(e.target)) {
          ft.classList.add('hidden');
        }
      });

      // Keyboard shortcut for quick marking
      document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'b' && !e.shiftKey) {
          e.preventDefault();
          const sel = window.getSelection();
          if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !sel.toString().trim()) return;
          const range = sel.getRangeAt(0);
          if (this.isSelectionInBlank(container, range)) {
            this.unmarkBlankByRange(card, range);
          } else {
            this.markBlankByRange(card, range);
          }
          sel.removeAllRanges();
        }
      });

      return;
    }

    // ---- V6: 虚线提示模式 — 点击虚线文字标记/取消挖空 ----
    if (this._dashedHintMode) {
      container.addEventListener('click', (e) => {
        const hintEl = e.target.closest('.dashed-hint');
        if (!hintEl) return;
        e.preventDefault();
        e.stopPropagation();
        const start = parseInt(hintEl.dataset.hintStart);
        const end = parseInt(hintEl.dataset.hintEnd);
        if (!isNaN(start) && !isNaN(end)) {
          this._markBlankByHint(start, end);
        }
      });
      return;
    }

    // ---- Normal blanks mode: floating toolbar ----
    const floatToolbar = document.getElementById('float-toolbar');
    let currentSelection = null;

    container.addEventListener('mouseup', (e) => {
      setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !sel.toString().trim()) {
          floatToolbar.classList.add('hidden');
          return;
        }
        currentSelection = {
          text: sel.toString().trim(),
          range: sel.getRangeAt(0).cloneRange()
        };
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        floatToolbar.style.left = Math.min(rect.left + rect.width / 2 - 80, window.innerWidth - 200) + 'px';
        floatToolbar.style.top = (rect.bottom + 8) + 'px';
        floatToolbar.classList.remove('hidden');
        floatToolbar.style.display = 'flex';
      }, 50);
    });

    document.addEventListener('mousedown', (e) => {
      if (!container.contains(e.target) && !floatToolbar.contains(e.target)) {
        floatToolbar.classList.add('hidden');
      }
    });

    const markBtn = document.getElementById('float-mark-blank');
    const unmarkBtn = document.getElementById('float-unmark-blank');
    if (markBtn) {
      markBtn.addEventListener('click', () => {
        if (currentSelection) { this.markBlank(card, currentSelection); floatToolbar.classList.add('hidden'); }
      });
    }
    if (unmarkBtn) {
      unmarkBtn.addEventListener('click', () => {
        if (currentSelection) { this.unmarkBlank(card, currentSelection); floatToolbar.classList.add('hidden'); }
      });
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'b' && !e.shiftKey) {
        e.preventDefault();
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !sel.toString().trim()) return;
        this.markBlank(card, { text: sel.toString().trim(), range: sel.getRangeAt(0).cloneRange() });
      }
      if (e.ctrlKey && e.shiftKey && e.key === 'B') {
        e.preventDefault();
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !sel.toString().trim()) return;
        this.unmarkBlank(card, { text: sel.toString().trim(), range: sel.getRangeAt(0).cloneRange() });
      }
    });
  },

  // Get text offset from range using TreeWalker for accurate DOM→content mapping
  getOffsetFromRange(container, range) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
    let offset = 0;
    let start = -1, end = -1;
    let node;
    while ((node = walker.nextNode())) {
      const len = node.textContent.length;
      if (node === range.startContainer) {
        start = offset + range.startOffset;
      }
      if (node === range.endContainer) {
        end = offset + range.endOffset;
        break;
      }
      offset += len;
    }
    if (start === -1 || end === -1) return { start: 0, end: 0 };
    if (start > end) { const t = start; start = end; end = t; }
    return { start, end };
  },

  async markBlank(card, selection) {
    const container = document.getElementById('edit-text-container');
    if (!container) return;
    const { start, end } = this.getOffsetFromRange(container, selection.range);
    if (start === end) return;

    const blanks = [...(card.blanks || [])];
    // Check overlap
    const overlap = blanks.some(b => start < b.end && end > b.start);
    if (overlap) {
      // Check exact match
      const exact = blanks.find(b => b.start === start && b.end === end);
      if (exact) {
        Utils.showToast(I18n.t('alreadyBlank'), '');
        return;
      }
      Utils.showToast(I18n.t('blankOverlap'), 'error');
      return;
    }

    blanks.push({ start, end, correctCount: 0, wrongCount: 0, lastCorrectDate: null });
    await Store.updateCard(this._cardId, { blanks });
    Utils.showToast(I18n.t('markedBlank'), 'success');
    this.renderEditMode();
  },

  async unmarkBlank(card, selection) {
    const container = document.getElementById('edit-text-container');
    if (!container) return;
    const { start, end } = this.getOffsetFromRange(container, selection.range);

    const blanks = (card.blanks || []);
    const exact = blanks.find(b => b.start === start && b.end === end);
    if (exact) {
      const newBlanks = blanks.filter(b => !(b.start === start && b.end === end));
      await Store.updateCard(this._cardId, { blanks: newBlanks });
      Utils.showToast(I18n.t('unmarkedBlank'), 'success');
      this.renderEditMode();
    } else {
      Utils.showToast(I18n.t('noMatchBlank'), '');
    }
  },

  async toggleEditMode(card) {
    if (this._editMode === 'blanks') {
      // Switch to text edit mode
      this._manualBlankMode = false;
      this._editMode = 'text';
      this.renderEditMode();
    } else {
      // From text edit mode back to blanks mode
      const container = document.getElementById('edit-text-container');
      if (container) {
        const newContent = (container.innerText || container.textContent || '').trim();
        if (newContent && newContent !== card.content) {
          // V6 fix: 智能调整挖空位置，仅移除被编辑到的挖空
          const adjustedBlanks = this._adjustBlanksAfterEdit(card.content, newContent, card.blanks || []);
          await Store.updateCard(this._cardId, { content: newContent, blanks: adjustedBlanks });
          const removedCount = (card.blanks || []).length - adjustedBlanks.length;
          if (removedCount > 0) {
            Utils.showToast(I18n.t('someBlanksRemoved', { count: removedCount }), '');
          }
          Utils.showToast(I18n.t('textSaved'), 'success');
        }
      }
      this._editMode = 'blanks';
      this.renderEditMode();
    }
  },

  // Check if selection is within a blank-marked span
  isSelectionInBlank(container, range) {
    let node = range.startContainer;
    while (node && node !== container) {
      if (node.classList && node.classList.contains('blank-marked')) return true;
      node = node.parentNode;
    }
    return false;
  },

  // Auto-mark blank from selection range (manual mode)
  async markBlankByRange(card, range) {
    const container = document.getElementById('edit-text-container');
    if (!container) return;
    const scrollEl = document.getElementById('edit-scroll-container');
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    const { start, end } = this.getOffsetFromRange(container, range);
    if (start === end) return;

    const blanks = [...(card.blanks || [])];
    const overlap = blanks.some(b => start < b.end && end > b.start);
    if (overlap) {
      const exact = blanks.find(b => b.start === start && b.end === end);
      if (exact) { Utils.showToast(I18n.t('alreadyBlank'), ''); return; }
      Utils.showToast(I18n.t('blankOverlap'), 'error');
      return;
    }

    blanks.push({ start, end, correctCount: 0, wrongCount: 0, lastCorrectDate: null });
    await Store.updateCard(this._cardId, { blanks });
    Utils.showToast(I18n.t('markedBlank'), 'success');
    this.renderEditMode();
    if (scrollTop > 0) {
      const restoreScroll = () => {
        const newScrollEl = document.getElementById('edit-scroll-container');
        if (newScrollEl) { newScrollEl.scrollTop = scrollTop; }
      };
      requestAnimationFrame(() => {
        restoreScroll();
        setTimeout(restoreScroll, 100);
      });
    }
  },

  // Auto-unmark blank from selection range (manual mode)
  async unmarkBlankByRange(card, range) {
    const container = document.getElementById('edit-text-container');
    if (!container) return;
    const scrollEl = document.getElementById('edit-scroll-container');
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    const { start, end } = this.getOffsetFromRange(container, range);

    const blanks = (card.blanks || []);
    const restoreScroll = () => {
      const newScrollEl = document.getElementById('edit-scroll-container');
      if (newScrollEl) { newScrollEl.scrollTop = scrollTop; }
    };
    // Try exact match first
    const exact = blanks.find(b => b.start === start && b.end === end);
    if (exact) {
      const newBlanks = blanks.filter(b => !(b.start === start && b.end === end));
      await Store.updateCard(this._cardId, { blanks: newBlanks });
      Utils.showToast(I18n.t('unmarkedBlank'), 'success');
      this.renderEditMode();
      if (scrollTop > 0) {
        requestAnimationFrame(() => {
          restoreScroll();
          setTimeout(restoreScroll, 100);
        });
      }
      return;
    }
    // Try finding nearest containing blank
    const containing = blanks.find(b => b.start <= start && b.end >= end);
    if (containing) {
      const newBlanks = blanks.filter(b => !(b.start === containing.start && b.end === containing.end));
      await Store.updateCard(this._cardId, { blanks: newBlanks });
      Utils.showToast(I18n.t('unmarkedBlank'), 'success');
      this.renderEditMode();
      if (scrollTop > 0) {
        requestAnimationFrame(() => {
          restoreScroll();
          setTimeout(restoreScroll, 100);
        });
      }
      return;
    }
    Utils.showToast(I18n.t('noMatchBlank'), '');
  },

  // Apply current edit state and proceed to study mode
  async applyAndStudy(card) {
    this._manualBlankMode = false;
    this._dashedHintMode = false;  // V6
    this._dashedHintSuggestions = [];  // V6

    // If in text edit mode, save content first (V6 fix: 智能调整挖空，仅移除被编辑到的)
    if (this._editMode === 'text') {
      const container = document.getElementById('edit-text-container');
      if (container) {
        const newContent = (container.innerText || container.textContent || '').trim();
        if (newContent && newContent !== card.content) {
          const adjustedBlanks = this._adjustBlanksAfterEdit(card.content, newContent, card.blanks || []);
          await Store.updateCard(this._cardId, { content: newContent, blanks: adjustedBlanks });
        }
      }
      this._editMode = 'blanks';
    }

    // Re-read the card after potential save
    const currentCard = Store.getCard(this._cardId);
    if (!currentCard || !currentCard.blanks || currentCard.blanks.length === 0) {
      Utils.showToast(I18n.t('markAtLeastOneBlank'), 'error');
      return;
    }

    const examTime = Store.settings.examTimeLimit || 30;
    Utils.showModal(I18n.t('selectStudyMode'), `
      <div class="flex flex-col gap-md" style="text-align:center;">
        <p style="font-size:13px;color:var(--text-secondary);">${I18n.t('blanksSaved')}</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button class="btn btn-primary" id="mode-recite-btn" style="flex:1;max-width:160px;padding:14px;min-width:110px;">
            <div style="font-size:26px;">👀</div>
            <div style="font-size:14px;font-weight:600;margin-top:4px;">${I18n.t('startRecite')}</div>
            <div style="font-size:10px;color:var(--text-hint);margin-top:2px;">${I18n.t('clickToReveal')}</div>
          </button>
          <button class="btn btn-primary" id="mode-dictation-btn" style="flex:1;max-width:160px;padding:14px;min-width:110px;">
            <div style="font-size:26px;">✍️</div>
            <div style="font-size:14px;font-weight:600;margin-top:4px;">${I18n.t('startDictation')}</div>
            <div style="font-size:10px;color:var(--text-hint);margin-top:2px;">${I18n.t('typeToAnswer')}</div>
          </button>
          <button class="btn btn-accent" id="mode-exam-btn" style="flex:1;max-width:160px;padding:14px;min-width:110px;background:#FF6B35;color:white;border:none;">
            <div style="font-size:26px;">⏱️</div>
            <div style="font-size:14px;font-weight:600;margin-top:4px;">${I18n.t('examMode')}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.8);margin-top:2px;">${I18n.t('examModeDesc', { time: examTime })}</div>
          </button>
        </div>
      </div>
    `, () => {}, '');
    setTimeout(() => {
      const overlay = document.querySelector('.modal-overlay');
      document.getElementById('mode-recite-btn')?.addEventListener('click', () => {
        overlay?.remove();
        StudyPage.openCard(this._cardId, -1, 'recite');
      });
      document.getElementById('mode-dictation-btn')?.addEventListener('click', () => {
        overlay?.remove();
        StudyPage.openCard(this._cardId, -1, 'dictation');
      });
      document.getElementById('mode-exam-btn')?.addEventListener('click', () => {
        overlay?.remove();
        ExamMode.start(this._cardId, examTime);
      });
      // Hide default footer
      const footer = document.querySelector('.modal-footer');
      if (footer) footer.style.display = 'none';
    }, 50);
  },

  // Cancel editing and restore original state
  async cancelAndRevert(card) {
    const original = this._originalBlanks || [];
    await Store.updateCard(this._cardId, { blanks: original });
    this._manualBlankMode = false;
    this._dashedHintMode = false;  // V6
    this._dashedHintSuggestions = [];  // V6
    this._editMode = 'blanks';
    Utils.showToast(I18n.t('revertCancelled'), 'success');
    this.renderEditMode();
  },

  showSmartBlankModal(card) {
    const totalChars = card.content.replace(/\s/g, '').length;
    // V6: 从设置中读取比例范围
    const minRatio = Store.settings.smartBlankMinRatio || 10;
    const maxRatio = Store.settings.smartBlankMaxRatio || 50;
    const defaultRatio = Math.round((minRatio + maxRatio) / 2); // 默认取中间值
    const suggestedCount = Math.max(3, Math.floor(totalChars * defaultRatio / 100 / 2));
    const suggestedPct = defaultRatio;

    // V6: 检测文本是否为圣经内容
    const hasBibleContent = Object.keys(this._BIBLE_KEYWORDS).some(kw => {
      const w = this._BIBLE_KEYWORDS[kw];
      return w >= 85 && card.content.includes(kw);
    });

    Utils.showModal(I18n.t('smartBlankTitle'), `
      <div class="flex flex-col gap-md">
        <p style="font-size:13px;color:var(--text-secondary);">${I18n.t('smartBlankDesc')}</p>
        <p style="font-size:11px;color:var(--text-hint);line-height:1.5;">${I18n.t('algorithmDetail')}</p>
        ${hasBibleContent ? `<div style="background:rgba(7,193,96,0.08);border:1px solid rgba(7,193,96,0.2);border-radius:8px;padding:8px 12px;font-size:12px;color:var(--primary);text-align:center;">${I18n.t('bibleModeDesc')}</div>` : ''}
        <div>
          <label style="font-size:13px;color:var(--text-secondary);display:block;margin-bottom:6px;">
            ${I18n.t('blankDensity')} <b id="density-val">${suggestedPct}%</b>
          </label>
          <input type="range" id="smart-density" min="${minRatio}" max="${maxRatio}" value="${suggestedPct}" step="5"
                 oninput="document.getElementById('density-val').textContent=this.value+'%'">
          <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-hint);">
            <span>${minRatio}% (${I18n.t('densityLow')})</span><span>${defaultRatio}% (${I18n.t('densityMid')})</span><span>${maxRatio}% (${I18n.t('densityHigh')})</span>
          </div>
        </div>
        <p style="font-size:11px;color:var(--text-hint);">${I18n.t('totalChars')} ${totalChars} ${I18n.t('charsUnit')}，${I18n.t('estimatedBlanks')} <b id="est-count">${suggestedCount}</b> ${I18n.t('unitBlanksEstimate')}</p>
      </div>
    `, (overlay) => {
      const pctSlider = overlay.querySelector('#smart-density');
      const percentage = parseInt(pctSlider.value) || suggestedPct;
      this.doSmartBlank(card, percentage);
    }, I18n.t('generateBlanks'));

    // Live update estimated count
    setTimeout(() => {
      const slider = document.getElementById('smart-density');
      const estEl = document.getElementById('est-count');
      if (slider && estEl) {
        slider.addEventListener('input', () => {
          const pct = parseInt(slider.value);
          estEl.textContent = Math.max(3, Math.floor(totalChars * pct / 100));
        });
      }
    }, 50);
  },

  async doSmartBlank(card, percentage) {
    const content = card.content;
    if (!content.trim()) {
      Utils.showToast(I18n.t('emptyContent'), 'error');
      return;
    }
    const scrollEl = document.getElementById('edit-scroll-container');
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;

    // ===== V6 增强算法 =====
    // 1. 分词 & 候选词提取
    const words = this._segmentText(content);

    // 2. 构建带位置信息的候选列表
    const candidatesWithPos = this._buildCandidates(content, words);

    if (candidatesWithPos.length === 0) {
      Utils.showToast(I18n.t('noSuitablePhrases'), '');
      return;
    }

    // 3. 词性分类 & 评分
    const scored = this._scoreCandidates(content, candidatesWithPos);

    // 4. 根据密度确定目标数量
    const totalChars = content.replace(/\s/g, '').length;
    const targetCount = Math.max(3, Math.floor(totalChars * percentage / 100 / 2)); // 大约每2字符挖一处
    const cappedTarget = Math.min(targetCount, Math.floor(scored.length * 0.8)); // 最多挖80%的候选

    // 5. 去重分布
    const selected = this._distributeBlanks(scored, cappedTarget, totalChars);

    if (selected.length === 0) {
      Utils.showToast(I18n.t('noSuitablePhrases'), '');
      return;
    }

    // 6. 构建空白（上限4字）
    const blanks = [];
    for (const sel of selected) {
      const start = sel.startOffset || 0;
      let end = start + (sel.word ? sel.word.length : 2);

      // 确保 end 不超出文本长度
      if (end > content.length) end = content.length;
      if (start >= end) continue;

      // V6: 字数上限检查 — 挖空最多4字
      if (end - start > 4) {
        end = start + 4;
      }

      // 跳过空白和标点结尾
      while (end > start && /[\s，。！？、；：""''（）《》【】\.,!\?;:'"()\[\]{}<>\n\r\t]/.test(content[end - 1])) {
        end--;
      }
      // 跳过空白和标点开头
      while (start < end && /[\s，。！？、；：""''（）《》【】\.,!\?;:'"()\[\]{}<>\n\r\t]/.test(content[start])) {
        start++;
      }
      if (start >= end) continue;

      // V6升级: 挖空文字边界检查 — 首尾不能是虚词
      const blankText = content.substring(start, end);
      if (blankText.length >= 1 && this._POS_PATTERNS.functionWords.has(blankText)) continue;
      if (blankText.length >= 2) {
        // 检查首字符
        if (this._POS_PATTERNS.functionWords.has(blankText[0])) continue;
        // 检查尾字符（多字词）
        if (blankText.length >= 2 && this._POS_PATTERNS.functionWords.has(blankText[blankText.length - 1])) continue;
      }

      // 重叠检查
      const overlaps = blanks.some(b => start < b.end && end > b.start);
      if (overlaps) continue;

      blanks.push({ start, end, correctCount: 0, wrongCount: 0, lastCorrectDate: null });
    }

    if (blanks.length === 0) {
      Utils.showToast(I18n.t('noSuitablePhrases'), '');
      return;
    }

    // 7. 按位置排序后合并到已有挖空
    blanks.sort((a, b) => a.start - b.start);

    const existing = card.blanks || [];
    const merged = [...existing];
    for (const b of blanks) {
      if (!merged.some(e => b.start < e.end && e.start < b.end)) {
        merged.push(b);
      }
    }

    await Store.updateCard(this._cardId, { blanks: merged });
    Utils.showToast(I18n.t('smartBlanksGenerated', { count: blanks.length }), 'success');
    this.renderEditMode();
    if (scrollTop > 0) {
      const restoreScroll = () => {
        const newScrollEl = document.getElementById('edit-scroll-container');
        if (newScrollEl) { newScrollEl.scrollTop = scrollTop; }
      };
      requestAnimationFrame(() => {
        restoreScroll();
        setTimeout(restoreScroll, 100);
      });
    }
  },

  // ============== V6: 构建候选词列表(含文本位置) ==============
  _buildCandidates(content, words) {
    const candidates = [];
    let offset = 0;
    let wordIdx = 0;

    const chars = [...content];
    let i = 0;
    while (i < chars.length) {
      const ch = chars[i];

      // 跳过空白、标点、数字、序号符号
      if (this._IGNORABLE_CHAR_REGEX.test(ch)) {
        i++;
        offset++;
        continue;
      }

      // 检查是否匹配到字典分词结果
      if (wordIdx < words.length) {
        const w = words[wordIdx];
        const wordStart = w.startOffset !== undefined ? w.startOffset : offset;

        if (offset >= wordStart && offset < wordStart + (w.word ? w.word.length : 0)) {
          // V6: 检查是否应忽略
          if (!this._isOrdinalOrNumberPattern(w.word, wordStart, content)) {
            candidates.push({
              word: w.word,
              startOffset: wordStart,
              endOffset: wordStart + w.word.length,
              weight: w.weight || 0,
              type: w.type || 'general',
            });
          }
          wordIdx++;
          i = wordStart + w.word.length;
          offset = i;
          continue;
        }
      }

      // 没有匹配的分词，收集连续汉字作为候选
      const runStart = i;
      while (i < chars.length && !this._IGNORABLE_CHAR_REGEX.test(chars[i])) {
        i++;
      }
      const runLen = i - runStart;
      if (runLen >= 1) {
        // 滑动窗口：尝试 4→1 字短语，优先长词
        for (let len = Math.min(4, runLen); len >= 1; len--) {
          for (let j = runStart; j + len <= i; j++) {
            const phrase = chars.slice(j, j + len).join('');
            // 过滤虚词
            if (this._POS_PATTERNS.functionWords.has(phrase)) continue;
            // 过滤编号/序号
            if (this._isOrdinalOrNumberPattern(phrase, j, content)) continue;
            // 1字词：只保留圣经关键词（避免"的""了"等漏网）
            if (len === 1 && this._BIBLE_KEYWORDS[phrase] === undefined) continue;
            // V6升级: 过滤虚词边界的候选（防止"的启"/"了主"等跨越虚词+实词的错误挖空）
            if (len >= 2) {
              const firstChar = phrase[0];
              const lastChar = phrase[phrase.length - 1];
              if (this._POS_PATTERNS.functionWords.has(firstChar) ||
                  this._POS_PATTERNS.functionWords.has(lastChar)) {
                continue;
              }
            }
            // V6升级: 4字候选降级——除非是圣经词典匹配的核心词，否则跳过
            if (len === 4 && this._BIBLE_KEYWORDS[phrase] === undefined) continue;

            const dictWeight = this._BIBLE_KEYWORDS[phrase];
            const category = dictWeight !== undefined ? 'bible'
              : this._classifyWord(phrase, content.substring(Math.max(0, j - 10), j + 6));
            candidates.push({
              word: phrase,
              startOffset: j,
              endOffset: j + len,
              weight: dictWeight || 0,
              type: category,
            });
          }
        }
      }
      offset = i;
    }

    // 合并相邻的名词/核心词形成扩展短语
    const merged = this._mergeAdjacentCandidates(candidates, content);

    return merged;
  },

  // ============== V6: 合并相邻候选为更长的短语 ==============
  _mergeAdjacentCandidates(candidates, content) {
    if (candidates.length < 2) return candidates;

    const result = [];
    const used = new Set();

    for (let i = 0; i < candidates.length; i++) {
      if (used.has(i)) continue;

      let best = candidates[i];
      used.add(i);

      // 尝试向后合并 (核心词 + 核心词 = 更好的短语，上限4字)
      let j = i + 1;
      while (j < candidates.length && !used.has(j)) {
        const curr = candidates[j];
        const gap = curr.startOffset - best.endOffset;

        // 紧挨着才合并（gap==0），且合并后不超过4字
        const mergedLen = curr.endOffset - best.startOffset;
        if (gap === 0 && mergedLen <= 4) {
          // 只有双方都是高优先级词（bible/core/noun）才合并
          const bothHigh = (best.type === 'core' || best.type === 'bible' || best.type === 'noun') &&
                           (curr.type === 'core' || curr.type === 'bible' || curr.type === 'noun');
          if (!bothHigh) break;

          const combinedScore = (best.weight || 0) + (curr.weight || 0);
          const combinedType = (best.type === 'core' || best.type === 'bible') &&
                               (curr.type === 'core' || curr.type === 'bible') ? 'core' :
                               (best.type === 'noun' && curr.type === 'noun') ? 'noun' : 'phrase';

          // 合并
          best = {
            word: content.substring(best.startOffset, curr.endOffset),
            startOffset: best.startOffset,
            endOffset: curr.endOffset,
            weight: Math.min(combinedScore, 100),
            type: combinedType,
          };
          used.add(j);
          j++;
        } else {
          break;
        }
      }
      result.push(best);
    }

    return result;
  },

  // ============== V6: 计算虚线提示位置 ==============
  _computeDashedHints(content, existingBlanks) {
    // 使用智能分词引擎识别所有候选位置
    const words = this._segmentText(content);
    const candidates = this._buildCandidates(content, words);
    const scored = this._scoreCandidates(content, candidates);

    // 过滤掉已有挖空覆盖的位置
    const hints = [];
    for (const s of scored) {
      const start = s.startOffset || 0;
      let end = start + (s.word ? s.word.length : 2);

      // V6: 字数上限 — 虚线提示最多4字
      if (end - start > 4) end = start + 4;

      // 检查是否与已有挖空重叠
      const overlapsBlank = existingBlanks.some(b => start < b.end && end > b.start);
      if (overlapsBlank) continue;

      // 决定颜色类
      let colorClass = 'hint-noun';
      switch (s.type) {
        case 'core': case 'bible': colorClass = 'hint-noun'; break;
        case 'verb': colorClass = 'hint-verb'; break;
        case 'adjective': colorClass = 'hint-adjective'; break;
        case 'phrase': colorClass = 'hint-phrase'; break;
        default: colorClass = 'hint-noun';
      }

      hints.push({ start, end, word: s.word, type: s.type, colorClass, score: s.score });
    }

    // 按分数排序，贪心选择互不重叠的最高分提示（避免"念这书/这书上/书上"重叠）
    hints.sort((a, b) => b.score - a.score);
    const nonOverlappingHints = [];
    for (const hint of hints) {
      const overlaps = nonOverlappingHints.some(h => hint.start < h.end && hint.end > h.start);
      if (!overlaps) {
        nonOverlappingHints.push(hint);
      }
    }
    const maxHints = Math.min(50, Math.floor(content.length / 6)); // 每6字符最多1个提示
    return nonOverlappingHints.slice(0, maxHints);
  },

  // ============== V6: 智能调整挖空位置（文本编辑后） ==============
  // 比较新旧文本，仅移除被编辑到的挖空，保留并调整未受影响的挖空位置
  _adjustBlanksAfterEdit(oldContent, newContent, oldBlanks) {
    if (!oldBlanks || oldBlanks.length === 0) return [];
    if (oldContent === newContent) return [...oldBlanks]; // 无变化，保留所有

    const adjusted = [];
    for (const blank of oldBlanks) {
      const blankText = oldContent.substring(blank.start, blank.end);
      if (!blankText.trim()) continue; // 空文本跳过

      // 在新内容中搜索挖空文本，搜索范围在原位置附近 ±15 字符
      const searchStart = Math.max(0, blank.start - 15);
      const searchEnd = Math.min(newContent.length, blank.end + 15);
      const searchRegion = newContent.substring(searchStart, searchEnd);

      const foundPos = searchRegion.indexOf(blankText);
      if (foundPos !== -1) {
        // 检查在搜索区域内是否唯一
        const secondPos = searchRegion.indexOf(blankText, foundPos + 1);
        if (secondPos === -1) {
          // 唯一匹配 → 调整位置
          const newStart = searchStart + foundPos;
          adjusted.push({
            ...blank,
            start: newStart,
            end: newStart + blankText.length,
          });
        }
        // 多个匹配 → 歧义，移除该挖空
      }
      // 未找到 → 文本被编辑，移除该挖空
    }

    // 去重叠：保留先出现的挖空
    const nonOverlapping = [];
    adjusted.sort((a, b) => a.start - b.start);
    for (const b of adjusted) {
      if (!nonOverlapping.some(e => b.start < e.end && e.start < b.end)) {
        nonOverlapping.push(b);
      }
    }

    return nonOverlapping;
  },

  // ============== V6: 渲染带虚线提示的文本片段 ==============
  _renderSegmentWithHints(segment, segmentOffset, allHints, startHintIdx) {
    // 找出此片段内的提示
    const segmentEnd = segmentOffset + segment.length;
    const segmentHints = allHints.filter(h =>
      h.start >= segmentOffset && h.end <= segmentEnd
    ).sort((a, b) => a.start - b.start);

    if (segmentHints.length === 0) {
      return Utils.escapeHtml(segment);
    }

    let html = '';
    let last = segmentOffset;
    for (const h of segmentHints) {
      // 前导文本
      const beforeLen = h.start - last;
      if (beforeLen > 0) {
        html += Utils.escapeHtml(segment.substring(last - segmentOffset, h.start - segmentOffset));
      }
      // 虚线提示词
      const word = segment.substring(h.start - segmentOffset, h.end - segmentOffset);
      html += `<span class="dashed-hint ${h.colorClass}" data-hint-start="${h.start}" data-hint-end="${h.end}">${Utils.escapeHtml(word)}</span>`;
      last = h.end;
    }
    // 尾部文本
    if (last < segmentEnd) {
      html += Utils.escapeHtml(segment.substring(last - segmentOffset));
    }

    return html;
  },

  // ============== V6: 虚线提示点击 → 标记挖空 ==============
  async _markBlankByHint(hintStart, hintEnd) {
    const card = Store.getCard(this._cardId);
    if (!card) return;

    const scrollEl = document.getElementById('edit-scroll-container');
    const scrollTop = scrollEl ? scrollEl.scrollTop : 0;

    const blanks = [...(card.blanks || [])];

    // 检查是否已存在
    const exact = blanks.find(b => b.start === hintStart && b.end === hintEnd);
    if (exact) {
      // 已经标记，取消标记
      const newBlanks = blanks.filter(b => !(b.start === hintStart && b.end === hintEnd));
      await Store.updateCard(this._cardId, { blanks: newBlanks });
      Utils.showToast(I18n.t('unmarkedBlank'), 'success');
    } else {
      // 检查重叠
      const overlap = blanks.some(b => hintStart < b.end && hintEnd > b.start);
      if (overlap) {
        Utils.showToast(I18n.t('blankOverlap'), 'error');
        return;
      }
      blanks.push({ start: hintStart, end: hintEnd, correctCount: 0, wrongCount: 0, lastCorrectDate: null });
      await Store.updateCard(this._cardId, { blanks });
      Utils.showToast(I18n.t('markedBlank'), 'success');
    }

    this.renderEditMode();
    if (scrollTop > 0) {
      const restoreScroll = () => {
        const newScrollEl = document.getElementById('edit-scroll-container');
        if (newScrollEl) { newScrollEl.scrollTop = scrollTop; }
      };
      requestAnimationFrame(() => {
        restoreScroll();
        setTimeout(restoreScroll, 100);
      });
    }
  },

  // V7.2: AI Smart Blanks — with user guidance and loading state
  async _showAISmartBlanks(card) {
    if (!Utils.isAdvancedMode()) { Utils.showToast(I18n.t('advancedModeRequired'),'error'); return; }
    if (!Utils.isAIConfigured()) { Utils.showToast(I18n.t('aiNotConfigured'),'error'); return; }
    if (!card.content || card.content.trim().length < 20) { Utils.showToast(I18n.t('contentTooShort'),'error'); return; }

    var self = this;

    // Step 1: Show prompt input modal — let user tell AI what to focus on
    // V7.3: Toggle-based multi-select chips via global helper function
    window._toggleAiHintChip = function(el, hintText) {
      var textarea = document.getElementById('ai-blank-hint');
      if (!textarea) return;
      var current = textarea.value.trim();
      if (current.indexOf(hintText) !== -1) {
        // Remove this hint
        var parts = current.split('；');
        var filtered = parts.filter(function(p) { return p.trim() !== hintText; });
        textarea.value = filtered.join('；');
        el.classList.remove('active');
      } else {
        // Add this hint
        textarea.value = current ? current + '；' + hintText : hintText;
        el.classList.add('active');
      }
    };

    Utils.showModal(I18n.t('smartBlankTitle'),
      '<div class="flex flex-col gap-md">' +
        '<p style="font-size:13px;color:var(--text-secondary);">' + I18n.t('aiBlankHintPrompt') + '</p>' +
        '<textarea id="ai-blank-hint" class="input" placeholder="' + I18n.t('aiBlankHintPlaceholder') + '" ' +
        'style="width:100%;min-height:60px;font-size:13px;resize:vertical;"></textarea>' +
        // V7.3: Multi-select toggle chips
        '<p style="font-size:11px;color:var(--text-hint);margin-bottom:0;">' + I18n.t('aiBlankExampleLabel') + '</p>' +
        '<div id="ai-hint-chips" style="display:flex;flex-wrap:wrap;gap:6px;">' +
          '<span class="ai-hint-chip" onclick="window._toggleAiHintChip(this,\'' + I18n.t('aiBlankExample1').replace(/'/g, "\\'") + '\')">' + I18n.t('aiBlankExample1') + '</span>' +
          '<span class="ai-hint-chip" onclick="window._toggleAiHintChip(this,\'' + I18n.t('aiBlankExample2').replace(/'/g, "\\'") + '\')">' + I18n.t('aiBlankExample2') + '</span>' +
          '<span class="ai-hint-chip" onclick="window._toggleAiHintChip(this,\'' + I18n.t('aiBlankExample3').replace(/'/g, "\\'") + '\')">' + I18n.t('aiBlankExample3') + '</span>' +
          '<span class="ai-hint-chip" onclick="window._toggleAiHintChip(this,\'' + I18n.t('aiBlankExample4').replace(/'/g, "\\'") + '\')">' + I18n.t('aiBlankExample4') + '</span>' +
        '</div>' +
        '<p style="font-size:11px;color:var(--text-hint);">' + I18n.t('aiBlankHintDesc') + '</p>' +
      '</div>',
      async function(overlay) {
        var userHint = overlay.querySelector('#ai-blank-hint').value.trim();

        // Step 2: Replace modal body with loading indicator
        var body = overlay.querySelector('.modal-body');
        var loadingSteps = [
          '🔍 ' + I18n.t('analyzingTextStructure'),
          '🧠 ' + I18n.t('identifyingKeyPoints'),
          '✂️ ' + I18n.t('generatingBlankSuggestions')
        ];
        var currentStep = 0;
        if (body) {
          body.innerHTML = '<div style="text-align:center;padding:40px 20px;">' +
            '<div style="font-size:40px;margin-bottom:16px;animation:pulse 1.5s ease-in-out infinite;">⏳</div>' +
            '<p id="ai-blank-step" style="font-size:15px;color:var(--text-primary);font-weight:500;">' + loadingSteps[0] + '</p>' +
            '<p style="font-size:12px;color:var(--text-hint);margin-top:8px;">' + I18n.t('aiWaitMessage') + '</p>' +
            '<style>@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}</style>' +
          '</div>';
        }
        // Disable confirm/cancel buttons during loading
        var footer = overlay.querySelector('.modal-footer');
        if (footer) {
          footer.innerHTML = '<span style="font-size:12px;color:var(--text-hint);">' + I18n.t('aiAnalyzing') + '</span>';
        }
        var closeBtn = overlay.querySelector('.modal-close');
        if (closeBtn) closeBtn.style.display = 'none';

        // Step 2.5: Rotate through loading steps to show progress
        var stepTimer = setInterval(function() {
          currentStep = (currentStep + 1) % loadingSteps.length;
          var stepEl = document.getElementById('ai-blank-step');
          if (stepEl) stepEl.textContent = loadingSteps[currentStep];
        }, 2000);

        // Step 3: Call AI
        try {
          var suggestions = await Utils.aiSmartBlanks(card.content, card.title, card.blanks || [], userHint);
          clearInterval(stepTimer);
          if (!suggestions || suggestions.length === 0) {
            if (body) body.innerHTML = '<div style="text-align:center;padding:30px;color:var(--text-hint);">' + I18n.t('aiNoBlanksFound') + '</div>';
            if (footer) footer.innerHTML = '<button class="btn btn-primary confirm-btn">' + I18n.t('cancel') + '</button>';
            if (closeBtn) closeBtn.style.display = '';
            return;
          }

          // Step 4: Show results — replace modal content with checkbox list
          var itemsHtml = suggestions.map(function(item, i) {
            var text = card.content.substring(item.start, item.end);
            return '<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border-light);">' +
              '<input type="checkbox" id="ai-blank-'+i+'" checked data-start="'+item.start+'" data-end="'+item.end+'">' +
              '<label for="ai-blank-'+i+'" style="flex:1;font-size:13px;cursor:pointer;">' +
                '<span style="background:var(--primary);color:white;padding:1px 8px;border-radius:3px;font-weight:500;">'+Utils.escapeHtml(text)+'</span>' +
                (item.reason ? ' <span style="font-size:11px;color:var(--text-hint);">— '+Utils.escapeHtml(item.reason)+'</span>' : '') +
              '</label></div>';
          }).join('');

          if (body) {
            body.innerHTML = '<p style="font-size:12px;color:var(--text-hint);margin-bottom:8px;">' + I18n.t('aiSelectBlanks') + '</p>' +
              '<div style="max-height:50vh;overflow-y:auto;margin-bottom:12px;">'+itemsHtml+'</div>';
          }
          if (footer) {
            footer.innerHTML = '<button class="btn btn-secondary cancel-btn">' + I18n.t('cancel') + '</button>' +
              '<button class="btn btn-primary confirm-btn">' + I18n.t('aiApplySelected', { count: suggestions.length }) + '</button>';
            // Re-bind cancel button
            footer.querySelector('.cancel-btn').addEventListener('click', function() { overlay.remove(); });
            // Re-bind confirm: apply selected blanks
            var confirmBtn = footer.querySelector('.confirm-btn');
            confirmBtn.addEventListener('click', async function() {
              var checks = overlay.querySelectorAll('input[type="checkbox"]:checked');
              var newBlanks = [];
              checks.forEach(function(cb) {
                newBlanks.push({ start: parseInt(cb.dataset.start), end: parseInt(cb.dataset.end), correctCount: 0, wrongCount: 0, lastCorrectDate: null });
              });
              if (newBlanks.length > 0) {
                var allBlanks = (card.blanks || []).concat(newBlanks).sort(function(a, b) { return a.start - b.start; });
                await Store.updateCard(card.id, { blanks: allBlanks });
                Utils.showToast(I18n.t('aiBlanksAdded', { count: newBlanks.length }),'success');
                self.renderEditMode();
              }
              overlay.remove();
            });
          }
          if (closeBtn) closeBtn.style.display = '';
          return false; // 阻止自动关闭，让用户手动操作结果
        } catch(err) {
          clearInterval(stepTimer);
          if (body) body.innerHTML = '<div style="text-align:center;padding:20px;color:#FA5151;">❌ '+Utils.escapeHtml(err.message||I18n.t('aiBlankFailed'))+'</div>';
          if (footer) footer.innerHTML = '<button class="btn btn-primary confirm-btn">关闭</button>';
          if (closeBtn) closeBtn.style.display = '';
          return false; // prevent modal from closing on error
        }
      }, '开始分析');
  },

  // V7.2: Save tags from the editor tag input
  saveTags() {
    const input = document.getElementById('edit-tags-input');
    if (!input || !this._cardId) return;
    const tags = Utils.parseTags(input.value);
    Store.updateCard(this._cardId, { tags });
  },

  // V7.2: Toggle Markdown preview in editor
  toggleMarkdownPreview() {
    const enabled = localStorage.getItem('editorMarkdownPreview') !== '1';
    localStorage.setItem('editorMarkdownPreview', enabled ? '1' : '0');
    const btn = document.getElementById('btn-toggle-markdown');
    if (btn) {
      btn.style.background = enabled ? 'var(--primary)' : 'var(--bg-card)';
      btn.style.color = enabled ? 'white' : '';
    }
    if (enabled) {
      this._applyMarkdownPreview();
      Utils.showToast('📝 Markdown 渲染预览已开启', 'success');
    } else {
      // Re-render to restore normal view
      this.renderEditMode();
      Utils.showToast('已恢复纯文本视图', 'success');
    }
  },

  _applyMarkdownPreview() {
    const container = document.getElementById('edit-text-container');
    if (!container) return;
    const card = Store.getCard(this._cardId);
    if (!card) return;

    // Get raw text content (strip HTML tags)
    var rawText = card.content;
    // If in blanks mode, the container has HTML with blank marks; extract from card directly
    var rendered = Utils.renderMarkdown(rawText);

    // Now insert blank marks into the rendered HTML at correct positions
    // This is complex — for simplicity, we show the raw content with Markdown rendered
    // but without blank highlighting. User can toggle back to see blanks.
    var blanks = card.blanks || [];
    if (blanks.length > 0 && this._editMode === 'blanks') {
      // Convert blanks to highlighted spans in the rendered markdown
      // For now: show Markdown preview with a note about blanks
      rendered += '<div style="margin-top:12px;font-size:11px;color:var(--text-hint);">💡 Markdown 预览模式 — 挖空标记保留在原始文本中，关闭预览可查看挖空位置</div>';
    }

    container.innerHTML = rendered || '<span style="color:var(--text-hint);">（空内容）</span>';
    container.style.whiteSpace = 'normal'; // Allow Markdown to flow naturally
  },
};

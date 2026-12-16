/* WordCounter Studio UI Controller (Zero-CDN Pure Vanilla JS) */
(function () {
  "use strict";

  var THEME_KEY = "wc_theme_v1";
  var AUTOSAVE_FLAG_KEY = "wc_autosave_on";
  var AUTOSAVE_TEXT_KEY = "wc_saved_text";

  var SAMPLES = {
    en: "Writing clearly respects your reader's time. Well-known teams edit long reports down to crisp sentences, test headline character limits, and verify word counts across drafts.\n\nWhether you are preparing an IELTS essay, checking Google Meta descriptions, or trimming a 500-word article, real-time word and reading time metrics keep every paragraph focused.",
    hi: "नमस्ते दुनिया! हिंदी भाषा में सटीक शब्द और अक्षर गणना लेखकों, छात्रों और प्रतियोगी परीक्षाओं की तैयारी करने वालों के लिए बहुत उपयोगी है।\n\nयह टूल बिना सर्वर पर अपलोड किए आपके ब्राउज़र में ही शब्दों, मात्राओं, संयुक्ताक्षरों और वाक्यों को तुरंत गिनता है।",
    mr: "नमस्कार मित्रांनो! मराठी भाषा आणि देवनागरी लिपीतील शब्द, अक्षर आणि जोडाक्षरे अचूक मोजणे अत्यंत सोपे झाले आहे.\n\nस्पर्धा परीक्षा निबंध, बातमी लेखन किंवा पीडीएफ दस्तऐवजातील एकूण शब्दसंख्या तपासण्यासाठी हा टूल पूर्णपणे तुमच्या ब्राउझरमध्ये काम करतो."
  };

  function getI18n() {
    if (window.__WC_I18N && typeof window.__WC_I18N === "object") {
      return window.__WC_I18N;
    }
    var el = document.getElementById("i18n-data");
    if (el && el.textContent) {
      try {
        return JSON.parse(el.textContent);
      } catch (e) {
        return {};
      }
    }
    return {};
  }

  var I18N = getI18n();
  function tr(key, fallback) {
    return (I18N && typeof I18N[key] === "string" && I18N[key]) ? I18N[key] : fallback;
  }

  /* Shared Header: Theme, Mobile Nav, Language Switcher */
  function applyTheme(theme) {
    var root = document.documentElement;
    var isNight = theme === "night";
    root.setAttribute("data-theme", isNight ? "night" : "day");
    var sun = document.getElementById("icon-sun");
    var moon = document.getElementById("icon-moon");
    var btn = document.getElementById("theme-toggle");
    if (sun) sun.hidden = !isNight;
    if (moon) moon.hidden = isNight;
    if (btn) btn.setAttribute("aria-pressed", isNight ? "true" : "false");
  }

  function focusToolWorkspace() {
    var shell = document.getElementById("tool-shell");
    if (!shell) return false;
    var navToggle = document.getElementById("nav-toggle");
    var mainNav = document.getElementById("main-nav");
    if (mainNav && mainNav.classList.contains("is-open")) {
      mainNav.classList.remove("is-open");
      if (navToggle) navToggle.setAttribute("aria-expanded", "false");
    }
    try {
      shell.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      shell.scrollIntoView();
    }
    shell.classList.remove("tool-spotlight");
    void shell.offsetWidth;
    shell.classList.add("tool-spotlight");
    setTimeout(function () {
      shell.classList.remove("tool-spotlight");
    }, 1100);
    var wordsPanel = document.getElementById("calc-words-panel");
    var wordInput = document.getElementById("calc-word-input");
    var textArea = document.getElementById("wc-input");
    var target = (wordsPanel && !wordsPanel.hidden && wordInput) ? wordInput : textArea;
    if (target) {
      try {
        target.focus({ preventScroll: true });
      } catch (e) {
        target.focus();
      }
    }
    return true;
  }

  function initHeader() {
    var saved = "day";
    try {
      if (localStorage.getItem(THEME_KEY) === "night") saved = "night";
    } catch (e) {}
    applyTheme(saved);

    var themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var cur = document.documentElement.getAttribute("data-theme") === "night" ? "night" : "day";
        var next = cur === "night" ? "day" : "night";
        applyTheme(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (e) {}
      });
    }

    var navToggle = document.getElementById("nav-toggle");
    var mainNav = document.getElementById("main-nav");
    if (navToggle && mainNav) {
      navToggle.addEventListener("click", function () {
        var open = mainNav.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }

    var startBtn = document.getElementById("nav-start-btn");
    if (startBtn) {
      startBtn.addEventListener("click", function (e) {
        if (document.getElementById("tool-shell")) {
          e.preventDefault();
          focusToolWorkspace();
          if (window.history && window.history.replaceState) {
            try {
              window.history.replaceState(null, "", "#tool-shell");
            } catch (err) {}
          }
        }
      });
    }

    if (window.location.hash === "#tool-shell" && document.getElementById("tool-shell")) {
      setTimeout(focusToolWorkspace, 80);
    }

    var langSel = document.getElementById("lang-switcher");
    if (langSel) {
      langSel.addEventListener("change", function () {
        if (langSel.value) window.location.href = langSel.value;
      });
    }
  }

  var toastTimer = null;
  function showToast(msg, isError) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("is-error", !!isError);
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 3200);
  }

  function fmtNum(n) {
    return typeof n === "number" && isFinite(n) ? n.toLocaleString() : "0";
  }

  function setText(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = String(val);
  }

  function initStudio() {
    var shell = document.getElementById("tool-shell");
    if (!shell) return;

    var Engine = window.WordCounterEngine;
    if (!Engine) {
      showToast("WordCounter engine failed to load.", true);
      return;
    }

    var mainEl = document.getElementById("main-content");
    var pageMode = (mainEl && mainEl.getAttribute("data-page-mode")) || "studio";

    var textarea = document.getElementById("wc-input");
    var fileInput = document.getElementById("file-input");
    var dropZone = document.getElementById("drop-zone");
    var chkExcludeRefs = document.getElementById("chk-exclude-refs");
    var chkAutosave = document.getElementById("chk-autosave");
    var chkStopwords = document.getElementById("chk-filter-stopwords");
    var readingSlider = document.getElementById("reading-wpm-slider");
    var speakingSlider = document.getElementById("speaking-wpm-slider");
    var wppSelect = document.getElementById("words-per-page-select");
    var goalInput = document.getElementById("goal-target-input");
    var calcWordInput = document.getElementById("calc-word-input");

    var state = {
      wordMode: "standard",
      locale: pageMode === "hindi" ? "hi" : (pageMode === "marathi" ? "mr" : "auto"),
      excludeReferences: pageMode === "pdf",
      readingWpm: 238,
      speakingWpm: 130,
      wordsPerPage: 250,
      filterStopwords: true,
      densityNgram: 1,
      goalTarget: pageMode === "hindi" ? 300 : (pageMode === "marathi" ? 250 : 500),
      bentoTab: pageMode === "character" ? "limits" : (pageMode === "pdf" ? "pages" : "overview"),
      docResult: null,
      lastAnalysis: null,
      calcWpmPreset: 238
    };

    if (chkExcludeRefs) chkExcludeRefs.checked = state.excludeReferences;
    if (goalInput) goalInput.value = String(state.goalTarget);

    // Apply pageMode-specific visibility
    var devStrip = document.getElementById("devanagari-strip");
    var charStrip = document.getElementById("char-breakdown-strip");
    var calcDualBar = document.getElementById("calc-dual-bar");
    var calcWordsPanel = document.getElementById("calc-words-panel");
    var editorCard = document.getElementById("editor-card");

    if (charStrip && pageMode === "character") charStrip.hidden = false;
    if (devStrip && (pageMode === "hindi" || pageMode === "marathi")) devStrip.hidden = false;

    if (calcDualBar && pageMode === "reading") {
      calcDualBar.hidden = false;
    }

    // Auto-Save: strictly empty on first visit unless user explicitly enabled auto-save + saved text
    var autosaveOn = false;
    try {
      autosaveOn = localStorage.getItem(AUTOSAVE_FLAG_KEY) === "1";
      if (chkAutosave) chkAutosave.checked = autosaveOn;
      if (autosaveOn) {
        var savedDraft = localStorage.getItem(AUTOSAVE_TEXT_KEY) || "";
        if (savedDraft && textarea) {
          textarea.value = savedDraft;
        }
      } else if (textarea) {
        textarea.value = "";
      }
    } catch (e) {
      if (textarea) textarea.value = "";
    }

    function activateBentoTab(tabName) {
      state.bentoTab = tabName;
      var btns = document.querySelectorAll("#bento-tabs .bento-tab");
      for (var i = 0; i < btns.length; i++) {
        var match = btns[i].getAttribute("data-bento-tab") === tabName;
        btns[i].classList.toggle("is-active", match);
        btns[i].setAttribute("aria-selected", match ? "true" : "false");
      }
      var panels = ["overview", "density", "limits", "pages"];
      for (var j = 0; j < panels.length; j++) {
        var p = document.getElementById("panel-" + panels[j]);
        if (p) p.hidden = panels[j] !== tabName;
      }
    }

    function renderDensity(analysis) {
      var tbody = document.getElementById("density-tbody");
      if (!tbody) return;
      var key = state.densityNgram === 3 ? "threeWord" : (state.densityNgram === 2 ? "twoWord" : "oneWord");
      var list = (analysis.density && analysis.density[key]) || [];
      tbody.textContent = "";
      if (!list.length) {
        var trEmpty = document.createElement("tr");
        var tdEmpty = document.createElement("td");
        tdEmpty.colSpan = 3;
        tdEmpty.textContent = tr("msg_no_density", "Type or paste text to inspect keyword frequency.");
        trEmpty.appendChild(tdEmpty);
        tbody.appendChild(trEmpty);
        return;
      }
      var maxRows = Math.min(list.length, 15);
      for (var i = 0; i < maxRows; i++) {
        var item = list[i];
        var row = document.createElement("tr");
        var tdTerm = document.createElement("td");
        tdTerm.textContent = item.term;
        var tdCount = document.createElement("td");
        tdCount.textContent = fmtNum(item.count);
        var tdPct = document.createElement("td");
        tdPct.textContent = (typeof item.percent === "number" ? item.percent.toFixed(1) : item.percent) + "%";
        row.appendChild(tdTerm);
        row.appendChild(tdCount);
        row.appendChild(tdPct);
        tbody.appendChild(row);
      }
    }

    function renderPlatforms(analysis) {
      var grid = document.getElementById("platform-limits-grid");
      if (!grid) return;
      grid.textContent = "";
      var items = (analysis.platforms || []).slice();

      if (pageMode === "hindi") {
        items.unshift(
          { id: "ssc-300", label: "SSC / CPCT Passage (300 w)", limit: 300, unit: "words", used: analysis.words, remaining: 300 - analysis.words, percent: Math.min(100, Math.round((analysis.words / 300) * 100)), over: analysis.words > 300 },
          { id: "hi-500", label: "Hindi Essay Target (500 w)", limit: 500, unit: "words", used: analysis.words, remaining: 500 - analysis.words, percent: Math.min(100, Math.round((analysis.words / 500) * 100)), over: analysis.words > 500 }
        );
      } else if (pageMode === "marathi") {
        items.unshift(
          { id: "mpsc-150", label: "MPSC Short Answer (150 w)", limit: 150, unit: "words", used: analysis.words, remaining: 150 - analysis.words, percent: Math.min(100, Math.round((analysis.words / 150) * 100)), over: analysis.words > 150 },
          { id: "mpsc-400", label: "MPSC Essay Target (400 w)", limit: 400, unit: "words", used: analysis.words, remaining: 400 - analysis.words, percent: Math.min(100, Math.round((analysis.words / 400) * 100)), over: analysis.words > 400 }
        );
      } else if (pageMode === "character") {
        items.unshift(
          { id: "sms-160", label: "Standard SMS Segment (160 ch)", limit: 160, unit: "chars", used: analysis.charsWithSpaces, remaining: 160 - analysis.charsWithSpaces, percent: Math.min(100, Math.round((analysis.charsWithSpaces / 160) * 100)), over: analysis.charsWithSpaces > 160 }
        );
      }

      for (var i = 0; i < items.length; i++) {
        var p = items[i];
        var card = document.createElement("div");
        card.className = "limit-card" + (p.over ? " is-over" : "");

        var head = document.createElement("div");
        head.className = "limit-head";
        var lbl = document.createElement("span");
        lbl.textContent = p.label;
        var nums = document.createElement("span");
        nums.className = "limit-nums";
        nums.textContent = fmtNum(p.used) + " / " + fmtNum(p.limit) + " (" + (p.over ? ("+" + fmtNum(Math.abs(p.remaining))) : fmtNum(p.remaining) + " left") + ")";
        head.appendChild(lbl);
        head.appendChild(nums);

        var track = document.createElement("div");
        track.className = "limit-track";
        var fill = document.createElement("div");
        fill.className = "limit-fill";
        var pct = Math.max(0, Math.min(100, Number(p.percent) || 0));
        fill.style.width = pct + "%";
        track.appendChild(fill);

        card.appendChild(head);
        card.appendChild(track);
        grid.appendChild(card);
      }
    }

    function renderDocPages(docRes) {
      var tbody = document.getElementById("doc-pages-tbody");
      var summary = document.getElementById("doc-pages-summary");
      if (!tbody || !summary) return;
      tbody.textContent = "";
      if (!docRes || !docRes.pages || !docRes.pages.length) {
        summary.textContent = tr("msg_no_doc", "Drop or browse a PDF, DOCX, ODT, or TXT file to view per-page word counts.");
        return;
      }
      var msg = docRes.format.toUpperCase() + " (" + fmtNum(docRes.pageCount) + " pages)";
      if (docRes.warningMessage) {
        msg += " | " + docRes.warningMessage;
      }
      summary.textContent = msg;

      for (var i = 0; i < docRes.pages.length; i++) {
        var pg = docRes.pages[i];
        var trRow = document.createElement("tr");
        var tdPage = document.createElement("td");
        tdPage.textContent = String(pg.page);
        var tdWords = document.createElement("td");
        tdWords.textContent = fmtNum(pg.words);
        var tdChars = document.createElement("td");
        tdChars.textContent = fmtNum(pg.chars);
        var tdSnip = document.createElement("td");
        var cleanSnip = String(pg.text || "").replace(/\s+/g, " ").trim();
        tdSnip.textContent = cleanSnip.length > 72 ? cleanSnip.slice(0, 72) + "..." : (cleanSnip || "(empty page)");
        trRow.appendChild(tdPage);
        trRow.appendChild(tdWords);
        trRow.appendChild(tdChars);
        trRow.appendChild(tdSnip);
        tbody.appendChild(trRow);
      }
    }

    function updateGoalBar(words) {
      var target = Math.max(1, Number(state.goalTarget) || 500);
      var pct = Math.min(100, Math.round((words / target) * 100));
      var fill = document.getElementById("goal-progress-fill");
      var status = document.getElementById("goal-status-text");
      if (fill) {
        fill.style.width = pct + "%";
        fill.classList.toggle("is-done", words >= target);
      }
      if (status) {
        status.textContent = fmtNum(words) + " / " + fmtNum(target) + " (" + pct + "%)";
      }
    }

    function updateAnalysis() {
      var text = textarea ? textarea.value : "";
      var res = Engine.analyzeText(text, {
        mode: state.wordMode,
        locale: state.locale,
        readingWpm: state.readingWpm,
        speakingWpm: state.speakingWpm,
        wordsPerPage: state.wordsPerPage,
        excludeReferences: state.excludeReferences,
        filterStopwords: state.filterStopwords
      });
      state.lastAnalysis = res;

      setText("kpi-words", fmtNum(res.words));
      setText("kpi-chars", fmtNum(res.charsWithSpaces));
      setText("kpi-chars-nospace", fmtNum(res.charsNoSpaces));
      setText("kpi-sentences", fmtNum(res.sentences));
      setText("kpi-paragraphs", fmtNum(res.paragraphs));
      setText("kpi-reading-time", res.readingTimeLabel);

      // Character breakdown strip
      setText("cb-letters", fmtNum(res.letters));
      setText("cb-digits", fmtNum(res.digits));
      setText("cb-spaces", fmtNum(res.spaces));
      setText("cb-punct", fmtNum(res.punctuation));
      setText("cb-graphemes", fmtNum(res.unicodeLength));

      // Devanagari metrics (top strip + overview box)
      var dev = res.devanagari || {};
      if (devStrip) {
        devStrip.hidden = !(pageMode === "hindi" || pageMode === "marathi" || dev.hasDevanagari);
      }
      setText("dev-words", fmtNum(dev.devanagariWords || 0));
      setText("dev-akshars", fmtNum(dev.aksharClusters || 0));
      setText("dev-matras", fmtNum(dev.vowelMatras || 0));
      setText("dev-halants", fmtNum(dev.halants || 0));
      setText("dev-danda", fmtNum(dev.dandaSentences || 0));

      setText("dev-words-b", fmtNum(dev.devanagariWords || 0));
      setText("dev-akshars-b", fmtNum(dev.aksharClusters || 0));
      setText("dev-matras-b", fmtNum(dev.vowelMatras || 0));
      setText("dev-halants-b", fmtNum(dev.halants || 0));
      setText("dev-danda-b", fmtNum(dev.dandaSentences || 0));

      // References banner
      var refBanner = document.getElementById("ref-excluded-banner");
      if (refBanner) {
        if (state.excludeReferences && res.hasReferences && res.refWords > 0) {
          refBanner.hidden = false;
          refBanner.textContent = tr("msg_refs_excluded", "References excluded") + ": " + fmtNum(res.refWords) + " words (" + fmtNum(res.totalWordsIncludingRefs) + " total)";
        } else {
          refBanner.hidden = true;
        }
      }

      // Overview stats
      setText("stat-speaking-time", res.speakingTimeLabel);
      setText("stat-pages", String(res.exactPages || res.pages || 0));
      setText("stat-lines", fmtNum(res.lines));
      setText("stat-syllables", fmtNum(res.syllables));
      setText("stat-flesch", res.fleschScore + " (" + res.readabilityLabel + ")");
      setText("stat-avg-word", String(res.avgWordLength));
      setText("stat-avg-sent", String(res.avgWordsPerSentence));
      setText("stat-longest", res.longestWord || "-");
      setText("stat-unique", fmtNum(res.uniqueWords));
      setText("stat-diversity", res.lexicalDiversity + "%");

      // Mobile sticky bar
      setText("sticky-info", fmtNum(res.words) + " w | " + fmtNum(res.charsWithSpaces) + " ch | " + res.readingTimeLabel);

      updateGoalBar(res.words);
      renderDensity(res);
      renderPlatforms(res);

      if (chkAutosave && chkAutosave.checked) {
        try {
          localStorage.setItem(AUTOSAVE_TEXT_KEY, text);
        } catch (e) {}
      }
    }

    // Reading Time Calculator Dual Mode
    function updateWordCountCalculator() {
      if (!calcWordInput || !Engine.estimateFromWordCount) return;
      var wc = Math.max(0, parseInt(calcWordInput.value, 10) || 0);
      var est = Engine.estimateFromWordCount(wc, state.calcWpmPreset, state.speakingWpm);
      setText("calc-read-out", est.readingTimeLabel);
      setText("calc-speak-out", est.speakingTimeLabel);
      setText("calc-pages-500", String(est.pagesSingle500));
      setText("calc-pages-250", String(est.pagesDouble250));
    }

    var calcModeTextBtn = document.getElementById("calc-mode-text");
    var calcModeWordsBtn = document.getElementById("calc-mode-words");
    if (calcModeTextBtn && calcModeWordsBtn && calcWordsPanel && editorCard) {
      calcModeTextBtn.addEventListener("click", function () {
        calcModeTextBtn.classList.add("is-active");
        calcModeWordsBtn.classList.remove("is-active");
        calcWordsPanel.hidden = true;
        editorCard.hidden = false;
      });
      calcModeWordsBtn.addEventListener("click", function () {
        calcModeWordsBtn.classList.add("is-active");
        calcModeTextBtn.classList.remove("is-active");
        calcWordsPanel.hidden = false;
        editorCard.hidden = true;
        updateWordCountCalculator();
      });
    }

    if (calcWordInput) {
      calcWordInput.addEventListener("input", updateWordCountCalculator);
    }
    var wpmPresetBtns = document.querySelectorAll("#calc-wpm-presets .pill-btn");
    for (var wp = 0; wp < wpmPresetBtns.length; wp++) {
      wpmPresetBtns[wp].addEventListener("click", function () {
        var val = parseInt(this.getAttribute("data-wpm"), 10) || 238;
        state.calcWpmPreset = val;
        state.readingWpm = val;
        if (readingSlider) readingSlider.value = String(val);
        setText("reading-wpm-val", val + " WPM");
        for (var k = 0; k < wpmPresetBtns.length; k++) {
          wpmPresetBtns[k].classList.toggle("is-active", wpmPresetBtns[k] === this);
        }
        updateWordCountCalculator();
        updateAnalysis();
      });
    }

    // Textarea input, Undo stack, Paste & Live Selection Count
    var undoStack = [];
    var undoBtn = document.getElementById("btn-undo-text");
    var pasteBtn = document.getElementById("btn-paste-text");
    var selectionPill = document.getElementById("selection-pill");

    function pushUndoSnapshot(prevText) {
      if (typeof prevText !== "string") return;
      if (undoStack.length && undoStack[undoStack.length - 1] === prevText) return;
      undoStack.push(prevText);
      if (undoStack.length > 20) undoStack.shift();
      if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    }

    function updateSelectionPill() {
      if (!selectionPill || !textarea) return;
      var s = textarea.selectionStart || 0;
      var e = textarea.selectionEnd || 0;
      if (e <= s) {
        selectionPill.hidden = true;
        return;
      }
      var slice = textarea.value.slice(s, e);
      var selRes = Engine.analyzeText(slice, { mode: state.wordMode, locale: "auto" });
      selectionPill.textContent = tr("lbl_selected", "Selected") + ": " + fmtNum(selRes.words) + " w / " + fmtNum(selRes.charsWithSpaces) + " ch";
      selectionPill.hidden = false;
    }

    if (textarea) {
      textarea.addEventListener("input", function () {
        updateAnalysis();
        updateSelectionPill();
      });
      textarea.addEventListener("mouseup", updateSelectionPill);
      textarea.addEventListener("keyup", updateSelectionPill);
      textarea.addEventListener("select", updateSelectionPill);
      textarea.addEventListener("touchend", updateSelectionPill);
    }

    if (undoBtn) {
      undoBtn.addEventListener("click", function () {
        if (!textarea || undoStack.length === 0) return;
        textarea.value = undoStack.pop();
        undoBtn.disabled = undoStack.length === 0;
        textarea.focus();
        updateAnalysis();
        updateSelectionPill();
        showToast(tr("toast_undone", "Previous text restored."));
      });
    }

    if (pasteBtn) {
      pasteBtn.addEventListener("click", function () {
        if (!textarea) return;
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (clip) {
            if (typeof clip === "string" && clip.length > 0) {
              pushUndoSnapshot(textarea.value);
              textarea.value = clip;
              textarea.focus();
              updateAnalysis();
              updateSelectionPill();
              showToast(tr("toast_pasted", "Text pasted from clipboard."));
            } else {
              textarea.focus();
              showToast(tr("toast_paste_err", "Use Ctrl+V or long-press Paste inside the box."));
            }
          }).catch(function () {
            textarea.focus();
            showToast(tr("toast_paste_err", "Use Ctrl+V or long-press Paste inside the box."));
          });
        } else {
          textarea.focus();
          showToast(tr("toast_paste_err", "Use Ctrl+V or long-press Paste inside the box."));
        }
      });
    }

    // Sample pills
    var sampleBtns = [
      { id: "btn-sample-en", lang: "en" },
      { id: "btn-sample-hi", lang: "hi" },
      { id: "btn-sample-mr", lang: "mr" }
    ];
    for (var s = 0; s < sampleBtns.length; s++) {
      (function (item) {
        var btn = document.getElementById(item.id);
        if (btn) {
          btn.addEventListener("click", function () {
            if (textarea) {
              if (textarea.value) pushUndoSnapshot(textarea.value);
              textarea.value = SAMPLES[item.lang];
              textarea.focus();
              updateAnalysis();
              updateSelectionPill();
              if (calcWordsPanel && !calcWordsPanel.hidden && calcModeTextBtn) {
                calcModeTextBtn.click();
              }
            }
          });
        }
      })(sampleBtns[s]);
    }

    // Word mode toggle (Standard / MS Word)
    var btnStd = document.getElementById("btn-mode-standard");
    var btnMs = document.getElementById("btn-mode-msword");
    if (btnStd && btnMs) {
      btnStd.addEventListener("click", function () {
        state.wordMode = "standard";
        btnStd.classList.add("is-active");
        btnMs.classList.remove("is-active");
        btnStd.setAttribute("aria-pressed", "true");
        btnMs.setAttribute("aria-pressed", "false");
        updateAnalysis();
      });
      btnMs.addEventListener("click", function () {
        state.wordMode = "msword";
        btnMs.classList.add("is-active");
        btnStd.classList.remove("is-active");
        btnMs.setAttribute("aria-pressed", "true");
        btnStd.setAttribute("aria-pressed", "false");
        updateAnalysis();
      });
    }

    // Checkboxes: Exclude References, Auto-Save, Stopwords
    if (chkExcludeRefs) {
      chkExcludeRefs.addEventListener("change", function () {
        state.excludeReferences = chkExcludeRefs.checked;
        updateAnalysis();
      });
    }

    if (chkAutosave) {
      chkAutosave.addEventListener("change", function () {
        try {
          if (chkAutosave.checked) {
            localStorage.setItem(AUTOSAVE_FLAG_KEY, "1");
            localStorage.setItem(AUTOSAVE_TEXT_KEY, textarea ? textarea.value : "");
            showToast(tr("toast_autosave_on", "Auto-save enabled locally."));
          } else {
            localStorage.removeItem(AUTOSAVE_FLAG_KEY);
            localStorage.removeItem(AUTOSAVE_TEXT_KEY);
            showToast(tr("toast_autosave_off", "Auto-save turned off."));
          }
        } catch (e) {}
      });
    }

    if (chkStopwords) {
      chkStopwords.addEventListener("change", function () {
        state.filterStopwords = chkStopwords.checked;
        updateAnalysis();
      });
    }

    // Sliders & WPP
    if (readingSlider) {
      readingSlider.addEventListener("input", function () {
        state.readingWpm = parseInt(readingSlider.value, 10) || 238;
        setText("reading-wpm-val", state.readingWpm + " WPM");
        updateAnalysis();
      });
    }
    if (speakingSlider) {
      speakingSlider.addEventListener("input", function () {
        state.speakingWpm = parseInt(speakingSlider.value, 10) || 130;
        setText("speaking-wpm-val", state.speakingWpm + " WPM");
        updateWordCountCalculator();
        updateAnalysis();
      });
    }
    if (wppSelect) {
      wppSelect.addEventListener("change", function () {
        state.wordsPerPage = parseInt(wppSelect.value, 10) || 250;
        updateAnalysis();
      });
    }

    // Goal Presets & Input
    var goalBtns = document.querySelectorAll("#goal-presets .pill-btn");
    for (var g = 0; g < goalBtns.length; g++) {
      goalBtns[g].addEventListener("click", function () {
        var val = parseInt(this.getAttribute("data-goal"), 10) || 500;
        state.goalTarget = val;
        if (goalInput) goalInput.value = String(val);
        for (var j = 0; j < goalBtns.length; j++) {
          goalBtns[j].classList.toggle("is-active", goalBtns[j] === this);
        }
        updateGoalBar(state.lastAnalysis ? state.lastAnalysis.words : 0);
      });
    }
    if (goalInput) {
      goalInput.addEventListener("input", function () {
        state.goalTarget = Math.max(1, parseInt(goalInput.value, 10) || 500);
        updateGoalBar(state.lastAnalysis ? state.lastAnalysis.words : 0);
      });
    }

    // Bento Tabs
    var bentoBtns = document.querySelectorAll("#bento-tabs .bento-tab");
    for (var b = 0; b < bentoBtns.length; b++) {
      bentoBtns[b].addEventListener("click", function () {
        activateBentoTab(this.getAttribute("data-bento-tab"));
      });
    }

    // Density 1x / 2x / 3x pills
    var ngramBtns = document.querySelectorAll("#density-ngram-pills .pill-btn");
    for (var n = 0; n < ngramBtns.length; n++) {
      ngramBtns[n].addEventListener("click", function () {
        state.densityNgram = parseInt(this.getAttribute("data-ngram"), 10) || 1;
        for (var j = 0; j < ngramBtns.length; j++) {
          ngramBtns[j].classList.toggle("is-active", ngramBtns[j] === this);
        }
        if (state.lastAnalysis) renderDensity(state.lastAnalysis);
      });
    }

    // Case & Cleanup Toolbar
    var caseActions = [
      { id: "btn-case-upper", act: "upper" },
      { id: "btn-case-lower", act: "lower" },
      { id: "btn-case-title", act: "title" },
      { id: "btn-case-sentence", act: "sentence" },
      { id: "btn-clean-spaces", act: "clean_spaces" },
      { id: "btn-strip-empty", act: "strip_empty" }
    ];
    for (var c = 0; c < caseActions.length; c++) {
      (function (item) {
        var btn = document.getElementById(item.id);
        if (btn) {
          btn.addEventListener("click", function () {
            if (!textarea || !textarea.value) return;
            pushUndoSnapshot(textarea.value);
            textarea.value = Engine.transformText(textarea.value, item.act);
            updateAnalysis();
            updateSelectionPill();
          });
        }
      })(caseActions[c]);
    }

    function copyCurrentText() {
      var txt = textarea ? textarea.value : "";
      if (!txt) {
        showToast(tr("toast_empty", "Nothing to copy yet."), true);
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          showToast(tr("toast_copied", "Text copied to clipboard."));
        }).catch(function () {
          showToast(tr("toast_copy_err", "Clipboard permission blocked."), true);
        });
      }
    }

    var copyBtn = document.getElementById("btn-copy-text");
    var stickyCopyBtn = document.getElementById("sticky-copy-btn");
    if (copyBtn) copyBtn.addEventListener("click", copyCurrentText);
    if (stickyCopyBtn) stickyCopyBtn.addEventListener("click", copyCurrentText);

    function triggerDownload(filename, content, mime) {
      var blob = new Blob([content], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    var exportTxtBtn = document.getElementById("btn-export-txt");
    if (exportTxtBtn) {
      exportTxtBtn.addEventListener("click", function () {
        var txt = textarea ? textarea.value : "";
        if (!txt) {
          showToast(tr("toast_empty", "Type or upload text before exporting."), true);
          return;
        }
        triggerDownload("wordcounter-text.txt", txt, "text/plain;charset=utf-8");
      });
    }

    var exportRepBtn = document.getElementById("btn-export-report");
    if (exportRepBtn) {
      exportRepBtn.addEventListener("click", function () {
        var r = state.lastAnalysis;
        if (!r) return;
        var lines = [
          "WordCounter Studio Report",
          "Mode: " + state.wordMode + (state.excludeReferences ? " (References Excluded)" : ""),
          "Words: " + r.words,
          "Characters (with spaces): " + r.charsWithSpaces,
          "Characters (no spaces): " + r.charsNoSpaces,
          "Sentences: " + r.sentences,
          "Paragraphs: " + r.paragraphs,
          "Pages (" + state.wordsPerPage + " wpp): " + r.exactPages,
          "Reading Time (" + state.readingWpm + " WPM): " + r.readingTimeLabel,
          "Speaking Time (" + state.speakingWpm + " WPM): " + r.speakingTimeLabel,
          "Flesch Reading Ease: " + r.fleschScore + " (" + r.readabilityLabel + ")"
        ];
        if (r.devanagari && r.devanagari.hasDevanagari) {
          lines.push("Devanagari Words: " + r.devanagari.devanagariWords);
          lines.push("Akshar Grapheme Clusters: " + r.devanagari.aksharClusters);
          lines.push("Vowel Matras: " + r.devanagari.vowelMatras);
          lines.push("Halants: " + r.devanagari.halants);
        }
        triggerDownload("wordcounter-report.txt", lines.join("\n"), "text/plain;charset=utf-8");
      });
    }

    var clearTextBtn = document.getElementById("btn-clear-text");
    var clearDocBtn = document.getElementById("btn-clear-doc");
    function resetDocumentState() {
      state.docResult = null;
      setText("upload-badge", "PDF / DOCX / TXT");
      setText("upload-status", tr("drop_hint", "Drop PDF, DOCX, ODT, or TXT here. 100% processed in browser."));
      if (clearDocBtn) clearDocBtn.hidden = true;
      if (fileInput) fileInput.value = "";
      renderDocPages(null);
    }

    if (clearTextBtn) {
      clearTextBtn.addEventListener("click", function () {
        if (textarea && textarea.value) pushUndoSnapshot(textarea.value);
        if (textarea) textarea.value = "";
        try {
          localStorage.removeItem(AUTOSAVE_TEXT_KEY);
        } catch (e) {}
        resetDocumentState();
        updateAnalysis();
        updateSelectionPill();
        showToast(tr("toast_cleared", "Editor cleared."));
      });
    }
    if (clearDocBtn) {
      clearDocBtn.addEventListener("click", resetDocumentState);
    }

    // PDF / DOCX / ODT / TXT Upload Handler
    async function handleFile(file) {
      if (!file) return;
      setText("upload-badge", "PARSING...");
      setText("upload-status", file.name);
      try {
        var buf = await file.arrayBuffer();
        var res = await Engine.extractDocumentText(new Uint8Array(buf), file.name);
        state.docResult = res;
        var fmt = (res.format || "DOC").toUpperCase();
        setText("upload-badge", fmt + " | " + res.pageCount + " pg");
        if (res.warning) {
          setText("upload-status", file.name + ": " + (res.warningMessage || res.warning));
          showToast(res.warningMessage || res.warning, true);
        } else {
          setText("upload-status", file.name + " loaded locally (" + fmtNum(res.pageCount) + " pages).");
          showToast(file.name + " extracted locally.");
        }
        if (clearDocBtn) clearDocBtn.hidden = false;
        if (textarea) {
          textarea.value = res.text || "";
          if (calcWordsPanel && !calcWordsPanel.hidden && calcModeTextBtn) {
            calcModeTextBtn.click();
          }
        }
        renderDocPages(res);
        updateAnalysis();
        if (res.pages && res.pages.length > 0 && pageMode === "pdf") {
          activateBentoTab("pages");
        }
      } catch (err) {
        setText("upload-badge", "ERROR");
        setText("upload-status", tr("toast_err_file", "Could not read file. Use PDF, DOCX, ODT, or TXT."));
        showToast(tr("toast_err_file", "Could not read file."), true);
      }
    }

    var browseBtn = document.getElementById("btn-browse-file");
    if (browseBtn && fileInput) {
      browseBtn.addEventListener("click", function () {
        fileInput.click();
      });
      fileInput.addEventListener("change", function () {
        if (fileInput.files && fileInput.files[0]) {
          handleFile(fileInput.files[0]);
        }
      });
    }

    if (dropZone) {
      dropZone.addEventListener("dragover", function (e) {
        e.preventDefault();
        dropZone.classList.add("is-dragover");
      });
      dropZone.addEventListener("dragleave", function () {
        dropZone.classList.remove("is-dragover");
      });
      dropZone.addEventListener("drop", function (e) {
        e.preventDefault();
        dropZone.classList.remove("is-dragover");
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleFile(e.dataTransfer.files[0]);
        }
      });
    }

    activateBentoTab(state.bentoTab);
    renderDocPages(null);
    updateAnalysis();
    updateWordCountCalculator();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeader();
    initStudio();
  });
})();

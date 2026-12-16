/*!
 * WordCounterEngine - Zero-Dependency Client-Side Text & Document Analysis Engine
 * Uses Intl.Segmenter (word + grapheme + sentence) with script-aware fallbacks,
 * Devanagari Akshar cluster analysis, dual Standard/MS-Word counting modes,
 * Academic Reference stripping, and pure-JS TXT/DOCX/ODT/PDF text extraction.
 * Exports UMD: window.WordCounterEngine (Browser) / module.exports (Node)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WordCounterEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DEFAULT_READING_WPM = 238;
  var DEFAULT_SPEAKING_WPM = 130;
  var DEFAULT_WORDS_PER_PAGE = 250;

  var STOPWORDS = new Set([
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
    'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
    'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
    'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
    'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
    'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more',
    'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
    'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
    'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs',
    'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
    'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when',
    'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you',
    'your', 'yours', 'yourself', 'yourselves',
    /* Hindi stopwords */
    'का', 'की', 'के', 'को', 'में', 'से', 'पर', 'है', 'हैं', 'था', 'थे', 'थी',
    'और', 'एक', 'यह', 'वह', 'इस', 'उस', 'ने', 'भी', 'तो', 'ही', 'जो', 'कि',
    'हूँ', 'हो', 'कर', 'किया', 'लिए', 'साथ', 'नहीं', 'या', 'गया', 'रहा', 'रही', 'रहे',
    /* Marathi stopwords */
    'आणि', 'हे', 'हा', 'ही', 'ते', 'ती', 'तो', 'आहे', 'आहेत', 'होता', 'होती', 'होते',
    'चा', 'ची', 'चे', 'च्या', 'ला', 'ना', 'मध्ये', 'वर', 'पासून', 'किंवा', 'पण', 'तर',
    'एक', 'या', 'त्या', 'असते', 'असतात', 'नाही', 'केले', 'करून', 'साठी', 'मी', 'आम्ही', 'तुम्ही'
  ]);

  var PLATFORMS = [
    { id: 'google_meta_title', label: 'Google Meta Title', limit: 60, unit: 'chars' },
    { id: 'google_meta_desc', label: 'Google Meta Description', limit: 160, unit: 'chars' },
    { id: 'x_twitter', label: 'X / Twitter Post', limit: 280, unit: 'chars' },
    { id: 'linkedin_post', label: 'LinkedIn Post', limit: 3000, unit: 'chars' },
    { id: 'instagram_caption', label: 'Instagram Caption', limit: 2200, unit: 'chars' },
    { id: 'youtube_title', label: 'YouTube Title', limit: 100, unit: 'chars' },
    { id: 'ielts_task_1', label: 'IELTS Task 1', limit: 150, unit: 'words' },
    { id: 'ielts_task_2', label: 'IELTS Task 2', limit: 250, unit: 'words' },
    { id: 'common_app', label: 'Common App Essay', limit: 650, unit: 'words' },
    { id: 'upsc_mains', label: 'UPSC Mains Answer', limit: 250, unit: 'words' }
  ];

  var DEVANAGARI_TEST_RE = /[\u0900-\u097F]/;
  var DEVANAGARI_MATRA_RE = /[\u093A-\u093B\u093E-\u094C\u094E-\u094F\u0955-\u0957\u0962-\u0963]/g;
  var DEVANAGARI_HALANT_RE = /\u094D/g;
  var DEVANAGARI_DANDA_RE = /[\u0964\u0965]+/g;
  var DEVANAGARI_AKSHAR_RE = /(?:[\u0915-\u0939\u0958-\u095F\u0978-\u097F]\u093C?(?:\u094D[\u200C\u200D]?[\u0915-\u0939\u0958-\u095F\u0978-\u097F]\u093C?)*(?:\u094D|[\u093A-\u093B\u093E-\u094C\u094E-\u094F\u0955-\u0957\u0962-\u0963]*)|[\u0904-\u0914\u0950\u0960-\u0961\u0972-\u0977])[\u0900-\u0903\u0951-\u0954]*/g;

  var REF_HEADING_RE = /^\s*(?:#{1,6}\s*)?(?:References|Bibliography|Works Cited|Reference List|संदर्भ ग्रंथ|संदर्भ सूची|संदर्भ)\s*:?\s*$/i;
  var ABBREV_END_RE = /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|Fig|No|Vol|Inc|Ltd|e\.g|i\.e|U\.S|U\.K)\.$/i;

  var HAS_INTL_SEGMENTER = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function';
  var segmenterCache = Object.create(null);

  function getSegmenter(locale, granularity) {
    if (!HAS_INTL_SEGMENTER) return null;
    var loc = locale || 'en';
    var key = loc + '|' + granularity;
    if (segmenterCache[key]) return segmenterCache[key];
    try {
      var seg = new Intl.Segmenter(loc, { granularity: granularity });
      segmenterCache[key] = seg;
      return seg;
    } catch (e) {
      var fallbackKey = 'en|' + granularity;
      if (!segmenterCache[fallbackKey]) {
        segmenterCache[fallbackKey] = new Intl.Segmenter('en', { granularity: granularity });
      }
      return segmenterCache[fallbackKey];
    }
  }

  function resolveLocale(text, requestedLocale) {
    if (requestedLocale && requestedLocale !== 'auto') {
      return String(requestedLocale);
    }
    if (DEVANAGARI_TEST_RE.test(text)) return 'hi';
    if (/[\u4E00-\u9FFF\u3040-\u30FF]/.test(text)) return 'ja';
    if (/[\u0600-\u06FF]/.test(text)) return 'ar';
    return 'en';
  }

  /* ========================================================================
     1. Reference Section Stripping
     ======================================================================== */
  function stripReferences(text) {
    var str = text == null ? '' : String(text);
    if (!str) {
      return { bodyText: '', refText: '', hasReferences: false, refHeading: '' };
    }
    var lines = str.split(/\r\n|\r|\n/);
    var matchIdx = -1;
    var matchedHeading = '';

    for (var i = lines.length - 1; i >= 0; i -= 1) {
      var line = lines[i];
      if (REF_HEADING_RE.test(line)) {
        matchIdx = i;
        matchedHeading = line.trim().replace(/^#{1,6}\s*/, '').replace(/\s*:$/, '').trim();
        break;
      }
    }

    if (matchIdx === -1) {
      return {
        bodyText: str,
        refText: '',
        hasReferences: false,
        refHeading: ''
      };
    }

    var bodyText = lines.slice(0, matchIdx).join('\n').replace(/\n+$/, '');
    var refText = lines.slice(matchIdx).join('\n');
    return {
      bodyText: bodyText,
      refText: refText,
      hasReferences: true,
      refHeading: matchedHeading
    };
  }

  /* ========================================================================
     2. Tokenization (Words, Graphemes, Sentences)
     ======================================================================== */
  function tokenizeWords(text, mode, locale) {
    if (!text) return [];
    var isMsWord = mode === 'msword';
    var seg = getSegmenter(locale, 'word');

    if (seg) {
      var raw = Array.from(seg.segment(text));

      if (!isMsWord) {
        var stdTokens = [];
        for (var i = 0; i < raw.length; i += 1) {
          if (raw[i].isWordLike) stdTokens.push(raw[i].segment);
        }
        return stdTokens;
      }

      /* MS Word / Google Docs compound rules: adjacent word segments joined by - or / */
      var msTokens = [];
      var idx = 0;
      while (idx < raw.length) {
        var cur = raw[idx];
        if (!cur.isWordLike) {
          idx += 1;
          continue;
        }
        var combined = cur.segment;
        while (idx + 2 < raw.length) {
          var sep = raw[idx + 1];
          var nxt = raw[idx + 2];
          if (!sep.isWordLike && (sep.segment === '-' || sep.segment === '/' || sep.segment === '\u2010') && nxt.isWordLike) {
            combined += sep.segment + nxt.segment;
            idx += 2;
          } else {
            break;
          }
        }
        msTokens.push(combined);
        idx += 1;
      }
      return msTokens;
    }

    /* Script-aware regex fallback when Intl.Segmenter is unavailable */
    var fallbackRe = isMsWord
      ? /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{L}\p{M}\p{N}]+(?:['\u2019\u002d/][\p{L}\p{M}\p{N}]+)*/gu
      : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{L}\p{M}\p{N}]+(?:['\u2019][\p{L}\p{M}\p{N}]+)*/gu;
    return text.match(fallbackRe) || [];
  }

  function segmentGraphemes(text, locale) {
    if (!text) return [];
    var seg = getSegmenter(locale, 'grapheme');
    if (seg) {
      var segs = Array.from(seg.segment(text));
      var out = [];
      for (var i = 0; i < segs.length; i += 1) {
        out.push(segs[i].segment);
      }
      return out;
    }
    return Array.from(text);
  }

  function countSentences(text, locale) {
    var trimmed = text.trim();
    if (!trimmed) return 0;

    var seg = getSegmenter(locale, 'sentence');
    if (seg) {
      var segList = Array.from(seg.segment(trimmed));
      var rawSegs = [];
      for (var k = 0; k < segList.length; k += 1) {
        var s = segList[k].segment.trim();
        if (s && /[\p{L}\p{N}]/u.test(s)) {
          rawSegs.push(s);
        }
      }
      if (rawSegs.length === 0) return 0;
      var mergedCount = 0;
      for (var i = 0; i < rawSegs.length; i += 1) {
        var part = rawSegs[i];
        if (i + 1 < rawSegs.length && ABBREV_END_RE.test(part)) {
          continue;
        }
        mergedCount += 1;
      }
      return Math.max(1, mergedCount);
    }

    var parts = trimmed.split(/(?<=[.!?।\u0965。！？؟])\s+/u);
    var count = 0;
    for (var j = 0; j < parts.length; j += 1) {
      if (parts[j] && /[\p{L}\p{N}]/u.test(parts[j])) {
        count += 1;
      }
    }
    return Math.max(1, count);
  }

  /* ========================================================================
     3. Syllables, Readability & Devanagari Metrics
     ======================================================================== */
  function countDevanagariAkshars(str) {
    if (!str || !DEVANAGARI_TEST_RE.test(str)) return 0;
    var matches = str.match(DEVANAGARI_AKSHAR_RE);
    return matches ? matches.length : 0;
  }

  function countWordSyllables(word) {
    if (!word) return 0;
    if (DEVANAGARI_TEST_RE.test(word)) {
      var akshars = countDevanagariAkshars(word);
      return Math.max(1, akshars);
    }
    if (/[\u4E00-\u9FFF\u3040-\u30FF]/.test(word)) {
      return Math.max(1, Array.from(word).length);
    }
    var clean = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return 1;
    if (clean.length <= 3) return 1;
    clean = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    clean = clean.replace(/^y/, '');
    var groups = clean.match(/[aeiouy]{1,2}/g);
    return groups ? Math.max(1, groups.length) : 1;
  }

  function getReadabilityLabel(score, wordCount) {
    if (wordCount === 0) return 'N/A';
    if (score >= 90) return 'Very Easy (5th grade)';
    if (score >= 80) return 'Easy (6th grade)';
    if (score >= 70) return 'Fairly Easy (7th grade)';
    if (score >= 60) return 'Standard (8th to 9th grade)';
    if (score >= 50) return 'Fairly Difficult (High School)';
    if (score >= 30) return 'Difficult (College)';
    return 'Very Difficult (Graduate)';
  }

  function computeDevanagariMetrics(text, wordTokens) {
    var hasDev = DEVANAGARI_TEST_RE.test(text);
    if (!hasDev) {
      return {
        hasDevanagari: false,
        devanagariWords: 0,
        aksharClusters: 0,
        vowelMatras: 0,
        halants: 0,
        dandaSentences: 0
      };
    }
    var devWords = 0;
    for (var i = 0; i < wordTokens.length; i += 1) {
      if (DEVANAGARI_TEST_RE.test(wordTokens[i])) devWords += 1;
    }
    var akshars = countDevanagariAkshars(text);
    var matraMatches = text.match(DEVANAGARI_MATRA_RE);
    var halantMatches = text.match(DEVANAGARI_HALANT_RE);
    var dandaMatches = text.match(DEVANAGARI_DANDA_RE);
    return {
      hasDevanagari: true,
      devanagariWords: devWords,
      aksharClusters: akshars,
      vowelMatras: matraMatches ? matraMatches.length : 0,
      halants: halantMatches ? halantMatches.length : 0,
      dandaSentences: dandaMatches ? dandaMatches.length : 0
    };
  }

  function computeDensity(wordTokens, filterStopwords) {
    var total = wordTokens.length;
    if (total === 0) {
      return { oneWord: [], twoWord: [], threeWord: [] };
    }

    var lowered = [];
    for (var i = 0; i < total; i += 1) {
      lowered.push(wordTokens[i].toLowerCase());
    }

    function topNgrams(n, limit) {
      var counts = Object.create(null);
      for (var k = 0; k <= lowered.length - n; k += 1) {
        var slice = lowered.slice(k, k + n);
        if (filterStopwords) {
          if (n === 1) {
            if (STOPWORDS.has(slice[0])) continue;
          } else if (STOPWORDS.has(slice[0]) || STOPWORDS.has(slice[slice.length - 1])) {
            continue;
          }
        }
        var term = slice.join(' ');
        counts[term] = (counts[term] || 0) + 1;
      }

      var items = [];
      var keys = Object.keys(counts);
      for (var j = 0; j < keys.length; j += 1) {
        var t = keys[j];
        var c = counts[t];
        items.push({
          term: t,
          count: c,
          percent: Number(((c / total) * 100).toFixed(1))
        });
      }
      items.sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return a.term < b.term ? -1 : (a.term > b.term ? 1 : 0);
      });
      return items.slice(0, limit);
    }

    return {
      oneWord: topNgrams(1, 15),
      twoWord: topNgrams(2, 15),
      threeWord: topNgrams(3, 15)
    };
  }

  /* ========================================================================
     4. Duration Formatting & Reading Time Estimator
     ======================================================================== */
  function formatDuration(seconds) {
    var sec = Math.max(0, Math.round(Number(seconds) || 0));
    if (sec < 3600) {
      var mins = Math.floor(sec / 60);
      var rem = sec % 60;
      return mins + ' min ' + rem + ' sec';
    }
    var hrs = Math.floor(sec / 3600);
    var remMins = Math.floor((sec % 3600) / 60);
    var remSecs = sec % 60;
    return hrs + ' hr ' + remMins + ' min ' + remSecs + ' sec';
  }

  function estimateFromWordCount(wordCount, readingWpm, speakingWpm) {
    var wc = Math.max(0, Math.round(Number(wordCount) || 0));
    var rWpm = Number(readingWpm) > 0 ? Number(readingWpm) : DEFAULT_READING_WPM;
    var sWpm = Number(speakingWpm) > 0 ? Number(speakingWpm) : DEFAULT_SPEAKING_WPM;

    var readingSeconds = wc > 0 ? Math.max(1, Math.round((wc / rWpm) * 60)) : 0;
    var speakingSeconds = wc > 0 ? Math.max(1, Math.round((wc / sWpm) * 60)) : 0;

    return {
      wordCount: wc,
      readingSeconds: readingSeconds,
      speakingSeconds: speakingSeconds,
      readingTimeLabel: formatDuration(readingSeconds),
      speakingTimeLabel: formatDuration(speakingSeconds),
      pagesSingle500: wc > 0 ? Number((wc / 500).toFixed(2)) : 0,
      pagesDouble250: wc > 0 ? Number((wc / 250).toFixed(2)) : 0
    };
  }

  /* ========================================================================
     5. Main Text Analyzer
     ======================================================================== */
  function analyzeText(text, opts) {
    var rawText = text == null ? '' : String(text);
    var options = opts || {};
    var mode = options.mode === 'msword' ? 'msword' : 'standard';
    var readingWpm = Number(options.readingWpm) > 0 ? Number(options.readingWpm) : DEFAULT_READING_WPM;
    var speakingWpm = Number(options.speakingWpm) > 0 ? Number(options.speakingWpm) : DEFAULT_SPEAKING_WPM;
    var wordsPerPage = Number(options.wordsPerPage) > 0 ? Number(options.wordsPerPage) : DEFAULT_WORDS_PER_PAGE;
    var excludeReferences = Boolean(options.excludeReferences);
    var filterStopwords = options.filterStopwords === undefined ? true : Boolean(options.filterStopwords);

    var stripped = stripReferences(rawText);
    var hasReferences = stripped.hasReferences;
    var activeText = (excludeReferences && hasReferences) ? stripped.bodyText : rawText;

    var loc = resolveLocale(rawText, options.locale);
    var allWordTokens = tokenizeWords(rawText, mode, loc);
    var totalWordsIncludingRefs = allWordTokens.length;

    var activeWordTokens = (excludeReferences && hasReferences)
      ? tokenizeWords(activeText, mode, loc)
      : allWordTokens;

    var refWords = 0;
    if (hasReferences) {
      var bodyTokensLen = excludeReferences
        ? activeWordTokens.length
        : tokenizeWords(stripped.bodyText, mode, loc).length;
      refWords = Math.max(0, totalWordsIncludingRefs - bodyTokensLen);
    }

    var words = activeWordTokens.length;
    var unicodeLength = activeText.length;
    var graphemes = segmentGraphemes(activeText, loc);
    var charsWithSpaces = graphemes.length;

    var spaces = 0;
    var letters = 0;
    var digits = 0;
    var punctuation = 0;

    for (var g = 0; g < graphemes.length; g += 1) {
      var ch = graphemes[g];
      if (/^\s+$/u.test(ch)) {
        spaces += 1;
      } else if (/\p{L}/u.test(ch)) {
        letters += 1;
      } else if (/^\p{N}+$/u.test(ch)) {
        digits += 1;
      } else if (/^\p{P}+$/u.test(ch)) {
        punctuation += 1;
      }
    }

    var charsNoSpaces = charsWithSpaces - spaces;
    var lines = activeText.length === 0 ? 0 : activeText.split(/\r\n|\r|\n/).length;
    var trimmedActive = activeText.trim();
    var paragraphs = trimmedActive.length === 0
      ? 0
      : trimmedActive.split(/\r?\n+/).filter(function (p) { return p.trim().length > 0; }).length;

    var sentences = countSentences(activeText, loc);
    var exactPages = words > 0 ? Number((words / wordsPerPage).toFixed(2)) : 0;
    var pages = words > 0 ? Math.max(1, Math.ceil(words / wordsPerPage)) : 0;

    var readingSeconds = words > 0 ? Math.max(1, Math.round((words / readingWpm) * 60)) : 0;
    var speakingSeconds = words > 0 ? Math.max(1, Math.round((words / speakingWpm) * 60)) : 0;
    var readingTimeLabel = formatDuration(readingSeconds);
    var speakingTimeLabel = formatDuration(speakingSeconds);

    var totalWordGraphemes = 0;
    var longestWord = '';
    var longestWordLen = 0;
    var syllables = 0;
    var uniqueSet = new Set();

    for (var w = 0; w < words; w += 1) {
      var tok = activeWordTokens[w];
      var tokGraphemeLen = segmentGraphemes(tok, loc).length;
      totalWordGraphemes += tokGraphemeLen;
      if (tokGraphemeLen > longestWordLen) {
        longestWordLen = tokGraphemeLen;
        longestWord = tok;
      }
      syllables += countWordSyllables(tok);
      uniqueSet.add(tok.toLowerCase());
    }

    var avgWordLength = words > 0 ? Number((totalWordGraphemes / words).toFixed(2)) : 0;
    var avgWordsPerSentence = sentences > 0 ? Number((words / sentences).toFixed(2)) : 0;
    var uniqueWords = uniqueSet.size;
    var lexicalDiversity = words > 0 ? Number(((uniqueWords / words) * 100).toFixed(1)) : 0;

    var fleschScore = 0;
    if (words > 0 && sentences > 0) {
      var rawFlesch = 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words);
      fleschScore = Number(Math.max(0, Math.min(100, rawFlesch)).toFixed(1));
    }
    var readabilityLabel = getReadabilityLabel(fleschScore, words);

    var devanagari = computeDevanagariMetrics(activeText, activeWordTokens);
    var density = computeDensity(activeWordTokens, filterStopwords);

    var platforms = [];
    for (var p = 0; p < PLATFORMS.length; p += 1) {
      var pf = PLATFORMS[p];
      var used = pf.unit === 'words' ? words : charsWithSpaces;
      var remaining = pf.limit - used;
      var pct = Math.round((used / pf.limit) * 100);
      platforms.push({
        id: pf.id,
        label: pf.label,
        limit: pf.limit,
        unit: pf.unit,
        used: used,
        remaining: remaining,
        percent: pct,
        over: used > pf.limit
      });
    }

    return {
      words: words,
      totalWordsIncludingRefs: totalWordsIncludingRefs,
      refWords: refWords,
      hasReferences: hasReferences,
      charsWithSpaces: charsWithSpaces,
      charsNoSpaces: charsNoSpaces,
      unicodeLength: unicodeLength,
      letters: letters,
      digits: digits,
      spaces: spaces,
      punctuation: punctuation,
      sentences: sentences,
      paragraphs: paragraphs,
      lines: lines,
      pages: pages,
      exactPages: exactPages,
      readingSeconds: readingSeconds,
      speakingSeconds: speakingSeconds,
      readingTimeLabel: readingTimeLabel,
      speakingTimeLabel: speakingTimeLabel,
      avgWordLength: avgWordLength,
      avgWordsPerSentence: avgWordsPerSentence,
      longestWord: longestWord,
      syllables: syllables,
      fleschScore: fleschScore,
      readabilityLabel: readabilityLabel,
      uniqueWords: uniqueWords,
      lexicalDiversity: lexicalDiversity,
      devanagari: devanagari,
      density: density,
      platforms: platforms
    };
  }

  /* ========================================================================
     6. Text Transformations
     ======================================================================== */
  function transformText(text, action) {
    var str = text == null ? '' : String(text);
    if (!str) return '';

    switch (action) {
      case 'upper':
        return str.toUpperCase();
      case 'lower':
        return str.toLowerCase();
      case 'title':
        return str.toLowerCase().replace(/(^|[\s\u002d/("'\[])(\p{L})/gu, function (_, prefix, ch) {
          return prefix + ch.toUpperCase();
        });
      case 'sentence':
        return str.toLowerCase().replace(/(^|(?:[.!?।\u0965]|\r?\n)+\s*)(\p{L})/gu, function (_, prefix, ch) {
          return prefix + ch.toUpperCase();
        });
      case 'clean_spaces': {
        var normLines = str.split(/\r\n|\r|\n/).map(function (ln) {
          return ln.replace(/[ \t]+/g, ' ').trim();
        });
        return normLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      }
      case 'strip_empty':
        return str
          .split(/\r\n|\r|\n/)
          .filter(function (ln) { return ln.trim().length > 0; })
          .join('\n');
      default:
        return str;
    }
  }

  /* ========================================================================
     7. Byte Helpers & Inflate (Browser DecompressionStream + Node zlib)
     ======================================================================== */
  function toUint8Array(input) {
    if (!input) return new Uint8Array(0);
    if (input instanceof Uint8Array) return input;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    }
    return new Uint8Array(input);
  }

  function concatBytes(parts) {
    var total = 0;
    for (var i = 0; i < parts.length; i += 1) total += parts[i].length;
    var out = new Uint8Array(total);
    var pos = 0;
    for (var j = 0; j < parts.length; j += 1) {
      out.set(parts[j], pos);
      pos += parts[j].length;
    }
    return out;
  }

  function asciiBytes(str) {
    var s = String(str);
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i += 1) {
      out[i] = s.charCodeAt(i) & 0xff;
    }
    return out;
  }

  function bytesToLatin1(u8, start, end) {
    var s = start == null ? 0 : Math.max(0, start);
    var e = end == null ? u8.length : Math.min(u8.length, end);
    var out = '';
    var chunk = 16384;
    for (var i = s; i < e; i += chunk) {
      var stop = Math.min(e, i + chunk);
      out += String.fromCharCode.apply(null, u8.subarray(i, stop));
    }
    return out;
  }

  function decodeUtf8(u8) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8', { fatal: false }).decode(u8);
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString('utf8');
    }
    return decodeURIComponent(escape(bytesToLatin1(u8, 0, u8.length)));
  }

  function decodeUtf16BE(u8) {
    var out = '';
    for (var i = 0; i + 1 < u8.length; i += 2) {
      var code = (u8[i] << 8) | u8[i + 1];
      out += String.fromCharCode(code);
    }
    return out;
  }

  function decodeUtf16LE(u8) {
    var out = '';
    for (var i = 0; i + 1 < u8.length; i += 2) {
      var code = u8[i] | (u8[i + 1] << 8);
      out += String.fromCharCode(code);
    }
    return out;
  }

  function getNodeZlib() {
    if (typeof require === 'function') {
      try {
        return require('zlib');
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  async function runStreamTransform(u8, createStreamFn) {
    var stream = createStreamFn();
    var writer = stream.writable.getWriter();
    writer.write(u8).catch(function () {});
    writer.close().catch(function () {});
    var reader = stream.readable.getReader();
    var chunks = [];
    try {
      while (true) {
        var res = await reader.read();
        if (res.done) break;
        if (res.value && res.value.length) chunks.push(res.value);
      }
    } catch (err) {
      if (chunks.length === 0) throw err;
    }
    return concatBytes(chunks);
  }

  async function inflateDeflate(u8) {
    var zlib = getNodeZlib();
    if (zlib) {
      try {
        return toUint8Array(zlib.inflateSync(u8));
      } catch (e1) {
        try {
          return toUint8Array(zlib.inflateRawSync(u8));
        } catch (e2) {
          /* fall through to DecompressionStream */
        }
      }
    }
    if (typeof DecompressionStream !== 'undefined') {
      try {
        return await runStreamTransform(u8, function () {
          return new DecompressionStream('deflate');
        });
      } catch (err) {
        return await runStreamTransform(u8, function () {
          return new DecompressionStream('deflate-raw');
        });
      }
    }
    throw new Error('DecompressionStream and zlib are both unavailable.');
  }

  async function inflateRaw(u8) {
    var zlib = getNodeZlib();
    if (zlib) {
      try {
        return toUint8Array(zlib.inflateRawSync(u8));
      } catch (e1) {
        /* fall through */
      }
    }
    if (typeof DecompressionStream !== 'undefined') {
      return await runStreamTransform(u8, function () {
        return new DecompressionStream('deflate-raw');
      });
    }
    throw new Error('DecompressionStream and zlib are both unavailable.');
  }

  /* ========================================================================
     8. Plain Text & ZIP (DOCX / ODT) Extraction
     ======================================================================== */
  function buildPagesResult(pageStrings, format, warning, warningMessage) {
    var pages = [];
    var nonEmptyParts = [];
    for (var i = 0; i < pageStrings.length; i += 1) {
      var pText = pageStrings[i];
      var pTrim = pText.trim();
      var pAnalysis = analyzeText(pText);
      pages.push({
        page: i + 1,
        text: pText,
        words: pAnalysis.words,
        chars: pAnalysis.charsWithSpaces
      });
      if (pTrim.length > 0) {
        nonEmptyParts.push(pText);
      }
    }
    var fullText = nonEmptyParts.join('\n\n');
    return {
      text: fullText,
      pages: pages,
      pageCount: pages.length,
      format: format,
      warning: warning || null,
      warningMessage: warningMessage || ''
    };
  }

  function decodePlainTextBytes(u8) {
    if (u8.length >= 3 && u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) {
      return decodeUtf8(u8.subarray(3));
    }
    if (u8.length >= 2 && u8[0] === 0xff && u8[1] === 0xfe) {
      return decodeUtf16LE(u8.subarray(2));
    }
    if (u8.length >= 2 && u8[0] === 0xfe && u8[1] === 0xff) {
      return decodeUtf16BE(u8.subarray(2));
    }
    return decodeUtf8(u8);
  }

  function extractPlainText(u8, format) {
    var raw = decodePlainTextBytes(u8).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var pageStrings = raw.split('\f');
    if (pageStrings.length === 0) pageStrings = [''];
    return buildPagesResult(pageStrings, format, null, '');
  }

  function readUint16LE(u8, off) {
    return u8[off] | (u8[off + 1] << 8);
  }

  function readUint32LE(u8, off) {
    return (u8[off] | (u8[off + 1] << 8) | (u8[off + 2] << 16) | (u8[off + 3] << 24)) >>> 0;
  }

  function parseZipCentralDirectory(u8) {
    var minOff = Math.max(0, u8.length - 65557);
    var eocdPos = -1;
    for (var i = u8.length - 22; i >= minOff; i -= 1) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) {
        var commentLen = readUint16LE(u8, i + 20);
        if (i + 22 + commentLen === u8.length) {
          eocdPos = i;
          break;
        }
      }
    }
    if (eocdPos === -1) {
      throw new Error('Invalid ZIP archive: End of Central Directory not found.');
    }

    var totalEntries = readUint16LE(u8, eocdPos + 10);
    var cdSize = readUint32LE(u8, eocdPos + 12);
    var cdOffset = readUint32LE(u8, eocdPos + 16);
    var cdEnd = Math.min(u8.length, cdOffset + cdSize);

    var entries = new Map();
    var pos = cdOffset;
    for (var e = 0; e < totalEntries && pos + 46 <= cdEnd; e += 1) {
      if (u8[pos] !== 0x50 || u8[pos + 1] !== 0x4b || u8[pos + 2] !== 0x01 || u8[pos + 3] !== 0x02) {
        break;
      }
      var method = readUint16LE(u8, pos + 10);
      var compSize = readUint32LE(u8, pos + 20);
      var uncompSize = readUint32LE(u8, pos + 24);
      var fnLen = readUint16LE(u8, pos + 28);
      var extraLen = readUint16LE(u8, pos + 30);
      var cmtLen = readUint16LE(u8, pos + 32);
      var localHeaderOff = readUint32LE(u8, pos + 42);
      var name = decodeUtf8(u8.subarray(pos + 46, pos + 46 + fnLen));
      entries.set(name, {
        name: name,
        method: method,
        compSize: compSize,
        uncompSize: uncompSize,
        localHeaderOff: localHeaderOff
      });
      pos += 46 + fnLen + extraLen + cmtLen;
    }
    return entries;
  }

  async function readZipEntryBytes(u8, entry) {
    if (!entry) return null;
    var off = entry.localHeaderOff;
    if (off + 30 > u8.length) return null;
    if (u8[off] !== 0x50 || u8[off + 1] !== 0x4b || u8[off + 2] !== 0x03 || u8[off + 3] !== 0x04) {
      throw new Error('Invalid ZIP local file header.');
    }
    var fnLen = readUint16LE(u8, off + 26);
    var extraLen = readUint16LE(u8, off + 28);
    var dataStart = off + 30 + fnLen + extraLen;
    var compBytes = u8.subarray(dataStart, dataStart + entry.compSize);
    if (entry.method === 0) return compBytes;
    if (entry.method === 8) return await inflateRaw(compBytes);
    throw new Error('Unsupported ZIP compression method: ' + entry.method);
  }

  function decodeXmlEntities(str) {
    return str.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, function (_, ent) {
      if (ent === 'amp') return '&';
      if (ent === 'lt') return '<';
      if (ent === 'gt') return '>';
      if (ent === 'quot') return '"';
      if (ent === 'apos') return "'";
      if (ent[0] === '#') {
        var cp = ent[1] === 'x' || ent[1] === 'X'
          ? parseInt(ent.slice(2), 16)
          : parseInt(ent.slice(1), 10);
        if (!isNaN(cp) && cp >= 0 && cp <= 0x10ffff) {
          return String.fromCodePoint(cp);
        }
      }
      return '';
    });
  }

  function extractDocxXmlPages(xmlStr) {
    var cleaned = xmlStr
      .replace(/<w:instrText\b[^>]*>[\s\S]*?<\/w:instrText>/gi, '')
      .replace(/<w:delText\b[^>]*>[\s\S]*?<\/w:delText>/gi, '');

    /* Split on explicit page breaks if present */
    var rawPages = cleaned.split(/<w:br\b[^>]*\bw:type=["']page["'][^>]*\/?>/gi);
    var pageStrings = [];

    for (var p = 0; p < rawPages.length; p += 1) {
      var chunk = rawPages[p];
      var paragraphs = [];
      var pMatches = chunk.match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/gi);
      if (pMatches) {
        for (var i = 0; i < pMatches.length; i += 1) {
          var pXml = pMatches[i];
          var tokens = pXml.match(/<w:t(?:\s+[^>]*)?>[\s\S]*?<\/w:t>|<w:tab\s*\/>|<w:br(?:\s+[^>]*)?\/>|<w:cr\s*\/>/gi);
          if (!tokens) continue;
          var line = '';
          for (var j = 0; j < tokens.length; j += 1) {
            var tok = tokens[j];
            if (/^<w:tab/i.test(tok)) {
              line += '\t';
            } else if (/^<w:(?:br|cr)/i.test(tok)) {
              line += '\n';
            } else {
              var inner = tok.replace(/^<w:t(?:\s+[^>]*)?>/i, '').replace(/<\/w:t>$/i, '');
              line += decodeXmlEntities(inner);
            }
          }
          if (line.length > 0) paragraphs.push(line);
        }
      } else {
        /* Fallback: direct <w:t> runs */
        var runs = chunk.match(/<w:t(?:\s+[^>]*)?>[\s\S]*?<\/w:t>/gi) || [];
        var fallbackBuf = '';
        for (var r = 0; r < runs.length; r += 1) {
          var innerT = runs[r].replace(/^<w:t(?:\s+[^>]*)?>/i, '').replace(/<\/w:t>$/i, '');
          fallbackBuf += decodeXmlEntities(innerT);
        }
        if (fallbackBuf.trim()) paragraphs.push(fallbackBuf);
      }
      pageStrings.push(paragraphs.join('\n'));
    }

    if (pageStrings.length === 0) pageStrings.push('');
    return pageStrings;
  }

  function extractOdtXmlText(xmlStr) {
    var paragraphs = [];
    var blocks = xmlStr.match(/<text:(?:p|h)\b[^>]*>[\s\S]*?<\/text:(?:p|h)>/gi) || [];
    for (var i = 0; i < blocks.length; i += 1) {
      var blk = blocks[i]
        .replace(/<text:tab\s*\/>/gi, '\t')
        .replace(/<text:line-break\s*\/>/gi, '\n')
        .replace(/<text:s(?:\s+text:c=["'](\d+)["'])?\s*\/>/gi, function (_, cnt) {
          var n = cnt ? Math.min(20, parseInt(cnt, 10)) : 1;
          return ' '.repeat(n);
        })
        .replace(/<[^>]+>/g, '');
      var decoded = decodeXmlEntities(blk);
      if (decoded.length > 0) paragraphs.push(decoded);
    }
    return [paragraphs.join('\n')];
  }

  /* ========================================================================
     9. Pure-JS PDF Parser (adapted from ReduceMyPDF) & Text Extractor
     ======================================================================== */
  function isWs(b) {
    return b === 0x00 || b === 0x09 || b === 0x0a || b === 0x0c || b === 0x0d || b === 0x20;
  }

  function isDelim(b) {
    return (
      b === 0x28 || b === 0x29 ||
      b === 0x3c || b === 0x3e ||
      b === 0x5b || b === 0x5d ||
      b === 0x7b || b === 0x7d ||
      b === 0x2f || b === 0x25
    );
  }

  function makeDict() {
    return { __pdfDict: true, entries: Object.create(null), keys: [] };
  }

  function isDict(v) {
    return Boolean(v && typeof v === 'object' && v.__pdfDict);
  }

  function dictGet(d, key) {
    if (!isDict(d)) return undefined;
    return d.entries[key];
  }

  function dictSet(d, key, val) {
    if (!isDict(d)) return;
    if (!(key in d.entries)) {
      d.keys.push(key);
    }
    d.entries[key] = val;
  }

  function makeName(val) {
    return { __pdfName: true, value: val };
  }

  function isName(v, expected) {
    if (!v || !v.__pdfName) return false;
    return expected == null ? true : v.value === expected;
  }

  function makeRef(num, gen) {
    return { __pdfRef: true, num: num, gen: gen || 0 };
  }

  function isRef(v) {
    return Boolean(v && v.__pdfRef);
  }

  function makeStr(bytes, isHex) {
    return { __pdfStr: true, bytes: bytes, isHex: Boolean(isHex) };
  }

  function isStr(v) {
    return Boolean(v && v.__pdfStr);
  }

  function PdfReader(bytes) {
    this.bytes = bytes;
    this.pos = 0;
    this.len = bytes.length;
  }

  PdfReader.prototype.skipWs = function () {
    var b = this.bytes;
    while (this.pos < this.len) {
      var ch = b[this.pos];
      if (isWs(ch)) {
        this.pos += 1;
      } else if (ch === 0x25) {
        while (this.pos < this.len && b[this.pos] !== 0x0a && b[this.pos] !== 0x0d) {
          this.pos += 1;
        }
      } else {
        break;
      }
    }
  };

  PdfReader.prototype.readTokenStr = function () {
    this.skipWs();
    var b = this.bytes;
    var start = this.pos;
    while (this.pos < this.len && !isWs(b[this.pos]) && !isDelim(b[this.pos])) {
      this.pos += 1;
    }
    return bytesToLatin1(b, start, this.pos);
  };

  PdfReader.prototype.readLiteralString = function () {
    var b = this.bytes;
    this.pos += 1;
    var out = [];
    var depth = 1;
    while (this.pos < this.len && depth > 0) {
      var ch = b[this.pos];
      this.pos += 1;
      if (ch === 0x5c) {
        if (this.pos >= this.len) break;
        var esc = b[this.pos];
        this.pos += 1;
        if (esc === 0x6e) out.push(0x0a);
        else if (esc === 0x72) out.push(0x0d);
        else if (esc === 0x74) out.push(0x09);
        else if (esc === 0x62) out.push(0x08);
        else if (esc === 0x66) out.push(0x0c);
        else if (esc === 0x0d) {
          if (this.pos < this.len && b[this.pos] === 0x0a) this.pos += 1;
        } else if (esc === 0x0a) {
          /* line continuation */
        } else if (esc >= 0x30 && esc <= 0x37) {
          var oct = String.fromCharCode(esc);
          for (var k = 0; k < 2 && this.pos < this.len; k += 1) {
            var d = b[this.pos];
            if (d >= 0x30 && d <= 0x37) {
              oct += String.fromCharCode(d);
              this.pos += 1;
            } else break;
          }
          out.push(parseInt(oct, 8) & 0xff);
        } else {
          out.push(esc);
        }
      } else if (ch === 0x28) {
        depth += 1;
        out.push(ch);
      } else if (ch === 0x29) {
        depth -= 1;
        if (depth > 0) out.push(ch);
      } else {
        out.push(ch);
      }
    }
    return makeStr(new Uint8Array(out), false);
  };

  PdfReader.prototype.readHexString = function () {
    var b = this.bytes;
    this.pos += 1;
    var hex = '';
    while (this.pos < this.len) {
      var ch = b[this.pos];
      this.pos += 1;
      if (ch === 0x3e) break;
      if (!isWs(ch)) {
        hex += String.fromCharCode(ch);
      }
    }
    if (hex.length % 2 === 1) hex += '0';
    var out = new Uint8Array(hex.length >> 1);
    for (var i = 0; i < out.length; i += 1) {
      var v = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      out[i] = isNaN(v) ? 0 : v;
    }
    return makeStr(out, true);
  };

  PdfReader.prototype.readName = function () {
    var b = this.bytes;
    this.pos += 1;
    var raw = '';
    while (this.pos < this.len && !isWs(b[this.pos]) && !isDelim(b[this.pos])) {
      var ch = b[this.pos];
      this.pos += 1;
      if (ch === 0x23 && this.pos + 1 < this.len) {
        var hx = bytesToLatin1(b, this.pos, this.pos + 2);
        var code = parseInt(hx, 16);
        if (!isNaN(code)) {
          raw += String.fromCharCode(code);
          this.pos += 2;
          continue;
        }
      }
      raw += String.fromCharCode(ch);
    }
    return makeName(raw);
  };

  PdfReader.prototype.readObject = function () {
    this.skipWs();
    if (this.pos >= this.len) return undefined;
    var b = this.bytes;
    var ch = b[this.pos];

    if (ch === 0x2f) return this.readName();
    if (ch === 0x28) return this.readLiteralString();
    if (ch === 0x3c) {
      if (this.pos + 1 < this.len && b[this.pos + 1] === 0x3c) {
        return this.readDict();
      }
      return this.readHexString();
    }
    if (ch === 0x3e) {
      if (this.pos + 1 < this.len && b[this.pos + 1] === 0x3e) {
        this.pos += 2;
        return { __pdfToken: '>>' };
      }
      this.pos += 1;
      return { __pdfToken: '>' };
    }
    if (ch === 0x5b) return this.readArray();
    if (ch === 0x5d) {
      this.pos += 1;
      return { __pdfToken: ']' };
    }

    var tok = this.readTokenStr();
    if (!tok) return undefined;
    if (tok === 'true') return true;
    if (tok === 'false') return false;
    if (tok === 'null') return null;

    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(tok)) {
      var num = Number(tok);
      if (/^\d+$/.test(tok)) {
        var save = this.pos;
        this.skipWs();
        var t2 = this.readTokenStr();
        if (/^\d+$/.test(t2)) {
          this.skipWs();
          var t3 = this.readTokenStr();
          if (t3 === 'R') {
            return makeRef(parseInt(tok, 10), parseInt(t2, 10));
          }
        }
        this.pos = save;
      }
      return num;
    }

    return { __pdfKeyword: tok };
  };

  PdfReader.prototype.readArray = function () {
    this.pos += 1;
    var arr = [];
    while (this.pos < this.len) {
      this.skipWs();
      if (this.pos >= this.len) break;
      if (this.bytes[this.pos] === 0x5d) {
        this.pos += 1;
        break;
      }
      var item = this.readObject();
      if (item && item.__pdfToken === ']') break;
      arr.push(item);
    }
    return arr;
  };

  PdfReader.prototype.readDict = function () {
    this.pos += 2;
    var dict = makeDict();
    while (this.pos < this.len) {
      this.skipWs();
      if (this.pos >= this.len) break;
      if (this.bytes[this.pos] === 0x3e && this.bytes[this.pos + 1] === 0x3e) {
        this.pos += 2;
        break;
      }
      var keyObj = this.readObject();
      if (keyObj && keyObj.__pdfToken === '>>') break;
      var key = isName(keyObj) ? keyObj.value : String(keyObj);
      var val = this.readObject();
      if (val && val.__pdfToken === '>>') break;
      dictSet(dict, key, val);
    }
    return dict;
  };

  function paethPredictor(a, b, c) {
    var p = a + b - c;
    var pa = Math.abs(p - a);
    var pb = Math.abs(p - b);
    var pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  }

  function decodePredictor(raw, predictor, columns, colors, bpc) {
    var pred = Number(predictor) || 1;
    if (pred <= 1) return raw;
    var cols = Math.max(1, Number(columns) || 1);
    var comp = Math.max(1, Number(colors) || 1);
    var bits = Math.max(1, Number(bpc) || 8);
    var bytesPerPixel = Math.max(1, Math.ceil((comp * bits) / 8));
    var rowBytes = Math.ceil((cols * comp * bits) / 8);

    if (pred === 2) {
      var outTiff = new Uint8Array(raw.length);
      outTiff.set(raw);
      var rowsTiff = Math.floor(raw.length / rowBytes);
      for (var rt = 0; rt < rowsTiff; rt += 1) {
        var rStart = rt * rowBytes;
        for (var ct = bytesPerPixel; ct < rowBytes; ct += 1) {
          outTiff[rStart + ct] = (outTiff[rStart + ct] + outTiff[rStart + ct - bytesPerPixel]) & 0xff;
        }
      }
      return outTiff;
    }

    if (pred >= 10 && pred <= 15) {
      var stride = rowBytes + 1;
      var rows = Math.floor(raw.length / stride);
      var out = new Uint8Array(rows * rowBytes);
      for (var y = 0; y < rows; y += 1) {
        var inOff = y * stride;
        var outOff = y * rowBytes;
        var filterType = raw[inOff];
        for (var x = 0; x < rowBytes; x += 1) {
          var v = raw[inOff + 1 + x];
          var left = x >= bytesPerPixel ? out[outOff + x - bytesPerPixel] : 0;
          var up = y > 0 ? out[outOff - rowBytes + x] : 0;
          var upLeft = (y > 0 && x >= bytesPerPixel) ? out[outOff - rowBytes + x - bytesPerPixel] : 0;
          if (filterType === 0) out[outOff + x] = v;
          else if (filterType === 1) out[outOff + x] = (v + left) & 0xff;
          else if (filterType === 2) out[outOff + x] = (v + up) & 0xff;
          else if (filterType === 3) out[outOff + x] = (v + ((left + up) >> 1)) & 0xff;
          else if (filterType === 4) out[outOff + x] = (v + paethPredictor(left, up, upLeft)) & 0xff;
          else out[outOff + x] = v;
        }
      }
      return out;
    }
    return raw;
  }

  function findPdfHeader(bytes) {
    var limit = Math.min(bytes.length, 1024);
    var head = bytesToLatin1(bytes, 0, limit);
    return head.indexOf('%PDF-');
  }

  function findBytesSubstr(bytes, needleStr, fromPos, toPos) {
    var needle = asciiBytes(needleStr);
    var start = Math.max(0, fromPos || 0);
    var end = Math.min(bytes.length - needle.length, toPos == null ? bytes.length : toPos);
    for (var i = start; i <= end; i += 1) {
      var match = true;
      for (var j = 0; j < needle.length; j += 1) {
        if (bytes[i + j] !== needle[j]) {
          match = false;
          break;
        }
      }
      if (match) return i;
    }
    return -1;
  }

  function findStartXref(bytes) {
    var tailStart = Math.max(0, bytes.length - 4096);
    var tailStr = bytesToLatin1(bytes, tailStart, bytes.length);
    var m = tailStr.match(/startxref\s+(\d+)\s+%%EOF[\s\S]*$/);
    if (!m) {
      var idx = tailStr.lastIndexOf('startxref');
      if (idx !== -1) {
        var sub = tailStr.slice(idx + 9).match(/^\s*(\d+)/);
        if (sub) return parseInt(sub[1], 10);
      }
      return -1;
    }
    return parseInt(m[1], 10);
  }

  function readUintBE(bytes, off, width) {
    var val = 0;
    for (var i = 0; i < width; i += 1) {
      val = val * 256 + bytes[off + i];
    }
    return val;
  }

  function parseIndirectObjAt(bytes, offset, resolveLenFn) {
    var reader = new PdfReader(bytes);
    reader.pos = offset;
    reader.skipWs();
    var numTok = reader.readTokenStr();
    var genTok = reader.readTokenStr();
    var objTok = reader.readTokenStr();
    if (!/^\d+$/.test(numTok) || !/^\d+$/.test(genTok) || objTok !== 'obj') {
      return null;
    }
    var objNum = parseInt(numTok, 10);
    var gen = parseInt(genTok, 10);
    var val = reader.readObject();
    reader.skipWs();
    var afterPos = reader.pos;
    var nextTok = reader.readTokenStr();
    var streamBytes = null;
    if (nextTok === 'stream') {
      if (reader.pos < bytes.length && bytes[reader.pos] === 0x0d) {
        reader.pos += 1;
        if (reader.pos < bytes.length && bytes[reader.pos] === 0x0a) reader.pos += 1;
      } else if (reader.pos < bytes.length && bytes[reader.pos] === 0x0a) {
        reader.pos += 1;
      }
      var streamStart = reader.pos;
      var declaredLen = isDict(val) ? dictGet(val, 'Length') : null;
      var lenNum = typeof declaredLen === 'number'
        ? declaredLen
        : (resolveLenFn ? resolveLenFn(declaredLen) : null);
      if (typeof lenNum === 'number' && lenNum >= 0 && streamStart + lenNum <= bytes.length) {
        streamBytes = bytes.subarray(streamStart, streamStart + lenNum);
      } else {
        var endPos = findBytesSubstr(bytes, 'endstream', streamStart, bytes.length);
        if (endPos !== -1) {
          var trimEnd = endPos;
          if (trimEnd > streamStart && bytes[trimEnd - 1] === 0x0a) trimEnd -= 1;
          if (trimEnd > streamStart && bytes[trimEnd - 1] === 0x0d) trimEnd -= 1;
          streamBytes = bytes.subarray(streamStart, trimEnd);
        } else {
          streamBytes = new Uint8Array(0);
        }
      }
    } else {
      reader.pos = afterPos;
    }
    return {
      num: objNum,
      gen: gen,
      value: val,
      stream: streamBytes
    };
  }

  function scanFallbackObjects(bytes) {
    var text = bytesToLatin1(bytes, 0, bytes.length);
    var re = /(?:^|[\r\n])\s*(\d+)\s+(\d+)\s+obj\b/g;
    var offsets = new Map();
    var match;
    while ((match = re.exec(text)) !== null) {
      var objNum = parseInt(match[1], 10);
      var off = match.index + match[0].search(/\d/);
      offsets.set(objNum, { type: 1, offset: off, gen: parseInt(match[2], 10) });
    }
    var trailerIdx = text.lastIndexOf('trailer');
    var trailer = null;
    if (trailerIdx !== -1) {
      var r = new PdfReader(bytes);
      r.pos = trailerIdx + 7;
      trailer = r.readObject();
    }
    return { entries: offsets, trailer: trailer };
  }

  async function decodeStreamWithFilters(streamBytes, dict) {
    if (!streamBytes) return new Uint8Array(0);
    var f = isDict(dict) ? dictGet(dict, 'Filter') : null;
    var filters = [];
    if (isName(f)) filters.push(f.value);
    else if (Array.isArray(f)) {
      for (var i = 0; i < f.length; i += 1) {
        if (isName(f[i])) filters.push(f[i].value);
      }
    }

    var data = streamBytes;
    var dp = isDict(dict) ? dictGet(dict, 'DecodeParms') : null;
    for (var idx = 0; idx < filters.length; idx += 1) {
      var fname = filters[idx];
      if (fname === 'FlateDecode' || fname === 'Fl') {
        data = await inflateDeflate(data);
        var parm = Array.isArray(dp) ? dp[idx] : dp;
        if (isDict(parm)) {
          data = decodePredictor(
            data,
            dictGet(parm, 'Predictor') || 1,
            dictGet(parm, 'Columns') || 1,
            dictGet(parm, 'Colors') || 1,
            dictGet(parm, 'BitsPerComponent') || 8
          );
        }
      } else if (fname === 'ASCIIHexDecode' || fname === 'AHx') {
        var hex = bytesToLatin1(data).replace(/[^0-9A-Fa-f]/g, '');
        if (hex.length % 2 === 1) hex += '0';
        var outHex = new Uint8Array(hex.length >> 1);
        for (var h = 0; h < outHex.length; h += 1) {
          outHex[h] = parseInt(hex.slice(h * 2, h * 2 + 2), 16) || 0;
        }
        data = outHex;
      } else {
        /* Unsupported filter like LZW/DCT/CCITT for text stream */
        return null;
      }
    }
    return data;
  }

  async function parsePdfDocument(inputBytes) {
    var bytes = toUint8Array(inputBytes);
    if (!bytes || bytes.length < 8 || findPdfHeader(bytes) === -1) {
      return { error: 'INVALID_PDF' };
    }

    var xrefEntries = new Map();
    var rootRef = null;
    var trailerDict = null;
    var visitedXref = new Set();

    var startXref = findStartXref(bytes);
    var cursor = startXref;

    while (cursor >= 0 && cursor < bytes.length && !visitedXref.has(cursor)) {
      visitedXref.add(cursor);
      var r = new PdfReader(bytes);
      r.pos = cursor;
      r.skipWs();
      var firstTok = r.readTokenStr();

      if (firstTok === 'xref') {
        while (r.pos < bytes.length) {
          r.skipWs();
          var t = r.readTokenStr();
          if (t === 'trailer') {
            var tr = r.readObject();
            if (isDict(tr)) {
              if (!trailerDict) trailerDict = tr;
              if (dictGet(tr, 'Encrypt') !== undefined) {
                return { error: 'ENCRYPTED_PDF' };
              }
              if (!rootRef && dictGet(tr, 'Root')) {
                rootRef = dictGet(tr, 'Root');
              }
              var prev = dictGet(tr, 'Prev');
              cursor = typeof prev === 'number' ? prev : -1;
            } else {
              cursor = -1;
            }
            break;
          }
          if (!/^\d+$/.test(t)) {
            cursor = -1;
            break;
          }
          var startNum = parseInt(t, 10);
          var countTok = r.readTokenStr();
          var count = parseInt(countTok, 10) || 0;
          r.skipWs();
          for (var i = 0; i < count; i += 1) {
            var offTok = r.readTokenStr();
            var genTok = r.readTokenStr();
            var flagTok = r.readTokenStr();
            var objId = startNum + i;
            if (!xrefEntries.has(objId)) {
              if (flagTok === 'n') {
                xrefEntries.set(objId, {
                  type: 1,
                  offset: parseInt(offTok, 10),
                  gen: parseInt(genTok, 10) || 0
                });
              } else {
                xrefEntries.set(objId, { type: 0 });
              }
            }
          }
        }
      } else if (/^\d+$/.test(firstTok)) {
        var xrefObj = parseIndirectObjAt(bytes, cursor, null);
        if (!xrefObj || !isDict(xrefObj.value) || !isName(dictGet(xrefObj.value, 'Type'), 'XRef')) {
          cursor = -1;
          break;
        }
        var xd = xrefObj.value;
        if (!trailerDict) trailerDict = xd;
        if (dictGet(xd, 'Encrypt') !== undefined) {
          return { error: 'ENCRYPTED_PDF' };
        }
        if (!rootRef && dictGet(xd, 'Root')) {
          rootRef = dictGet(xd, 'Root');
        }
        var xRaw = await decodeStreamWithFilters(xrefObj.stream || new Uint8Array(0), xd);
        if (!xRaw) {
          cursor = -1;
          break;
        }
        var wArr = dictGet(xd, 'W') || [1, 2, 1];
        var w0 = wArr[0] || 0;
        var w1 = wArr[1] || 0;
        var w2 = wArr[2] || 0;
        var rowLen = w0 + w1 + w2;
        var sizeVal = dictGet(xd, 'Size') || 0;
        var indexArr = dictGet(xd, 'Index') || [0, sizeVal];
        var pos = 0;
        for (var idxPair = 0; idxPair < indexArr.length; idxPair += 2) {
          var subStart = indexArr[idxPair];
          var subCount = indexArr[idxPair + 1];
          for (var k = 0; k < subCount && pos + rowLen <= xRaw.length; k += 1) {
            var f0 = w0 === 0 ? 1 : readUintBE(xRaw, pos, w0);
            var f1 = w1 === 0 ? 0 : readUintBE(xRaw, pos + w0, w1);
            var f2 = w2 === 0 ? 0 : readUintBE(xRaw, pos + w0 + w1, w2);
            pos += rowLen;
            var id = subStart + k;
            if (!xrefEntries.has(id)) {
              if (f0 === 0) xrefEntries.set(id, { type: 0 });
              else if (f0 === 1) xrefEntries.set(id, { type: 1, offset: f1, gen: f2 });
              else if (f0 === 2) xrefEntries.set(id, { type: 2, stmNum: f1, index: f2 });
            }
          }
        }
        var prevX = dictGet(xd, 'Prev');
        cursor = typeof prevX === 'number' ? prevX : -1;
      } else {
        cursor = -1;
      }
    }

    if (xrefEntries.size === 0 || !rootRef) {
      var fb = scanFallbackObjects(bytes);
      fb.entries.forEach(function (entry, objNum) {
        if (!xrefEntries.has(objNum)) xrefEntries.set(objNum, entry);
      });
      if (isDict(fb.trailer)) {
        if (dictGet(fb.trailer, 'Encrypt') !== undefined) {
          return { error: 'ENCRYPTED_PDF' };
        }
        if (!rootRef) rootRef = dictGet(fb.trailer, 'Root');
        if (!trailerDict) trailerDict = fb.trailer;
      }
    }

    var objects = new Map();
    function resolveLenRef(lenVal) {
      if (typeof lenVal === 'number') return lenVal;
      if (isRef(lenVal)) {
        var existing = objects.get(lenVal.num);
        if (existing && typeof existing.value === 'number') return existing.value;
        var ent = xrefEntries.get(lenVal.num);
        if (ent && ent.type === 1) {
          var parsed = parseIndirectObjAt(bytes, ent.offset, null);
          if (parsed && typeof parsed.value === 'number') {
            objects.set(lenVal.num, parsed);
            return parsed.value;
          }
        }
      }
      return null;
    }

    xrefEntries.forEach(function (ent, objNum) {
      if (ent.type === 1 && !objects.has(objNum)) {
        var obj = parseIndirectObjAt(bytes, ent.offset, resolveLenRef);
        if (obj) objects.set(objNum, obj);
      }
    });

    if (isDict(trailerDict) && dictGet(trailerDict, 'Encrypt') !== undefined) {
      return { error: 'ENCRYPTED_PDF' };
    }

    /* Quick /Encrypt check on raw objects if trailer missed it */
    var foundEncrypt = false;
    objects.forEach(function (obj) {
      if (isDict(obj.value) && isName(dictGet(obj.value, 'Filter'), 'Standard') &&
          dictGet(obj.value, 'V') !== undefined && dictGet(obj.value, 'O') !== undefined) {
        foundEncrypt = true;
      }
    });
    if (foundEncrypt) {
      return { error: 'ENCRYPTED_PDF' };
    }

    /* Expand /ObjStm streams (type 2 entries) */
    var objStmNums = new Set();
    xrefEntries.forEach(function (ent) {
      if (ent.type === 2) objStmNums.add(ent.stmNum);
    });
    objects.forEach(function (obj) {
      if (isDict(obj.value) && isName(dictGet(obj.value, 'Type'), 'ObjStm')) {
        objStmNums.add(obj.num);
      }
    });

    var stmArr = Array.from(objStmNums);
    for (var s = 0; s < stmArr.length; s += 1) {
      var stmObj = objects.get(stmArr[s]);
      if (!stmObj || !isDict(stmObj.value) || !stmObj.stream) continue;
      var sd = stmObj.value;
      var stmData = await decodeStreamWithFilters(stmObj.stream, sd);
      if (!stmData) continue;
      var countN = dictGet(sd, 'N') || 0;
      var firstOff = dictGet(sd, 'First') || 0;
      var hdrReader = new PdfReader(stmData);
      var pairs = [];
      for (var p = 0; p < countN; p += 1) {
        var idNum = hdrReader.readObject();
        var relOff = hdrReader.readObject();
        if (typeof idNum === 'number' && typeof relOff === 'number') {
          pairs.push({ id: idNum, offset: firstOff + relOff });
        }
      }
      var bodyReader = new PdfReader(stmData);
      for (var q = 0; q < pairs.length; q += 1) {
        bodyReader.pos = pairs[q].offset;
        var innerVal = bodyReader.readObject();
        if (!objects.has(pairs[q].id)) {
          objects.set(pairs[q].id, {
            num: pairs[q].id,
            gen: 0,
            value: innerVal,
            stream: null
          });
        }
      }
    }

    if (!isRef(rootRef)) {
      objects.forEach(function (obj) {
        if (!rootRef && isDict(obj.value) && isName(dictGet(obj.value, 'Type'), 'Catalog')) {
          rootRef = makeRef(obj.num, obj.gen);
        }
      });
    }

    if (objects.size === 0 || !isRef(rootRef)) {
      return { error: 'INVALID_PDF' };
    }

    return {
      objects: objects,
      rootRef: rootRef
    };
  }

  function resolveObj(doc, val) {
    if (isRef(val)) {
      var o = doc.objects.get(val.num);
      return o ? o.value : undefined;
    }
    return val;
  }

  function resolveStreamObj(doc, val) {
    if (isRef(val)) return doc.objects.get(val.num) || null;
    return null;
  }

  /* ========================================================================
     10. PDF Font Encoding, ToUnicode CMap & Content Stream Text Extraction
     ======================================================================== */
  var WIN_ANSI_HIGH = {
    0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x0192, 0x84: 0x201e, 0x85: 0x2026,
    0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02c6, 0x89: 0x2030, 0x8a: 0x0160,
    0x8b: 0x2039, 0x8c: 0x0152, 0x8e: 0x017d, 0x91: 0x2018, 0x92: 0x2019,
    0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
    0x98: 0x02dc, 0x99: 0x2122, 0x9a: 0x0161, 0x9b: 0x203a, 0x9c: 0x0153,
    0x9e: 0x017e, 0x9f: 0x0178
  };

  function decodeWinAnsiBytes(u8) {
    var out = '';
    for (var i = 0; i < u8.length; i += 1) {
      var b = u8[i];
      var mapped = WIN_ANSI_HIGH[b];
      out += String.fromCharCode(mapped !== undefined ? mapped : b);
    }
    return out;
  }

  function hexToUtf16String(hex) {
    var clean = hex.replace(/\s+/g, '');
    if (clean.length === 0) return '';
    if (clean.length % 2 === 1) clean = '0' + clean;
    if (clean.length === 2) {
      return String.fromCharCode(parseInt(clean, 16));
    }
    var out = '';
    for (var i = 0; i + 3 < clean.length; i += 4) {
      var cp = parseInt(clean.slice(i, i + 4), 16);
      out += String.fromCharCode(cp);
    }
    return out;
  }

  function parseToUnicodeCMap(cmapText) {
    var map = new Map();
    var keyByteLen = 1;

    /* Check codespacerange width */
    var csMatch = cmapText.match(/begincodespacerange([\s\S]*?)endcodespacerange/);
    if (csMatch) {
      var csHex = csMatch[1].match(/<([0-9A-Fa-f]+)>/);
      if (csHex && csHex[1].length >= 4) {
        keyByteLen = 2;
      }
    }

    /* Parse beginbfchar ... endbfchar */
    var bfCharRe = /beginbfchar([\s\S]*?)endbfchar/g;
    var mChar;
    while ((mChar = bfCharRe.exec(cmapText)) !== null) {
      var pairRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
      var pm;
      while ((pm = pairRe.exec(mChar[1])) !== null) {
        var srcHex = pm[1].toUpperCase();
        if (srcHex.length >= 4) keyByteLen = 2;
        var srcCode = parseInt(srcHex, 16);
        var dstStr = hexToUtf16String(pm[2]);
        map.set(srcCode, dstStr);
      }
    }

    /* Parse beginbfrange ... endbfrange */
    var bfRangeRe = /beginbfrange([\s\S]*?)endbfrange/g;
    var mRange;
    while ((mRange = bfRangeRe.exec(cmapText)) !== null) {
      var body = mRange[1];
      var lineRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:\[([\s\S]*?)\]|<([0-9A-Fa-f]+)>)/g;
      var lm;
      while ((lm = lineRe.exec(body)) !== null) {
        if (lm[1].length >= 4 || lm[2].length >= 4) keyByteLen = 2;
        var startCode = parseInt(lm[1], 16);
        var endCode = parseInt(lm[2], 16);
        if (endCode < startCode || endCode - startCode > 65536) continue;
        if (lm[3] !== undefined) {
          var arrHex = lm[3].match(/<([0-9A-Fa-f]+)>/g) || [];
          for (var i = 0; i <= endCode - startCode && i < arrHex.length; i += 1) {
            var hx = arrHex[i].slice(1, -1);
            map.set(startCode + i, hexToUtf16String(hx));
          }
        } else if (lm[4] !== undefined) {
          var baseHex = lm[4];
          var baseLen = baseHex.length;
          if (baseLen <= 4) {
            var baseVal = parseInt(baseHex, 16);
            for (var c = startCode; c <= endCode; c += 1) {
              map.set(c, String.fromCharCode(baseVal + (c - startCode)));
            }
          } else {
            var prefixHex = baseHex.slice(0, baseLen - 4);
            var prefixStr = hexToUtf16String(prefixHex);
            var lowStart = parseInt(baseHex.slice(baseLen - 4), 16);
            for (var c2 = startCode; c2 <= endCode; c2 += 1) {
              map.set(c2, prefixStr + String.fromCharCode(lowStart + (c2 - startCode)));
            }
          }
        }
      }
    }

    return {
      map: map,
      keyByteLen: keyByteLen
    };
  }

  async function loadFontDecoder(doc, fontVal, cache) {
    var cacheKey = isRef(fontVal) ? String(fontVal.num) : null;
    if (cacheKey && cache.has(cacheKey)) {
      return cache.get(cacheKey);
    }

    var fontDict = resolveObj(doc, fontVal);
    var info = {
      cmap: null,
      isIdentity2Byte: false
    };

    if (isDict(fontDict)) {
      var encoding = resolveObj(doc, dictGet(fontDict, 'Encoding'));
      if (isName(encoding, 'Identity-H') || isName(encoding, 'Identity-V')) {
        info.isIdentity2Byte = true;
      }

      var toUniRef = dictGet(fontDict, 'ToUnicode');
      if (isRef(toUniRef)) {
        var cmapObj = resolveStreamObj(doc, toUniRef);
        if (cmapObj && cmapObj.stream) {
          var rawCmap = await decodeStreamWithFilters(cmapObj.stream, cmapObj.value);
          if (rawCmap) {
            info.cmap = parseToUnicodeCMap(bytesToLatin1(rawCmap));
          }
        }
      }
    }

    if (cacheKey) cache.set(cacheKey, info);
    return info;
  }

  function decodePdfStringBytes(strBytes, fontInfo) {
    if (!strBytes || strBytes.length === 0) return '';
    if (strBytes.length >= 2 && strBytes[0] === 0xfe && strBytes[1] === 0xff) {
      return decodeUtf16BE(strBytes.subarray(2));
    }

    if (fontInfo && fontInfo.cmap && fontInfo.cmap.map.size > 0) {
      var map = fontInfo.cmap.map;
      var step = (fontInfo.cmap.keyByteLen === 2 || fontInfo.isIdentity2Byte) ? 2 : 1;
      var out = '';
      for (var i = 0; i < strBytes.length; i += step) {
        var code = step === 2 && i + 1 < strBytes.length
          ? (strBytes[i] << 8) | strBytes[i + 1]
          : strBytes[i];
        var mapped = map.get(code);
        if (mapped !== undefined) {
          out += mapped;
        } else if (step === 1) {
          var wa = WIN_ANSI_HIGH[code];
          out += String.fromCharCode(wa !== undefined ? wa : code);
        }
      }
      return out;
    }

    return decodeWinAnsiBytes(strBytes);
  }

  function tokenizeContentStream(bytes) {
    var reader = new PdfReader(bytes);
    var tokens = [];
    while (reader.pos < reader.len) {
      reader.skipWs();
      if (reader.pos >= reader.len) break;
      var ch = bytes[reader.pos];
      if (ch === 0x2f) {
        tokens.push(reader.readName());
      } else if (ch === 0x28) {
        tokens.push(reader.readLiteralString());
      } else if (ch === 0x3c) {
        if (reader.pos + 1 < reader.len && bytes[reader.pos + 1] === 0x3c) {
          tokens.push(reader.readDict());
        } else {
          tokens.push(reader.readHexString());
        }
      } else if (ch === 0x5b) {
        tokens.push(reader.readArray());
      } else {
        var tok = reader.readTokenStr();
        if (!tok) {
          reader.pos += 1;
        } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(tok)) {
          tokens.push(Number(tok));
        } else {
          tokens.push({ __op: tok });
        }
      }
    }
    return tokens;
  }

  function extractTextFromContentTokens(tokens, pageFonts, xobjectForms, depth) {
    var out = '';
    var stack = [];
    var inText = false;
    var currentFont = null;
    var lastY = null;
    var curDepth = depth || 0;

    function ensureSpace() {
      if (out.length > 0 && !/[\s\n]$/.test(out)) {
        out += ' ';
      }
    }

    function ensureNewline() {
      if (out.length > 0 && out[out.length - 1] !== '\n') {
        out += '\n';
      }
    }

    for (var i = 0; i < tokens.length; i += 1) {
      var tok = tokens[i];
      if (!tok || !tok.__op) {
        stack.push(tok);
        continue;
      }

      var op = tok.__op;
      if (op === 'BT') {
        inText = true;
        lastY = null;
        stack.length = 0;
      } else if (op === 'ET') {
        if (inText) ensureNewline();
        inText = false;
        stack.length = 0;
      } else if (op === 'Tf') {
        if (stack.length >= 2) {
          var fontNameObj = stack[stack.length - 2];
          if (isName(fontNameObj) && pageFonts[fontNameObj.value]) {
            currentFont = pageFonts[fontNameObj.value];
          }
        }
        stack.length = 0;
      } else if (op === 'Do' && xobjectForms && curDepth < 4) {
        var xNameObj = stack.pop();
        if (isName(xNameObj) && xobjectForms[xNameObj.value]) {
          var formInfo = xobjectForms[xNameObj.value];
          var formText = extractTextFromContentTokens(
            formInfo.tokens,
            formInfo.fonts || pageFonts,
            formInfo.xobjects || xobjectForms,
            curDepth + 1
          );
          if (formText) {
            ensureNewline();
            out += formText;
          }
        }
        stack.length = 0;
      } else if (op === 'Tj' && inText) {
        var strObj = stack.pop();
        if (isStr(strObj)) {
          out += decodePdfStringBytes(strObj.bytes, currentFont);
        }
        stack.length = 0;
      } else if (op === "'" && inText) {
        ensureNewline();
        var qStr = stack.pop();
        if (isStr(qStr)) {
          out += decodePdfStringBytes(qStr.bytes, currentFont);
        }
        stack.length = 0;
      } else if (op === '"' && inText) {
        ensureNewline();
        var dqStr = stack.pop();
        if (isStr(dqStr)) {
          out += decodePdfStringBytes(dqStr.bytes, currentFont);
        }
        stack.length = 0;
      } else if (op === 'TJ' && inText) {
        var arr = stack.pop();
        if (Array.isArray(arr)) {
          for (var j = 0; j < arr.length; j += 1) {
            var item = arr[j];
            if (isStr(item)) {
              out += decodePdfStringBytes(item.bytes, currentFont);
            } else if (typeof item === 'number' && item < -120) {
              ensureSpace();
            }
          }
        }
        stack.length = 0;
      } else if (op === 'T*' && inText) {
        ensureNewline();
        stack.length = 0;
      } else if ((op === 'Td' || op === 'TD') && inText) {
        if (stack.length >= 2) {
          var ty = Number(stack[stack.length - 1]) || 0;
          var tx = Number(stack[stack.length - 2]) || 0;
          if (Math.abs(ty) > 0.5) {
            ensureNewline();
          } else if (tx > 2) {
            ensureSpace();
          }
        }
        stack.length = 0;
      } else if (op === 'Tm' && inText) {
        if (stack.length >= 6) {
          var tmY = Number(stack[stack.length - 1]) || 0;
          if (lastY !== null && Math.abs(tmY - lastY) > 1) {
            ensureNewline();
          } else if (lastY !== null) {
            ensureSpace();
          }
          lastY = tmY;
        }
        stack.length = 0;
      } else {
        stack.length = 0;
      }
    }

    return out
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  async function extractPdfText(u8) {
    var doc = await parsePdfDocument(u8);
    if (doc.error === 'ENCRYPTED_PDF') {
      return {
        text: '',
        pages: [],
        pageCount: 0,
        format: 'pdf',
        warning: 'ENCRYPTED_PDF',
        warningMessage: 'This PDF is password protected or encrypted. Please unlock it first to count words.'
      };
    }
    if (doc.error) {
      throw new Error('Could not parse PDF structure.');
    }

    var catalog = resolveObj(doc, doc.rootRef);
    var pagesRef = isDict(catalog) ? dictGet(catalog, 'Pages') : null;
    var fontCache = new Map();
    var visitedNodes = new Set();
    var pageNodes = [];

    function mergeResourceDicts(parentRes, childRes) {
      if (!isDict(parentRes)) return childRes;
      if (!isDict(childRes)) return parentRes;
      var merged = makeDict();
      for (var i = 0; i < parentRes.keys.length; i += 1) {
        var pk = parentRes.keys[i];
        dictSet(merged, pk, parentRes.entries[pk]);
      }
      for (var j = 0; j < childRes.keys.length; j += 1) {
        var ck = childRes.keys[j];
        dictSet(merged, ck, childRes.entries[ck]);
      }
      return merged;
    }

    function walkPages(ref, inheritedResources) {
      if (!isRef(ref) || visitedNodes.has(ref.num)) return;
      visitedNodes.add(ref.num);
      var node = resolveObj(doc, ref);
      if (!isDict(node)) return;
      var type = dictGet(node, 'Type');
      var ownRes = resolveObj(doc, dictGet(node, 'Resources'));
      var res = mergeResourceDicts(inheritedResources, ownRes);

      if (isName(type, 'Pages') || dictGet(node, 'Kids')) {
        var kids = resolveObj(doc, dictGet(node, 'Kids'));
        if (Array.isArray(kids)) {
          for (var i = 0; i < kids.length; i += 1) {
            walkPages(kids[i], res);
          }
        }
        return;
      }

      if (isName(type, 'Page') || dictGet(node, 'Contents') !== undefined) {
        pageNodes.push({ node: node, resources: res });
      }
    }

    if (isRef(pagesRef)) {
      walkPages(pagesRef, null);
    }

    /* Fallback if /Pages tree failed */
    if (pageNodes.length === 0) {
      doc.objects.forEach(function (obj) {
        if (isDict(obj.value) && isName(dictGet(obj.value, 'Type'), 'Page')) {
          pageNodes.push({
            node: obj.value,
            resources: resolveObj(doc, dictGet(obj.value, 'Resources'))
          });
        }
      });
    }

    async function buildFontMap(resDict) {
      var fmap = Object.create(null);
      if (isDict(resDict)) {
        var fontDict = resolveObj(doc, dictGet(resDict, 'Font'));
        if (isDict(fontDict)) {
          for (var fk = 0; fk < fontDict.keys.length; fk += 1) {
            var fontKey = fontDict.keys[fk];
            fmap[fontKey] = await loadFontDecoder(doc, fontDict.entries[fontKey], fontCache);
          }
        }
      }
      return fmap;
    }

    async function buildFormXObjects(resDict, parentFonts, depth) {
      var forms = Object.create(null);
      if (!isDict(resDict) || depth >= 4) return forms;
      var xobjDict = resolveObj(doc, dictGet(resDict, 'XObject'));
      if (!isDict(xobjDict)) return forms;
      for (var xk = 0; xk < xobjDict.keys.length; xk += 1) {
        var xName = xobjDict.keys[xk];
        var xStm = resolveStreamObj(doc, xobjDict.entries[xName]);
        if (!xStm || !xStm.stream || !isDict(xStm.value)) continue;
        if (!isName(dictGet(xStm.value, 'Subtype'), 'Form')) continue;
        var decoded = await decodeStreamWithFilters(xStm.stream, xStm.value);
        if (!decoded) continue;
        var formRes = resolveObj(doc, dictGet(xStm.value, 'Resources'));
        var formFonts = formRes ? Object.assign(Object.create(null), parentFonts, await buildFontMap(formRes)) : parentFonts;
        var subForms = formRes ? await buildFormXObjects(formRes, formFonts, depth + 1) : forms;
        forms[xName] = {
          tokens: tokenizeContentStream(decoded),
          fonts: formFonts,
          xobjects: subForms
        };
      }
      return forms;
    }

    var pageStrings = [];
    for (var p = 0; p < pageNodes.length; p += 1) {
      var pn = pageNodes[p];
      var resDict = pn.resources;
      var fontMap = await buildFontMap(resDict);
      var formXObjects = await buildFormXObjects(resDict, fontMap, 0);

      var contents = dictGet(pn.node, 'Contents');
      var contentRefs = Array.isArray(contents) ? contents : (contents ? [contents] : []);
      var streamChunks = [];
      for (var c = 0; c < contentRefs.length; c += 1) {
        var stObj = resolveStreamObj(doc, contentRefs[c]);
        if (stObj && stObj.stream) {
          var decoded = await decodeStreamWithFilters(stObj.stream, stObj.value);
          if (decoded && decoded.length > 0) {
            streamChunks.push(decoded);
            streamChunks.push(asciiBytes('\n'));
          }
        }
      }

      var combinedStream = concatBytes(streamChunks);
      var tokens = tokenizeContentStream(combinedStream);
      var pageText = extractTextFromContentTokens(tokens, fontMap, formXObjects, 0);
      pageStrings.push(pageText);
    }

    var result = buildPagesResult(pageStrings, 'pdf', null, '');
    var totalWords = 0;
    for (var i = 0; i < result.pages.length; i += 1) {
      totalWords += result.pages[i].words;
    }
    if (totalWords === 0) {
      result.warning = 'SCANNED_PDF_NO_TEXT';
      result.warningMessage = 'No selectable text was found in this PDF. It may be a scanned or image-only PDF.';
    }
    return result;
  }

  /* ========================================================================
     11. Unified Document Extractor Entry Point
     ======================================================================== */
  function detectFormat(u8, filename) {
    var ext = '';
    if (filename) {
      var dot = String(filename).lastIndexOf('.');
      if (dot !== -1) ext = String(filename).slice(dot + 1).toLowerCase();
    }
    if (ext === 'pdf' || ext === 'docx' || ext === 'odt' || ext === 'txt' || ext === 'md' || ext === 'csv' || ext === 'log') {
      return ext;
    }
    if (u8.length >= 5 && bytesToLatin1(u8, 0, 5) === '%PDF-') return 'pdf';
    if (u8.length >= 4 && u8[0] === 0x50 && u8[1] === 0x4b && u8[2] === 0x03 && u8[3] === 0x04) {
      return 'docx';
    }
    return 'txt';
  }

  async function extractDocumentText(uint8Array, filename) {
    var u8 = toUint8Array(uint8Array);
    var format = detectFormat(u8, filename);

    if (format === 'txt' || format === 'md' || format === 'csv' || format === 'log') {
      return extractPlainText(u8, format);
    }

    if (format === 'docx' || format === 'odt') {
      var entries = parseZipCentralDirectory(u8);
      if (format === 'docx' || entries.has('word/document.xml')) {
        var docEntry = entries.get('word/document.xml');
        if (!docEntry) {
          throw new Error('Invalid DOCX archive: missing word/document.xml.');
        }
        var docBytes = await readZipEntryBytes(u8, docEntry);
        var docXml = decodeUtf8(docBytes);
        return buildPagesResult(extractDocxXmlPages(docXml), 'docx', null, '');
      }
      if (format === 'odt' || entries.has('content.xml')) {
        var odtEntry = entries.get('content.xml');
        if (!odtEntry) {
          throw new Error('Invalid ODT archive: missing content.xml.');
        }
        var odtBytes = await readZipEntryBytes(u8, odtEntry);
        var odtXml = decodeUtf8(odtBytes);
        return buildPagesResult(extractOdtXmlText(odtXml), 'odt', null, '');
      }
    }

    if (format === 'pdf') {
      return await extractPdfText(u8);
    }

    return extractPlainText(u8, format);
  }

  return {
    analyzeText: analyzeText,
    stripReferences: stripReferences,
    formatDuration: formatDuration,
    estimateFromWordCount: estimateFromWordCount,
    transformText: transformText,
    extractDocumentText: extractDocumentText
  };
});

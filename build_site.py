#!/usr/bin/env python3
"""Static 82-URL site generator for WordCounter (wordcounter.maharashtraboardsolutions.net)."""

import argparse
import hashlib
import html as html_lib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BASE = "https://wordcounter.maharashtraboardsolutions.net"
BRAND_NAME = "WordCounter"
CONTACT_EMAIL = "kpimple234+words@gmail.com"
ADSENSE_PUB = "pub-9331729140178091"
GSC_META = "oMStCj0zk7dWoqtt4HiTJuTRxqi1zZ3og45bGlebfhA"
LAST_UPDATED = "December 16, 2026"
LAST_UPDATED_ISO = "2026-12-16"

TEMPLATE_DIR = ROOT.parent / "templates"
if str(TEMPLATE_DIR) not in sys.path:
    sys.path.insert(0, str(TEMPLATE_DIR))
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from translate_template import LANGUAGES  # noqa: E402
from split_content import SPLIT_PAGES  # noqa: E402
from legal_content import LEGAL_PAGES  # noqa: E402

assert len(LANGUAGES) == 72, f"Expected 72 base languages, got {len(LANGUAGES)}"
WC_LANGUAGES = list(LANGUAGES) + [
    ("hi", "hi", "हिन्दी", False),
    ("mr", "mr", "मराठी", False),
]

RTL_CODES = {"ar", "fa", "he", "ur", "ps"}

BRAND_SVG = (
    '<svg class="brand-mark" viewBox="0 0 64 64" width="30" height="30" fill="none" aria-hidden="true">'
    '<rect x="4" y="4" width="56" height="56" rx="14" fill="#4338ca"/>'
    '<rect x="14" y="13" width="32" height="38" rx="5" fill="#ffffff" fill-opacity="0.14" stroke="#e0e7ff" stroke-width="2.4"/>'
    '<path d="M21 23H39M21 31H35M21 39H30" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>'
    '<circle cx="44" cy="44" r="11" fill="#0f766e" stroke="#ffffff" stroke-width="2.4"/>'
    '<path d="M40 44L43 47L48.5 41" stroke="#ccfbf1" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
    "</svg>"
)


def esc(val):
    return html_lib.escape(str(val or ""), quote=True)


def compute_asset_version():
    h = hashlib.sha256()
    for rel in ("styles.css", "assets/js/wc-engine.js", "assets/js/wc-ui.js"):
        p = ROOT / rel
        if p.exists():
            h.update(p.read_bytes())
    return h.hexdigest()[:8]


ASSET_VER = compute_asset_version()


def write_file(rel_path, content):
    full = ROOT / rel_path
    full.parent.mkdir(parents=True, exist_ok=True)
    full.write_text(content, encoding="utf-8", newline="\n")


def sanity_check_text(obj, context="", is_html=False):
    if isinstance(obj, dict):
        for k, v in obj.items():
            sanity_check_text(v, f"{context}.{k}", is_html)
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            sanity_check_text(v, f"{context}[{i}]", is_html)
    elif isinstance(obj, str):
        if "\u2014" in obj:
            raise ValueError(f"Forbidden em-dash in {context}")
        text_only = re.sub(r"<!--[\s\S]*?-->", " ", obj) if is_html else obj
        if is_html:
            text_only = re.sub(r"<script[\s\S]*?</script>", " ", text_only, flags=re.I)
            text_only = re.sub(r"<style[\s\S]*?</style>", " ", text_only, flags=re.I)
            text_only = re.sub(r"<[^>]+>", " ", text_only)
        if "--" in text_only:
            raise ValueError(f"Forbidden double-hyphen in {context}")
        if "Direct Answer:" in obj or "Maharashtra, India" in obj:
            raise ValueError(f"Forbidden phrase in {context}")


def load_json(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    sanity_check_text(data, str(path))
    return data


def lang_options_html(selected_code="en"):
    opts = []
    for code, _, native, _ in WC_LANGUAGES:
        href = "/" if code == "en" else f"/{code}/"
        sel = " selected" if code == selected_code else ""
        opts.append(f'<option value="{href}"{sel}>{esc(native)}</option>')
    return "".join(opts)


def hreflang_block():
    lines = []
    for code, href, _, _ in WC_LANGUAGES:
        u = f"{BASE}/" if code == "en" else f"{BASE}/{code}/"
        lines.append(f'  <link rel="alternate" hreflang="{href}" href="{u}">')
    lines.append(f'  <link rel="alternate" hreflang="x-default" href="{BASE}/">')
    return "\n".join(lines)


def head_common_html(title, desc, canonical_url, is_multilang=False):
    hl = f"\n{hreflang_block()}" if is_multilang else ""
    og_img = f"{BASE}/assets/img/og-image.png"
    return f"""  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="google-site-verification" content="{GSC_META}">
  <title>{esc(title)}</title>
  <meta name="description" content="{esc(desc)}">
  <link rel="canonical" href="{canonical_url}">{hl}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="{BRAND_NAME}">
  <meta property="og:title" content="{esc(title)}">
  <meta property="og:description" content="{esc(desc)}">
  <meta property="og:url" content="{canonical_url}">
  <meta property="og:image" content="{og_img}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{esc(title)}">
  <meta name="twitter:description" content="{esc(desc)}">
  <meta name="twitter:image" content="{og_img}">
  <meta name="theme-color" content="#4338ca">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32x32.png">
  <link rel="icon" type="image/png" sizes="16x16" href="/assets/img/favicon-16x16.png">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/img/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <script>try{{var t=localStorage.getItem("wc_theme_v1");if(t==="night")document.documentElement.setAttribute("data-theme","night");}}catch(e){{}}</script>
  <link rel="stylesheet" href="/styles.css?v={ASSET_VER}">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-{ADSENSE_PUB}" crossorigin="anonymous"></script>"""


def header_html(active="home", selected_lang="en", t=None, is_tool=True):
    home_href = "/" if selected_lang == "en" else f"/{selected_lang}/"
    start_href = "#tool-shell" if is_tool else "/#tool-shell"
    cls = lambda k: ' class="active" aria-current="page"' if active == k else ""
    return f"""  <header id="site-header" class="site-header">
    <div class="container header-inner">
      <a href="{home_href}" class="brand" aria-label="{esc(t['brand_name'])}">
        {BRAND_SVG}
        <span class="brand-name">{esc(t['brand_name'])}</span>
      </a>
      <nav id="main-nav" class="main-nav" aria-label="Primary navigation">
        <a href="{home_href}"{cls('home')}>{esc(t['nav_home'])}</a>
        <a href="/pdf-word-counter/"{cls('pdf')}>{esc(t['nav_pdf'])}</a>
        <a href="/hindi-word-counter/"{cls('hindi')}>{esc(t['nav_hindi'])}</a>
        <a href="/marathi-word-counter/"{cls('marathi')}>{esc(t['nav_marathi'])}</a>
        <a href="/character-counter/"{cls('character')}>{esc(t['nav_char'])}</a>
        <a href="/reading-time-calculator/"{cls('reading')}>{esc(t['nav_reading'])}</a>
      </nav>
      <div class="header-controls">
        <a id="nav-start-btn" href="{start_href}">{esc(t['start_cta'])}</a>
        <select id="lang-switcher" aria-label="Language">
          {lang_options_html(selected_lang)}
        </select>
        <button id="theme-toggle" type="button" aria-label="Toggle theme" aria-pressed="false">
          <svg id="icon-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" hidden aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>
          <svg id="icon-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </button>
        <button id="nav-toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="main-nav">Menu</button>
      </div>
    </div>
  </header>"""


def footer_html(t):
    return f"""  <footer id="site-footer" class="site-footer">
    <div class="container footer-inner">
      <p>&copy; 2026 {esc(t['brand_name'])} | Developed by <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener"><strong>Akshay Pimple</strong></a> &bull; {esc(t['footer_note'])}</p>
      <div class="footer-links">
        <a href="/about/">About Us</a>
        <a href="/contact/">Contact Us</a>
        <a href="/privacy-policy/">Privacy Policy</a>
        <a href="/disclaimer/">Disclaimer</a>
        <a href="/terms/">Terms &amp; Conditions</a>
      </div>
    </div>
  </footer>"""


def i18n_data_html(t):
    payload = {
        "drop_hint": t["drop_hint"],
        "msg_no_density": t["msg_no_density"],
        "msg_no_doc": t["msg_no_doc"],
        "msg_refs_excluded": t["msg_refs_excluded"],
        "lbl_selected": t["lbl_selected"],
        "toast_copied": t["toast_copied"],
        "toast_copy_err": t["toast_copy_err"],
        "toast_pasted": t["toast_pasted"],
        "toast_paste_err": t["toast_paste_err"],
        "toast_undone": t["toast_undone"],
        "toast_empty": t["toast_empty"],
        "toast_cleared": t["toast_cleared"],
        "toast_autosave_on": t["toast_autosave_on"],
        "toast_autosave_off": t["toast_autosave_off"],
        "toast_err_file": t["toast_err_file"],
    }
    raw = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    return f"""  <script id="i18n-data" type="application/json">{raw}</script>
  <script>window.__WC_I18N=JSON.parse(document.getElementById("i18n-data").textContent);</script>"""


def studio_shell_html(t, page_mode="studio"):
    ref_checked = " checked" if page_mode == "pdf" else ""
    goal_val = "300" if page_mode == "hindi" else ("250" if page_mode == "marathi" else "500")
    return f"""    <section id="tool-shell" aria-label="{esc(t['brand_name'])}">
      <div id="primary-metrics" class="primary-metrics">
        <div class="kpi-card is-hero-kpi" data-kpi="words">
          <span class="kpi-label">{esc(t['kpi_words'])}</span>
          <span id="kpi-words" class="kpi-val">0</span>
        </div>
        <div class="kpi-card" data-kpi="chars">
          <span class="kpi-label">{esc(t['kpi_chars'])}</span>
          <span id="kpi-chars" class="kpi-val">0</span>
        </div>
        <div class="kpi-card" data-kpi="chars-nospace">
          <span class="kpi-label">{esc(t['kpi_chars_nospace'])}</span>
          <span id="kpi-chars-nospace" class="kpi-val">0</span>
        </div>
        <div class="kpi-card" data-kpi="sentences">
          <span class="kpi-label">{esc(t['kpi_sentences'])}</span>
          <span id="kpi-sentences" class="kpi-val">0</span>
        </div>
        <div class="kpi-card" data-kpi="paragraphs">
          <span class="kpi-label">{esc(t['kpi_paragraphs'])}</span>
          <span id="kpi-paragraphs" class="kpi-val">0</span>
        </div>
        <div class="kpi-card" data-kpi="reading">
          <span class="kpi-label">{esc(t['kpi_reading'])}</span>
          <span id="kpi-reading-time" class="kpi-val">0 min 0 sec</span>
        </div>
      </div>

      <div id="char-breakdown-strip" class="sub-metrics-strip" hidden>
        <span class="sub-chip">{esc(t['lbl_letters'])}: <strong id="cb-letters">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_digits'])}: <strong id="cb-digits">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_spaces'])}: <strong id="cb-spaces">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_punct'])}: <strong id="cb-punct">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_graphemes'])}: <strong id="cb-graphemes">0</strong></span>
      </div>

      <div id="devanagari-strip" class="sub-metrics-strip" hidden>
        <span class="sub-chip">{esc(t['lbl_dev_words'])}: <strong id="dev-words">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_dev_akshars'])}: <strong id="dev-akshars">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_dev_matras'])}: <strong id="dev-matras">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_dev_halants'])}: <strong id="dev-halants">0</strong></span>
        <span class="sub-chip">{esc(t['lbl_dev_danda'])}: <strong id="dev-danda">0</strong></span>
      </div>

      <div id="ref-excluded-banner" hidden></div>

      <div id="calc-dual-bar" class="calc-dual-bar" hidden>
        <div class="segmented-toggle" role="group" aria-label="Calculator mode">
          <button id="calc-mode-text" class="seg-btn is-active" type="button">{esc(t['calc_tab_text'])}</button>
          <button id="calc-mode-words" class="seg-btn" type="button">{esc(t['calc_tab_words'])}</button>
        </div>
      </div>

      <div id="calc-words-panel" class="calc-words-panel" hidden>
        <div class="calc-input-row">
          <div class="calc-input-wrap">
            <label class="field-label" for="calc-word-input">{esc(t['calc_words_label'])}</label>
            <input id="calc-word-input" class="studio-input" type="number" min="0" value="1000">
          </div>
          <div>
            <span class="field-label">{esc(t['calc_presets_label'])}</span>
            <div id="calc-wpm-presets" class="pill-group">
              <button class="pill-btn" type="button" data-wpm="100">100 WPM</button>
              <button class="pill-btn" type="button" data-wpm="130">130 WPM</button>
              <button class="pill-btn" type="button" data-wpm="200">200 WPM</button>
              <button class="pill-btn is-active" type="button" data-wpm="238">238 WPM</button>
              <button class="pill-btn" type="button" data-wpm="350">350 WPM</button>
            </div>
          </div>
        </div>
        <div class="calc-results-grid">
          <div class="stat-item"><span class="stat-item-k">{esc(t['kpi_reading'])}</span><span id="calc-read-out" class="stat-item-v">0 min 0 sec</span></div>
          <div class="stat-item"><span class="stat-item-k">{esc(t['calc_speak_out'])}</span><span id="calc-speak-out" class="stat-item-v">0 min 0 sec</span></div>
          <div class="stat-item"><span class="stat-item-k">{esc(t['calc_p500'])}</span><span id="calc-pages-500" class="stat-item-v">0</span></div>
          <div class="stat-item"><span class="stat-item-k">{esc(t['calc_p250'])}</span><span id="calc-pages-250" class="stat-item-v">0</span></div>
        </div>
      </div>

      <div id="editor-card" class="editor-card">
        <div class="editor-quickbar">
          <div class="toolbar-group">
            <button id="btn-paste-text" class="tool-btn tool-btn-accent" type="button">{esc(t['btn_paste'])}</button>
            <button id="btn-undo-text" class="tool-btn" type="button" disabled>{esc(t['btn_undo'])}</button>
            <span id="selection-pill" class="selection-pill" hidden></span>
          </div>
          <div class="toolbar-group">
            <button id="btn-copy-text" class="tool-btn" type="button">{esc(t['btn_copy_text'])}</button>
            <button id="btn-clear-text" class="tool-btn" type="button">{esc(t['btn_clear_text'])}</button>
          </div>
        </div>
        <textarea id="wc-input" rows="10" placeholder="{esc(t['textarea_placeholder'])}" aria-label="{esc(t['h1'])}"></textarea>
        <div class="editor-toolbar">
          <div class="toolbar-group">
            <button id="btn-case-upper" class="tool-btn" type="button">{esc(t['btn_upper'])}</button>
            <button id="btn-case-lower" class="tool-btn" type="button">{esc(t['btn_lower'])}</button>
            <button id="btn-case-title" class="tool-btn" type="button">{esc(t['btn_title'])}</button>
            <button id="btn-case-sentence" class="tool-btn" type="button">{esc(t['btn_sentence'])}</button>
            <button id="btn-clean-spaces" class="tool-btn" type="button">{esc(t['btn_clean_spaces'])}</button>
            <button id="btn-strip-empty" class="tool-btn" type="button">{esc(t['btn_strip_empty'])}</button>
          </div>
          <div class="toolbar-group">
            <button id="btn-export-txt" class="tool-btn" type="button">{esc(t['btn_export_txt'])}</button>
            <button id="btn-export-report" class="tool-btn" type="button">{esc(t['btn_export_report'])}</button>
          </div>
        </div>
      </div>

      <div id="drop-zone">
        <input id="file-input" type="file" accept=".pdf,.docx,.odt,.txt,.md,.csv,.log" class="sr-only" aria-label="{esc(t['btn_browse'])}">
        <div class="drop-info">
          <span id="upload-badge">PDF / DOCX / TXT</span>
          <span id="upload-status">{esc(t['drop_hint'])}</span>
        </div>
        <div class="drop-actions">
          <button id="btn-browse-file" class="btn-primary" type="button">{esc(t['btn_browse'])}</button>
          <button id="btn-clear-doc" class="btn-ghost" type="button" hidden>{esc(t['btn_clear_doc'])}</button>
        </div>
      </div>

      <div class="studio-topbar">
        <div class="topbar-left">
          <span class="pill-label">{esc(t['lbl_samples'])}</span>
          <div id="sample-pills" class="pill-group">
            <button id="btn-sample-en" class="pill-btn" type="button">{esc(t['sample_en'])}</button>
            <button id="btn-sample-hi" class="pill-btn" type="button">{esc(t['sample_hi'])}</button>
            <button id="btn-sample-mr" class="pill-btn" type="button">{esc(t['sample_mr'])}</button>
          </div>
        </div>
        <div class="topbar-right">
          <div id="word-mode-group" class="segmented-toggle" role="group" aria-label="Word counting mode">
            <button id="btn-mode-standard" class="seg-btn is-active" type="button" data-word-mode="standard" aria-pressed="true">{esc(t['mode_standard'])}</button>
            <button id="btn-mode-msword" class="seg-btn" type="button" data-word-mode="msword" aria-pressed="false">{esc(t['mode_msword'])}</button>
          </div>
          <label class="toggle-chip" for="chk-exclude-refs">
            <input id="chk-exclude-refs" type="checkbox"{ref_checked}>
            <span>{esc(t['lbl_exclude_refs'])}</span>
          </label>
          <label class="toggle-chip" for="chk-autosave">
            <input id="chk-autosave" type="checkbox">
            <span>{esc(t['lbl_autosave'])}</span>
          </label>
        </div>
      </div>

      <div id="goal-bar" class="goal-bar">
        <span class="pill-label">{esc(t['lbl_goal'])}</span>
        <div id="goal-presets" class="pill-group goal-presets">
          <button class="pill-btn" type="button" data-goal="250">250</button>
          <button class="pill-btn" type="button" data-goal="500">500</button>
          <button class="pill-btn" type="button" data-goal="1000">1000</button>
          <button class="pill-btn" type="button" data-goal="1500">1500</button>
          <button class="pill-btn" type="button" data-goal="2000">2000</button>
        </div>
        <input id="goal-target-input" class="goal-input" type="number" min="1" value="{goal_val}" aria-label="{esc(t['lbl_goal'])}">
        <div class="goal-track-wrap">
          <div class="goal-track"><div id="goal-progress-fill"></div></div>
          <span id="goal-status-text">0 / {goal_val} (0%)</span>
        </div>
      </div>

      <div id="analytics-bento">
        <div id="bento-tabs" class="bento-tabs" role="tablist">
          <button id="tab-overview" class="bento-tab is-active" type="button" role="tab" aria-selected="true" data-bento-tab="overview">{esc(t['tab_overview'])}</button>
          <button id="tab-density" class="bento-tab" type="button" role="tab" aria-selected="false" data-bento-tab="density">{esc(t['tab_density'])}</button>
          <button id="tab-limits" class="bento-tab" type="button" role="tab" aria-selected="false" data-bento-tab="limits">{esc(t['tab_limits'])}</button>
          <button id="tab-pages" class="bento-tab" type="button" role="tab" aria-selected="false" data-bento-tab="pages">{esc(t['tab_pages'])}</button>
        </div>

        <div id="panel-overview" class="bento-panel" role="tabpanel">
          <div class="overview-grid">
            <div class="control-box">
              <label class="slider-row" for="reading-wpm-slider">
                <span>{esc(t['lbl_read_wpm'])}</span>
                <input id="reading-wpm-slider" type="range" min="100" max="400" step="5" value="238">
                <span id="reading-wpm-val" class="slider-val">238 WPM</span>
              </label>
              <label class="slider-row" for="speaking-wpm-slider">
                <span>{esc(t['lbl_speak_wpm'])}</span>
                <input id="speaking-wpm-slider" type="range" min="80" max="220" step="5" value="130">
                <span id="speaking-wpm-val" class="slider-val">130 WPM</span>
              </label>
              <label class="field-label" for="words-per-page-select">{esc(t['lbl_wpp'])}</label>
              <select id="words-per-page-select" class="studio-select" style="margin-bottom:12px;">
                <option value="250" selected>{esc(t['opt_wpp_250'])}</option>
                <option value="500">{esc(t['opt_wpp_500'])}</option>
              </select>
              <div id="devanagari-box" class="stats-mini-grid">
                <div class="stat-item"><span class="stat-item-k">{esc(t['lbl_dev_words'])}</span><span id="dev-words-b" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['lbl_dev_akshars'])}</span><span id="dev-akshars-b" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['lbl_dev_matras'])}</span><span id="dev-matras-b" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['lbl_dev_halants'])}</span><span id="dev-halants-b" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['lbl_dev_danda'])}</span><span id="dev-danda-b" class="stat-item-v">0</span></div>
              </div>
            </div>
            <div class="stats-box">
              <div class="stats-mini-grid">
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_speak'])}</span><span id="stat-speaking-time" class="stat-item-v">0 min 0 sec</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_pages'])}</span><span id="stat-pages" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_lines'])}</span><span id="stat-lines" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_syllables'])}</span><span id="stat-syllables" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_flesch'])}</span><span id="stat-flesch" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_avg_word'])}</span><span id="stat-avg-word" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_avg_sent'])}</span><span id="stat-avg-sent" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_longest'])}</span><span id="stat-longest" class="stat-item-v">-</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_unique'])}</span><span id="stat-unique" class="stat-item-v">0</span></div>
                <div class="stat-item"><span class="stat-item-k">{esc(t['stat_diversity'])}</span><span id="stat-diversity" class="stat-item-v">0%</span></div>
              </div>
            </div>
          </div>
        </div>

        <div id="panel-density" class="bento-panel" role="tabpanel" hidden>
          <div class="panel-controls-row">
            <div id="density-ngram-pills" class="pill-group">
              <button class="pill-btn is-active" type="button" data-ngram="1">1x</button>
              <button class="pill-btn" type="button" data-ngram="2">2x</button>
              <button class="pill-btn" type="button" data-ngram="3">3x</button>
            </div>
            <label class="toggle-chip" for="chk-filter-stopwords">
              <input id="chk-filter-stopwords" type="checkbox" checked>
              <span>{esc(t['lbl_stopwords'])}</span>
            </label>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>{esc(t['th_term'])}</th><th>{esc(t['th_count'])}</th><th>{esc(t['th_density'])}</th></tr>
              </thead>
              <tbody id="density-tbody"></tbody>
            </table>
          </div>
        </div>

        <div id="panel-limits" class="bento-panel" role="tabpanel" hidden>
          <div id="platform-limits-grid" class="limits-grid"></div>
        </div>

        <div id="panel-pages" class="bento-panel" role="tabpanel" hidden>
          <p id="doc-pages-summary" style="margin:0 0 10px;font-weight:700;color:var(--muted);">{esc(t['msg_no_doc'])}</p>
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>{esc(t['th_page'])}</th><th>{esc(t['th_words'])}</th><th>{esc(t['th_chars'])}</th><th>{esc(t['th_snippet'])}</th></tr>
              </thead>
              <tbody id="doc-pages-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <div id="mobile-sticky-bar">
      <span id="sticky-info">0 w | 0 ch | 0 min 0 sec</span>
      <button id="sticky-copy-btn" class="btn-primary" type="button">{esc(t['sticky_copy'])}</button>
    </div>
    <div id="toast" role="status" aria-live="polite" hidden></div>"""


def quick_howto_html(h2, s1_t, s1_p, s2_t, s2_p, s3_t, s3_p):
    return f"""    <section id="quick-howto">
      <h2>{esc(h2)}</h2>
      <div class="steps-grid">
        <div class="step-box">
          <span class="step-num">{esc(s1_t)}</span>
          <p>{esc(s1_p)}</p>
        </div>
        <div class="step-box">
          <span class="step-num">{esc(s2_t)}</span>
          <p>{esc(s2_p)}</p>
        </div>
        <div class="step-box">
          <span class="step-num">{esc(s3_t)}</span>
          <p>{esc(s3_p)}</p>
        </div>
      </div>
    </section>"""


def tool_graph_jsonld(page_url, title, desc, faqs, steps, crumbs):
    graph = [
        {
            "@type": "WebSite",
            "@id": f"{BASE}/#website",
            "url": f"{BASE}/",
            "name": BRAND_NAME,
            "publisher": {"@type": "Person", "name": "Akshay Pimple", "url": "https://akshaypimple8805.github.io/"},
        },
        {
            "@type": "WebPage",
            "@id": f"{page_url}#webpage",
            "url": page_url,
            "name": title,
            "description": desc,
            "dateModified": LAST_UPDATED_ISO,
            "isPartOf": {"@id": f"{BASE}/#website"},
        },
        {
            "@type": "WebApplication",
            "name": BRAND_NAME,
            "url": page_url,
            "applicationCategory": "UtilitiesApplication",
            "operatingSystem": "Any",
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
            "featureList": [
                "Unicode Intl.Segmenter word and grapheme counting across English, Hindi, Marathi, CJK, and Arabic",
                "Dual Standard and MS Word / Google Docs hyphenation rules",
                "Pure client-side PDF, DOCX, ODT, and TXT extraction with per-page word counts",
                "Automatic trailing References and Bibliography word exclusion",
                "Customizable WPM reading and speaking time calculator with 1x, 2x, 3x keyword density",
            ],
        },
        {
            "@type": "HowTo",
            "name": title,
            "step": [
                {"@type": "HowToStep", "position": i + 1, "name": s_title, "text": s_text}
                for i, (s_title, s_text) in enumerate(steps)
            ],
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "name": name, "item": url}
                for i, (name, url) in enumerate(crumbs)
            ],
        },
        {
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": q,
                    "acceptedAnswer": {"@type": "Answer", "text": a},
                }
                for q, a in faqs
            ],
        },
    ]
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")


def faq_section_html(h2, faqs):
    items = "\n".join(
        f'      <details class="faq-item"><summary>{esc(q)}</summary><p>{esc(a)}</p></details>'
        for q, a in faqs
    )
    return f"""    <section class="faq-section">
      <h2>{esc(h2)}</h2>
{items}
    </section>"""


def render_home_or_locale(code, dir_attr, t):
    page_url = f"{BASE}/" if code == "en" else f"{BASE}/{code}/"
    faqs = [(t[f"q{i}"], t[f"a{i}"]) for i in range(1, 11)]
    steps = [(t["step1_t"], t["step1_p"]), (t["step2_t"], t["step2_p"]), (t["step3_t"], t["step3_p"])]
    crumbs = [(t["brand_name"], page_url)]
    schema_json = tool_graph_jsonld(page_url, t["title"], t["description"], faqs, steps, crumbs)

    return f"""<!DOCTYPE html>
<html lang="{code}" dir="{dir_attr}" data-theme="day">
<head>
{head_common_html(t['title'], t['description'], page_url, is_multilang=True)}
  <script type="application/ld+json">{schema_json}</script>
</head>
<body>
{header_html(active='home', selected_lang=code, t=t, is_tool=True)}
  <main id="main-content" class="container" data-page-mode="studio">
    <section class="hero-section">
      <div class="hero-top">
        <h1>{esc(t['h1'])}</h1>
        <p class="hero-sub">{esc(t['subtitle'])}</p>
      </div>
{studio_shell_html(t, page_mode='studio')}
    </section>

{quick_howto_html(t['howto_h2'], t['step1_t'], t['step1_p'], t['step2_t'], t['step2_p'], t['step3_t'], t['step3_p'])}

    <section class="trust-grid">
      <div class="trust-card"><h3>{esc(t['trust1_t'])}</h3><p>{esc(t['trust1_p'])}</p></div>
      <div class="trust-card"><h3>{esc(t['trust2_t'])}</h3><p>{esc(t['trust2_p'])}</p></div>
      <div class="trust-card"><h3>{esc(t['trust3_t'])}</h3><p>{esc(t['trust3_p'])}</p></div>
    </section>

    <section class="split-cards-grid">
      <a class="split-card" href="/pdf-word-counter/">
        <div><h3>{esc(t['nav_pdf'])}</h3><p>{esc(t['card_pdf_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/hindi-word-counter/">
        <div><h3>{esc(t['nav_hindi'])}</h3><p>{esc(t['card_hindi_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/marathi-word-counter/">
        <div><h3>{esc(t['nav_marathi'])}</h3><p>{esc(t['card_marathi_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/character-counter/">
        <div><h3>{esc(t['nav_char'])}</h3><p>{esc(t['card_char_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
      <a class="split-card" href="/reading-time-calculator/">
        <div><h3>{esc(t['nav_reading'])}</h3><p>{esc(t['card_reading_p'])}</p></div>
        <span class="split-card-cta">{esc(t['card_open'])} &rarr;</span>
      </a>
    </section>

    <article class="article-wrap">
      <p>{esc(t['intro_p'])}</p>

      <h2>{esc(t['art_s1_h2'])}</h2>
      <p>{esc(t['art_s1_p1'])}</p>
      <p>{esc(t['art_s1_p2'])}</p>

      <h2>{esc(t['art_s2_h2'])}</h2>
      <p>{esc(t['art_s2_p1'])}</p>
      <p>{esc(t['art_s2_p2'])}</p>

      <h2>{esc(t['art_s3_h2'])}</h2>
      <p>{esc(t['art_s3_p1'])}</p>
      <p>{esc(t['art_s3_p2'])}</p>

      <h2>{esc(t['art_s4_h2'])}</h2>
      <p>{esc(t['art_s4_p1'])}</p>
      <p>{esc(t['art_s4_p2'])}</p>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{esc(t['tbl_h_metric'])}</th>
              <th>{esc(t['tbl_h_method'])}</th>
              <th>{esc(t['tbl_h_best'])}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><strong>{esc(t['tbl_m1_name'])}</strong></td><td>{esc(t['tbl_m1_rule'])}</td><td>{esc(t['tbl_m1_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m2_name'])}</strong></td><td>{esc(t['tbl_m2_rule'])}</td><td>{esc(t['tbl_m2_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m3_name'])}</strong></td><td>{esc(t['tbl_m3_rule'])}</td><td>{esc(t['tbl_m3_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m4_name'])}</strong></td><td>{esc(t['tbl_m4_rule'])}</td><td>{esc(t['tbl_m4_best'])}</td></tr>
            <tr><td><strong>{esc(t['tbl_m5_name'])}</strong></td><td>{esc(t['tbl_m5_rule'])}</td><td>{esc(t['tbl_m5_best'])}</td></tr>
          </tbody>
        </table>
      </div>

      <h2>{esc(t['art_s5_h2'])}</h2>
      <p>{esc(t['art_s5_p1'])}</p>
      <p>{esc(t['art_s5_p2'])}</p>

      <h2>{esc(t['art_s6_h2'])}</h2>
      <p>{esc(t['art_s6_p1'])}</p>
      <p>{esc(t['art_s6_p2'])}</p>
    </article>

{faq_section_html(t['faq_h2'], faqs)}
  </main>
{footer_html(t)}
{i18n_data_html(t)}
  <script src="/assets/js/wc-engine.js?v={ASSET_VER}" defer></script>
  <script src="/assets/js/wc-ui.js?v={ASSET_VER}" defer></script>
  <script>if("serviceWorker"in navigator){{window.addEventListener("load",function(){{navigator.serviceWorker.register("/sw.js").catch(function(){{}});}});}}</script>
</body>
</html>
"""


def render_split_page(spec, en_t):
    slug = spec["slug"]
    page_mode = spec["page_mode"]
    page_url = f"{BASE}/{slug}/"
    steps = [
        (spec["step1_t"], spec["step1_p"]),
        (spec["step2_t"], spec["step2_p"]),
        (spec["step3_t"], spec["step3_p"]),
    ]
    crumbs = [(BRAND_NAME, f"{BASE}/"), (spec["h1"], page_url)]
    schema_json = tool_graph_jsonld(page_url, spec["title"], spec["description"], spec["faqs"], steps, crumbs)

    sections_html = []
    for sec in spec["sections"]:
        sections_html.append(f'      <h2>{esc(sec["h2"])}</h2>')
        for p in sec["paragraphs"]:
            sections_html.append(f"      <p>{esc(p)}</p>")
        if "table" in sec:
            tbl = sec["table"]
            ths = "".join(f"<th>{esc(h)}</th>" for h in tbl["headers"])
            trs = "\n".join(
                "            <tr>" + "".join(f"<td>{esc(c)}</td>" for c in row) + "</tr>"
                for row in tbl["rows"]
            )
            sections_html.append(
                f'      <div class="table-wrap">\n        <table>\n          <thead><tr>{ths}</tr></thead>\n          <tbody>\n{trs}\n          </tbody>\n        </table>\n      </div>'
            )

    return f"""<!DOCTYPE html>
<html lang="en" dir="ltr" data-theme="day">
<head>
{head_common_html(spec['title'], spec['description'], page_url, is_multilang=False)}
  <script type="application/ld+json">{schema_json}</script>
</head>
<body>
{header_html(active=page_mode, selected_lang='en', t=en_t, is_tool=True)}
  <main id="main-content" class="container" data-page-mode="{page_mode}">
    <section class="hero-section">
      <div class="hero-top">
        <h1>{esc(spec['h1'])}</h1>
        <p class="hero-sub">{esc(spec['subtitle'])}</p>
      </div>
{studio_shell_html(en_t, page_mode=page_mode)}
    </section>

{quick_howto_html(spec['howto_h2'], spec['step1_t'], spec['step1_p'], spec['step2_t'], spec['step2_p'], spec['step3_t'], spec['step3_p'])}

    <article class="article-wrap">
      <p>{esc(spec['intro_p'])}</p>
{chr(10).join(sections_html)}
    </article>

{faq_section_html(f"Frequently Asked Questions: {en_t[spec['nav_key']]}", spec['faqs'])}
  </main>
{footer_html(en_t)}
{i18n_data_html(en_t)}
  <script src="/assets/js/wc-engine.js?v={ASSET_VER}" defer></script>
  <script src="/assets/js/wc-ui.js?v={ASSET_VER}" defer></script>
  <script>if("serviceWorker"in navigator){{window.addEventListener("load",function(){{navigator.serviceWorker.register("/sw.js").catch(function(){{}});}});}}</script>
</body>
</html>
"""


def render_legal_page(spec, en_t):
    slug = spec["slug"]
    page_url = f"{BASE}/{slug}/"
    graph = []
    if slug == "about":
        graph.append({
            "@type": "AboutPage",
            "name": spec["title"],
            "url": page_url,
            "dateModified": LAST_UPDATED_ISO,
        })
        graph.append({
            "@type": "Person",
            "name": "Akshay Pimple",
            "url": "https://akshaypimple8805.github.io/",
            "sameAs": ["https://github.com/akshaypimple8805", "https://akshaypimple8805.github.io/"],
            "jobTitle": "Independent Software Engineer",
        })
        graph.append({
            "@type": "Organization",
            "name": BRAND_NAME,
            "url": f"{BASE}/",
            "logo": f"{BASE}/assets/img/icon-512.png",
        })
    else:
        graph.append({
            "@type": "WebPage",
            "name": spec["title"],
            "url": page_url,
            "dateModified": LAST_UPDATED_ISO,
        })
    graph.append({
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": BRAND_NAME, "item": f"{BASE}/"},
            {"@type": "ListItem", "position": 2, "name": spec["title"], "item": page_url},
        ],
    })
    schema_json = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")

    contact_script = ""
    if slug == "contact":
        contact_script = f"""  <script>
    (function(){{
      var copyBtn=document.getElementById("btn-copy-email");
      var copyStat=document.getElementById("copy-email-status");
      if(copyBtn){{
        copyBtn.addEventListener("click",function(){{
          if(navigator.clipboard&&navigator.clipboard.writeText){{
            navigator.clipboard.writeText("{CONTACT_EMAIL}").then(function(){{
              if(copyStat)copyStat.textContent="Copied {CONTACT_EMAIL} to clipboard.";
            }});
          }}
        }});
      }}
      var form=document.getElementById("contact-form");
      var stat=document.getElementById("cf-status");
      if(form){{
        form.addEventListener("submit",function(e){{
          e.preventDefault();
          var n=(document.getElementById("cf-name").value||"").trim();
          var tp=(document.getElementById("cf-topic").value||"Feedback").trim();
          var m=(document.getElementById("cf-msg").value||"").trim();
          var subj=encodeURIComponent("[WordCounter] "+tp+" from "+n);
          var body=encodeURIComponent("Name: "+n+"\\nTopic: "+tp+"\\n\\n"+m);
          if(stat)stat.textContent="Opening your email client to send to {CONTACT_EMAIL}...";
          window.location.href="mailto:{CONTACT_EMAIL}?subject="+subj+"&body="+body;
        }});
      }}
    }})();
  </script>"""

    return f"""<!DOCTYPE html>
<html lang="en" dir="ltr" data-theme="day">
<head>
{head_common_html(spec['title'], spec['description'], page_url, is_multilang=False)}
  <script type="application/ld+json">{schema_json}</script>
</head>
<body>
{header_html(active=slug, selected_lang='en', t=en_t, is_tool=False)}
  <main id="main-content" class="container legal-main" data-page-mode="legal">
{spec['body']}
  </main>
{footer_html(en_t)}
{contact_script}
  <script src="/assets/js/wc-engine.js?v={ASSET_VER}" defer></script>
  <script src="/assets/js/wc-ui.js?v={ASSET_VER}" defer></script>
  <script>if("serviceWorker"in navigator){{window.addEventListener("load",function(){{navigator.serviceWorker.register("/sw.js").catch(function(){{}});}});}}</script>
</body>
</html>
"""


def render_sw_js():
    return f"""const CACHE_NAME = "wordcounter-{ASSET_VER}";
const PRECACHE = [
  "/",
  "/styles.css?v={ASSET_VER}",
  "/assets/js/wc-engine.js?v={ASSET_VER}",
  "/assets/js/wc-ui.js?v={ASSET_VER}",
  "/manifest.webmanifest"
];

self.addEventListener("install", (event) => {{
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
}});

self.addEventListener("activate", (event) => {{
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener("fetch", (event) => {{
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isVersionedAsset =
    url.search.includes("v=") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".webmanifest");

  if (isVersionedAsset && event.request.mode !== "navigate") {{
    event.respondWith(
      caches.match(event.request).then((cached) => {{
        if (cached) return cached;
        return fetch(event.request).then((res) => {{
          if (res && res.status === 200) {{
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }}
          return res;
        }});
      }})
    );
    return;
  }}

  event.respondWith(
    fetch(event.request)
      .then((res) => {{
        if (res && res.status === 200) {{
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }}
        return res;
      }})
      .catch(() => caches.match(event.request))
  );
}});
"""


def render_root_infra(urls):
    write_file("CNAME", "wordcounter.maharashtraboardsolutions.net\n")
    write_file("ads.txt", f"google.com, {ADSENSE_PUB}, DIRECT, f08c47fec0942fa0\n")
    write_file(
        "robots.txt",
        "\n".join([
            "User-agent: *",
            "Allow: /",
            "",
            "User-agent: GPTBot",
            "Allow: /",
            "",
            "User-agent: OAI-SearchBot",
            "Allow: /",
            "",
            "User-agent: ChatGPT-User",
            "Allow: /",
            "",
            "User-agent: PerplexityBot",
            "Allow: /",
            "",
            "User-agent: ClaudeBot",
            "Allow: /",
            "",
            "User-agent: Google-Extended",
            "Allow: /",
            "",
            "User-agent: Applebot-Extended",
            "Allow: /",
            "",
            f"Sitemap: {BASE}/sitemap.xml",
            "",
        ]),
    )
    write_file(
        "llms.txt",
        f"""# {BRAND_NAME} ({BASE}/)

> 100% client-side Unicode Intl.Segmenter word counter, Devanagari Hindi & Marathi akshar counter, local PDF/DOCX/TXT extractor with reference exclusion, character counter, and reading time calculator.

## Core Tools
- [Word Counter Studio]({BASE}/): Live word count, Standard vs MS Word mode, Hindi & Marathi akshars, PDF/DOCX extraction, keyword density, and reading time in 74 languages.
- [PDF Word Counter]({BASE}/pdf-word-counter/): Zero-upload browser PDF, DOCX, ODT, and TXT counter with Exclude References toggle and per-page word counts.
- [Hindi Word Counter]({BASE}/hindi-word-counter/): Devanagari word, akshar cluster, matra, halant, and Poorna Viram sentence counter for SSC and CPCT prep.
- [Marathi Word Counter]({BASE}/marathi-word-counter/): Marathi word, jodakshar, akshar cluster, and MPSC essay word counter.
- [Character Counter]({BASE}/character-counter/): Characters with and without spaces, grapheme clusters, letters, digits, and Google SERP / X / Instagram / SMS limits.
- [Reading Time Calculator]({BASE}/reading-time-calculator/): Dual-mode text and direct word-count calculator for reading minutes, speech duration, and page estimates.

## Trust & Legal
- Creator: Akshay Pimple (https://akshaypimple8805.github.io/)
- Contact: {CONTACT_EMAIL}
- Privacy: Zero server text or document uploads; all processing runs locally in browser RAM.
""",
    )
    write_file("sw.js", render_sw_js())

    sm_entries = []
    for u in urls:
        prio = "1.0" if u == f"{BASE}/" else ("0.9" if any(s in u for s in SPLIT_PAGES) else ("0.4" if any(s in u for s in LEGAL_PAGES) else "0.8"))
        sm_entries.append(f"  <url>\n    <loc>{u}</loc>\n    <lastmod>{LAST_UPDATED_ISO}</lastmod>\n    <priority>{prio}</priority>\n  </url>")
    write_file(
        "sitemap.xml",
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(sm_entries)
        + "\n</urlset>\n",
    )


def main():
    parser = argparse.ArgumentParser(description="Build WordCounter static site")
    parser.add_argument("--en-only", action="store_true", help="Skip non-English lang/*.json folders even if present")
    args = parser.parse_args()

    en_data = load_json(ROOT / "lang" / "en.json")
    built_urls = []

    home_html = render_home_or_locale("en", "ltr", en_data)
    sanity_check_text(home_html, "index.html", is_html=True)
    write_file("index.html", home_html)
    built_urls.append(f"{BASE}/")

    rendered_locales = 1
    if not args.en_only:
        for code, _, _, is_rtl in WC_LANGUAGES:
            if code == "en":
                continue
            lp = ROOT / "lang" / f"{code}.json"
            if not lp.exists():
                continue
            ldata = load_json(lp)
            merged = dict(en_data)
            merged.update({k: v for k, v in ldata.items() if isinstance(v, str) and v.strip()})
            if any(k not in ldata for k in en_data):
                continue
            dir_attr = "rtl" if (is_rtl or code in RTL_CODES) else "ltr"
            lhtml = render_home_or_locale(code, dir_attr, merged)
            sanity_check_text(lhtml, f"{code}/index.html", is_html=True)
            write_file(f"{code}/index.html", lhtml)
            built_urls.append(f"{BASE}/{code}/")
            rendered_locales += 1

    for slug, spec in SPLIT_PAGES.items():
        shtml = render_split_page(spec, en_data)
        sanity_check_text(shtml, f"{slug}/index.html", is_html=True)
        write_file(f"{slug}/index.html", shtml)
        built_urls.append(f"{BASE}/{slug}/")

    for slug, spec in LEGAL_PAGES.items():
        lhtml = render_legal_page(spec, en_data)
        sanity_check_text(lhtml, f"{slug}/index.html", is_html=True)
        write_file(f"{slug}/index.html", lhtml)
        built_urls.append(f"{BASE}/{slug}/")

    render_root_infra(built_urls)
    print(f"BUILD_SUCCESS locales={rendered_locales} splits={len(SPLIT_PAGES)} legals={len(LEGAL_PAGES)} total_urls={len(built_urls)} asset_ver={ASSET_VER}")


if __name__ == "__main__":
    main()

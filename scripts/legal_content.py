#!/usr/bin/env python3
"""Bespoke domain-specific legal and EEAT pages for WordCounter."""

ABOUT_HTML = """
<section class="legal-hero-split">
  <div>
    <h1>About WordCounter Studio</h1>
    <p>WordCounter (<code>wordcounter.maharashtraboardsolutions.net</code>) is an independent browser-native text analysis and document counting workspace created by <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a> so writers, students, translators, and SEO editors can measure words, characters, Devanagari akshars, and PDF or DOCX page totals without uploading drafts to remote servers.</p>
    <p>Conventional web counters routinely break on Hindi and Marathi scripts, inflate character totals on vowel matras, gate PDF word counts behind paid subscriptions, or clutter the editor with prefilled ad copy. WordCounter opens to an instant empty writing canvas and runs every calculation strictly inside browser memory.</p>
    <p><strong>Creator:</strong> <a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a> | <a href="https://github.com/akshaypimple8805" target="_blank" rel="noopener">GitHub</a> &middot; <strong>Last updated:</strong> December 16, 2026</p>
  </div>
  <div class="legal-panel">
    <h2>Studio Technical Summary</h2>
    <p><strong>Execution Model:</strong> 100% Client-Side Vanilla JavaScript</p>
    <p><strong>Script Tokenization:</strong> Unicode Intl.Segmenter (Word &amp; Grapheme)</p>
    <p><strong>Document Parsers:</strong> Local PDF Stream / CMap, DOCX &amp; ODT ZIP XML</p>
    <p><strong>Corrections SLA:</strong> 24 to 48 hours via kpimple234+words@gmail.com</p>
  </div>
</section>

<section class="bento-grid">
  <div class="bento-card">
    <h2>1. Multilingual Devanagari Precision</h2>
    <p>Using Unicode word and grapheme segmentation alongside Devanagari code-point analysis, WordCounter counts Hindi and Marathi words accurately and distinguishes visual Akshar clusters from raw vowel matras and halants.</p>
  </div>
  <div class="bento-card">
    <h2>2. Dual Standard &amp; MS Word Rules</h2>
    <p>Writers can toggle seamlessly between strict Unicode segmentation and Microsoft Word / Google Docs compound rules for hyphenated and slash-joined tokens, plus strip trailing bibliography sections automatically.</p>
  </div>
  <div class="bento-card">
    <h2>3. Pure Browser PDF &amp; DOCX Engine</h2>
    <p>Native browser DecompressionStream APIs unpack DOCX XML paragraphs and compressed PDF object streams with ToUnicode CMaps locally in RAM, returning per-page word counts with zero network uploads.</p>
  </div>
</section>

<section class="legal-panel">
  <h2>Engineering Methodology &amp; Verification Benchmarks</h2>
  <p>Core linguistic and document extraction functions (<code>analyzeText</code>, <code>stripReferences</code>, <code>transformText</code>, <code>estimateFromWordCount</code>, and <code>extractDocumentText</code>) are regression-tested with automated Node.js unit suites across English, Hindi, Marathi, CJK, RTL, DOCX, and PDF fixtures before publishing.</p>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Subsystem</th><th>Verification Scope</th><th>Known Technical Boundaries</th></tr>
      </thead>
      <tbody>
        <tr><td>Word &amp; Grapheme Engine</td><td>Intl.Segmenter accuracy on Latin, Devanagari, CJK, and Arabic</td><td>Older browsers lacking Intl.Segmenter fall back to Unicode script regex</td></tr>
        <tr><td>PDF Stream Extractor</td><td>Cross-reference tables, PDF 1.5 ObjStm, ToUnicode CMap, UTF-16BE</td><td>Image-only scanned PDFs and password-encrypted files return explicit notices</td></tr>
        <tr><td>Reference Stripping</td><td>Detects standalone References, Bibliography, and Works Cited headings</td><td>Mid-document inline citations remain counted inside body prose</td></tr>
        <tr><td>Monetization &amp; Editorial</td><td>Non-intrusive Google AdSense placements (pub-9331729140178091)</td><td>Bug reports and translation fixes reviewed within 24 to 48 hours</td></tr>
      </tbody>
    </table>
  </div>
</section>
"""

CONTACT_HTML = """
<section class="legal-panel">
  <h1>Contact WordCounter Support</h1>
  <p>Found an edge case in Hindi or Marathi akshar counting, a PDF text stream quirk, a translation improvement, or a feature suggestion for WordCounter? Write to us anytime at <strong>kpimple234+words@gmail.com</strong>. We respond within <strong>24 to 48 hours</strong> globally.</p>
  <p><strong>Last updated:</strong> December 16, 2026</p>
</section>

<div class="checklist-split">
  <section class="legal-panel">
    <h2>Helpful Details for Bug Reports</h2>
    <p>Including a quick summary of your setup helps us reproduce engine or parser behavior fast (please never email confidential PDFs or private documents):</p>
    <ul>
      <li><strong>Tool Page Used:</strong> Main Word Counter, PDF Counter, Hindi Counter, Marathi Counter, Character Counter, or Reading Time Calculator.</li>
      <li><strong>Counting Mode:</strong> Standard vs MS Word mode, and whether Exclude References was enabled.</li>
      <li><strong>Browser &amp; Device:</strong> Example: Windows 11 Chrome, macOS Safari, iPhone Safari, or Android Chrome.</li>
      <li><strong>Symptom Observed:</strong> Example: Scanned PDF warning, character count mismatch on specific Unicode emoji or conjunct, or mobile layout issue.</li>
    </ul>
    <p><strong>Direct Email:</strong> <a href="mailto:kpimple234+words@gmail.com">kpimple234+words@gmail.com</a></p>
    <button id="btn-copy-email" class="btn-secondary" type="button">Copy Support Email</button>
    <p id="copy-email-status" aria-live="polite" style="margin-top:8px;font-size:0.86rem;color:var(--teal);"></p>
  </section>

  <section class="legal-panel">
    <h2>Send Feedback or Bug Report</h2>
    <form id="contact-form" class="contact-form">
      <div>
        <label class="field-label" for="cf-name">Your Name</label>
        <input id="cf-name" class="studio-input" type="text" required placeholder="Priya Sharma">
      </div>
      <div>
        <label class="field-label" for="cf-topic">Topic</label>
        <select id="cf-topic" class="studio-select">
          <option value="Bug Report">Engine / PDF Parser Bug Report</option>
          <option value="Script Accuracy">Hindi / Marathi / Unicode Feedback</option>
          <option value="Translation Fix">Language Translation Correction</option>
          <option value="General Feedback">General Feedback</option>
        </select>
      </div>
      <div>
        <label class="field-label" for="cf-msg">Details (Do not paste confidential documents)</label>
        <textarea id="cf-msg" class="studio-input" required placeholder="Describe the tool page, mode, browser, and expected vs actual count..."></textarea>
      </div>
      <button type="submit" class="btn-primary">Open Email Draft</button>
      <p id="cf-status" aria-live="polite" style="margin:0;font-size:0.86rem;color:var(--muted);"></p>
    </form>
  </section>
</div>
"""

PRIVACY_HTML = """
<section class="legal-panel">
  <h1>Privacy Policy for WordCounter</h1>
  <p>WordCounter (<code>wordcounter.maharashtraboardsolutions.net</code>) is engineered around strict client-side text and document processing. Everything you type, paste, or open in PDF, DOCX, ODT, or TXT format remains inside your local browser memory and is never transmitted to our servers. <strong>Last updated:</strong> December 16, 2026.</p>
</section>

<section class="legal-panel">
  <h2>Data Lifecycle &amp; Browser Storage Matrix</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Data Category</th><th>Where Processed</th><th>Retention &amp; Transmission</th></tr>
      </thead>
      <tbody>
        <tr><td>Typed or Pasted Text</td><td>Local JavaScript memory inside your active browser tab</td><td>Zero server upload; cleared immediately when tab closes or Clear is clicked</td></tr>
        <tr><td>Dropped PDF, DOCX, ODT &amp; TXT Files</td><td>Local browser ArrayBuffer and DecompressionStream memory</td><td>Zero bytes transmitted over the network; never stored remotely</td></tr>
        <tr><td>Optional Auto-Save Drafts</td><td>Browser <code>localStorage</code> keys (<code>wc_autosave_on</code>, <code>wc_saved_text</code>)</td><td>Disabled by default; writes locally only if you switch Auto-Save ON</td></tr>
        <tr><td>Theme Preference (Day / Night)</td><td>Browser <code>localStorage</code> key (<code>wc_theme_v1</code>)</td><td>Stays locally on your device; clearable anytime via browser site data</td></tr>
        <tr><td>Advertising Cookies (Google AdSense)</td><td>Third-party ad partner infrastructure (Publisher ID <code>pub-9331729140178091</code>)</td><td>Governed by Google Privacy and Ad Settings policies linked below</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="legal-panel">
  <h2>Google AdSense &amp; Partner Cookie Disclosures</h2>
  <p>WordCounter uses Google AdSense (<code>pub-9331729140178091</code>) to keep all word counting, Devanagari analysis, and local PDF/DOCX extraction tools 100% free with zero paywalls. Third-party vendors, including Google, use cookies to serve ads based on a visitor's prior visits to this website or other websites on the internet.</p>
  <p>Google's use of advertising cookies enables it and its partners to serve ads to users based on their visits to this site and other sites. You may opt out of personalized advertising anytime by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener">Google Ad Settings</a>, and you can review how Google handles partner site data at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">How Google uses information from sites or apps that use our services</a>.</p>
</section>

<section class="bento-grid">
  <div class="bento-card">
    <h2>GDPR / EEA &amp; UK Rights</h2>
    <p>Visitors in the European Economic Area and the United Kingdom retain full rights to access, correct, erase, or restrict personal data and withdraw ad consent anytime. Because WordCounter never collects or stores uploaded documents or drafts on servers, zero server-side text erasure is needed.</p>
  </div>
  <div class="bento-card">
    <h2>CCPA / CPRA (California)</h2>
    <p>California residents have the right to know what categories of data are processed and to opt out of cross-context behavioral advertising. WordCounter never sells user drafts, documents, or personal reading logs.</p>
  </div>
  <div class="bento-card">
    <h2>COPPA Children's Privacy</h2>
    <p>WordCounter is a general writing utility not directed toward children under age 13 and does not knowingly collect personal information from children under 13. Parents or guardians may contact <a href="mailto:kpimple234+words@gmail.com">kpimple234+words@gmail.com</a> anytime.</p>
  </div>
</section>
"""

DISCLAIMER_HTML = """
<section class="legal-panel">
  <h1>Disclaimer</h1>
  <p><strong>Last updated:</strong> December 16, 2026</p>
  <div class="callout-box">
    <p><strong>Utility Scope Notice:</strong> WordCounter is a client-side linguistic, character, reading-time, and document-counting tool provided on an "as is" basis. Users remain responsible for verifying final submissions against official examination, university, publisher, or portal requirements.</p>
  </div>
</section>

<section class="legal-panel">
  <h2>Counting Boundaries &amp; Non-Affiliation Matrix</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Area</th><th>What WordCounter Computes</th><th>User Verification Responsibility</th></tr>
      </thead>
      <tbody>
        <tr><td>Standard vs MS Word Rules</td><td>Provides both Unicode Intl.Segmenter word boundaries and MS Word hyphen/slash rules</td><td>Confirm whether your journal, exam portal, or client counts hyphenated words as 1 or 2 tokens</td></tr>
        <tr><td>Devanagari &amp; Exam Benchmarks</td><td>Displays SSC/CPCT, MPSC, IELTS, Common App, and UPSC reference gauges</td><td>Always check the latest official exam notification for strict word ceiling rules</td></tr>
        <tr><td>PDF &amp; DOCX Text Extraction</td><td>Decodes embedded text streams and XML paragraphs locally in browser RAM</td><td>Scanned image PDFs or heavily stylized multi-column layouts should be cross-checked visually</td></tr>
        <tr><td>Reading &amp; Speaking WPM</td><td>Estimates duration from customizable WPM sliders and 250/500 wpp page standards</td><td>Actual delivery speed varies with pauses, technical jargon, and page typography</td></tr>
        <tr><td>Non-Affiliation Clause</td><td>Independent web studio created by Akshay Pimple</td><td>Not affiliated with, endorsed by, or partnered with Microsoft, Google, IELTS, UPSC, MPSC, SSC, X, Meta, or LinkedIn</td></tr>
      </tbody>
    </table>
  </div>
</section>
"""

TERMS_HTML = """
<section class="legal-panel">
  <h1>Terms &amp; Conditions</h1>
  <p>By accessing or using <strong>WordCounter</strong> (<code>wordcounter.maharashtraboardsolutions.net</code>), you agree to the terms described below. <strong>Last updated:</strong> December 16, 2026.</p>
</section>

<div class="rules-grid">
  <section class="rule-box rule-box--ok">
    <h2>Permitted Use</h2>
    <ul>
      <li>Count words, characters, Devanagari akshars, reading times, keyword density, and local PDF or DOCX files for personal, academic, journalistic, or commercial projects.</li>
      <li>Export plain text and summary reports freely with zero watermarks or attribution requirements.</li>
      <li>Link directly to WordCounter tool pages from classrooms, editorial stylebooks, or tutorials.</li>
    </ul>
  </section>
  <section class="rule-box rule-box--no">
    <h2>Prohibited Use</h2>
    <ul>
      <li>Do not deploy automated scrapers, abusive bots, or framing wrappers that overload static hosting or impersonate the WordCounter brand.</li>
      <li>Do not scrape or republish translated locale pages or editorial documentation as competing mirror sites.</li>
      <li>Do not strip copyright or attribution notices from published source code for misleading redistribution.</li>
    </ul>
  </section>
</div>

<section class="legal-panel">
  <h2>Intellectual Property, Liability &amp; Governing Law</h2>
  <p><strong>Your Content Ownership:</strong> You retain 100% ownership and copyright over every essay, manuscript, PDF, DOCX file, and text snippet analyzed inside WordCounter. Because all parsing and counting executes strictly in your local browser, we assert zero license or claim over your writing.</p>
  <p><strong>Limitation of Liability:</strong> To the maximum extent permitted by law, WordCounter and its creator (<a href="https://akshaypimple8805.github.io/" target="_blank" rel="noopener">Akshay Pimple</a>) shall not be liable for any indirect, incidental, or consequential damages, rejected submissions, or data loss arising from use of this utility.</p>
  <p><strong>Governing Law:</strong> These Terms &amp; Conditions are governed by and construed in accordance with the <strong>laws of India</strong>, without regard to conflict-of-law principles. Questions may be sent to <a href="mailto:kpimple234+words@gmail.com">kpimple234+words@gmail.com</a>.</p>
</section>
"""

LEGAL_PAGES = {
    "about": {
        "slug": "about",
        "title": "About WordCounter: Local Unicode & PDF Counting Architecture",
        "description": "Learn how WordCounter counts English, Hindi, Marathi, PDF, and DOCX words locally in your browser with zero uploads and Intl.Segmenter accuracy.",
        "body": ABOUT_HTML,
    },
    "contact": {
        "slug": "contact",
        "title": "Contact WordCounter: Bug Reports & Support",
        "description": "Contact WordCounter support at kpimple234+words@gmail.com for bug reports, Hindi or Marathi script feedback, or translation corrections within 24 to 48 hours.",
        "body": CONTACT_HTML,
    },
    "privacy-policy": {
        "slug": "privacy-policy",
        "title": "Privacy Policy | WordCounter Zero-Upload Text Studio",
        "description": "Read WordCounter's privacy policy covering zero-upload local text and PDF processing, optional localStorage auto-save, Google AdSense cookies, GDPR, CCPA, and COPPA.",
        "body": PRIVACY_HTML,
    },
    "disclaimer": {
        "slug": "disclaimer",
        "title": "Disclaimer | WordCounter Accuracy Scope & Non-Affiliation",
        "description": "Read the WordCounter disclaimer covering Standard vs MS Word rules, PDF extraction limits, WPM timing estimates, and third-party non-affiliation.",
        "body": DISCLAIMER_HTML,
    },
    "terms": {
        "slug": "terms",
        "title": "Terms & Conditions | WordCounter Online Studio",
        "description": "Review permitted usage, user writing ownership, limitation of liability, and governing law for WordCounter.",
        "body": TERMS_HTML,
    },
}

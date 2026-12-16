import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const enginePath = path.resolve('d:/vehicle speed test blogger/wordcounter.maharashtraboardsolutions.net/assets/js/wc-engine.js');
const testPath = path.resolve('d:/vehicle speed test blogger/wordcounter.maharashtraboardsolutions.net/tests/test_wc_engine.mjs');
const WordCounterEngine = require(enginePath);

/* ========================================================================
   Test Helpers: Pure-JS ZIP & PDF Builders
   ======================================================================== */
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZip(entries) {
  const localParts = [];
  const cdParts = [];
  let offset = 0;

  for (const ent of entries) {
    const nameBytes = Buffer.from(ent.name, 'utf8');
    const raw = Buffer.from(ent.data, 'utf8');
    const method = ent.compress ? 8 : 0;
    const comp = ent.compress ? zlib.deflateRawSync(raw) : raw;
    const crc = crc32(raw);

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0, 6);
    localHdr.writeUInt16LE(method, 8);
    localHdr.writeUInt32LE(crc, 14);
    localHdr.writeUInt32LE(comp.length, 18);
    localHdr.writeUInt32LE(raw.length, 22);
    localHdr.writeUInt16LE(nameBytes.length, 26);
    localHdr.writeUInt16LE(0, 28);

    localParts.push(localHdr, nameBytes, comp);

    const cdHdr = Buffer.alloc(46);
    cdHdr.writeUInt32LE(0x02014b50, 0);
    cdHdr.writeUInt16LE(20, 4);
    cdHdr.writeUInt16LE(20, 6);
    cdHdr.writeUInt16LE(0, 8);
    cdHdr.writeUInt16LE(method, 10);
    cdHdr.writeUInt32LE(crc, 16);
    cdHdr.writeUInt32LE(comp.length, 20);
    cdHdr.writeUInt32LE(raw.length, 24);
    cdHdr.writeUInt16LE(nameBytes.length, 28);
    cdHdr.writeUInt16LE(0, 30);
    cdHdr.writeUInt16LE(0, 32);
    cdHdr.writeUInt32LE(offset, 42);

    cdParts.push(cdHdr, nameBytes);
    offset += localHdr.length + nameBytes.length + comp.length;
  }

  const cdBuf = Buffer.concat(cdParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return new Uint8Array(Buffer.concat([...localParts, cdBuf, eocd]));
}

function buildClassicPdf(objectsMap, rootNum, extraTrailer = '') {
  const chunks = [Buffer.from('%PDF-1.4\n', 'latin1')];
  let offset = chunks[0].length;
  const maxNum = Math.max(...objectsMap.keys());
  const offsets = new Map();

  for (let i = 1; i <= maxNum; i += 1) {
    if (!objectsMap.has(i)) continue;
    offsets.set(i, offset);
    const body = objectsMap.get(i);
    const header = Buffer.from(`${i} 0 obj\n`, 'latin1');
    const bodyBuf = Buffer.isBuffer(body) ? body : Buffer.from(body, 'latin1');
    const footer = Buffer.from('\nendobj\n', 'latin1');
    chunks.push(header, bodyBuf, footer);
    offset += header.length + bodyBuf.length + footer.length;
  }

  const xrefPos = offset;
  let xrefStr = `xref\n0 ${maxNum + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= maxNum; i += 1) {
    if (offsets.has(i)) {
      xrefStr += `${String(offsets.get(i)).padStart(10, '0')} 00000 n \n`;
    } else {
      xrefStr += `0000000000 65535 f \n`;
    }
  }
  const trailer = `trailer\n<< /Size ${maxNum + 1} /Root ${rootNum} 0 R ${extraTrailer}>>\nstartxref\n${xrefPos}\n%%EOF\n`;
  chunks.push(Buffer.from(xrefStr + trailer, 'latin1'));
  return new Uint8Array(Buffer.concat(chunks));
}

function buildStreamObj(dictProps, rawStreamBuf) {
  return Buffer.concat([
    Buffer.from(`<< ${dictProps} /Length ${rawStreamBuf.length} >>\nstream\n`, 'latin1'),
    rawStreamBuf,
    Buffer.from('\nendstream', 'latin1')
  ]);
}

/* ========================================================================
   1. Empty Text & Core Metrics
   ======================================================================== */
test('analyzeText handles empty string and basic English text cleanly', () => {
  const empty = WordCounterEngine.analyzeText('');
  assert.equal(empty.words, 0);
  assert.equal(empty.charsWithSpaces, 0);
  assert.equal(empty.sentences, 0);
  assert.equal(empty.paragraphs, 0);
  assert.equal(empty.lines, 0);
  assert.equal(empty.pages, 0);
  assert.equal(empty.readingTimeLabel, '0 min 0 sec');
  assert.equal(empty.readabilityLabel, 'N/A');
  assert.equal(empty.platforms.length, 10);

  const sample = 'Hello world! This is a clean test.\nSecond paragraph has 123 numbers.';
  const res = WordCounterEngine.analyzeText(sample);
  assert.equal(res.words, 12);
  assert.equal(res.sentences, 3);
  assert.equal(res.paragraphs, 2);
  assert.equal(res.lines, 2);
  assert.equal(res.digits, 3);
  assert.equal(res.pages, 1);
  assert.ok(res.letters > 0);
  assert.ok(res.spaces > 0);
  assert.ok(res.punctuation >= 3);
  assert.ok(res.fleschScore > 0 && res.fleschScore <= 100);
  assert.equal(res.longestWord, 'paragraph');
  assert.equal(res.uniqueWords, 12);
  assert.equal(res.lexicalDiversity, 100);
  assert.equal(res.devanagari.hasDevanagari, false);
});

/* ========================================================================
   2. Devanagari Hindi & Marathi Accuracy (Beating SERP Competitors)
   ======================================================================== */
test('Devanagari Hindi/Marathi word count & Akshar cluster accuracy', () => {
  const devText = 'नमस्ते दुनिया! मराठी भाषा आणि हिंदी शब्द मोजणी तपासूया.';
  const res = WordCounterEngine.analyzeText(devText);

  assert.equal(res.words, 9);
  assert.equal(res.sentences, 2);
  assert.equal(res.devanagari.hasDevanagari, true);
  assert.equal(res.devanagari.devanagariWords, 9);
  assert.equal(res.devanagari.aksharClusters, 24);
  assert.equal(res.devanagari.vowelMatras, 16);
  assert.equal(res.devanagari.halants, 2);
  assert.equal(res.devanagari.dandaSentences, 0);
  /* Grapheme charsWithSpaces (34) differs cleanly from raw UTF-16 length (55) */
  assert.equal(res.charsWithSpaces, 34);
  assert.equal(res.unicodeLength, 55);
  assert.equal(res.letters, 24);
  assert.equal(res.spaces, 8);
  assert.equal(res.punctuation, 2);

  const dandaText = 'आप कैसे हैं। मैं ठीक हूँ॥';
  const dandaRes = WordCounterEngine.analyzeText(dandaText);
  assert.equal(dandaRes.words, 6);
  assert.equal(dandaRes.sentences, 2);
  assert.equal(dandaRes.devanagari.dandaSentences, 2);
});

/* ========================================================================
   3. Multilingual Scripts (CJK, Arabic RTL, Emoji Graphemes)
   ======================================================================== */
test('Multilingual CJK, Arabic RTL, and Emoji grapheme segmentation', () => {
  const cjk = WordCounterEngine.analyzeText('日本語のテストです');
  assert.equal(cjk.words, 4);

  const ar = WordCounterEngine.analyzeText('مرحبا بالعالم');
  assert.equal(ar.words, 2);

  const emoji = WordCounterEngine.analyzeText('👋🌍');
  assert.equal(emoji.charsWithSpaces, 2);
  assert.equal(emoji.unicodeLength, 4);
});

/* ========================================================================
   4. Dual Word Modes: Standard vs MS Word
   ======================================================================== */
test('Dual word modes: standard vs msword hyphen, slash, and contraction rules', () => {
  const stdHyphen = WordCounterEngine.analyzeText('well-known state-of-the-art', { mode: 'standard' });
  const msHyphen = WordCounterEngine.analyzeText('well-known state-of-the-art', { mode: 'msword' });
  assert.equal(stdHyphen.words, 6);
  assert.equal(msHyphen.words, 2);

  const stdSlash = WordCounterEngine.analyzeText('foo/bar baz', { mode: 'standard' });
  const msSlash = WordCounterEngine.analyzeText('foo/bar baz', { mode: 'msword' });
  assert.equal(stdSlash.words, 3);
  assert.equal(msSlash.words, 2);

  const stdContraction = WordCounterEngine.analyzeText("don't stop", { mode: 'standard' });
  const msContraction = WordCounterEngine.analyzeText("don't stop", { mode: 'msword' });
  assert.equal(stdContraction.words, 2);
  assert.equal(msContraction.words, 2);

  const spacedHyphen = WordCounterEngine.analyzeText('a - b', { mode: 'msword' });
  assert.equal(spacedHyphen.words, 2);
});

/* ========================================================================
   5. Academic Reference Stripping & Exclusion
   ======================================================================== */
test('stripReferences detects English & Devanagari headings and excludes cleanly', () => {
  const noRefs = WordCounterEngine.stripReferences('Please check references in the appendix.');
  assert.equal(noRefs.hasReferences, false);

  const enPaper = 'Climate change impacts coastal cities.\n\n## References:\n1. IPCC Report 2023\n2. NASA Data 2024';
  const strippedEn = WordCounterEngine.stripReferences(enPaper);
  assert.equal(strippedEn.hasReferences, true);
  assert.equal(strippedEn.refHeading, 'References');
  assert.equal(strippedEn.bodyText, 'Climate change impacts coastal cities.');

  const analysisExcluded = WordCounterEngine.analyzeText(enPaper, { excludeReferences: true });
  assert.equal(analysisExcluded.hasReferences, true);
  assert.equal(analysisExcluded.words, 5);
  assert.equal(analysisExcluded.totalWordsIncludingRefs, 14);
  assert.equal(analysisExcluded.refWords, 9);

  for (const heading of ['Bibliography', 'Works Cited', 'Reference List', 'संदर्भ ग्रंथ', 'संदर्भ सूची', 'संदर्भ']) {
    const doc = `Main essay body.\n${heading}\nItem one.`;
    const out = WordCounterEngine.stripReferences(doc);
    assert.equal(out.hasReferences, true, `Failed heading: ${heading}`);
    assert.equal(out.refHeading, heading);
    assert.equal(out.bodyText, 'Main essay body.');
  }
});

/* ========================================================================
   6. Keyword Density & Platform Limits
   ======================================================================== */
test('Keyword density respects stopwords toggle and platforms match exact limits', () => {
  const text = 'the quick brown fox and the quick brown dog and the quick fox on the hill';
  const filtered = WordCounterEngine.analyzeText(text, { filterStopwords: true });
  assert.equal(filtered.density.oneWord[0].term, 'quick');
  assert.equal(filtered.density.oneWord[0].count, 3);
  assert.equal(filtered.density.twoWord[0].term, 'quick brown');
  assert.equal(filtered.density.twoWord[0].count, 2);

  const unfiltered = WordCounterEngine.analyzeText(text, { filterStopwords: false });
  assert.equal(unfiltered.density.oneWord[0].term, 'the');
  assert.equal(unfiltered.density.oneWord[0].count, 4);

  const threeWord = WordCounterEngine.analyzeText('table of contents and table of contents', { filterStopwords: true });
  assert.equal(threeWord.density.threeWord[0].term, 'table of contents');
  assert.equal(threeWord.density.threeWord[0].count, 2);

  const overMeta = WordCounterEngine.analyzeText('A'.repeat(75));
  const metaTitle = overMeta.platforms.find((p) => p.id === 'google_meta_title');
  const metaDesc = overMeta.platforms.find((p) => p.id === 'google_meta_desc');
  assert.equal(metaTitle.limit, 60);
  assert.equal(metaTitle.used, 75);
  assert.equal(metaTitle.remaining, -15);
  assert.equal(metaTitle.over, true);
  assert.equal(metaDesc.over, false);
  assert.equal(overMeta.platforms.length, 10);
});

/* ========================================================================
   7. formatDuration & estimateFromWordCount
   ======================================================================== */
test('formatDuration and estimateFromWordCount match expected formulas', () => {
  assert.equal(WordCounterEngine.formatDuration(0), '0 min 0 sec');
  assert.equal(WordCounterEngine.formatDuration(45), '0 min 45 sec');
  assert.equal(WordCounterEngine.formatDuration(130), '2 min 10 sec');
  assert.equal(WordCounterEngine.formatDuration(3665), '1 hr 1 min 5 sec');

  const est = WordCounterEngine.estimateFromWordCount(500, 250, 125);
  assert.equal(est.wordCount, 500);
  assert.equal(est.readingSeconds, 120);
  assert.equal(est.speakingSeconds, 240);
  assert.equal(est.readingTimeLabel, '2 min 0 sec');
  assert.equal(est.speakingTimeLabel, '4 min 0 sec');
  assert.equal(est.pagesSingle500, 1);
  assert.equal(est.pagesDouble250, 2);
});

/* ========================================================================
   8. transformText Actions
   ======================================================================== */
test('transformText handles all 6 transformation actions cleanly', () => {
  assert.equal(WordCounterEngine.transformText('Hello World', 'upper'), 'HELLO WORLD');
  assert.equal(WordCounterEngine.transformText('Hello World', 'lower'), 'hello world');
  assert.equal(WordCounterEngine.transformText('hello world test', 'title'), 'Hello World Test');
  assert.equal(WordCounterEngine.transformText('HELLO WORLD. second sentence!', 'sentence'), 'Hello world. Second sentence!');
  assert.equal(WordCounterEngine.transformText('  hello   world  \n\n\n  foo\t\tbar  ', 'clean_spaces'), 'hello world\n\nfoo bar');
  assert.equal(WordCounterEngine.transformText('line1\n\n   \nline2\n', 'strip_empty'), 'line1\nline2');
});

/* ========================================================================
   9. Document Extraction: TXT, MD, DOCX, ODT
   ======================================================================== */
test('extractDocumentText decodes TXT (UTF-8, UTF-16LE, form-feed pages) and MD', async () => {
  const txtBuf = Buffer.from('\ufeffPage one words.\fPage two words here.', 'utf8');
  const txtRes = await WordCounterEngine.extractDocumentText(txtBuf, 'notes.txt');
  assert.equal(txtRes.format, 'txt');
  assert.equal(txtRes.pageCount, 2);
  assert.equal(txtRes.pages[0].words, 3);
  assert.equal(txtRes.pages[1].words, 4);
  assert.equal(txtRes.warning, null);

  const utf16Le = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('Hello UTF16', 'utf16le')]);
  const utf16Res = await WordCounterEngine.extractDocumentText(utf16Le, 'readme.md');
  assert.equal(utf16Res.format, 'md');
  assert.equal(utf16Res.text, 'Hello UTF16');
});

test('extractDocumentText extracts DOCX and ODT from deflated ZIP archives', async () => {
  const docxXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
    '<w:body>',
    '<w:p><w:r><w:t>First paragraph &amp; title</w:t></w:r></w:p>',
    '<w:p><w:r><w:t>Second </w:t></w:r><w:r><w:t>paragraph</w:t></w:r></w:p>',
    '<w:p><w:r><w:br w:type="page"/></w:r></w:p>',
    '<w:p><w:r><w:t>Page two text</w:t></w:r></w:p>',
    '</w:body>',
    '</w:document>'
  ].join('');
  const docxZip = buildZip([{ name: 'word/document.xml', data: docxXml, compress: true }]);
  const docxRes = await WordCounterEngine.extractDocumentText(docxZip, 'essay.docx');
  assert.equal(docxRes.format, 'docx');
  assert.equal(docxRes.pageCount, 2);
  assert.ok(docxRes.pages[0].text.includes('First paragraph & title'));
  assert.ok(docxRes.pages[0].text.includes('Second paragraph'));
  assert.ok(docxRes.pages[1].text.includes('Page two text'));

  const odtXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">',
    '<office:body><office:text>',
    '<text:h>Heading One</text:h>',
    '<text:p>ODT body <text:span>content</text:span> here.</text:p>',
    '</office:text></office:body></office:document-content>'
  ].join('');
  const odtZip = buildZip([{ name: 'content.xml', data: odtXml, compress: true }]);
  const odtRes = await WordCounterEngine.extractDocumentText(odtZip, 'doc.odt');
  assert.equal(odtRes.format, 'odt');
  assert.equal(odtRes.pageCount, 1);
  assert.ok(odtRes.text.includes('Heading One'));
  assert.ok(odtRes.text.includes('ODT body content here.'));
});

/* ========================================================================
   10. Document Extraction: Classic PDF, PDF 1.5 XRef+ObjStm+ToUnicode, Encrypted & Scanned
   ======================================================================== */
test('extractDocumentText parses multi-page classic PDF with Tj, TJ, quotes, WinAnsi & UTF-16BE', async () => {
  const page1Stream = Buffer.from(
    "BT /F1 12 Tf (Hello ) Tj [(World) -180 (PDF)] TJ ' (Next line!) Tj \" ET",
    'latin1'
  );
  const page2Stream = Buffer.from(
    'BT /F1 12 Tf <FEFF00480069> Tj ET',
    'latin1'
  );

  const objs = new Map([
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 /Resources << /Font << /F1 5 0 R >> >> >>'],
    [3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R >>'],
    [4, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 7 0 R >>'],
    [5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'],
    [6, buildStreamObj('', page1Stream)],
    [7, buildStreamObj('', page2Stream)]
  ]);

  const pdfBytes = buildClassicPdf(objs, 1);
  const res = await WordCounterEngine.extractDocumentText(pdfBytes, 'multi.pdf');
  assert.equal(res.format, 'pdf');
  assert.equal(res.warning, null);
  assert.equal(res.pageCount, 2);
  assert.ok(res.pages[0].text.includes('Hello World PDF'));
  assert.ok(res.pages[0].text.includes('Next line!'));
  assert.ok(res.pages[1].text.includes('Hi'));
});

test('extractDocumentText parses FlateDecode PDF with ToUnicode CMap (Devanagari + bfrange)', async () => {
  const cmapStr = [
    '/CIDInit /ProcSet findresource begin',
    '12 dict begin begincmap',
    '1 begincodespacerange <0000> <FFFF> endcodespacerange',
    '1 beginbfchar',
    '<0001> <0928092E0938094D09240947>',
    'endbfchar',
    '2 beginbfrange',
    '<0010> <0011> <0041>',
    '<0020> <0021> [<0058> <0059>]',
    'endbfrange',
    'endcmap CMapName currentdict /CMap defineresource pop end end'
  ].join('\n');

  const contentBytes = Buffer.from('BT /F1 12 Tf <0001> Tj <0010001100200021> Tj ET', 'latin1');
  const compCmap = zlib.deflateSync(Buffer.from(cmapStr, 'latin1'));
  const compContent = zlib.deflateSync(contentBytes);

  const objs = new Map([
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [3, '<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /Contents 6 0 R >>'],
    [4, '<< /Type /Font /Subtype /Type0 /Encoding /Identity-H /ToUnicode 5 0 R >>'],
    [5, buildStreamObj('/Filter /FlateDecode', compCmap)],
    [6, buildStreamObj('/Filter /FlateDecode', compContent)]
  ]);

  const pdfBytes = buildClassicPdf(objs, 1);
  const res = await WordCounterEngine.extractDocumentText(pdfBytes, 'unicode.pdf');
  assert.equal(res.warning, null);
  assert.equal(res.pageCount, 1);
  assert.ok(res.text.includes('नमस्ते'));
  assert.ok(res.text.includes('ABXY'));
});

test('extractDocumentText parses PDF 1.5+ /Type /XRef stream + /ObjStm', async () => {
  /* Objects 1 (Catalog) and 2 (Pages) inside ObjStm 5; Object 3 (Page) & 4 (Content) normal */
  const obj1Body = '<< /Type /Catalog /Pages 2 0 R >>';
  const obj2Body = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
  const objStmHdr = `1 0 2 ${obj1Body.length + 1} `;
  const objStmRaw = Buffer.from(objStmHdr + obj1Body + ' ' + obj2Body, 'latin1');
  const objStmComp = zlib.deflateSync(objStmRaw);

  const pageBody = '<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>';
  const contentComp = zlib.deflateSync(Buffer.from('BT /F1 12 Tf (XRef Stream Works) Tj ET', 'latin1'));

  const parts = [Buffer.from('%PDF-1.5\n', 'latin1')];
  let off = parts[0].length;
  const off3 = off;
  const o3 = Buffer.from(`3 0 obj\n${pageBody}\nendobj\n`, 'latin1');
  parts.push(o3); off += o3.length;

  const off4 = off;
  const o4 = Buffer.concat([Buffer.from('4 0 obj\n', 'latin1'), buildStreamObj('/Filter /FlateDecode', contentComp), Buffer.from('\nendobj\n', 'latin1')]);
  parts.push(o4); off += o4.length;

  const off5 = off;
  const o5 = Buffer.concat([
    Buffer.from('5 0 obj\n', 'latin1'),
    buildStreamObj(`/Type /ObjStm /N 2 /First ${objStmHdr.length} /Filter /FlateDecode`, objStmComp),
    Buffer.from('\nendobj\n', 'latin1')
  ]);
  parts.push(o5); off += o5.length;

  /* Build XRef stream (object 6) with W [1 4 2] for entries 0..6 */
  const xrefRows = [];
  function addRow(type, f1, f2) {
    const row = Buffer.alloc(7);
    row.writeUInt8(type, 0);
    row.writeUInt32BE(f1 >>> 0, 1);
    row.writeUInt16BE(f2 & 0xffff, 5);
    xrefRows.push(row);
  }
  const off6 = off;
  addRow(0, 0, 65535);
  addRow(2, 5, 0);
  addRow(2, 5, 1);
  addRow(1, off3, 0);
  addRow(1, off4, 0);
  addRow(1, off5, 0);
  addRow(1, off6, 0);

  const xrefComp = zlib.deflateSync(Buffer.concat(xrefRows));
  const o6 = Buffer.concat([
    Buffer.from('6 0 obj\n', 'latin1'),
    buildStreamObj('/Type /XRef /Size 7 /W [1 4 2] /Root 1 0 R /Filter /FlateDecode', xrefComp),
    Buffer.from('\nendobj\n', 'latin1')
  ]);
  parts.push(o6);
  parts.push(Buffer.from(`startxref\n${off6}\n%%EOF\n`, 'latin1'));

  const pdfBytes = new Uint8Array(Buffer.concat(parts));
  const res = await WordCounterEngine.extractDocumentText(pdfBytes, 'modern.pdf');
  assert.equal(res.warning, null);
  assert.equal(res.pageCount, 1);
  assert.equal(res.text, 'XRef Stream Works');
});

test('extractDocumentText flags ENCRYPTED_PDF and SCANNED_PDF_NO_TEXT warnings', async () => {
  const encObjs = new Map([
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [] /Count 0 >>'],
    [3, '<< /Filter /Standard /V 2 /R 3 /O (abc) /U (def) /P -4 >>']
  ]);
  const encPdf = buildClassicPdf(encObjs, 1, '/Encrypt 3 0 R ');
  const encRes = await WordCounterEngine.extractDocumentText(encPdf, 'locked.pdf');
  assert.equal(encRes.warning, 'ENCRYPTED_PDF');

  const scannedObjs = new Map([
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [3, '<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>'],
    [4, buildStreamObj('', Buffer.from('q 100 0 0 100 0 0 cm /Im1 Do Q', 'latin1'))]
  ]);
  const scannedPdf = buildClassicPdf(scannedObjs, 1);
  const scannedRes = await WordCounterEngine.extractDocumentText(scannedPdf, 'scan.pdf');
  assert.equal(scannedRes.warning, 'SCANNED_PDF_NO_TEXT');
});

test('extractDocumentText extracts text inside PDF Form XObjects (/Subtype /Form)', async () => {
  const formContent = Buffer.from('BT /F1 12 Tf (Inside Form XObject) Tj ET', 'latin1');
  const pageContent = Buffer.from('q /Fm1 Do Q', 'latin1');
  const objs = new Map([
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [3, '<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Fm1 4 0 R >> >> /Contents 5 0 R >>'],
    [4, buildStreamObj('/Type /XObject /Subtype /Form /BBox [0 0 200 200]', formContent)],
    [5, buildStreamObj('', pageContent)]
  ]);
  const pdfBytes = buildClassicPdf(objs, 1);
  const res = await WordCounterEngine.extractDocumentText(pdfBytes, 'form.pdf');
  assert.equal(res.warning, null);
  assert.equal(res.text, 'Inside Form XObject');
});

/* ========================================================================
   11. Hygiene Check: Zero Em-Dashes or Double Hyphens
   ======================================================================== */
test('Hygiene: zero em-dashes or double-hyphens in engine and tests', () => {
  const engineSrc = fs.readFileSync(enginePath, 'utf8');
  const testSrc = fs.readFileSync(testPath, 'utf8');
  assert.equal(engineSrc.includes('\u2014'), false, 'wc-engine.js contains em-dash');
  assert.equal(engineSrc.includes('\u002d\u002d'), false, 'wc-engine.js contains double-hyphen');
  assert.equal(testSrc.includes('\u2014'), false, 'test_wc_engine.mjs contains em-dash');
  assert.equal(testSrc.includes('\u002d\u002d'), false, 'test_wc_engine.mjs contains double-hyphen');
});

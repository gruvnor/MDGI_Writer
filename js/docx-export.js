/**
 * MDGI Builder — Native OOXML Word (.docx) Generator (Markdown + Tables + Figures + TOC + Left AF Seal)
 */
(function (global) {
  'use strict';

  var MB = global.MDGIBuilder = global.MDGIBuilder || {};

  function xmlEsc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function run(text, opts) {
    opts = opts || {};
    var rPr = '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
    if (opts.bold) rPr += '<w:b/>';
    if (opts.italic) rPr += '<w:i/>';
    var sz = opts.size || 22;
    rPr += '<w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/></w:rPr>';
    return '<w:r>' + rPr + '<w:t xml:space="preserve">' + xmlEsc(text) + '</w:t></w:r>';
  }

  function inlineRuns(text, res, size) {
    var tokens = MB.Markdown.parseInline(res(text));
    return tokens.map(function (t) {
      return run(t.text, { bold: t.bold, italic: t.italic, size: size || 22 });
    }).join('');
  }

  function fieldRun(fieldName, size, fallbackText) {
    var sz = size || 20;
    var rPr = '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/></w:rPr>';
    return '<w:r>' + rPr + '<w:fldChar w:fldCharType="begin"/></w:r>' +
      '<w:r>' + rPr + '<w:instrText xml:space="preserve"> ' + fieldName + ' </w:instrText></w:r>' +
      '<w:r>' + rPr + '<w:fldChar w:fldCharType="separate"/></w:r>' +
      '<w:r>' + rPr + '<w:t>' + xmlEsc(fallbackText != null ? String(fallbackText) : '1') + '</w:t></w:r>' +
      '<w:r>' + rPr + '<w:fldChar w:fldCharType="end"/></w:r>';
  }

  function para(runsXml, opts) {
    opts = opts || {};
    var pPr = '<w:pPr>';
    if (opts.pageBreakBefore) pPr += '<w:pageBreakBefore/>';
    if (opts.align) pPr += '<w:jc w:val="' + opts.align + '"/>';
    if (opts.bottomBorder) {
      pPr += '<w:pBdr><w:bottom w:val="single" w:sz="' + (opts.borderSz || 12) + '" w:space="4" w:color="000000"/></w:pBdr>';
    }
    if (opts.boxBorder) {
      pPr += '<w:pBdr><w:top w:val="single" w:sz="6" w:space="4" w:color="000000"/><w:bottom w:val="single" w:sz="6" w:space="4" w:color="000000"/><w:left w:val="single" w:sz="6" w:space="6" w:color="000000"/><w:right w:val="single" w:sz="6" w:space="6" w:color="000000"/></w:pBdr>';
    }
    var before = opts.before != null ? opts.before : 0;
    var after = opts.after != null ? opts.after : 100;
    pPr += '<w:spacing w:before="' + before + '" w:after="' + after + '" w:line="260" w:lineRule="auto"/>';
    if (opts.indentLeft) pPr += '<w:ind w:left="' + opts.indentLeft + '"/>';
    pPr += '</w:pPr>';
    return '<w:p>' + pPr + runsXml + '</w:p>';
  }

  function drawingRun(rId, cx, cy, docPrId, name) {
    return '<w:r><w:drawing>' +
      '<wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">' +
        '<wp:extent cx="' + cx + '" cy="' + cy + '"/>' +
        '<wp:docPr id="' + docPrId + '" name="' + xmlEsc(name) + '"/>' +
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
          '<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
            '<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
              '<pic:nvPicPr><pic:cNvPr id="0" name="' + xmlEsc(name) + '"/><pic:cNvPicPr/></pic:nvPicPr>' +
              '<pic:blipFill><a:blip r:embed="' + rId + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
              '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>' +
            '</pic:pic>' +
          '</a:graphicData>' +
        '</a:graphic>' +
      '</wp:inline>' +
    '</w:drawing></w:r>';
  }

  function renderTableXml(b, res) {
    var colCount = Math.max(1, b.headers.length);
    var colW = Math.floor(9792 / colCount);
    var grid = '<w:tblGrid>' + b.headers.map(function () { return '<w:gridCol w:w="' + colW + '"/>'; }).join('') + '</w:tblGrid>';
    var headRow = '<w:tr>' + b.headers.map(function (h) {
      return '<w:tc><w:tcPr><w:tcW w:w="' + colW + '" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F3F4F6"/></w:tcPr>' +
        para(run(res(h), { bold: true, size: 20 }), { after: 40 }) + '</w:tc>';
    }).join('') + '</w:tr>';
    var bodyRows = b.rows.map(function (r) {
      return '<w:tr>' + b.headers.map(function (_, idx) {
        return '<w:tc><w:tcPr><w:tcW w:w="' + colW + '" w:type="dxa"/></w:tcPr>' +
          para(inlineRuns(r[idx] || '', res, 20), { after: 40 }) + '</w:tc>';
      }).join('') + '</w:tr>';
    }).join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="9792" w:type="dxa"/><w:tblBorders>' +
      '<w:top w:val="single" w:sz="4" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:color="000000"/>' +
      '<w:left w:val="single" w:sz="4" w:color="000000"/><w:right w:val="single" w:sz="4" w:color="000000"/>' +
      '<w:insideH w:val="single" w:sz="4" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:color="000000"/>' +
      '</w:tblBorders></w:tblPr>' + grid + headRow + bodyRows + '</w:tbl>';
  }

  function renderBlocksXml(blocks, doc, res, mediaState, isNumbered) {
    var out = '';
    blocks.forEach(function (b) {
      if (b.type === 'heading') {
        out += para(run(res(b.text), { bold: true, size: 21 }), { before: 100, after: 40 });
      } else if (b.type === 'table') {
        out += renderTableXml(b, res);
      } else if (b.type === 'figure') {
        mediaState.figCount += 1;
        var figLabel = 'Figure ' + mediaState.figCount + (b.caption ? '. ' + res(b.caption) : '');
        var figBm = 'bm_fig_' + mediaState.figCount;
        mediaState.tocFigures.push({ label: figLabel, bm: figBm, page: mediaState.currentPage || 2 });
        var dataUrl = '';
        if (b.src.indexOf('figure:') === 0) {
          var id = b.src.slice('figure:'.length);
          dataUrl = (doc.figures && doc.figures[id] && doc.figures[id].data) || '';
        } else if (b.src.indexOf('data:image/') === 0) {
          dataUrl = b.src;
        }
        var m = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
        if (m) {
          var ext = m[1].toLowerCase() === 'png' ? 'png' : 'jpeg';
          var rId = 'rIdImg' + mediaState.figCount;
          var fname = 'media/fig_' + mediaState.figCount + '.' + ext;
          mediaState.images.push({ rId: rId, target: fname, ext: ext, base64: m[2] });
          out += para(drawingRun(rId, '4572000', '2743200', 10 + mediaState.figCount, fname), { align: 'center', before: 100, after: 40 });
        }
        out += para(run(figLabel, { bold: true, size: 20 }), { align: 'center', after: 120 });
      } else {
        var indent = ((b.level || 1) - 1) * 360;
        var runs = isNumbered && b.number ? run(b.number + ' ', { bold: false, size: 22 }) : '';
        runs += inlineRuns(b.text, res, 22);
        out += para(runs, { indentLeft: indent, after: 100 });
      }
    });
    return out;
  }

  function extractParaTocTitle(rawText, res) {
    var resolved = res(rawText || '');
    var boldMatch = resolved.match(/^\*\*([^*]+)\*\*/);
    if (boldMatch) return boldMatch[1].trim();
    var plain = resolved.replace(/\*\*|\*/g, '').trim();
    var dotIdx = plain.indexOf('.');
    if (dotIdx > 0 && dotIdx <= 60) return plain.slice(0, dotIdx + 1);
    return plain.length > 55 ? plain.slice(0, 52) + '...' : plain;
  }

  function tocLinePara(label, bmName, fallbackPage, isSub) {
    var pPr = '<w:pPr><w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9792"/></w:tabs>' +
      '<w:spacing w:before="0" w:after="20" w:line="240" w:lineRule="auto"/>' +
      (isSub ? '<w:ind w:left="360"/>' : '') + '</w:pPr>';
    return '<w:p>' + pPr +
      run(label, { bold: !isSub, size: 20 }) +
      '<w:r><w:tab/></w:r>' +
      fieldRun('PAGEREF ' + bmName + ' \\h', 20, fallbackPage) +
      '</w:p>';
  }

  function buildDocxZip(doc, JSZipCtor) {
    var Zip = JSZipCtor || global.JSZip;
    if (!Zip) throw new Error('JSZip is not loaded.');
    var zip = new Zip();
    var m = doc.metadata || {};
    var res = function (s) { return MB.Schema.resolvePlaceholders(s, m); };
    var fullDesig = MB.Schema.buildFullDesignator(m).toUpperCase();
    var shortDesig = MB.Schema.buildShortDesignator(m).toUpperCase();
    var displayDate = MB.Schema.formatDisplayDate(m.date);
    var sealBase64 = MB.AF_SEAL_BASE64 || '';
    var sealExt = 'png';
    if (doc.customSeal && typeof doc.customSeal === 'string') {
      var sm = doc.customSeal.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
      if (sm) {
        sealExt = sm[1].toLowerCase() === 'png' ? 'png' : 'jpeg';
        sealBase64 = sm[2];
      }
    }
    var hasSeal = Boolean(sealBase64);

    var mediaState = { figCount: 0, tocFigures: [], images: [], currentPage: 1 };
    var chList = doc.chapters || [];
    var attList = doc.attachments || [];
    var estPages = 1 + chList.length + 1 + attList.length;
    var tocEntries = [];
    var bmId = 1;

    // Pre-render chapters and attachments (each starting on its own page)
    var chaptersXml = '';
    chList.forEach(function (ch, idx) {
      var chNum = idx + 1;
      var pageNum = 2 + idx;
      mediaState.currentPage = pageNum;
      var chBm = 'bm_ch_' + chNum;
      tocEntries.push({ isSub: false, label: 'Chapter ' + chNum + '—' + res(ch.title || '').toUpperCase(), bm: chBm, page: pageNum });
      chaptersXml += '<w:bookmarkStart w:id="' + (bmId++) + '" w:name="' + chBm + '"/>' +
        para(run('Chapter ' + chNum, { bold: true, size: 22 }), { align: 'center', pageBreakBefore: true, after: 20 }) +
        '<w:bookmarkEnd w:id="' + (bmId - 1) + '"/>';
      chaptersXml += para(run(res(ch.title || '').toUpperCase(), { bold: true, size: 22 }), { align: 'center', after: 120 });
      var blocks = MB.Markdown.assignChapterNumbers(chNum, MB.Markdown.parseBlocks(ch.markdown, { autoNumber: true }));
      chaptersXml += renderBlocksXml(blocks, doc, res, mediaState, true);
    });

    var a1 = doc.attachment1 || {};
    var a1Page = 2 + chList.length;
    mediaState.currentPage = a1Page;
    var a1Bm = 'bm_att_1';
    tocEntries.push({ isSub: false, label: 'Attachment 1—' + (a1.title || '').toUpperCase(), bm: a1Bm, page: a1Page });
    var a1Xml = '<w:bookmarkStart w:id="' + (bmId++) + '" w:name="' + a1Bm + '"/>' +
      para(run('Attachment 1', { bold: true, size: 22 }), { align: 'center', pageBreakBefore: true, after: 20 }) +
      '<w:bookmarkEnd w:id="' + (bmId - 1) + '"/>' +
      para(run((a1.title || 'GLOSSARY OF REFERENCES AND SUPPORTING INFORMATION').toUpperCase(), { bold: true, size: 22 }), { align: 'center', after: 140 }) +
      renderBlocksXml(MB.Markdown.parseBlocks(a1.markdown, { autoNumber: false }), doc, res, mediaState, false);

    var extraAttsXml = '';
    attList.forEach(function (att, idx) {
      var attNum = idx + 2;
      var attPage = a1Page + 1 + idx;
      mediaState.currentPage = attPage;
      var attBm = 'bm_att_' + attNum;
      tocEntries.push({ isSub: false, label: 'Attachment ' + attNum + '—' + res(att.title || '').toUpperCase(), bm: attBm, page: attPage });
      extraAttsXml += '<w:bookmarkStart w:id="' + (bmId++) + '" w:name="' + attBm + '"/>' +
        para(run('Attachment ' + attNum, { bold: true, size: 22 }), { align: 'center', pageBreakBefore: true, after: 20 }) +
        '<w:bookmarkEnd w:id="' + (bmId - 1) + '"/>';
      extraAttsXml += para(run(res(att.title || '').toUpperCase(), { bold: true, size: 22 }), { align: 'center', after: 140 });
      var attBlocks = MB.Markdown.assignChapterNumbers('A' + attNum, MB.Markdown.parseBlocks(att.markdown, { autoNumber: true }));
      extraAttsXml += renderBlocksXml(attBlocks, doc, res, mediaState, true);
    });

    var body = '';
    // 1. Two-column DAF Masthead (LEFT-JUSTIFIED left column, no border lines)
    body += '<w:tbl><w:tblPr><w:tblW w:w="9792" w:type="dxa"/><w:tblBorders>' +
      '<w:top w:val="none"/><w:left w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/><w:bottom w:val="none"/>' +
      '</w:tblBorders></w:tblPr>' +
      '<w:tblGrid><w:gridCol w:w="4400"/><w:gridCol w:w="5392"/></w:tblGrid>' +
      '<w:tr>' +
        '<w:tc><w:tcPr><w:tcW w:w="4400" w:type="dxa"/></w:tcPr>' +
          para(run((m.commandAuthority || 'BY ORDER OF THE COMMANDER').toUpperCase(), { bold: true, size: 20 }), { align: 'left', after: 20 }) +
          para(run((m.parentUnit || '').toUpperCase(), { bold: true, size: 20 }), { align: 'left', after: 80 }) +
          (hasSeal ? para(drawingRun('rId4', '960120', '960120', 1, 'af-seal.png'), { align: 'left', after: 80 }) : '') +
        '</w:tc>' +
        '<w:tc><w:tcPr><w:tcW w:w="5392" w:type="dxa"/></w:tcPr>' +
          para(run(fullDesig, { bold: true, size: 22 }), { align: 'right', after: 20 }) +
          para(run(displayDate, { size: 21 }), { align: 'right', after: 100 }) +
          para(run(m.category || 'Medical', { italic: true, size: 21 }), { align: 'right', after: 20 }) +
          para(run((m.title || '').toUpperCase(), { bold: true, size: 23 }), { align: 'right', after: 120 }) +
        '</w:tc>' +
      '</w:tr></w:tbl>';

    if (m.complianceMandatory) {
      body += para(run('COMPLIANCE WITH THIS PUBLICATION IS MANDATORY', { bold: true, size: 21 }), { align: 'center', before: 100, after: 100, bottomBorder: true, borderSz: 12 });
    }
    body += para(run('ACCESSIBILITY: ', { bold: true, size: 19 }) + run(res(m.accessibility || ''), { size: 19 }), { before: 80, after: 40 });
    body += para(run('RELEASABILITY: ', { bold: true, size: 19 }) + run(res(m.releasability || ''), { size: 19 }), { after: 80, bottomBorder: true, borderSz: 6 });

    body += '<w:tbl><w:tblPr><w:tblW w:w="9792" w:type="dxa"/><w:tblBorders>' +
      '<w:top w:val="none"/><w:left w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>' +
      '<w:bottom w:val="single" w:sz="12" w:space="0" w:color="000000"/></w:tblBorders></w:tblPr>' +
      '<w:tblGrid><w:gridCol w:w="4896"/><w:gridCol w:w="4896"/></w:tblGrid><w:tr>' +
        '<w:tc><w:tcPr><w:tcW w:w="4896" w:type="dxa"/></w:tcPr>' +
          para(run('OPR: ', { bold: true, size: 19 }) + run(res(m.opr || ''), { size: 19 }), { after: 40 }) +
          para(run('Supersedes: ', { bold: true, size: 19 }) + run(res(m.supersedes || ''), { size: 19 }), { after: 80 }) +
        '</w:tc>' +
        '<w:tc><w:tcPr><w:tcW w:w="4896" w:type="dxa"/></w:tcPr>' +
          para(run('Certified by: ', { bold: true, size: 19 }) + run(res(m.certifiedBy || ''), { size: 19 }), { after: 40 }) +
          para(run('Pages: ', { bold: true, size: 19 }) + fieldRun('NUMPAGES', 19, estPages), { after: 80 }) +
        '</w:tc>' +
      '</w:tr></w:tbl>';

    var boilerText = [res(m.implementingStatement), res(m.recordsDisposition), res(m.dafForm847)].filter(Boolean).join(' ');
    body += para(run(boilerText, { size: 20 }), { before: 120, after: 120, bottomBorder: true, borderSz: 6 });

    if (m.summaryOfChanges && m.summaryOfChanges.trim()) {
      body += para(run('SUMMARY OF CHANGES: ', { bold: true, size: 20 }) + run(res(m.summaryOfChanges), { size: 20 }), { before: 80, after: 120, boxBorder: true });
    }

    if (doc.includeToc) {
      body += para(run('TABLE OF CONTENTS', { bold: true, size: 21 }), { align: 'center', before: 100, after: 60 });
      tocEntries.forEach(function (e) {
        body += tocLinePara(e.label, e.bm, e.page, e.isSub);
      });
      if (mediaState.tocFigures.length) {
        body += para(run('Figures', { bold: true, size: 20 }), { before: 60, after: 20 });
        mediaState.tocFigures.forEach(function (fl) {
          body += tocLinePara(fl.label, fl.bm, fl.page, true);
        });
      }
    }

    body += chaptersXml;
    body += para(run(res(m.signerName || '').toUpperCase(), { bold: true, size: 22 }), { indentLeft: 4600, before: 420, after: 20 });
    body += para(run(res(m.signerTitle || ''), { size: 22 }), { indentLeft: 4600, after: 120 });
    body += a1Xml + extraAttsXml;

    var sectPr = '<w:sectPr><w:headerReference w:type="default" r:id="rId1"/><w:headerReference w:type="even" r:id="rId5"/>' +
      '<w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1224" w:bottom="1080" w:left="1224" w:header="540" w:footer="540" w:gutter="0"/><w:titlePg/></w:sectPr>';

    if (hasSeal) zip.file('word/media/af-seal.' + sealExt, sealBase64, { base64: true });
    var hasJpeg = sealExt === 'jpeg';
    var relsExtra = '';
    mediaState.images.forEach(function (img) {
      if (img.ext === 'jpeg') hasJpeg = true;
      zip.file('word/' + img.target, img.base64, { base64: true });
      relsExtra += '<Relationship Id="' + img.rId + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' + img.target + '"/>';
    });

    zip.file('[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Default Extension="png" ContentType="image/png"/>' +
        (hasJpeg ? '<Default Extension="jpeg" ContentType="image/jpeg"/>' : '') +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
        '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
        '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '</Types>'
    );

    zip.file('_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>'
    );

    zip.file('word/_rels/document.xml.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' +
        '<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/>' +
        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
        (hasSeal ? '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/af-seal.' + sealExt + '"/>' : '') +
        relsExtra +
      '</Relationships>'
    );

    zip.file('word/settings.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:evenAndOddHeaders/><w:updateFields w:val="true"/></w:settings>');
    // Odd pages (3, 5, ...): short designator + date left, page number right
    zip.file('word/header1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="9792"/></w:tabs></w:pPr>' + run(shortDesig + '   ' + displayDate, { size: 19 }) + '<w:r><w:tab/></w:r>' + fieldRun('PAGE', 19) + '</w:p></w:hdr>');
    // Even pages (2, 4, ...): page number left, short designator + date right
    zip.file('word/header2.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="9792"/></w:tabs></w:pPr>' + fieldRun('PAGE', 19) + '<w:r><w:tab/></w:r>' + run(shortDesig + '   ' + displayDate, { size: 19 }) + '</w:p></w:hdr>');
    zip.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' + body + sectPr + '</w:body></w:document>');

    return zip;
  }

  function exportDocxBlob(doc) {
    var zip = buildDocxZip(doc);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  MB.DocxExport = {
    buildDocxZip: buildDocxZip,
    exportDocxBlob: exportDocxBlob
  };
})(window);

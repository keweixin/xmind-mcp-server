const archiver = require('archiver');
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');
const { workbookToContentJson } = require('./workbook-model');
const {
  resolveWritableXmind,
  safeArchivePath,
  sanitizeFileName,
  validateAttachmentFile
} = require('./path-safety');
const { XmindToolError } = require('./error-utils');

function normalizeAttachments(attachments) {
  const normalized = [];
  for (const att of attachments || []) {
    const filePath = att.filePath ? validateAttachmentFile(att.filePath) : undefined;
    const archivePath = safeArchivePath(att.archivePath || att.src, path.basename(filePath || att.archivePath || 'attachment'));
    normalized.push({
      filePath,
      archivePath,
      content: att.content,
      contentBuffer: att.contentBuffer,
      contentType: att.contentType
    });
  }
  return normalized;
}

function packageXmind(contentJson, outputPath, attachments, options) {
  return new Promise((resolve, reject) => {
    const title = contentJson[0]?.rootTopic?.title || contentJson[0]?.title || 'MindMap';
    outputPath = resolveWritableXmind(outputPath, {
      title: sanitizeFileName(title),
      overwrite: !!(options && options.overwrite)
    });

    const tmpPath = outputPath + '.tmp';
    const output = fs.createWriteStream(tmpPath);
    const archive = archiver('zip', { zlib: { level: 9 } });
    const safeAttachments = normalizeAttachments(attachments);

    output.on('close', () => {
      fs.renameSync(tmpPath, outputPath);
      resolve(outputPath);
    });

    archive.on('error', (err) => {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      reject(err);
    });

    archive.pipe(output);

    archive.append(JSON.stringify(contentJson, null, 2), { name: 'content.json' });

    const metadata = (options && options.metadata) || {
      creator: { name: 'xmind-mcp-server', version: '2.0.0' },
      created: new Date().toISOString()
    };
    archive.append(JSON.stringify(metadata, null, 2), { name: 'metadata.json' });

    const manifestEntries = {
      'content.json': {},
      'metadata.json': {}
    };

    for (const att of safeAttachments) {
      if (manifestEntries[att.archivePath]) {
        archive.emit('error', new XmindToolError(
          'DUPLICATE_ATTACHMENT',
          'Two attachments resolved to the same archivePath.',
          { archivePath: att.archivePath },
          'Use unique archivePath values for each attachment.'
        ));
        return;
      }
      if (att.filePath) {
        archive.file(att.filePath, { name: att.archivePath });
      } else if (att.contentBuffer) {
        archive.append(att.contentBuffer, { name: att.archivePath });
      } else if (att.content !== undefined) {
        archive.append(Buffer.from(String(att.content)), { name: att.archivePath });
      }
      manifestEntries[att.archivePath] = att.contentType ? { 'content-type': att.contentType } : {};
    }

    const manifest = (options && options.manifest) || { 'file-entries': manifestEntries };
    manifest['file-entries'] = Object.assign({}, manifest['file-entries'] || {}, manifestEntries);
    archive.append(JSON.stringify(manifest, null, 2), { name: 'manifest.json' });

    archive.finalize();
  });
}

function packageWorkbook(workbook, outputPath, options) {
  const contentJson = workbookToContentJson(workbook);
  const attachments = hydrateWorkbookAttachments(workbook);
  return packageXmind(contentJson, outputPath, attachments, {
    overwrite: options && options.overwrite,
    metadata: workbook.metadata,
    manifest: workbook.manifest
  });
}

function hydrateWorkbookAttachments(workbook) {
  const attachments = cloneAttachmentList(workbook.attachments || []);
  if (!workbook.sourcePath || attachments.every(att => att.filePath || att.content || att.contentBuffer)) {
    return attachments;
  }

  if (!fs.existsSync(workbook.sourcePath)) return attachments;
  const zip = new AdmZip(workbook.sourcePath);
  return attachments.map(att => {
    if (att.filePath || att.content || att.contentBuffer || !att.archivePath) return att;
    const entry = zip.getEntry(att.archivePath);
    if (!entry) return att;
    return Object.assign({}, att, { contentBuffer: entry.getData() });
  });
}

function cloneAttachmentList(attachments) {
  return attachments.map(att => Object.assign({}, att));
}

module.exports = { packageXmind, packageWorkbook, normalizeAttachments, hydrateWorkbookAttachments };

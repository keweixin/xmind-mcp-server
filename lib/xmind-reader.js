const fs = require('fs');
const AdmZip = require('adm-zip');
const { XmindToolError } = require('./error-utils');
const { resolveReadableXmind } = require('./path-safety');
const { contentToWorkbook, summarizeWorkbookFeatures } = require('./workbook-model');

function readJsonEntry(zip, name, required) {
  const entry = zip.getEntry(name);
  if (!entry) {
    if (required) {
      throw new XmindToolError(
        'MISSING_ZIP_ENTRY',
        `The .xmind file is missing ${name}.`,
        { entry: name },
        'Open a valid modern XMind .xmind file containing content.json.'
      );
    }
    return undefined;
  }

  try {
    return JSON.parse(entry.getData().toString('utf8'));
  } catch (error) {
    throw new XmindToolError(
      'INVALID_JSON_ENTRY',
      `${name} is not valid JSON.`,
      { entry: name, parseError: error.message },
      'Check whether the .xmind file is corrupted.'
    );
  }
}

function readXmind(filePath) {
  const resolved = resolveReadableXmind(filePath);
  let zip;
  try {
    zip = new AdmZip(resolved);
  } catch (error) {
    throw new XmindToolError(
      'INVALID_XMIND_ZIP',
      'The file is not a readable .xmind zip archive.',
      { filePath: resolved, cause: error.message },
      'Choose a valid .xmind file exported by Xmind.'
    );
  }

  const contentJson = readJsonEntry(zip, 'content.json', true);
  const metadata = readJsonEntry(zip, 'metadata.json', false) || {};
  const manifest = readJsonEntry(zip, 'manifest.json', false) || { 'file-entries': {} };
  const entries = zip.getEntries().filter(entry => !entry.isDirectory);
  const attachments = entries
    .map(entry => entry.entryName)
    .filter(name => !['content.json', 'metadata.json', 'manifest.json'].includes(name))
    .map(name => ({ archivePath: name, size: zip.getEntry(name).header.size }));

  const workbook = contentToWorkbook(contentJson, metadata, manifest, attachments, resolved);
  workbook.features = summarizeWorkbookFeatures(workbook);

  return {
    filePath: resolved,
    size: fs.statSync(resolved).size,
    contentJson,
    metadata,
    manifest,
    attachments,
    workbook
  };
}

function inspectXmind(filePath) {
  const opened = readXmind(filePath);
  const manifestEntries = opened.manifest['file-entries'] || {};
  const manifestPaths = new Set(Object.keys(manifestEntries));
  const attachmentPaths = new Set(opened.attachments.map(att => att.archivePath));
  const warnings = [];

  for (const attachment of opened.attachments) {
    if (!manifestPaths.has(attachment.archivePath)) {
      warnings.push(`Attachment ${attachment.archivePath} exists in zip but is missing from manifest.json`);
    }
  }

  for (const manifestPath of manifestPaths) {
    if (!['content.json', 'metadata.json'].includes(manifestPath) && !attachmentPaths.has(manifestPath)) {
      warnings.push(`Manifest references ${manifestPath}, but the zip entry is missing`);
    }
  }

  return {
    success: true,
    filePath: opened.filePath,
    size: opened.size,
    sheets: opened.workbook.sheets.map(sheet => ({
      id: sheet.id,
      title: sheet.title,
      rootTopicId: sheet.rootTopic.id,
      relationships: (sheet.relationships || []).length
    })),
    features: opened.workbook.features,
    manifestEntries: [...manifestPaths],
    attachments: opened.attachments,
    warnings,
    support: opened.workbook.features.support
  };
}

module.exports = { readXmind, inspectXmind };

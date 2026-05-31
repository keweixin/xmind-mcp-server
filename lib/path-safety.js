const fs = require('fs');
const path = require('path');
const os = require('os');
const { XmindToolError } = require('./error-utils');

const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;

function normalizePathSeparators(value) {
  return value.replace(/\\/g, '/');
}

function sanitizeFileName(value) {
  return String(value || 'MindMap')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .trim()
    .substring(0, 80) || 'MindMap';
}

function ensureXmindExtension(filePath, code) {
  if (path.extname(filePath).toLowerCase() !== '.xmind') {
    throw new XmindToolError(
      code || 'INVALID_PATH',
      'Expected a .xmind file path.',
      { filePath },
      'Use a path ending in .xmind.'
    );
  }
}

function resolveReadableXmind(filePath) {
  if (!filePath) {
    throw new XmindToolError('MISSING_PATH', 'inputPath is required.', {}, 'Pass inputPath to a local .xmind file.');
  }
  const resolved = path.resolve(filePath);
  ensureXmindExtension(resolved, 'INVALID_INPUT_PATH');
  if (!fs.existsSync(resolved)) {
    throw new XmindToolError('FILE_NOT_FOUND', 'The .xmind file does not exist.', { filePath: resolved }, 'Check the path and retry.');
  }
  return resolved;
}

function defaultOutputPath(title) {
  const desktop = path.join(os.homedir(), 'Desktop');
  return path.join(desktop, `${sanitizeFileName(title)}.xmind`);
}

function defaultPatchedPath(inputPath) {
  const dir = path.dirname(inputPath);
  const base = path.basename(inputPath, path.extname(inputPath));
  return path.join(dir, `${base}-patched.xmind`);
}

function resolveWritableXmind(filePath, options) {
  const opts = options || {};
  const resolved = path.resolve(filePath || defaultOutputPath(opts.title));
  ensureXmindExtension(resolved, 'INVALID_OUTPUT_PATH');

  if (fs.existsSync(resolved) && !opts.overwrite) {
    throw new XmindToolError(
      'OUTPUT_EXISTS',
      'The output .xmind file already exists.',
      { outputPath: resolved },
      'Pass overwrite: true or choose a different outputPath.'
    );
  }

  const dir = path.dirname(resolved);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return resolved;
}

function safeArchivePath(value, fallbackName) {
  const raw = normalizePathSeparators(String(value || `attachments/${fallbackName || 'attachment'}`));
  const clean = raw.replace(/^\/+/, '');
  const normalized = path.posix.normalize(clean);

  if (
    normalized.startsWith('../') ||
    normalized === '..' ||
    path.isAbsolute(normalized) ||
    normalized.includes('\0')
  ) {
    throw new XmindToolError(
      'INVALID_ARCHIVE_PATH',
      'Attachment archivePath must be a relative path inside the .xmind file.',
      { archivePath: value },
      'Use a path like attachments/image.png.'
    );
  }

  return normalized;
}

function validateAttachmentFile(filePath) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved)) {
    throw new XmindToolError('ATTACHMENT_NOT_FOUND', 'Attachment file does not exist.', { filePath: resolved }, 'Check attachment filePath.');
  }
  const stat = fs.statSync(resolved);
  if (!stat.isFile()) {
    throw new XmindToolError('ATTACHMENT_NOT_FILE', 'Attachment path is not a file.', { filePath: resolved }, 'Use a regular file attachment.');
  }
  if (stat.size > MAX_ATTACHMENT_BYTES) {
    throw new XmindToolError(
      'ATTACHMENT_TOO_LARGE',
      'Attachment exceeds the maximum supported size.',
      { filePath: resolved, maxBytes: MAX_ATTACHMENT_BYTES, actualBytes: stat.size },
      'Use a smaller attachment or link to the file instead.'
    );
  }
  return resolved;
}

module.exports = {
  MAX_ATTACHMENT_BYTES,
  normalizePathSeparators,
  sanitizeFileName,
  resolveReadableXmind,
  resolveWritableXmind,
  defaultOutputPath,
  defaultPatchedPath,
  safeArchivePath,
  validateAttachmentFile
};

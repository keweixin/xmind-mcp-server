const { generateId } = require('./id-generator');
const { STRUCTURE_ID_BY_CLASS } = require('./catalogs');

const TOPIC_KNOWN_KEYS = new Set([
  'id', 'class', 'title', 'structureClass', 'style', 'markers', 'labels', 'notes', 'href',
  'image', 'folded', 'width', 'children', 'extensions'
]);

const SHEET_KNOWN_KEYS = new Set([
  'id', 'class', 'title', 'rootTopic', 'theme', 'relationship', 'relationships',
  'legend', 'settings', 'topicPositioning'
]);

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function omitKnown(source, knownKeys) {
  const raw = {};
  for (const key of Object.keys(source || {})) {
    if (!knownKeys.has(key)) raw[key] = clone(source[key]);
  }
  return raw;
}

function markerIds(markers) {
  if (!Array.isArray(markers)) return [];
  return markers.map(marker => typeof marker === 'string' ? marker : marker.markerId).filter(Boolean);
}

function parseExtensions(extensions) {
  const result = {
    boundary: undefined,
    summary: undefined,
    task: undefined,
    attachments: [],
    equation: undefined,
    sticker: undefined,
    audio: undefined,
    preserved: []
  };

  for (const ext of extensions || []) {
    const provider = ext.provider || '';
    const content = clone(ext.content || {});
    if (provider.includes('boundary')) {
      result.boundary = content;
    } else if (provider.includes('summary')) {
      result.summary = content;
    } else if (provider.includes('task')) {
      result.task = content;
    } else if (provider.includes('attachment')) {
      result.attachments.push(content);
    } else if (provider.includes('equation')) {
      result.equation = content;
    } else if (provider.includes('sticker')) {
      result.sticker = content;
    } else if (provider.includes('audio')) {
      result.audio = content;
    } else {
      result.preserved.push(clone(ext));
    }
  }

  return result;
}

function normalizeTopic(topic, options) {
  const opts = options || {};
  const parsed = parseExtensions(topic.extensions);
  const children = [];
  const attached = topic.children && Array.isArray(topic.children.attached) ? topic.children.attached : [];
  const detached = topic.children && Array.isArray(topic.children.detached) ? topic.children.detached : [];

  for (const child of attached) {
    children.push(normalizeTopic(child, opts));
  }
  for (const child of detached) {
    const normalized = normalizeTopic(child, opts);
    normalized.detached = true;
    children.push(normalized);
  }

  const raw = omitKnown(topic, TOPIC_KNOWN_KEYS);
  const normalized = {
    id: topic.id || generateId(),
    class: topic.class || 'topic',
    title: topic.title || '',
    structure: topic.structureClass ? (STRUCTURE_ID_BY_CLASS[topic.structureClass] || topic.structureClass) : undefined,
    structureClass: topic.structureClass,
    style: clone(topic.style),
    markers: markerIds(topic.markers),
    labels: clone(topic.labels || []),
    notes: clone(topic.notes),
    href: topic.href,
    image: clone(topic.image),
    folded: !!topic.folded,
    width: topic.width,
    boundary: clone(parsed.boundary),
    summary: clone(parsed.summary),
    task: clone(parsed.task),
    attachments: clone(parsed.attachments),
    equation: clone(parsed.equation),
    sticker: clone(parsed.sticker),
    audio: clone(parsed.audio),
    extensions: clone(parsed.preserved),
    children,
    raw
  };

  if (opts.stripEmpty !== false) stripEmpty(normalized);
  return normalized;
}

function stripEmpty(object) {
  for (const key of Object.keys(object)) {
    const value = object[key];
    if (value === undefined) delete object[key];
    else if (Array.isArray(value) && value.length === 0) delete object[key];
    else if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0) delete object[key];
  }
}

function normalizeRelationship(rel) {
  return {
    id: rel.id || generateId(),
    class: rel.class || 'relationship',
    title: rel.title || '',
    end1Id: rel.end1Id || rel.from,
    end2Id: rel.end2Id || rel.to,
    style: clone(rel.style),
    raw: omitKnown(rel, new Set(['id', 'class', 'title', 'end1Id', 'end2Id', 'style']))
  };
}

function normalizeSheet(sheet) {
  const raw = omitKnown(sheet, SHEET_KNOWN_KEYS);
  const normalized = {
    id: sheet.id || generateId(),
    class: sheet.class || 'sheet',
    title: sheet.title || sheet.rootTopic?.title || 'Sheet 1',
    theme: clone(sheet.theme),
    rootTopic: normalizeTopic(sheet.rootTopic || { title: sheet.title || 'Central Topic' }),
    relationships: clone(sheet.relationship || sheet.relationships || []).map(normalizeRelationship),
    legend: clone(sheet.legend),
    settings: clone(sheet.settings),
    raw
  };
  stripEmpty(normalized);
  return normalized;
}

function contentToWorkbook(contentJson, metadata, manifest, attachments, sourcePath) {
  const sheets = Array.isArray(contentJson) ? contentJson.map(normalizeSheet) : [];
  return {
    version: 'xmind-mcp-workbook-v1',
    sourcePath,
    metadata: clone(metadata || {}),
    manifest: clone(manifest || {}),
    attachments: clone(attachments || []),
    sheets,
    features: summarizeWorkbookFeatures({ sheets, attachments: attachments || [] })
  };
}

function workbookToContentJson(workbook) {
  const sheets = workbook.sheets || [];
  return sheets.map(sheet => {
    const out = Object.assign({}, clone(sheet.raw || {}), {
      id: sheet.id || generateId(),
      title: sheet.title || sheet.rootTopic?.title || 'Sheet 1',
      rootTopic: denormalizeTopic(sheet.rootTopic)
    });

    if (sheet.theme) out.theme = clone(sheet.theme);
    if (sheet.relationships && sheet.relationships.length > 0) out.relationship = sheet.relationships.map(denormalizeRelationship);
    if (sheet.legend) out.legend = clone(sheet.legend);
    if (sheet.settings) out.settings = clone(sheet.settings);
    return out;
  });
}

function denormalizeRelationship(rel) {
  const out = Object.assign({}, clone(rel.raw || {}), {
    id: rel.id || generateId(),
    class: rel.class || 'relationship',
    end1Id: rel.end1Id,
    end2Id: rel.end2Id
  });
  if (rel.title) out.title = rel.title;
  if (rel.style) out.style = clone(rel.style);
  return out;
}

function topicExtensions(topic) {
  const extensions = clone(topic.extensions || []);
  if (topic.boundary) extensions.push({ provider: 'org.xmind.ui.boundary', content: clone(topic.boundary) });
  if (topic.summary) extensions.push({ provider: 'org.xmind.ui.summary', content: clone(topic.summary) });
  if (topic.task) extensions.push({ provider: 'org.xmind.ui.taskInfo', content: clone(topic.task) });
  for (const attachment of topic.attachments || []) {
    extensions.push({ provider: 'org.xmind.ui.attachment', content: clone(attachment) });
  }
  if (topic.equation) extensions.push({ provider: 'org.xmind.ui.equation', content: clone(topic.equation) });
  if (topic.sticker) extensions.push({ provider: 'org.xmind.ui.sticker', content: clone(topic.sticker) });
  if (topic.audio) extensions.push({ provider: 'org.xmind.ui.audioNote', content: clone(topic.audio) });
  return extensions;
}

function denormalizeTopic(topic) {
  const out = Object.assign({}, clone(topic.raw || {}), {
    id: topic.id || generateId(),
    class: topic.class || 'topic',
    title: topic.title || ''
  });

  if (topic.structureClass) out.structureClass = topic.structureClass;
  if (!out.structureClass && topic.structure && String(topic.structure).startsWith('org.xmind.ui.')) out.structureClass = topic.structure;
  if (topic.style) out.style = clone(topic.style);
  if (topic.markers && topic.markers.length > 0) out.markers = topic.markers.map(markerId => ({ markerId }));
  if (topic.labels && topic.labels.length > 0) out.labels = clone(topic.labels);
  if (topic.notes) out.notes = clone(topic.notes);
  if (topic.href) out.href = topic.href;
  if (topic.image) out.image = clone(topic.image);
  if (topic.folded) out.folded = true;
  if (topic.width) out.width = topic.width;

  const extensions = topicExtensions(topic);
  if (extensions.length > 0) out.extensions = extensions;

  const attached = [];
  const detached = [];
  for (const child of topic.children || []) {
    if (child.detached) detached.push(denormalizeTopic(child));
    else attached.push(denormalizeTopic(child));
  }
  if (attached.length > 0 || detached.length > 0) {
    out.children = {};
    if (attached.length > 0) out.children.attached = attached;
    if (detached.length > 0) out.children.detached = detached;
  }

  return out;
}

function summarizeWorkbookFeatures(workbook) {
  const features = {
    sheets: workbook.sheets ? workbook.sheets.length : 0,
    topics: 0,
    relationships: 0,
    boundaries: 0,
    summaries: 0,
    callouts: 0,
    tasks: 0,
    images: 0,
    attachments: workbook.attachments ? workbook.attachments.length : 0,
    equations: 0,
    stickers: 0,
    audioNotes: 0,
    support: {
      editable: ['topics', 'sheets', 'markers', 'labels', 'notes', 'links', 'relationships', 'boundaries', 'summaries', 'tasks', 'attachments'],
      preserved: ['custom extensions', 'equations', 'stickers', 'audio notes'],
      unsupported: ['native PDF/PNG/SVG/Word/PPT/Excel rendering']
    }
  };

  for (const sheet of workbook.sheets || []) {
    features.relationships += (sheet.relationships || []).length;
    walkTopic(sheet.rootTopic, topic => {
      features.topics++;
      if (topic.boundary) features.boundaries++;
      if (topic.summary) features.summaries++;
      if (topic.detached) features.callouts++;
      if (topic.task) features.tasks++;
      if (topic.image) features.images++;
      if (topic.attachments) features.attachments += topic.attachments.length;
      if (topic.equation) features.equations++;
      if (topic.sticker) features.stickers++;
      if (topic.audio) features.audioNotes++;
    });
  }

  return features;
}

function walkTopic(topic, visitor) {
  if (!topic) return;
  visitor(topic);
  for (const child of topic.children || []) walkTopic(child, visitor);
}

function createWorkbookFromSheets(sheets, metadata) {
  const normalizedSheets = sheets.map(sheet => {
    const rootTopic = ensureStandardTopic(sheet.rootTopic || { title: sheet.title || 'Central Topic' });
    return {
      id: sheet.id || generateId(),
      class: sheet.class || 'sheet',
      title: sheet.title || rootTopic.title || 'Sheet 1',
      theme: clone(sheet.theme),
      rootTopic,
      relationships: clone(sheet.relationships || []),
      legend: clone(sheet.legend),
      settings: clone(sheet.settings),
      raw: clone(sheet.raw || {})
    };
  });
  return {
    version: 'xmind-mcp-workbook-v1',
    metadata: metadata || {},
    sheets: normalizedSheets,
    attachments: [],
    features: summarizeWorkbookFeatures({ sheets: normalizedSheets, attachments: [] })
  };
}

function ensureStandardTopic(topic) {
  const out = clone(topic);
  out.id = out.id || generateId();
  out.class = out.class || 'topic';
  out.title = out.title || '';
  out.children = (out.children || []).map(ensureStandardTopic);
  return out;
}

module.exports = {
  clone,
  normalizeTopic,
  normalizeSheet,
  contentToWorkbook,
  workbookToContentJson,
  summarizeWorkbookFeatures,
  walkTopic,
  createWorkbookFromSheets,
  ensureStandardTopic
};

const { STRUCTURE_CLASS_BY_ID } = require('./catalogs');
const { htmlToPlainText } = require('./html-text');

function resolveStructureClass(structure) {
  if (!structure) return 'org.xmind.ui.map';
  if (String(structure).startsWith('org.xmind.ui.')) return structure;
  return STRUCTURE_CLASS_BY_ID[structure] || 'org.xmind.ui.map';
}

function applyMarkers(topicNode, markers) {
  if (!markers || markers.length === 0) return;
  if (!topicNode.markers) topicNode.markers = [];
  for (const m of markers) {
    topicNode.markers.push({ markerId: m });
  }
}

function buildRichNotes(notes) {
  if (!notes) return undefined;
  if (typeof notes === 'string') {
    return { plain: { content: notes } };
  }
  if (notes.html) {
    return {
      plain: { content: notes.plain || htmlToPlainText(notes.html) },
      html: { content: notes.html }
    };
  }
  return { plain: { content: notes.plain || '' } };
}

function buildImage(image) {
  if (!image) return undefined;
  return {
    src: image.src || image.archivePath,
    width: image.width || 200,
    height: image.height || 150
  };
}

function buildExtensions(extensions) {
  if (!extensions || extensions.length === 0) return undefined;
  return extensions.map(ext => ({
    provider: ext.provider || 'org.xmind.ui',
    content: ext.content || {}
  }));
}

module.exports = { resolveStructureClass, applyMarkers, buildRichNotes, buildImage, buildExtensions };

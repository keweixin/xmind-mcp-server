const fs = require('fs');
const { XMLParser, XMLBuilder } = require('fast-xml-parser');
const { generateId } = require('./id-generator');
const { createWorkbookFromSheets } = require('./workbook-model');

function readText(input) {
  if (input.text !== undefined) return input.text;
  if (input.inputPath) return fs.readFileSync(input.inputPath, 'utf8');
  return '';
}

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function outlineToTopic(outline) {
  const title = outline['@_text'] || outline['@_title'] || outline.text || outline.title || 'Untitled';
  const topic = {
    id: generateId(),
    class: 'topic',
    title,
    children: asArray(outline.outline).map(outlineToTopic)
  };
  if (outline['@__note']) topic.notes = { plain: { content: outline['@__note'] } };
  if (outline['@_category']) topic.labels = String(outline['@_category']).split(',').map(item => item.trim()).filter(Boolean);
  if (outline['@_url'] || outline['@_htmlUrl']) topic.href = outline['@_url'] || outline['@_htmlUrl'];
  return topic;
}

function opmlToWorkbook(input) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });
  const doc = parser.parse(readText(input));
  const body = doc.opml && doc.opml.body ? doc.opml.body : {};
  const outlines = asArray(body.outline);
  const root = {
    id: generateId(),
    class: 'topic',
    title: input.title || (doc.opml && doc.opml.head && doc.opml.head.title) || 'Imported OPML',
    children: outlines.map(outlineToTopic)
  };

  if (root.children.length === 1 && !input.keepWrapper) {
    root.title = root.children[0].title;
    root.children = root.children[0].children || [];
  }

  return createWorkbookFromSheets([{ title: root.title, rootTopic: root }], {
    creator: { name: 'xmind-mcp-server', version: '2.0.0' }
  });
}

function topicToOutline(topic) {
  const out = {
    '@_text': topic.title
  };
  if (topic.notes && topic.notes.plain && topic.notes.plain.content) out['@__note'] = topic.notes.plain.content;
  if (topic.labels && topic.labels.length > 0) out['@_category'] = topic.labels.join(',');
  if (topic.href) out['@_url'] = topic.href;
  if (topic.children && topic.children.length > 0) out.outline = topic.children.map(topicToOutline);
  return out;
}

function workbookToOpml(workbook) {
  const firstSheet = (workbook.sheets || [])[0];
  const title = firstSheet ? firstSheet.title : 'XMind Export';
  const builder = new XMLBuilder({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    format: true
  });
  return builder.build({
    opml: {
      '@_version': '2.0',
      head: { title },
      body: {
        outline: (workbook.sheets || []).map(sheet => topicToOutline(sheet.rootTopic))
      }
    }
  });
}

module.exports = { opmlToWorkbook, workbookToOpml };

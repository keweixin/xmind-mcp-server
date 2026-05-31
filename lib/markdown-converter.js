const fs = require('fs');
const { generateId } = require('./id-generator');
const { createWorkbookFromSheets } = require('./workbook-model');

function readText(input) {
  if (input.text !== undefined) return input.text;
  if (input.inputPath) return fs.readFileSync(input.inputPath, 'utf8');
  return '';
}

function stripMarkdown(text) {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim();
}

function parseTaskPrefix(text) {
  const match = text.match(/^\s*[-*]?\s*\[([ xX])\]\s+(.*)$/);
  if (!match) return null;
  return {
    title: match[2],
    marker: match[1].toLowerCase() === 'x' ? 'task-done' : 'task-start',
    task: { progress: match[1].toLowerCase() === 'x' ? 100 : 0 }
  };
}

function markdownToWorkbook(input) {
  const markdown = readText(input);
  const lines = markdown.split(/\r?\n/);
  const root = { id: generateId(), class: 'topic', title: input.title || 'Imported Markdown', children: [] };
  const stack = [{ level: 0, topic: root }];

  for (const line of lines) {
    if (!line.trim()) continue;
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    const bullet = line.match(/^(\s*)[-*+]\s+(.+)$/);
    if (!heading && !bullet) continue;

    const level = heading ? heading[1].length : Math.floor(bullet[1].length / 2) + 2;
    const rawTitle = heading ? heading[2] : bullet[2];
    const task = parseTaskPrefix(rawTitle);
    const linkMatch = rawTitle.match(/\[([^\]]+)\]\(([^)]+)\)/);
    const topic = {
      id: generateId(),
      class: 'topic',
      title: stripMarkdown(task ? task.title : rawTitle),
      children: []
    };
    if (task) {
      topic.markers = [task.marker];
      topic.task = task.task;
    }
    if (linkMatch) topic.href = linkMatch[2];

    while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
    stack[stack.length - 1].topic.children.push(topic);
    stack.push({ level, topic });
  }

  if (root.children.length === 1 && !input.keepWrapper) {
    root.title = root.children[0].title;
    root.children = root.children[0].children || [];
  }

  return createWorkbookFromSheets([{ title: root.title, rootTopic: root }], {
    creator: { name: 'xmind-mcp-server', version: '2.0.0' }
  });
}

function topicToMarkdown(topic, depth) {
  const level = Math.min(depth + 1, 6);
  const prefix = '#'.repeat(level);
  const title = topic.href ? `[${topic.title}](${topic.href})` : topic.title;
  const lines = [`${prefix} ${title}`];

  if (topic.notes && topic.notes.plain && topic.notes.plain.content) {
    lines.push('', topic.notes.plain.content, '');
  }

  for (const child of topic.children || []) {
    lines.push('', topicToMarkdown(child, depth + 1));
  }

  return lines.join('\n');
}

function workbookToMarkdown(workbook) {
  return (workbook.sheets || [])
    .map(sheet => topicToMarkdown(sheet.rootTopic, 0))
    .join('\n\n---\n\n');
}

module.exports = { markdownToWorkbook, workbookToMarkdown };

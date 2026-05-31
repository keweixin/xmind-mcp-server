const fs = require('fs');
const os = require('os');
const path = require('path');
const AdmZip = require('adm-zip');
const { buildContentJson } = require('../lib/tree-builder');
const { resolveTheme } = require('../lib/theme-engine');
const { packageXmind, packageWorkbook } = require('../lib/packager');
const { readXmind, inspectXmind } = require('../lib/xmind-reader');
const { applyPatch } = require('../lib/patch-engine');
const { markdownToWorkbook, workbookToMarkdown } = require('../lib/markdown-converter');
const { opmlToWorkbook, workbookToOpml } = require('../lib/opml-converter');
const { contentToWorkbook } = require('../lib/workbook-model');
const { XmindToolError } = require('../lib/error-utils');
const { htmlToPlainText } = require('../lib/html-text');

let passed = 0;
let failed = 0;

function assert(condition, msg) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${msg}`);
  }
}

async function run() {
  const tmp = path.join(os.tmpdir(), `xmind-workbench-${Date.now()}`);
  fs.mkdirSync(tmp, { recursive: true });

  const attachment = path.join(tmp, 'note.txt');
  fs.writeFileSync(attachment, 'attachment body');

  const tree = {
    title: 'Workbench',
    structure: 'timeline',
    children: [
      {
        id: 'plan',
        title: 'Plan',
        labels: ['phase'],
        notes: 'Plan notes',
        task: { progress: 25, assignee: 'Ada' },
        image: { filePath: attachment, src: 'attachments/note.txt', width: 80, height: 40 },
        summary: { title: 'Summary' },
        children: [{ id: 'plan-child', title: 'Child' }]
      },
      { id: 'ship', title: 'Ship', markers: ['task-start'] }
    ],
    relationships: [{ from: 'plan', to: 'ship', title: 'blocks' }],
    legend: [{ markerId: 'task-start', description: 'Open task' }]
  };

  const content = buildContentJson(tree, resolveTheme('spectrum'));
  const workbook = contentToWorkbook(content, {}, {}, [{ filePath: attachment, archivePath: 'attachments/note.txt' }]);
  workbook.attachments = [{ filePath: attachment, archivePath: 'attachments/note.txt' }];

  const out = path.join(tmp, 'workbench.xmind');
  await packageWorkbook(workbook, out);
  assert(fs.existsSync(out), 'packageWorkbook creates xmind file');

  const zip = new AdmZip(out);
  assert(!!zip.getEntry('content.json'), 'content.json exists');
  assert(!!zip.getEntry('metadata.json'), 'metadata.json exists');
  assert(!!zip.getEntry('manifest.json'), 'manifest.json exists');
  assert(!!zip.getEntry('attachments/note.txt'), 'attachment exists');
  const manifest = JSON.parse(zip.getEntry('manifest.json').getData().toString('utf8'));
  assert(!!manifest['file-entries']['attachments/note.txt'], 'manifest includes attachment');

  const opened = readXmind(out);
  assert(opened.workbook.sheets.length === 1, 'readXmind returns one sheet');
  assert(opened.workbook.features.topics === 4, `readXmind counts 4 topics, got ${opened.workbook.features.topics}`);
  assert(opened.workbook.features.relationships === 1, 'readXmind counts relationship');
  assert(opened.workbook.features.tasks === 1, 'readXmind preserves task extension');

  const inspected = inspectXmind(out);
  assert(inspected.warnings.length === 0, 'inspect has no manifest warnings');

  const savedCopy = path.join(tmp, 'workbench-copy.xmind');
  await packageWorkbook(opened.workbook, savedCopy);
  const copyZip = new AdmZip(savedCopy);
  assert(!!copyZip.getEntry('attachments/note.txt'), 'save_as preserves source attachment binary');

  const patched = applyPatch(opened.workbook, [
    { type: 'addTopic', parentId: 'plan', topic: { id: 'new-topic', title: 'New Topic' } },
    { type: 'setLabels', topicId: 'new-topic', labels: ['added'] },
    { type: 'moveTopic', topicId: 'new-topic', newParentId: 'ship' },
    { type: 'addRelationship', from: 'new-topic', to: 'plan', title: 'relates' }
  ]);
  assert(patched.workbook.features.topics === 5, 'applyPatch adds topic');
  assert(patched.workbook.sheets[0].relationships.length === 2, 'applyPatch adds relationship');

  let deleteFailed = false;
  try {
    applyPatch(opened.workbook, [{ type: 'deleteTopic', topicId: 'plan' }]);
  } catch (error) {
    deleteFailed = error instanceof XmindToolError && error.code === 'DELETE_REQUIRES_SUBTREE';
  }
  assert(deleteFailed, 'deleteTopic requires deleteSubtree for non-leaf topic');

  const markdownWorkbook = markdownToWorkbook({
    text: '# Project\n## [Docs](https://example.com)\n- [x] Done\n- [ ] Todo'
  });
  assert(markdownWorkbook.sheets[0].rootTopic.title === 'Project', 'Markdown root title imported');
  const markdown = workbookToMarkdown(markdownWorkbook);
  assert(markdown.includes('Docs'), 'Markdown export contains imported link title');

  const opmlWorkbook = opmlToWorkbook({
    text: '<?xml version="1.0"?><opml version="2.0"><head><title>OPML</title></head><body><outline text="Root"><outline text="Leaf" _note="note"/></outline></body></opml>'
  });
  assert(opmlWorkbook.sheets[0].rootTopic.title === 'Root', 'OPML root title imported');
  const opml = workbookToOpml(opmlWorkbook);
  assert(opml.includes('Leaf'), 'OPML export contains leaf');
  assert(htmlToPlainText('<p>safe</p><script>alert(1)</script>') === 'safealert(1)', 'HTML note plain-text fallback strips tags without regex sanitization');
  assert(htmlToPlainText('<p>A &amp; B</p>') === 'A &amp; B', 'HTML note plain-text fallback does not unescape entities');

  let overwriteFailed = false;
  try {
    await packageXmind(content, out);
  } catch (error) {
    overwriteFailed = error instanceof XmindToolError && error.code === 'OUTPUT_EXISTS';
  }
  assert(overwriteFailed, 'packager refuses overwrite by default');

  console.log(`\nworkbench: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(error => {
  console.error(error);
  process.exit(1);
});

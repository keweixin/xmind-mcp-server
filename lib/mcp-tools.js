const fs = require('fs');
const path = require('path');
const { z } = require('zod');
const { validateTree } = require('./validator');
const { resolveTheme, getThemeList } = require('./theme-engine');
const { buildContentJson } = require('./tree-builder');
const { packageXmind, packageWorkbook } = require('./packager');
const { readXmind, inspectXmind } = require('./xmind-reader');
const { contentToWorkbook, workbookToContentJson, summarizeWorkbookFeatures, clone } = require('./workbook-model');
const { applyPatch } = require('./patch-engine');
const { markdownToWorkbook, workbookToMarkdown } = require('./markdown-converter');
const { opmlToWorkbook, workbookToOpml } = require('./opml-converter');
const { STRUCTURES, MARKER_CATALOG } = require('./catalogs');
const { wrapTool, XmindToolError } = require('./error-utils');
const { defaultPatchedPath, safeArchivePath } = require('./path-safety');
const { htmlToPlainText } = require('./html-text');

const anyObject = z.record(z.any());

const boundarySchema = z.object({
  title: z.string().optional().describe('Boundary label'),
  style: anyObject.optional().describe('Custom boundary style overrides')
});

const calloutSchema = z.object({
  title: z.string().describe('Callout text'),
  marker: z.string().optional().describe('Marker ID for callout')
});

const imageSchema = z.object({
  src: z.string().optional().describe('Image path inside the archive, e.g. attachments/img.png'),
  filePath: z.string().optional().describe('Local image file to embed'),
  width: z.number().optional().describe('Image width in pixels'),
  height: z.number().optional().describe('Image height in pixels')
});

const notesSchema = z.union([
  z.string().describe('Plain text note'),
  z.object({
    plain: z.string().optional().describe('Plain text content'),
    html: z.string().optional().describe('HTML rich text content')
  })
]);

const taskSchema = z.object({
  progress: z.number().min(0).max(100).optional(),
  priority: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  duration: z.union([z.string(), z.number()]).optional(),
  assignee: z.string().optional(),
  dependencies: z.array(z.string()).optional()
});

const relationshipSchema = z.object({
  id: z.string().optional(),
  from: z.string().optional().describe('_ref/topic ID of source topic'),
  to: z.string().optional().describe('_ref/topic ID of target topic'),
  end1Id: z.string().optional(),
  end2Id: z.string().optional(),
  title: z.string().optional().describe('Relationship label'),
  style: anyObject.optional().describe('Custom relationship style')
});

const legendItemSchema = z.object({
  markerId: z.string().describe('Marker ID'),
  description: z.string().describe('What this marker means')
});

const treeSchema = z.object({
  id: z.string().optional(),
  title: z.string().describe('Topic title'),
  structure: z.string().optional().describe('Layout structure type for this topic children'),
  theme: z.string().optional().describe('Theme name'),
  _ref: z.string().optional().describe('Reference ID for relationships'),
  markers: z.array(z.string()).optional(),
  marker: z.string().optional(),
  label: z.union([z.string(), z.array(z.string())]).optional(),
  labels: z.array(z.string()).optional(),
  notes: notesSchema.optional(),
  href: z.string().optional(),
  link: z.string().optional(),
  topicLink: z.string().optional(),
  image: imageSchema.optional(),
  folded: z.boolean().optional(),
  width: z.number().optional(),
  boundary: boundarySchema.optional(),
  summary: anyObject.optional(),
  task: taskSchema.optional(),
  attachments: z.array(anyObject).optional(),
  equation: anyObject.optional(),
  sticker: anyObject.optional(),
  audio: anyObject.optional(),
  callouts: z.array(calloutSchema).optional(),
  extensions: z.array(z.object({
    provider: z.string().optional(),
    content: anyObject.optional()
  })).optional(),
  children: z.array(z.lazy(() => treeSchema)).optional()
});

const attachmentSchema = z.object({
  filePath: z.string().optional(),
  archivePath: z.string().optional(),
  src: z.string().optional(),
  content: z.string().optional(),
  contentType: z.string().optional()
});

const createSchema = {
  tree: treeSchema.optional().describe('Single-sheet simplified tree input'),
  workbook: anyObject.optional().describe('Standard workbook JSON from xmind_open/xmind_export_json'),
  relationships: z.array(relationshipSchema).optional(),
  legend: z.array(legendItemSchema).optional(),
  settings: anyObject.optional(),
  outputPath: z.string().optional(),
  overwrite: z.boolean().optional(),
  fontFamily: z.string().optional(),
  attachments: z.array(attachmentSchema).optional()
};

const fileSchema = {
  inputPath: z.string().describe('Local .xmind file path')
};

const outputFileSchema = Object.assign({}, fileSchema, {
  outputPath: z.string().optional().describe('Output .xmind file path. Defaults to a -patched copy for edits.'),
  overwrite: z.boolean().optional().describe('Allow replacing an existing output file')
});

function normalizeNotes(notes) {
  if (!notes) return notes;
  if (typeof notes === 'string') return { plain: { content: notes } };
  if (notes.plain || notes.html) {
    return {
      plain: { content: notes.plain || htmlToPlainText(notes.html) },
      html: notes.html ? { content: notes.html } : undefined
    };
  }
  return notes;
}

function cloneTreeWithAttachments(tree, attachments) {
  const copy = clone(tree);
  function walk(node) {
    if (node.image && node.image.filePath) {
      const archivePath = safeArchivePath(node.image.src, path.basename(node.image.filePath));
      attachments.push({ filePath: node.image.filePath, archivePath });
      node.image.src = archivePath;
      delete node.image.filePath;
    }
    for (const attachment of node.attachments || []) {
      if (attachment.filePath) {
        const archivePath = safeArchivePath(attachment.archivePath || attachment.src, path.basename(attachment.filePath));
        attachments.push({ filePath: attachment.filePath, archivePath, contentType: attachment.contentType });
        attachment.archivePath = archivePath;
        delete attachment.filePath;
      }
    }
    for (const child of node.children || []) walk(child);
  }
  walk(copy);
  return copy;
}

function buildWorkbookFromTree(input) {
  const fullTree = clone(input.tree);
  if (input.relationships) fullTree.relationships = input.relationships;
  if (input.legend) fullTree.legend = input.legend;
  if (input.settings) fullTree.settings = input.settings;

  const attachments = [...(input.attachments || [])];
  const treeForBuild = cloneTreeWithAttachments(fullTree, attachments);
  const themeName = treeForBuild.theme || 'spectrum';
  const themeConfig = resolveTheme(themeName);
  const contentJson = buildContentJson(treeForBuild, themeConfig, input.fontFamily);
  const workbook = contentToWorkbook(contentJson, {
    creator: { name: 'xmind-mcp-server', version: '2.0.0' },
    created: new Date().toISOString()
  }, { 'file-entries': {} }, attachments);
  workbook.attachments = attachments;
  workbook.features = summarizeWorkbookFeatures(workbook);
  return { workbook, validation: validateTree(fullTree), themeName };
}

function workbookFromInput(input) {
  if (input.workbook) {
    const workbook = clone(input.workbook);
    if (!workbook.sheets) {
      throw new XmindToolError('INVALID_WORKBOOK', 'workbook.sheets is required.', {}, 'Pass workbook JSON returned by xmind_open or xmind_export_json.');
    }
    workbook.attachments = workbook.attachments || input.attachments || [];
    workbook.features = summarizeWorkbookFeatures(workbook);
    return { workbook, validation: null, themeName: undefined };
  }
  if (!input.tree) {
    throw new XmindToolError('MISSING_CREATE_INPUT', 'xmind_create requires either tree or workbook.', {}, 'Pass tree for simple creation or workbook for full-fidelity save.');
  }
  return buildWorkbookFromTree(input);
}

async function createXmind(input) {
  const { workbook, validation, themeName } = workbookFromInput(input);
  const filePath = await packageWorkbook(workbook, input.outputPath, { overwrite: input.overwrite });
  return {
    success: true,
    path: filePath,
    sheets: workbook.sheets.length,
    topics: workbook.features.topics,
    maxDepth: validation ? validation.maxDepth : undefined,
    theme: themeName,
    warnings: validation ? validation.warnings : [],
    stats: validation ? validation.stats : workbook.features,
    features: workbook.features
  };
}

async function saveWorkbook(input) {
  if (!input.workbook) throw new XmindToolError('MISSING_WORKBOOK', 'workbook is required.', {}, 'Pass workbook JSON to save.');
  const workbook = clone(input.workbook);
  workbook.features = summarizeWorkbookFeatures(workbook);
  const filePath = await packageWorkbook(workbook, input.outputPath, { overwrite: input.overwrite });
  return { success: true, path: filePath, features: workbook.features };
}

async function patchFile(input, operations) {
  const opened = readXmind(input.inputPath);
  const { workbook, results } = applyPatch(opened.workbook, operations);
  const outputPath = input.dryRun ? undefined : (input.outputPath || defaultPatchedPath(opened.filePath));
  const savedPath = input.dryRun ? undefined : await packageWorkbook(workbook, outputPath, { overwrite: input.overwrite });
  return {
    success: true,
    dryRun: !!input.dryRun,
    path: savedPath,
    results,
    workbook,
    features: workbook.features
  };
}

function register(server, name, description, schema, handler) {
  server.tool(name, description, schema, wrapTool(handler));
}

function treeFromLines(title, lines) {
  return {
    title,
    structure: 'logic.right',
    children: lines.map(item => typeof item === 'string' ? { title: item } : item)
  };
}

function registerTools(server) {
  register(server, 'generate_xmind',
    'Compatibility alias for xmind_create. Generate a professional local .xmind file from a simplified tree.',
    createSchema,
    createXmind
  );

  register(server, 'xmind_create',
    'Create a local .xmind file from a simplified tree or standard workbook JSON. Supports multi-sheet workbooks and embedded attachments.',
    createSchema,
    createXmind
  );

  register(server, 'xmind_open',
    'Read a local .xmind file and return a normalized workbook with sheets, topic IDs, relationships, attachments, and feature support metadata.',
    fileSchema,
    async ({ inputPath }) => {
      const opened = readXmind(inputPath);
      return { success: true, filePath: opened.filePath, workbook: opened.workbook, features: opened.workbook.features };
    }
  );

  register(server, 'xmind_save_as',
    'Save normalized workbook JSON to a new local .xmind file. Does not overwrite unless overwrite is true.',
    {
      workbook: anyObject.describe('Standard workbook JSON'),
      outputPath: z.string().describe('Output .xmind path'),
      overwrite: z.boolean().optional()
    },
    saveWorkbook
  );

  register(server, 'xmind_inspect',
    'Inspect a local .xmind zip, manifest, sheets, attachments, unsupported features, and warnings.',
    fileSchema,
    async ({ inputPath }) => inspectXmind(inputPath)
  );

  register(server, 'xmind_export_json',
    'Export a local .xmind file as normalized workbook JSON.',
    fileSchema,
    async ({ inputPath }) => {
      const opened = readXmind(inputPath);
      return { success: true, workbook: opened.workbook };
    }
  );

  register(server, 'xmind_apply_patch',
    'Apply add/update/delete/move/reorder/style/relationship patch operations to a local .xmind file. Supports dryRun.',
    Object.assign({}, outputFileSchema, {
      operations: z.array(anyObject).describe('Patch operations with a type field'),
      dryRun: z.boolean().optional()
    }),
    async (input) => patchFile(input, input.operations)
  );

  register(server, 'xmind_to_markdown',
    'Convert a local .xmind file to Markdown headings.',
    fileSchema,
    async ({ inputPath }) => {
      const opened = readXmind(inputPath);
      return { success: true, markdown: workbookToMarkdown(opened.workbook) };
    }
  );

  register(server, 'xmind_import_markdown',
    'Import Markdown headings, links, and checkbox tasks into a local .xmind file.',
    {
      text: z.string().optional(),
      inputPath: z.string().optional(),
      title: z.string().optional(),
      outputPath: z.string().optional(),
      overwrite: z.boolean().optional()
    },
    async (input) => {
      const workbook = markdownToWorkbook(input);
      const filePath = await packageWorkbook(workbook, input.outputPath, { overwrite: input.overwrite });
      return { success: true, path: filePath, workbook, features: workbook.features };
    }
  );

  register(server, 'xmind_to_opml',
    'Convert a local .xmind file to OPML 2.0.',
    fileSchema,
    async ({ inputPath }) => {
      const opened = readXmind(inputPath);
      return { success: true, opml: workbookToOpml(opened.workbook) };
    }
  );

  register(server, 'xmind_import_opml',
    'Import OPML 2.0 outlines into a local .xmind file.',
    {
      text: z.string().optional(),
      inputPath: z.string().optional(),
      title: z.string().optional(),
      outputPath: z.string().optional(),
      overwrite: z.boolean().optional()
    },
    async (input) => {
      const workbook = opmlToWorkbook(input);
      const filePath = await packageWorkbook(workbook, input.outputPath, { overwrite: input.overwrite });
      return { success: true, path: filePath, workbook, features: workbook.features };
    }
  );

  const patchTool = (toolName, description, operationBuilder) => register(server, toolName, description, Object.assign({}, outputFileSchema, {
    sheetId: z.string().optional(),
    topicId: z.string().optional(),
    dryRun: z.boolean().optional(),
    payload: anyObject.optional(),
    value: z.any().optional(),
    title: z.string().optional(),
    parentId: z.string().optional(),
    newParentId: z.string().optional(),
    index: z.number().optional(),
    deleteSubtree: z.boolean().optional(),
    relationshipId: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    archivePath: z.string().optional(),
    filePath: z.string().optional()
  }), async (input) => patchFile(input, [operationBuilder(input)]));

  patchTool('xmind_add_topic', 'Add a topic under parentId.', input => ({ type: 'addTopic', sheetId: input.sheetId, parentId: input.parentId, index: input.index, topic: input.payload || { title: input.title } }));
  patchTool('xmind_update_topic', 'Update topic fields except id/children.', input => ({ type: 'updateTopic', sheetId: input.sheetId, topicId: input.topicId, fields: input.payload || { title: input.title } }));
  patchTool('xmind_delete_topic', 'Delete a topic. Requires deleteSubtree for non-leaf topics.', input => ({ type: 'deleteTopic', sheetId: input.sheetId, topicId: input.topicId, deleteSubtree: input.deleteSubtree }));
  patchTool('xmind_move_topic', 'Move a topic under a new parent.', input => ({ type: 'moveTopic', sheetId: input.sheetId, topicId: input.topicId, newParentId: input.newParentId || input.parentId, index: input.index }));
  patchTool('xmind_reorder_topic', 'Reorder children under a parent topic.', input => ({ type: 'reorderTopic', sheetId: input.sheetId, parentId: input.parentId || input.topicId, topicIds: input.payload && input.payload.topicIds }));
  patchTool('xmind_set_markers', 'Set topic markers.', input => ({ type: 'setMarkers', sheetId: input.sheetId, topicId: input.topicId, markers: input.value || input.payload?.markers || [] }));
  patchTool('xmind_set_labels', 'Set topic labels.', input => ({ type: 'setLabels', sheetId: input.sheetId, topicId: input.topicId, labels: input.value || input.payload?.labels || [] }));
  patchTool('xmind_set_notes', 'Set topic notes.', input => ({ type: 'setNotes', sheetId: input.sheetId, topicId: input.topicId, notes: normalizeNotes(input.value || input.payload?.notes || input.payload) }));
  patchTool('xmind_set_link', 'Set topic web/topic link.', input => ({ type: 'setLink', sheetId: input.sheetId, topicId: input.topicId, href: input.value || input.payload?.href || input.payload?.link }));
  patchTool('xmind_set_task', 'Set topic task metadata.', input => ({ type: 'setTask', sheetId: input.sheetId, topicId: input.topicId, task: input.payload || input.value }));
  patchTool('xmind_add_boundary', 'Add or replace a topic boundary.', input => ({ type: 'addBoundary', sheetId: input.sheetId, topicId: input.topicId, boundary: input.payload || { title: input.title || '' } }));
  patchTool('xmind_add_summary', 'Add or replace topic summary metadata.', input => ({ type: 'addSummary', sheetId: input.sheetId, topicId: input.topicId, summary: input.payload || { title: input.title || '' } }));
  patchTool('xmind_attach_file', 'Attach a local file to a topic and package it into the .xmind archive.', input => ({ type: 'attachFile', sheetId: input.sheetId, topicId: input.topicId, filePath: input.filePath, archivePath: input.archivePath, attachment: input.payload }));
  patchTool('xmind_add_relationship', 'Add a relationship between two topics.', input => ({ type: 'addRelationship', sheetId: input.sheetId, from: input.from, to: input.to, title: input.title, style: input.payload?.style }));
  patchTool('xmind_update_relationship', 'Update a relationship.', input => ({ type: 'updateRelationship', sheetId: input.sheetId, relationshipId: input.relationshipId, fields: input.payload || {}, from: input.from, to: input.to }));
  patchTool('xmind_delete_relationship', 'Delete a relationship.', input => ({ type: 'deleteRelationship', sheetId: input.sheetId, relationshipId: input.relationshipId }));

  register(server, 'list_themes', 'List available local themes with color previews and Xmind URI support metadata.', {}, async () => ({ themes: getThemeList() }));
  register(server, 'validate_tree', 'Validate a simplified tree for quality and Xmind-workbench support.', { tree: treeSchema }, async ({ tree }) => validateTree(tree));
  register(server, 'get_structure_types', 'List Xmind structure/layout types with support levels and use cases.', {}, async () => ({ structures: STRUCTURES }));
  register(server, 'get_marker_catalog', 'List Xmind marker IDs organized by category with support levels.', {}, async () => ({ catalog: MARKER_CATALOG }));

  register(server, 'xmind_create_project_plan', 'Create a project-plan .xmind with tasks and progress metadata.',
    { title: z.string(), items: z.array(anyObject).optional(), outputPath: z.string().optional(), overwrite: z.boolean().optional() },
    async (input) => createXmind({
      tree: {
        title: input.title,
        structure: 'timeline',
        children: (input.items || []).map(item => ({
          title: item.title || String(item),
          task: item.task || { progress: item.progress || 0, assignee: item.assignee, dueDate: item.dueDate },
          markers: item.progress === 100 ? ['task-done'] : ['task-start'],
          children: item.children || []
        }))
      },
      outputPath: input.outputPath,
      overwrite: input.overwrite
    })
  );

  register(server, 'xmind_create_meeting_map', 'Create a meeting-notes .xmind with agenda, decisions, and action items.',
    { title: z.string(), agenda: z.array(z.string()).optional(), actions: z.array(anyObject).optional(), outputPath: z.string().optional(), overwrite: z.boolean().optional() },
    async (input) => createXmind({
      tree: treeFromLines(input.title, [
        { title: 'Agenda', children: (input.agenda || []).map(title => ({ title })) },
        { title: 'Action Items', children: (input.actions || []).map(action => ({ title: action.title || String(action), task: action, markers: ['task-start'] })) }
      ]),
      outputPath: input.outputPath,
      overwrite: input.overwrite
    })
  );

  register(server, 'xmind_create_research_map', 'Create a research .xmind with sources, findings, and relationships-ready IDs.',
    { title: z.string(), findings: z.array(anyObject).optional(), outputPath: z.string().optional(), overwrite: z.boolean().optional() },
    async (input) => createXmind({
      tree: {
        title: input.title,
        structure: 'map',
        children: (input.findings || []).map((finding, index) => ({
          id: finding.id || `finding-${index + 1}`,
          title: finding.title || String(finding),
          href: finding.href,
          notes: finding.notes,
          labels: finding.labels || ['research']
        }))
      },
      outputPath: input.outputPath,
      overwrite: input.overwrite
    })
  );

  register(server, 'xmind_refine_map', 'Return a refined workbook proposal with shorter titles, balanced branches, and suggested legends. Dry-run only.',
    { inputPath: z.string(), maxTitleLength: z.number().optional() },
    async (input) => {
      const opened = readXmind(input.inputPath);
      const workbook = clone(opened.workbook);
      const max = input.maxTitleLength || 40;
      for (const sheet of workbook.sheets) {
        const queue = [sheet.rootTopic];
        while (queue.length) {
          const topic = queue.shift();
          if (topic.title && topic.title.length > max) topic.title = topic.title.slice(0, max - 1) + '...';
          queue.push(...(topic.children || []));
        }
      }
      workbook.features = summarizeWorkbookFeatures(workbook);
      return { success: true, dryRun: true, workbook, suggestions: ['Review shortened titles before saving with xmind_save_as.'] };
    }
  );
}

module.exports = { registerTools, createXmind, saveWorkbook };

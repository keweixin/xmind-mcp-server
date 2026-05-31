const { generateId } = require('./id-generator');
const { XmindToolError } = require('./error-utils');
const { clone, summarizeWorkbookFeatures, walkTopic } = require('./workbook-model');

function topicTemplate(input) {
  const topic = Object.assign({
    id: input.id || generateId(),
    class: 'topic',
    title: input.title || 'New Topic',
    children: []
  }, clone(input));
  if (!topic.id) topic.id = generateId();
  if (!topic.children) topic.children = [];
  return topic;
}

function collectTopicIds(workbook) {
  const ids = new Set();
  for (const sheet of workbook.sheets || []) {
    walkTopic(sheet.rootTopic, topic => {
      if (ids.has(topic.id)) {
        throw new XmindToolError('DUPLICATE_TOPIC_ID', 'Workbook contains duplicate topic IDs.', { topicId: topic.id }, 'Run xmind_inspect and fix duplicate IDs before patching.');
      }
      ids.add(topic.id);
    });
  }
  return ids;
}

function findSheet(workbook, sheetId) {
  if (!workbook.sheets || workbook.sheets.length === 0) {
    throw new XmindToolError('EMPTY_WORKBOOK', 'Workbook has no sheets.', {}, 'Create at least one sheet before patching.');
  }
  if (!sheetId) return workbook.sheets[0];
  const sheet = workbook.sheets.find(item => item.id === sheetId || item.title === sheetId);
  if (!sheet) {
    throw new XmindToolError('SHEET_NOT_FOUND', 'Could not find sheet.', { sheetId }, 'Use xmind_open to list sheet IDs.');
  }
  return sheet;
}

function findTopicWithParent(sheet, topicId) {
  if (!topicId) {
    throw new XmindToolError('MISSING_TOPIC_ID', 'topicId is required.', {}, 'Pass a topic ID from xmind_open.');
  }

  function visit(topic, parent) {
    if (topic.id === topicId) return { topic, parent };
    for (const child of topic.children || []) {
      const found = visit(child, topic);
      if (found) return found;
    }
    return null;
  }

  const found = visit(sheet.rootTopic, null);
  if (!found) {
    throw new XmindToolError('TOPIC_NOT_FOUND', 'Could not find topic.', { topicId }, 'Use xmind_open to list topic IDs.');
  }
  return found;
}

function containsTopic(topic, topicId) {
  if (topic.id === topicId) return true;
  return (topic.children || []).some(child => containsTopic(child, topicId));
}

function assertRelationshipTargets(sheet) {
  const ids = new Set();
  walkTopic(sheet.rootTopic, topic => ids.add(topic.id));
  for (const rel of sheet.relationships || []) {
    if (!ids.has(rel.end1Id) || !ids.has(rel.end2Id)) {
      throw new XmindToolError(
        'BROKEN_RELATIONSHIP',
        'A relationship references a missing topic.',
        { relationshipId: rel.id, end1Id: rel.end1Id, end2Id: rel.end2Id },
        'Delete or update the relationship, or restore the referenced topic.'
      );
    }
  }
}

function addTopic(workbook, op) {
  collectTopicIds(workbook);
  const sheet = findSheet(workbook, op.sheetId);
  const parent = findTopicWithParent(sheet, op.parentId || sheet.rootTopic.id).topic;
  const topic = topicTemplate(op.topic || { title: op.title });
  if (collectTopicIds(workbook).has(topic.id)) {
    throw new XmindToolError('DUPLICATE_TOPIC_ID', 'New topic ID already exists.', { topicId: topic.id }, 'Choose a unique topic ID.');
  }
  if (!parent.children) parent.children = [];
  const index = Number.isInteger(op.index) ? op.index : parent.children.length;
  parent.children.splice(Math.max(0, Math.min(index, parent.children.length)), 0, topic);
  return { topicId: topic.id };
}

function updateTopic(workbook, op) {
  const sheet = findSheet(workbook, op.sheetId);
  const found = findTopicWithParent(sheet, op.topicId);
  const fields = clone(op.fields || op.updates || {});
  delete fields.id;
  delete fields.children;
  Object.assign(found.topic, fields);
  return { topicId: found.topic.id };
}

function deleteTopic(workbook, op) {
  const sheet = findSheet(workbook, op.sheetId);
  const found = findTopicWithParent(sheet, op.topicId);
  if (!found.parent) {
    throw new XmindToolError('CANNOT_DELETE_ROOT', 'Root topic cannot be deleted.', { topicId: op.topicId }, 'Update the root topic instead.');
  }
  if ((found.topic.children || []).length > 0 && !op.deleteSubtree) {
    throw new XmindToolError('DELETE_REQUIRES_SUBTREE', 'Topic has children.', { topicId: op.topicId }, 'Pass deleteSubtree: true to delete the whole subtree.');
  }
  found.parent.children = found.parent.children.filter(child => child.id !== op.topicId);
  sheet.relationships = (sheet.relationships || []).filter(rel => rel.end1Id !== op.topicId && rel.end2Id !== op.topicId);
  return { topicId: op.topicId };
}

function moveTopic(workbook, op) {
  const sheet = findSheet(workbook, op.sheetId);
  const found = findTopicWithParent(sheet, op.topicId);
  const newParent = findTopicWithParent(sheet, op.newParentId || op.parentId).topic;
  if (!found.parent) {
    throw new XmindToolError('CANNOT_MOVE_ROOT', 'Root topic cannot be moved.', { topicId: op.topicId }, 'Move child topics only.');
  }
  if (containsTopic(found.topic, newParent.id)) {
    throw new XmindToolError('CANNOT_MOVE_INTO_DESCENDANT', 'Cannot move a topic into itself or its descendant.', { topicId: op.topicId, newParentId: newParent.id }, 'Choose a parent outside the topic subtree.');
  }
  found.parent.children = found.parent.children.filter(child => child.id !== op.topicId);
  if (!newParent.children) newParent.children = [];
  const index = Number.isInteger(op.index) ? op.index : newParent.children.length;
  newParent.children.splice(Math.max(0, Math.min(index, newParent.children.length)), 0, found.topic);
  return { topicId: op.topicId, newParentId: newParent.id };
}

function reorderTopic(workbook, op) {
  const sheet = findSheet(workbook, op.sheetId);
  const parent = findTopicWithParent(sheet, op.parentId).topic;
  if (!Array.isArray(op.topicIds)) {
    throw new XmindToolError('INVALID_REORDER', 'topicIds must be an array.', { topicIds: op.topicIds }, 'Pass child topic IDs in the desired order.');
  }
  const existing = new Map((parent.children || []).map(child => [child.id, child]));
  const ordered = [];
  for (const id of op.topicIds) {
    if (!existing.has(id)) {
      throw new XmindToolError('REORDER_UNKNOWN_CHILD', 'topicIds contains a topic that is not a child of parentId.', { topicId: id, parentId: parent.id }, 'Only include direct child IDs.');
    }
    ordered.push(existing.get(id));
    existing.delete(id);
  }
  parent.children = ordered.concat([...existing.values()]);
  return { parentId: parent.id };
}

function setTopicField(workbook, op, fieldName, valueName) {
  const sheet = findSheet(workbook, op.sheetId);
  const topic = findTopicWithParent(sheet, op.topicId).topic;
  topic[fieldName] = clone(op[valueName || fieldName]);
  return { topicId: topic.id, field: fieldName };
}

function addRelationship(workbook, op) {
  const sheet = findSheet(workbook, op.sheetId);
  const rel = {
    id: op.id || generateId(),
    class: 'relationship',
    title: op.title || '',
    end1Id: op.from || op.end1Id,
    end2Id: op.to || op.end2Id,
    style: clone(op.style)
  };
  if (!rel.end1Id || !rel.end2Id) {
    throw new XmindToolError('INVALID_RELATIONSHIP', 'Relationship requires from/end1Id and to/end2Id.', {}, 'Pass two existing topic IDs.');
  }
  if (!sheet.relationships) sheet.relationships = [];
  sheet.relationships.push(rel);
  assertRelationshipTargets(sheet);
  return { relationshipId: rel.id };
}

function updateRelationship(workbook, op) {
  const sheet = findSheet(workbook, op.sheetId);
  const rel = (sheet.relationships || []).find(item => item.id === op.relationshipId || item.id === op.id);
  if (!rel) throw new XmindToolError('RELATIONSHIP_NOT_FOUND', 'Could not find relationship.', { relationshipId: op.relationshipId || op.id }, 'Use xmind_open to list relationship IDs.');
  Object.assign(rel, clone(op.fields || op.updates || {}));
  if (op.from) rel.end1Id = op.from;
  if (op.to) rel.end2Id = op.to;
  assertRelationshipTargets(sheet);
  return { relationshipId: rel.id };
}

function deleteRelationship(workbook, op) {
  const sheet = findSheet(workbook, op.sheetId);
  const before = (sheet.relationships || []).length;
  sheet.relationships = (sheet.relationships || []).filter(item => item.id !== (op.relationshipId || op.id));
  if (sheet.relationships.length === before) {
    throw new XmindToolError('RELATIONSHIP_NOT_FOUND', 'Could not find relationship.', { relationshipId: op.relationshipId || op.id }, 'Use xmind_open to list relationship IDs.');
  }
  return { relationshipId: op.relationshipId || op.id };
}

const OP_HANDLERS = {
  addTopic,
  add_topic: addTopic,
  updateTopic,
  update_topic: updateTopic,
  deleteTopic,
  delete_topic: deleteTopic,
  moveTopic,
  move_topic: moveTopic,
  reorderTopic,
  reorder_topic: reorderTopic,
  setMarkers: (workbook, op) => setTopicField(workbook, op, 'markers'),
  set_markers: (workbook, op) => setTopicField(workbook, op, 'markers'),
  setLabels: (workbook, op) => setTopicField(workbook, op, 'labels'),
  set_labels: (workbook, op) => setTopicField(workbook, op, 'labels'),
  setNotes: (workbook, op) => setTopicField(workbook, op, 'notes'),
  set_notes: (workbook, op) => setTopicField(workbook, op, 'notes'),
  setLink: (workbook, op) => setTopicField(workbook, Object.assign({}, op, { href: op.href || op.link }), 'href'),
  set_link: (workbook, op) => setTopicField(workbook, Object.assign({}, op, { href: op.href || op.link }), 'href'),
  setTask: (workbook, op) => setTopicField(workbook, op, 'task'),
  set_task: (workbook, op) => setTopicField(workbook, op, 'task'),
  addBoundary: (workbook, op) => setTopicField(workbook, Object.assign({}, op, { boundary: op.boundary || { title: op.title || '' } }), 'boundary'),
  add_boundary: (workbook, op) => setTopicField(workbook, Object.assign({}, op, { boundary: op.boundary || { title: op.title || '' } }), 'boundary'),
  addSummary: (workbook, op) => setTopicField(workbook, Object.assign({}, op, { summary: op.summary || { title: op.title || '' } }), 'summary'),
  add_summary: (workbook, op) => setTopicField(workbook, Object.assign({}, op, { summary: op.summary || { title: op.title || '' } }), 'summary'),
  attachFile: (workbook, op) => {
    const result = setTopicField(workbook, Object.assign({}, op, { attachments: [op.attachment || { archivePath: op.archivePath, title: op.title }] }), 'attachments');
    if (op.filePath) {
      if (!workbook.attachments) workbook.attachments = [];
      workbook.attachments.push({ filePath: op.filePath, archivePath: op.archivePath });
    }
    return result;
  },
  attach_file: (workbook, op) => OP_HANDLERS.attachFile(workbook, op),
  addRelationship,
  add_relationship: addRelationship,
  updateRelationship,
  update_relationship: updateRelationship,
  deleteRelationship,
  delete_relationship: deleteRelationship
};

function applyPatch(workbook, operations) {
  const patched = clone(workbook);
  const results = [];
  for (const op of operations || []) {
    const handler = OP_HANDLERS[op.type];
    if (!handler) {
      throw new XmindToolError('UNKNOWN_PATCH_OPERATION', 'Unknown patch operation.', { type: op.type }, 'Use xmind_apply_patch with a supported operation type.');
    }
    results.push({ type: op.type, result: handler(patched, op) });
  }
  patched.features = summarizeWorkbookFeatures(patched);
  return { workbook: patched, results };
}

module.exports = { applyPatch, OP_HANDLERS };

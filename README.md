# xmind-mcp-server

[![test](https://github.com/keweixin/xmind-mcp-server/actions/workflows/test.yml/badge.svg)](https://github.com/keweixin/xmind-mcp-server/actions/workflows/test.yml)
[![CodeQL](https://github.com/keweixin/xmind-mcp-server/actions/workflows/codeql.yml/badge.svg)](https://github.com/keweixin/xmind-mcp-server/actions/workflows/codeql.yml)
[![npm version](https://img.shields.io/npm/v/xmind-mcp-server.svg)](https://www.npmjs.com/package/xmind-mcp-server)
[![license](https://img.shields.io/github/license/keweixin/xmind-mcp-server.svg)](LICENSE)

Local-file-first [MCP (Model Context Protocol)](https://modelcontextprotocol.io/) server for creating, reading, editing, importing, and exporting XMind `.xmind` files.

This project focuses on local XMind files. Xmind's official MCP integration is useful for cloud files and OAuth-backed workflows; this server is designed for agents that need deterministic file output, local round-trips, batch edits, and offline-friendly automation.

## Features

- Create modern XMind 2020+ `.xmind` files from simple trees or normalized workbook JSON.
- Open existing `.xmind` files and return sheets, stable topic IDs, relationships, attachments, and feature metadata.
- Save normalized workbooks back to `.xmind` with atomic writes and manifest-aware attachment packaging.
- Apply dry-run or saved patch operations: add, update, delete, move, reorder topics; edit labels, notes, links, tasks, boundaries, summaries, and relationships.
- Import/export Markdown headings and OPML 2.0 outlines.
- Preserve unknown XMind extensions during read/write when the native format is not fully editable.
- Keep the legacy `generate_xmind`, `list_themes`, `get_structure_types`, `get_marker_catalog`, and `validate_tree` tools.

## Install

```bash
git clone https://github.com/keweixin/xmind-mcp-server.git
cd xmind-mcp-server
npm install
npm test
```

## Configure

Claude Code / Cursor / Windsurf:

```json
{
  "mcpServers": {
    "xmind-server": {
      "command": "node",
      "args": ["/absolute/path/to/xmind-mcp-server/index.js"]
    }
  }
}
```

VS Code Copilot:

```json
{
  "servers": {
    "xmind-server": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/to/xmind-mcp-server/index.js"]
    }
  }
}
```

Use with npx:

```json
{
  "mcpServers": {
    "xmind-server": {
      "command": "npx",
      "args": ["-y", "xmind-mcp-server"]
    }
  }
}
```

## Core Tools

| Tool | Purpose |
| --- | --- |
| `generate_xmind` | Backward-compatible alias for `xmind_create`. |
| `xmind_create` | Create a `.xmind` file from `tree` or normalized `workbook`. |
| `xmind_open` | Read a local `.xmind` file into normalized workbook JSON. |
| `xmind_save_as` | Save normalized workbook JSON to a `.xmind` file. |
| `xmind_inspect` | Inspect zip entries, manifest, sheets, attachments, warnings, and support metadata. |
| `xmind_apply_patch` | Apply batch patch operations with optional `dryRun`. |
| `xmind_export_json` | Export workbook JSON for debugging or downstream processing. |
| `xmind_to_markdown` / `xmind_import_markdown` | Convert between Markdown headings and XMind. |
| `xmind_to_opml` / `xmind_import_opml` | Convert between OPML 2.0 and XMind. |

## Atomic Edit Tools

These tools read `inputPath`, write a `-patched.xmind` copy by default, and only overwrite when `overwrite: true` is passed.

- `xmind_add_topic`
- `xmind_update_topic`
- `xmind_delete_topic`
- `xmind_move_topic`
- `xmind_reorder_topic`
- `xmind_set_markers`
- `xmind_set_labels`
- `xmind_set_notes`
- `xmind_set_link`
- `xmind_set_task`
- `xmind_add_boundary`
- `xmind_add_summary`
- `xmind_attach_file`
- `xmind_add_relationship`
- `xmind_update_relationship`
- `xmind_delete_relationship`

## Workflow Tools

- `xmind_create_project_plan`
- `xmind_create_meeting_map`
- `xmind_create_research_map`
- `xmind_refine_map`

These are convenience wrappers around the same workbook and patch engine.

## Example

```json
{
  "tree": {
    "title": "Project Plan",
    "structure": "timeline",
    "theme": "ocean",
    "children": [
      {
        "id": "design",
        "title": "Design",
        "markers": ["priority-1"],
        "task": { "progress": 50, "assignee": "Ada", "dueDate": "2026-06-15" },
        "notes": "Wireframes and review",
        "children": [{ "id": "review", "title": "Review" }]
      },
      {
        "id": "build",
        "title": "Build",
        "markers": ["task-start"]
      }
    ],
    "relationships": [
      { "from": "design", "to": "build", "title": "hands off to" }
    ],
    "legend": [
      { "markerId": "priority-1", "description": "High priority" }
    ]
  },
  "outputPath": "C:/Users/you/Desktop/project-plan.xmind"
}
```

## XMind Feature Support

| Feature | Support |
| --- | --- |
| Multi-sheet workbooks | Supported |
| Central topics, child topics, folded state, width | Supported |
| Labels, plain/HTML notes, web/topic links | Supported |
| Markers, legends, themes, structure classes | Supported |
| Relationships, boundaries, callouts/detached topics | Supported |
| Summary metadata | Supported via extension model |
| Images and ordinary attachments | Supported and written to `manifest.json` |
| Task metadata for project/Gantt-style data | Supported via extension model |
| Sticker, equation, audio note, unknown custom extensions | Preserved when read from existing files; basic extension authoring is available |
| Native PDF/PNG/SVG/Word/PPT/Excel rendering | Not implemented locally; use XMind desktop export or future GUI automation |
| Xmind cloud/OAuth/recent online files | Out of scope for this local-file-first server |

## Structures and Catalogs

Use `get_structure_types` and `get_marker_catalog` for current machine-readable catalogs. Supported structure IDs include:

`map`, `map.unbalanced`, `logic.right`, `logic.left`, `org-chart`, `org-chart.up`, `fishbone.left`, `fishbone.right`, `tree.right`, `tree.left`, `spreadsheet`, `matrix`, `timeline`, `timeline.vertical`, `tree-table`, `clockwise`, `anticlockwise`, `brace`, and `tile`.

## Safety

- Output paths must end in `.xmind`.
- Existing files are not overwritten unless `overwrite: true`.
- Attachment archive paths must stay inside the `.xmind` zip.
- Attachments are capped at 25 MB each.
- Patch operations reject duplicate topic IDs, deleting non-leaf topics without `deleteSubtree`, moving a topic into its own descendant, and broken relationship targets.

## Development

```bash
npm install
npm test
```

The test suite covers:

- Legacy color/theme/tree validation behavior.
- Attachment packaging and manifest entries.
- `.xmind` read/inspect round-trips.
- Patch operations and conflict errors.
- Markdown and OPML import/export.
- Path overwrite safety.

## Architecture

```text
xmind-mcp-server/
├── index.js                  # stdio MCP entrypoint
├── lib/
│   ├── mcp-tools.js          # MCP tool registration and handlers
│   ├── workbook-model.js     # normalized Workbook -> Sheet -> Topic model
│   ├── xmind-reader.js       # zip/content/manifest reader
│   ├── packager.js           # zip writer and attachment manifest support
│   ├── patch-engine.js       # batch and atomic edit operations
│   ├── markdown-converter.js # Markdown import/export
│   ├── opml-converter.js     # OPML import/export
│   ├── catalogs.js           # structure and marker catalogs
│   └── ...
└── test/
    ├── test.js
    └── workbench.test.js
```

## Requirements

- Node.js >= 18

## License

MIT

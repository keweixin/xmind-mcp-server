# Security Policy

## Supported Versions

Security fixes target the latest released version of `xmind-mcp-server`.

## Reporting a Vulnerability

Please report security issues privately through GitHub Security Advisories:

https://github.com/keweixin/xmind-mcp-server/security/advisories/new

Do not open public issues for vulnerabilities involving path traversal, archive handling, malicious `.xmind` files, or dependency compromise.

## Security Scope

The most sensitive areas are:

- Local file path validation.
- `.xmind` zip reading and writing.
- Attachment archive paths and manifest entries.
- MCP tool inputs that write files.
- HTML notes and preserved XMind extensions.

Expected safeguards:

- Output paths must end in `.xmind`.
- Existing files are not overwritten unless explicitly requested.
- Attachment archive paths must stay inside the `.xmind` archive.
- Large attachments are rejected.
- Invalid archives and broken patch operations return structured errors.

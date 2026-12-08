# Changelog

## 0.11.1 — 2026-12-08

- Limit inline preview images to 50 distinct files and 10 MB per drop; show a notice when images are skipped. The original email remains complete.
- Parse an email's HTML alongside its plain text only when it may contain inline-image references.

## 0.11.0 — 2026-12-06

- Show the sender and receipt time on new Event Note mail cards. Show the sent time when the EML has no usable receipt timestamp.
- Save referenced inline raster images locally and show them in email previews. Reimporting an existing generated Event Note can add the missing images without replacing its text.

## 0.10.2 — 2026-11-16

- Bind the initial drag/drop listeners and targetless-drop fallback to Obsidian's active document; retain per-window listeners and the drop target's own document.
- Update official Obsidian lint to0.6.0 and add a discriminating headless active-document regression.

- Preserve import provenance and identify repeated mail after its source file is renamed.
- Use inline metadata for Event Note mail headers.
- Verify the standard plugin in isolated Obsidian1.15.1, including synthetic document drop/import/preview, repeat/empty handling, actual Settings callbacks and installed native receiver opt-in/ready/disable/exit. Real Outlook/Apple Mail provider drags are not retested; the optional receiver is unchanged. See [the exact assessment](docs/obsidian-1.15.1.md).

## 0.10.1 — 2026-11-11

- Receive Outlook legacy file promises during the active drop instead of routing mixed legacy/modern metadata exclusively through the asynchronous receiver.
- Validate completed legacy EML files and also detect modern Outlook files delivered without a completion callback.
- Provide a saved-EML recovery action when a mail app does not deliver its promised files.
- Direct Outlook dragging requires updating the separately installed macOS receiver and reconnecting it. Updating the standard plugin alone does not replace that executable.

## 0.10.0 — 2026-10-25

- Optional Attachment Link Rules cooperation for document syntax; retain date + kebab-case names and original bytes.
- Preserve native Wiki/Markdown link preferences in cooperative mode.
- Suppress duplicate observer rewrites for managed drops; retain safe native fallback if the rules provider is unavailable.

## 0.9.2 — 2026-10-25

- Build the standard plugin entirely with Node.js; generate the same bundled license notices without Python. This fixes the clean Community release-builder environment.

## 0.9.1 candidate

- Require Obsidian 1.5.7 for the attachment-path API.
- Make native dragging an explicit option with a separately installed receiver; standard file imports start without it.
- Add strict official lint, typed settings migration, safer binary copying and delayed layout initialization.
- Add security/contribution/install/review documentation and separate standard/receiver packages.
- Keep Community preview pending until an authenticated server scan is recorded.

## 0.9.0

- Rename the display name to Mail Drop; retain the existing plugin ID for upgrades.
- Use English settings, notifications, errors, metadata labels, and new email entries.
- Add an optional “Added by” name instead of a fixed author.
- Preserve existing Dutch entries and recognize their generated fallback blocks on retry.
- Include a universal macOS receiver, manual installation ZIP, and SHA-256 checksums.
- Publish source and licensing information without private notes or runtime settings.

## 0.8.2

- Complete Apple Mail drops even when its legacy file-promise callback does not arrive.
- Accept only the expected number of stable, closed, complete EML files within the receiver's temporary folder.
- Close receiving notifications when a drop completes.

## Earlier development

Original EML preservation, collapsed previews, paperclip headings, attachment extraction, duplicate protection, and configurable links and filenames.

# Validation 0.11.0 — 6 December 2026

Release `0.11.0` contains #19 (inline mail images saved locally and shown in previews; reimport adds missing images without replacing text) and #21 (sender and receipt time on new Event Note mail cards). The native receiver source is unchanged since 0.10.2.

Local locked install, official lint, unit tests, TypeScript (`tsc --noEmit`), production build, universal receiver build, native self-tests and release review-checks passed (`npm run verify`). Production dependency audit: 0 vulnerabilities.

Actual Obsidian 1.15.1 on macOS Apple Silicon, in an isolated user-data profile, its own CLI socket and a synthetic vault: the release bundle imported a fictional `multipart/related` EML whose HTML references a PNG via `cid:`. The plugin saved the PNG beside the note, embedded it in the collapsed mail preview and kept the human text. After expanding the callout in reading view the image element loaded at its exact 120×60 size. The ordinary Obsidian app, its CLI socket and data were not touched; no OS mouse/keyboard input was used.

![Inline image rendered in the mail preview, Obsidian 1.15.1](qa/0.11.0/inline-image-preview.png)

Not covered: real Outlook/Apple Mail provider drags, mails from real senders, Intel (compile-only), and earlier Obsidian versions. Updating an existing Work installation with a composed backend remains a separate step.

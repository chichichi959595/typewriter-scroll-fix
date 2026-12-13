# Typewriter Scroll Fix

**English** | [繁體中文](README.zh-TW.md)

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

![Smooth outline jump](media/outline-jump.gif)

An Obsidian plugin that keeps your active line at a fixed height in the editor, like a typewriter. You choose how far from the top the line sits with one slider.

Forked from [dmo-code/MyTypewriterLine](https://github.com/dmo-code/MyTypewriterLine) (MIT).

## What's fixed compared to the original

- Dragging to select text, or cells in table plugins such as gogoga Table, no longer makes the editor jump or slide to the bottom. The scroll padding is suspended while the pointer is down.
- Smooth scrolling is now optional, and no longer uses the browser's `scroll-behavior: smooth` for everything. The original did, which made drag selection overshoot and sometimes made outline jumps stop short. Typing uses CSS smooth scrolling; outline and link jumps are animated by the plugin itself, landing exactly where Obsidian puts them.

## Features

- One slider sets the top scroll position (in vh); the bottom is always 100 minus top
- Keeps the active line at your preferred position while you type
- Two separate smooth scrolling switches (both on by default): the line glides into place while you type, and jumps from the outline or links slide to their target instead of snapping
- Settings page available in English and Traditional Chinese (follows Obsidian's language by default, or choose manually)

## Installation

### Option 1: BRAT (recommended while awaiting community review)

1. Install **BRAT** from Community plugins.
2. Open the command palette and run **BRAT: Add a beta plugin for testing**.
3. Paste `chichichi959595/typewriter-scroll-fix` and click **Add Plugin**.
4. Go to Settings → Community plugins, refresh the list, and enable **Typewriter Scroll Fix**.

BRAT keeps the plugin updated. Requires Obsidian 1.13.1 or later.

### Option 2: Manual

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/chichichi959595/typewriter-scroll-fix/releases/latest).
2. Put them in `.obsidian/plugins/typewriter-scroll-fix/` inside your vault.
3. Enable the plugin in Settings → Community plugins.

### Option 3: Community plugins (after approval)

Settings → Community plugins → Browse → search `Typewriter Scroll Fix`. Not available until the plugin passes Obsidian's review.

## Development

```sh
pnpm install
pnpm build   # outputs main.js, manifest.json, styles.css to dist/
```

Copy or symlink the three files in `dist/` into `.obsidian/plugins/typewriter-scroll-fix/`.

## License

MIT. Original work © 2025 dmo-code; changes © 2026 chichichi959595.

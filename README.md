# Typewriter Scroll Fix

**English** | [繁體中文](README.zh-TW.md)

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

An Obsidian plugin that keeps your active line at a fixed height in the editor, like a typewriter. You choose how far from the top the line sits with one slider.

Forked from [dmo-code/MyTypewriterLine](https://github.com/dmo-code/MyTypewriterLine) (MIT).

## What's fixed compared to the original

- Dragging to select text, or cells in table plugins such as gogoga Table, no longer makes the editor jump or slide to the bottom. The scroll padding is suspended while the pointer is down.
- Smooth scrolling is now optional, and is switched off while you drag to select. The original always had it on, which made programmatic scrolling overshoot during drag.

## Features

- One slider sets the top scroll position (in vh); the bottom is always 100 minus top
- Keeps the active line at your preferred position while you type
- Optional smooth scrolling: the line glides into place instead of jumping (on by default, can be turned off in settings)
- Settings page available in English and Traditional Chinese (follows Obsidian's language by default, or choose manually)

## Installation

### From Obsidian Community Plugins

Settings → Community plugins → Browse → search `Typewriter Scroll Fix` → Install → Enable.

### Manual

1. Download `main.js`, `manifest.json` and `styles.css` from the latest Release.
2. Put them in `.obsidian/plugins/typewriter-scroll-fix/` inside your vault.
3. Enable the plugin in Settings → Community plugins.

## Development

```sh
pnpm install
pnpm build   # outputs main.js, manifest.json, styles.css to dist/
```

Copy or symlink the three files in `dist/` into `.obsidian/plugins/typewriter-scroll-fix/`.

## License

MIT. Original work © 2025 dmo-code; changes © 2026 chichichi959595.

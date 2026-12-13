# Typewriter Scroll Fix

[English](README.md) | **繁體中文**

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

![大綱平滑跳轉](media/outline-jump.gif)

Obsidian 的打字機捲動 plugin：讓目前編輯的那一行固定在編輯區的某個高度，像打字機一樣。用一個滑桿就能設定這一行離頂端多遠。

Fork 自 [dmo-code/MyTypewriterLine](https://github.com/dmo-code/MyTypewriterLine)（MIT）。

## 和原版相比修了什麼

- 拖曳反白文字，或在 gogoga Table 這類表格 plugin 裡拖曳選取儲存格時，編輯區不會再突然跳走或一路滑到底。按住滑鼠的期間會暫時停用 scroll padding。
- 平滑捲動改成可選，也不再對所有捲動使用瀏覽器的 `scroll-behavior: smooth`。原版這樣做，導致拖曳選取捲過頭，也讓大綱跳轉有時停在半路。現在打字用 CSS 平滑捲動，大綱和連結跳轉則由 plugin 自己做動畫，落點和 Obsidian 算出來的完全一致。

## 功能

- 一個滑桿設定頂端捲動位置（單位 vh），底部固定為 100 減去頂端
- 打字時讓目前這一行停在你設定的位置
- 兩個可分開開關的平滑捲動（預設開啟）：打字時這一行會平順地滑到定位；從大綱或連結跳轉時，也會滑到目標位置，而不是瞬間跳過去
- 設定頁支援英文與繁體中文（預設跟隨 Obsidian 的語言，也可以手動選擇）

## 安裝

### 方式一：BRAT（審核期間建議）

1. 在社群 plugin 安裝 **BRAT**。
2. 開啟指令面板，執行 **BRAT: Add a beta plugin for testing**。
3. 貼上 `chichichi959595/typewriter-scroll-fix`，按 **Add Plugin**。
4. 到設定 → 社群 plugin，重新整理清單，啟用 **Typewriter Scroll Fix**。

BRAT 會自動幫你更新。需要 Obsidian 1.13.1 以上。

### 方式二：手動安裝

1. 到[最新 Release](https://github.com/chichichi959595/typewriter-scroll-fix/releases/latest) 下載 `main.js`、`manifest.json`、`styles.css`。
2. 放進 vault 的 `.obsidian/plugins/typewriter-scroll-fix/` 資料夾。
3. 到設定 → 社群 plugin 啟用。

### 方式三：社群 plugin（審核通過後）

設定 → 社群 plugin → 瀏覽 → 搜尋 `Typewriter Scroll Fix`。通過 Obsidian 審核之前搜不到。

## 開發

```sh
pnpm install
pnpm build   # 輸出 main.js、manifest.json、styles.css 到 dist/
```

把 `dist/` 裡的三個檔案複製或做 symlink 到 `.obsidian/plugins/typewriter-scroll-fix/`。

## 授權

MIT。原始作品 © 2025 dmo-code；修改部分 © 2026 chichichi959595。

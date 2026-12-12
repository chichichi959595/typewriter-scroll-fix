import { getLanguage } from "obsidian";

export type LanguageSetting = "auto" | "en" | "zh-TW";
type Locale = "en" | "zh-TW";

const en = {
	topName: "Top scroll position (vh)",
	topDesc: "How far the active line sits from the top when scrolling. The bottom position is always 100 minus this value.",
	smoothName: "Smooth scrolling",
	smoothDesc: "Glide the active line to its position while you type, instead of jumping. Other jumps, like the outline, stay instant.",
	languageAuto: "Auto (follow Obsidian)",
	starName: "Star on GitHub",
	starDesc: "If this plugin helps you, a star on GitHub is appreciated. Opens the repository page in your browser.",
	issueName: "Report an issue on GitHub",
	issueDesc: "Found a bug or have an idea? Opens a new issue in your browser.",
};

const zhTW: typeof en = {
	topName: "上方捲動位置（vh）",
	topDesc: "捲動時，目前編輯的那一行離編輯區上方有多遠。下方位置固定為 100 減去這個值。",
	smoothName: "平滑捲動",
	smoothDesc: "打字時讓目前這一行平順地滑到定位，而不是瞬間跳過去。大綱跳轉等其他捲動維持瞬間，才不會跳錯位置。",
	languageAuto: "自動（跟隨 Obsidian）",
	starName: "到 GitHub 按星星",
	starDesc: "如果這個 plugin 對你有幫助，歡迎到 GitHub 按個星星。會在瀏覽器開啟 repo 頁面。",
	issueName: "到 GitHub 回報問題",
	issueDesc: "發現 bug 或有想法嗎？會在瀏覽器開啟新的 issue 頁面。",
};

// The language setting itself is always shown in English, so it stays findable after a wrong choice
export const LANGUAGE_NAME = "Language";
export const LANGUAGE_DESC = "Language of this settings page.";

const messages: Record<Locale, typeof en> = { en, "zh-TW": zhTW };

export function resolveLocale(setting: LanguageSetting): Locale {
	if (setting !== "auto") return setting;
	const lang = getLanguage();
	// Only Traditional Chinese is translated; Simplified Chinese ("zh") falls back to English
	return lang === "zh-TW" || lang === "zh-Hant" ? "zh-TW" : "en";
}

export function strings(setting: LanguageSetting): typeof en {
	return messages[resolveLocale(setting)];
}

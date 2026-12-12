import { getLanguage } from "obsidian";

export type LanguageSetting = "auto" | "en" | "zh-TW";
type Locale = "en" | "zh-TW";

const en = {
	topName: "Top scroll position (vh)",
	topDesc: "How far the active line sits from the top when scrolling. The bottom position is always 100 minus this value.",
	resetName: "Reset to default",
	resetDesc: (vh: number) => `Set the top scroll position back to ${vh} vh.`,
	languageName: "Language",
	languageDesc: "Language of this settings page.",
	languageAuto: "Auto (follow Obsidian)",
	starName: "Star on GitHub",
	starDesc: "If this plugin helps you, a star on GitHub is appreciated. Opens the repository page in your browser.",
};

const zhTW: typeof en = {
	topName: "上方捲動位置（vh）",
	topDesc: "捲動時，目前編輯的那一行離編輯區上方有多遠。下方位置固定為 100 減去這個值。",
	resetName: "重設為預設值",
	resetDesc: (vh: number) => `把上方捲動位置改回 ${vh} vh。`,
	languageName: "語言",
	languageDesc: "這個設定頁顯示的語言。",
	languageAuto: "自動（跟隨 Obsidian）",
	starName: "到 GitHub 按星星",
	starDesc: "如果這個 plugin 對你有幫助，歡迎到 GitHub 按個星星。會在瀏覽器開啟 repo 頁面。",
};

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

import { App, Plugin, PluginSettingTab, SettingDefinitionItem } from "obsidian";
import { LanguageSetting, strings } from "./i18n";

const REPO_URL = "https://github.com/chichichi959595/typewriter-scroll-fix";
const LANGUAGES: LanguageSetting[] = ["auto", "en", "zh-TW"];

interface TypewriterScrollFixSettings {
	/** Distance of the active line from the top, in vh. Bottom is always 100 minus this. */
	scrollPaddingTop: number;
	language: LanguageSetting;
}

const DEFAULT_SETTINGS: TypewriterScrollFixSettings = {
	scrollPaddingTop: 40,
	language: "auto",
};

class TypewriterScrollFixSettingTab extends PluginSettingTab {
	plugin: TypewriterScrollFixPlugin;

	constructor(app: App, plugin: TypewriterScrollFixPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const t = strings(this.plugin.settings.language);
		return [
			{
				name: t.topName,
				desc: t.topDesc,
				control: {
					type: "slider",
					key: "scrollPaddingTop",
					min: 0,
					max: 100,
					step: 1,
					defaultValue: DEFAULT_SETTINGS.scrollPaddingTop,
					displayFormat: (value: number) => `${value} vh`,
				},
			},
			{
				name: t.resetName,
				desc: t.resetDesc(DEFAULT_SETTINGS.scrollPaddingTop),
				action: () => {
					this.plugin.settings.scrollPaddingTop = DEFAULT_SETTINGS.scrollPaddingTop;
					this.update();
					void this.plugin.saveSettings();
				},
			},
			{
				name: t.languageName,
				desc: t.languageDesc,
				control: {
					type: "dropdown",
					key: "language",
					defaultValue: DEFAULT_SETTINGS.language,
					options: { auto: t.languageAuto, en: "English", "zh-TW": "繁體中文" },
				},
			},
			{
				name: t.starName,
				desc: t.starDesc,
				action: () => {
					window.open(REPO_URL);
				},
			},
		];
	}

	getControlValue(key: string): unknown {
		if (key === "scrollPaddingTop") return this.plugin.settings.scrollPaddingTop;
		if (key === "language") return this.plugin.settings.language;
		return undefined;
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		if (key === "scrollPaddingTop" && typeof value === "number") {
			this.plugin.settings.scrollPaddingTop = clampVh(value);
		} else if (key === "language" && isLanguage(value)) {
			this.plugin.settings.language = value;
			this.update();
		} else {
			return;
		}
		await this.plugin.saveSettings();
	}
}

function isLanguage(value: unknown): value is LanguageSetting {
	return LANGUAGES.includes(value as LanguageSetting);
}

function clampVh(value: number): number {
	return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : DEFAULT_SETTINGS.scrollPaddingTop;
}

export default class TypewriterScrollFixPlugin extends Plugin {
	settings: TypewriterScrollFixSettings = { ...DEFAULT_SETTINGS };

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new TypewriterScrollFixSettingTab(this.app, this));

		// Enable class and apply CSS variables
		document.body.classList.add("mtl-enabled");
		this.applyCss();

		// Suspend scroll-padding while dragging, so native scrollIntoView does not jump
		this.registerDomEvent(document, "pointerdown", () => document.body.classList.add("mtl-pointer-down"), true);
		const up = () => document.body.classList.remove("mtl-pointer-down");
		this.registerDomEvent(document, "pointerup", up, true);
		this.registerDomEvent(document, "pointercancel", up, true);
		this.registerDomEvent(window, "blur", up);
	}

	onunload() {
		// Remove class and custom properties
		document.body.classList.remove("mtl-enabled", "mtl-pointer-down");
		document.body.style.removeProperty("--mtl-scroll-padding-top");
		document.body.style.removeProperty("--mtl-scroll-padding-bottom");
	}

	async loadSettings() {
		// Older versions stored the values as strings, so accept both
		const data = (await this.loadData()) as { scrollPaddingTop?: number | string; language?: unknown } | null;
		const top = Number(data?.scrollPaddingTop ?? DEFAULT_SETTINGS.scrollPaddingTop);
		this.settings = {
			scrollPaddingTop: clampVh(top),
			language: isLanguage(data?.language) ? data.language : DEFAULT_SETTINGS.language,
		};
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.applyCss();
	}

	applyCss() {
		// Update CSS custom properties instead of injecting styles
		const top = this.settings.scrollPaddingTop;
		document.body.style.setProperty("--mtl-scroll-padding-top", `${top}vh`);
		document.body.style.setProperty("--mtl-scroll-padding-bottom", `${100 - top}vh`);
	}
}

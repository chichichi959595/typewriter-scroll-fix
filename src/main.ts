import { App, Plugin, PluginSettingTab, SettingDefinitionItem } from "obsidian";
import { LANGUAGE_DESC, LANGUAGE_NAME, LanguageSetting, strings } from "./i18n";

const REPO_URL = "https://github.com/chichichi959595/typewriter-scroll-fix";
const LANGUAGES: LanguageSetting[] = ["auto", "en", "zh-TW"];

interface TypewriterScrollFixSettings {
	/** Distance of the active line from the top, in vh. Bottom is always 100 minus this. */
	scrollPaddingTop: number;
	language: LanguageSetting;
}

const DEFAULT_SETTINGS: TypewriterScrollFixSettings = {
	scrollPaddingTop: 40,
	language: "en",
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
				type: "group",
				items: [
					{
						name: LANGUAGE_NAME,
						desc: LANGUAGE_DESC,
						control: {
							type: "dropdown",
							key: "language",
							defaultValue: DEFAULT_SETTINGS.language,
							options: { auto: t.languageAuto, en: "English", "zh-TW": "繁體中文" },
						},
					},
				],
			},
			{
				type: "group",
				items: [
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
						name: t.starName,
						desc: t.starDesc,
						action: () => {
							window.open(REPO_URL);
						},
					},
				],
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
	/** Every window we are active in: the main window plus any popout windows. */
	private windows = new Set<Window>();

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new TypewriterScrollFixSettingTab(this.app, this));

		this.attachWindow(this.app.workspace.containerEl.win);
		this.app.workspace.onLayoutReady(() => {
			this.app.workspace.iterateAllLeaves((leaf) => this.attachWindow(leaf.view.containerEl.win));
		});
		this.registerEvent(this.app.workspace.on("window-open", (_workspaceWindow, win) => this.attachWindow(win)));
		this.registerEvent(this.app.workspace.on("window-close", (_workspaceWindow, win) => this.windows.delete(win)));
	}

	onunload() {
		for (const win of this.windows) this.detachWindow(win);
		this.windows.clear();
	}

	private attachWindow(win: Window) {
		if (this.windows.has(win)) return;
		this.windows.add(win);

		const doc = win.document;
		// Enable class and apply CSS variables
		doc.body.classList.add("mtl-enabled");
		this.applyCssTo(doc);

		// Suspend scroll-padding while dragging, so native scrollIntoView does not jump
		const up = () => doc.body.classList.remove("mtl-pointer-down");
		this.registerDomEvent(doc, "pointerdown", () => doc.body.classList.add("mtl-pointer-down"), true);
		this.registerDomEvent(doc, "pointerup", up, true);
		this.registerDomEvent(doc, "pointercancel", up, true);
		this.registerDomEvent(win, "blur", up);
	}

	private detachWindow(win: Window) {
		const body = win.document.body;
		body.classList.remove("mtl-enabled", "mtl-pointer-down");
		body.style.removeProperty("--mtl-scroll-padding-top");
		body.style.removeProperty("--mtl-scroll-padding-bottom");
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
		for (const win of this.windows) this.applyCssTo(win.document);
	}

	private applyCssTo(doc: Document) {
		// Update CSS custom properties instead of injecting styles
		const top = this.settings.scrollPaddingTop;
		doc.body.style.setProperty("--mtl-scroll-padding-top", `${top}vh`);
		doc.body.style.setProperty("--mtl-scroll-padding-bottom", `${100 - top}vh`);
	}
}

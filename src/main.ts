import { App, Plugin, PluginSettingTab, SettingDefinitionItem } from "obsidian";
import { SmoothJump } from "./smooth-jump";
import { ReadingJump } from "./reading-jump";
import { LANGUAGE_DESC, LANGUAGE_NAME, LanguageSetting, strings } from "./i18n";

const REPO_URL = "https://github.com/chichichi959595/typewriter-scroll-fix";
/** How long after the last keystroke smooth scrolling stays enabled. */
const TYPING_WINDOW_MS = 700;
const LANGUAGES: LanguageSetting[] = ["auto", "en", "zh-TW"];

interface TypewriterScrollFixSettings {
	/** Distance of the active line from the top, in vh. Bottom is always 100 minus this. */
	scrollPaddingTop: number;
	smoothTyping: boolean;
	smoothJump: boolean;
	language: LanguageSetting;
}

const DEFAULT_SETTINGS: TypewriterScrollFixSettings = {
	scrollPaddingTop: 40,
	smoothTyping: true,
	smoothJump: true,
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
						name: t.smoothTypingName,
						desc: t.smoothTypingDesc,
						control: {
							type: "toggle",
							key: "smoothTyping",
							defaultValue: DEFAULT_SETTINGS.smoothTyping,
						},
					},
					{
						name: t.smoothJumpName,
						desc: t.smoothJumpDesc,
						control: {
							type: "toggle",
							key: "smoothJump",
							defaultValue: DEFAULT_SETTINGS.smoothJump,
						},
					},
				],
			},
			{
				type: "group",
				items: [
					{
						name: t.starName,
						desc: t.starDesc,
						action: () => {
							window.open(REPO_URL);
						},
					},
					{
						name: t.issueName,
						desc: t.issueDesc,
						action: () => {
							window.open(`${REPO_URL}/issues/new`);
						},
					},
				],
			},
		];
	}

	getControlValue(key: string): unknown {
		if (key === "scrollPaddingTop") return this.plugin.settings.scrollPaddingTop;
		if (key === "smoothTyping") return this.plugin.settings.smoothTyping;
		if (key === "smoothJump") return this.plugin.settings.smoothJump;
		if (key === "language") return this.plugin.settings.language;
		return undefined;
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		if (key === "scrollPaddingTop" && typeof value === "number") {
			this.plugin.settings.scrollPaddingTop = clampVh(value);
		} else if (key === "smoothTyping" && typeof value === "boolean") {
			this.plugin.settings.smoothTyping = value;
		} else if (key === "smoothJump" && typeof value === "boolean") {
			this.plugin.settings.smoothJump = value;
		} else if (key === "language" && isLanguage(value)) {
			this.plugin.settings.language = value;
			this.update();
		} else {
			return;
		}
		await this.plugin.saveSettings();
	}
}

function flag(value: unknown, fallback: boolean): boolean {
	return typeof value === "boolean" ? value : fallback;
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
	/** Ignore scroll jumps until this time (ms), for example right after a note is opened. */
	private suppressJumpsUntil = 0;
	private jumpHost = {
		isEnabled: () => this.settings.smoothJump,
		isBusy: (doc: Document) =>
			Date.now() < this.suppressJumpsUntil ||
			doc.body.classList.contains("mtl-typing") ||
			doc.body.classList.contains("mtl-pointer-down"),
	};
	private jump = new SmoothJump(this.jumpHost);
	/** Same idea for Reading view, which has no CodeMirror, see reading-jump.ts */
	private reading = new ReadingJump(this.jumpHost);

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new TypewriterScrollFixSettingTab(this.app, this));

		// Animate jumps from the outline, links and search ourselves, see smooth-jump.ts
		this.registerEditorExtension(this.jump.extension());

		this.attachWindow(this.app.workspace.containerEl.win);
		this.app.workspace.onLayoutReady(() => {
			this.app.workspace.iterateAllLeaves((leaf) => this.attachWindow(leaf.view.containerEl.win));
		});
		// Opening a note restores its scroll position; that is not a jump to animate
		this.registerEvent(this.app.workspace.on("file-open", () => (this.suppressJumpsUntil = Date.now() + 600)));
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

		const noteUser = () => {
			this.jump.noteUserScroll();
			this.reading.noteUserScroll();
		};
		this.registerDomEvent(doc, "wheel", noteUser, { capture: true, passive: true });
		this.registerDomEvent(doc, "touchmove", noteUser, { capture: true, passive: true });
		// Keyboard scrolling in Reading view (PageDown, Space, arrows) is not a jump either
		this.registerDomEvent(
			doc,
			"keydown",
			(e) => {
				if (["PageUp", "PageDown", "Home", "End", " ", "ArrowUp", "ArrowDown"].includes(e.key)) noteUser();
			},
			true,
		);
		// Reading view: the outline sets scrollTop directly, so animate it from the scroll event
		this.registerDomEvent(doc, "scroll", (e) => this.reading.handleScroll(e), { capture: true, passive: true });

		// Smooth scrolling while typing is done by CSS, and only then. Programmatic jumps (outline, links, search)
		// must stay instant: CodeMirror corrects its scroll target after measuring, and a running
		// smooth scroll makes that correction read a mid-animation position and land in the wrong place.
		let typingTimer = 0;
		const typing = () => {
			doc.body.classList.add("mtl-typing");
			win.clearTimeout(typingTimer);
			typingTimer = win.setTimeout(() => doc.body.classList.remove("mtl-typing"), TYPING_WINDOW_MS);
		};
		this.registerDomEvent(doc, "keydown", typing, true);
		this.registerDomEvent(doc, "beforeinput", typing, true);
	}

	private detachWindow(win: Window) {
		const body = win.document.body;
		body.classList.remove("mtl-enabled", "mtl-pointer-down", "mtl-smooth", "mtl-typing");
		body.style.removeProperty("--mtl-scroll-padding-top");
		body.style.removeProperty("--mtl-scroll-padding-bottom");
	}

	async loadSettings() {
		// Older versions stored the values as strings, so accept both
		const data = (await this.loadData()) as { scrollPaddingTop?: number | string; smoothScroll?: unknown; smoothTyping?: unknown; smoothJump?: unknown; language?: unknown } | null;
		const top = Number(data?.scrollPaddingTop ?? DEFAULT_SETTINGS.scrollPaddingTop);
		this.settings = {
			scrollPaddingTop: clampVh(top),
			// "smoothScroll" was a single switch in 1.4.x and 1.5.0; it now controls both
			smoothTyping: flag(data?.smoothTyping, flag(data?.smoothScroll, DEFAULT_SETTINGS.smoothTyping)),
			smoothJump: flag(data?.smoothJump, flag(data?.smoothScroll, DEFAULT_SETTINGS.smoothJump)),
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
		doc.body.classList.toggle("mtl-smooth", this.settings.smoothTyping);
	}
}

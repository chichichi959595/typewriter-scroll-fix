import { App, Plugin, PluginSettingTab, SettingDefinitionItem } from "obsidian";

interface TypewriterScrollFixSettings {
	/** Distance of the active line from the top, in vh. Bottom is always 100 minus this. */
	scrollPaddingTop: number;
}

const DEFAULT_SETTINGS: TypewriterScrollFixSettings = {
	scrollPaddingTop: 40,
};

class TypewriterScrollFixSettingTab extends PluginSettingTab {
	plugin: TypewriterScrollFixPlugin;

	constructor(app: App, plugin: TypewriterScrollFixPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				name: "Top scroll position (vh)",
				desc: "How far the active line sits from the top when scrolling. The bottom position is always 100 minus this value.",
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
				name: "Reset to default",
				desc: `Set the top scroll position back to ${DEFAULT_SETTINGS.scrollPaddingTop} vh.`,
				action: async () => {
					this.plugin.settings = { ...DEFAULT_SETTINGS };
					await this.plugin.saveSettings();
					this.update();
				},
			},
		];
	}

	getControlValue(key: string): unknown {
		return key === "scrollPaddingTop" ? this.plugin.settings.scrollPaddingTop : undefined;
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		if (key !== "scrollPaddingTop" || typeof value !== "number") return;
		this.plugin.settings.scrollPaddingTop = clampVh(value);
		await this.plugin.saveSettings();
	}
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
		const data = (await this.loadData()) as { scrollPaddingTop?: number | string } | null;
		const top = Number(data?.scrollPaddingTop ?? DEFAULT_SETTINGS.scrollPaddingTop);
		this.settings = { scrollPaddingTop: clampVh(top) };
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

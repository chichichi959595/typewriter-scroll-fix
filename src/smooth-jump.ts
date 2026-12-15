import { EditorView } from "@codemirror/view";
import type { SelectionRange } from "@codemirror/state";

/**
 * Animates jumps from the outline, links and search results.
 *
 * CodeMirror scrolls to an estimated position, measures, then corrects itself. Any attempt to animate
 * the scroller while that happens ends in a fight, so we take the jump over before CodeMirror does:
 * a `scrollHandler` receives the scroll request, we glide there ourselves, and only at the end hand the
 * (by then tiny) last step back to CodeMirror so it lands exactly. A new jump while one is running just
 * replaces it, because nothing else is moving the scroller.
 */

/** Smallest jump worth animating, in px. */
export const MIN_JUMP = 120;
/** Input this recent means the user is scrolling by hand, so leave it alone. */
export const USER_INPUT_MS = 150;
/** If the scroller is this far from where we put it, something else took over: stop. */
const TAKEOVER_PX = 60;
/** Extra frames allowed after the glide for the estimate to converge on the exact target. */
const SETTLE_FRAMES = 20;

export interface SmoothJumpHost {
	isEnabled(): boolean;
	/** True while another mechanism owns scrolling (typing, drag-selecting) or a note is being opened. */
	isBusy(doc: Document): boolean;
}

interface Anim {
	raf: number;
}

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export class SmoothJump {
	private anims = new WeakMap<EditorView, Anim>();
	/** Views whose next scroll request is our own final step and must go through untouched. */
	private pass = new WeakSet<EditorView>();
	private lastWheel = 0;

	constructor(private host: SmoothJumpHost) {}

	/** Call for each `wheel` / `touchmove` event so manual scrolling is never animated. */
	noteUserScroll() {
		this.lastWheel = performance.now();
	}

	/** The CodeMirror extension to register with `registerEditorExtension`. */
	extension() {
		return EditorView.scrollHandler.of((view, range, options) => this.handle(view, range, options.y));
	}

	private handle(view: EditorView, range: SelectionRange, y: string): boolean {
		if (this.pass.has(view)) {
			this.pass.delete(view);
			return false;
		}
		// Jumps from the outline and links ask for the target to be centered; typing and clicking do not
		if (y !== "center") return false;

		const doc = view.dom.ownerDocument;
		const win = doc.defaultView;
		if (!win || !this.host.isEnabled() || this.host.isBusy(doc)) return false;
		if (performance.now() - this.lastWheel < USER_INPUT_MS) return false;
		if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;

		const from = view.scrollDOM.scrollTop;
		const running = this.anims.get(view);
		if (!running && Math.abs(this.estimateOf(view, range) - from) < MIN_JUMP) return false;

		if (running) win.cancelAnimationFrame(running.raf);
		this.animate(view, range, from, win);
		return true;
	}

	/** Estimated scrollTop that centers the range's line, from line heights (rough until the line is rendered). */
	private estimateOf(view: EditorView, range: SelectionRange): number {
		const el = view.scrollDOM;
		const pos = Math.min(range.head, view.state.doc.length);
		const block = view.lineBlockAt(pos);
		const top = block.top + view.documentPadding.top + block.height / 2 - el.clientHeight / 2;
		return this.clamp(el, top);
	}

	/** Exact scrollTop that centers the text line, as CodeMirror does. Null while the line is not rendered. */
	private exactOf(view: EditorView, range: SelectionRange): number | null {
		const el = view.scrollDOM;
		const coords = view.coordsAtPos(Math.min(range.head, view.state.doc.length));
		if (!coords) return null;
		const box = el.getBoundingClientRect();
		return this.clamp(el, el.scrollTop + (coords.top + coords.bottom) / 2 - (box.top + box.bottom) / 2);
	}

	private clamp(el: HTMLElement, top: number): number {
		return Math.max(0, Math.min(top, el.scrollHeight - el.clientHeight));
	}

	private animate(view: EditorView, range: SelectionRange, from: number, win: Window) {
		const el = view.scrollDOM;
		const startedAt = performance.now();
		const duration = Math.min(600, 250 + Math.abs(this.estimateOf(view, range) - from) / 6);
		const anim: Anim = { raf: 0 };
		this.anims.set(view, anim);
		let written = from;
		// Difference between the exact and the estimated target, folded in gradually so nothing steps
		let bias = 0;
		let settleFrames = 0;

		const tick = () => {
			if (this.anims.get(view) !== anim) return;
			if (Math.abs(el.scrollTop - written) > TAKEOVER_PX || performance.now() - this.lastWheel < USER_INPUT_MS) {
				this.anims.delete(view);
				return;
			}

			const t = Math.min(1, (performance.now() - startedAt) / duration);
			// Aim at the current estimate every frame: it improves as CodeMirror measures lines on the way
			const estimate = this.estimateOf(view, range);
			const exact = this.exactOf(view, range);
			if (exact !== null) bias += (exact - estimate - bias) * 0.3;
			const target = this.clamp(el, estimate + bias);
			el.scrollTop = from + (target - from) * easeOutCubic(t);
			written = el.scrollTop;

			// Keep going briefly after the glide so the bias can finish converging
			const converged = exact !== null && Math.abs(exact - estimate - bias) < 1;
			if (t < 1 || (!converged && ++settleFrames < SETTLE_FRAMES)) {
				anim.raf = win.requestAnimationFrame(tick);
				return;
			}
			this.anims.delete(view);
			// The last step: let CodeMirror place it exactly (now a no-op or a pixel or two)
			this.pass.add(view);
			win.setTimeout(() => this.pass.delete(view), 500);
			view.dispatch({ effects: EditorView.scrollIntoView(range, { y: "center" }) });
		};
		anim.raf = win.requestAnimationFrame(tick);
	}
}

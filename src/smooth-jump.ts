/**
 * Animates large programmatic scroll jumps (outline, links, search results).
 *
 * The browser's own `scroll-behavior: smooth` is not usable for these: CodeMirror scrolls to an
 * estimated position, measures, then corrects itself, and a running smooth scroll makes the
 * correction read a mid-animation position and stop in the wrong place.
 *
 * Instead we let the jump happen instantly (so the destination is always the one Obsidian
 * computed), catch it in the scroll event before the frame is painted, put the scroller back
 * where it was, and animate to the destination ourselves. If the destination changes while
 * animating (CodeMirror's correction), we simply adopt the new one.
 */

/** Smallest jump worth animating, in px. */
const MIN_JUMP = 120;
/** Input this recent means the user is scrolling by hand, so leave it alone. */
const USER_INPUT_MS = 150;
/**
 * While animating, a position change smaller than this is CodeMirror re-anchoring after it measured
 * newly rendered lines. Larger means a new destination (another click, or an estimate correction).
 */
const REANCHOR_MAX = 80;
/** A click this recent means a position change is a new destination, not a re-anchor. */
const CLICK_MS = 700;

interface ScrollerState {
	/** Last scroll position we saw settle. */
	last: number;
	/** Position we last wrote ourselves, to recognise our own scroll events. */
	written: number;
	anim: { from: number; to: number; start: number; duration: number; raf: number } | null;
}

export interface SmoothJumpHost {
	isEnabled(): boolean;
	/** True while another mechanism owns scrolling (typing, drag-selecting) or a note is being opened. */
	isBusy(): boolean;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export class SmoothJump {
	private states = new WeakMap<HTMLElement, ScrollerState>();
	private lastWheel = 0;
	private lastClick = 0;

	constructor(private win: Window, private host: SmoothJumpHost) {}

	/** Call for each `wheel` / `touchmove` event so manual scrolling is never animated. */
	noteUserScroll() {
		this.lastWheel = performance.now();
	}

	/** Call on `pointerup`: a jump right after a click is a new destination. */
	noteClick() {
		this.lastClick = performance.now();
	}

	/** Seed the position of scrollers that already exist when the plugin loads. */
	seed(doc: Document) {
		doc.querySelectorAll<HTMLElement>(".cm-scroller").forEach((el) => {
			this.states.set(el, { last: el.scrollTop, written: -1, anim: null });
		});
	}

	onScroll(event: Event) {
		const el = event.target;
		if (!(el instanceof HTMLElement) || !el.classList.contains("cm-scroller")) return;

		const cur = el.scrollTop;
		let st = this.states.get(el);
		if (!st) {
			// First time we see this scroller (for example a note was just opened): never animate
			st = { last: cur, written: -1, anim: null };
			this.states.set(el, st);
			return;
		}

		// While animating, external changes are detected in the frame loop (scroll events arrive late)
		if (st.anim) return;

		const delta = cur - st.last;
		if (!this.canAnimate() || Math.abs(delta) < MIN_JUMP) {
			st.last = cur;
			return;
		}

		this.start(el, st, st.last, cur);
	}

	private canAnimate(): boolean {
		return this.host.isEnabled() && !this.host.isBusy() && !this.userIsScrolling() && !this.reducedMotion();
	}

	private userIsScrolling(): boolean {
		return performance.now() - this.lastWheel < USER_INPUT_MS;
	}

	private reducedMotion(): boolean {
		return this.win.matchMedia("(prefers-reduced-motion: reduce)").matches;
	}

	private write(el: HTMLElement, st: ScrollerState, value: number) {
		el.scrollTop = value;
		st.written = el.scrollTop; // read back: the browser clamps and rounds
	}

	private start(el: HTMLElement, st: ScrollerState, from: number, to: number) {
		const distance = Math.abs(to - from);
		const duration = Math.min(600, 250 + distance / 6);
		st.anim = { from, to, start: performance.now(), duration, raf: 0 };
		// Undo the jump before the frame is painted
		this.write(el, st, from);

		const tick = () => {
			const anim = st.anim;
			if (!anim) return;

			const actual = el.scrollTop;
			const drift = actual - st.written;
			if (Math.abs(drift) >= 1) {
				if (this.userIsScrolling()) {
					this.cancel(st);
					st.last = actual;
					return;
				}
				const recentClick = performance.now() - this.lastClick < CLICK_MS;
				if (Math.abs(drift) < REANCHOR_MAX && !recentClick) {
					// CodeMirror re-anchored after measuring new lines: shift our frame, keep gliding
					anim.from += drift;
					anim.to += drift;
					st.written = actual;
				} else {
					// New destination: glide on from where we are
					const here = st.written;
					anim.from = here;
					anim.to = actual;
					anim.start = performance.now();
					anim.duration = Math.min(600, 250 + Math.abs(actual - here) / 6);
					this.write(el, st, here);
					anim.raf = this.win.requestAnimationFrame(tick);
					return;
				}
			}

			const t = Math.min(1, (performance.now() - anim.start) / anim.duration);
			const pos = anim.from + (anim.to - anim.from) * easeOutCubic(t);
			this.write(el, st, pos);
			if (t >= 1) {
				st.anim = null;
				st.last = el.scrollTop;
				return;
			}
			anim.raf = this.win.requestAnimationFrame(tick);
		};
		st.anim.raf = this.win.requestAnimationFrame(tick);
	}

	private cancel(st: ScrollerState) {
		if (st.anim) this.win.cancelAnimationFrame(st.anim.raf);
		st.anim = null;
	}
}

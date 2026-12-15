import { MIN_JUMP, USER_INPUT_MS, easeOutCubic } from "./smooth-jump";
import type { SmoothJumpHost } from "./smooth-jump";

/**
 * Animates outline and link jumps in Reading view.
 *
 * Reading view has no CodeMirror: the outline sets `scrollTop` on `.markdown-preview-view` directly (and
 * again as sections render), so the editor's `scrollHandler` never sees it. Instead we watch scroll events:
 * a big jump nobody scrolled for by hand is undone on the spot (scroll events fire before paint, so nothing
 * flashes) and replayed as a glide. Later writes from Obsidian while gliding just move the destination.
 */

/** A write this far from ours, while gliding, is Obsidian choosing a new destination. */
const RETARGET_PX = 30;
/** Scroll events this close to what we wrote are our own. */
const OWN_WRITE_PX = 1.5;

interface Anim {
	raf: number;
	from: number;
	target: number;
	/** The scrollTop we last set, to tell our own scroll events from Obsidian's. */
	written: number;
	startedAt: number;
	duration: number;
}

interface ScrollerState {
	/** Last scrollTop seen outside an animation. */
	last: number;
	anim: Anim | null;
}

export class ReadingJump {
	private states = new WeakMap<HTMLElement, ScrollerState>();
	private lastInput = 0;

	constructor(private host: SmoothJumpHost) {}

	/** Call for wheel, touch and scroll keys so manual scrolling is never animated. */
	noteUserScroll() {
		this.lastInput = performance.now();
	}

	/** Capture-phase `scroll` listener on the document (scroll events do not bubble). */
	handleScroll(evt: Event) {
		const el = evt.target as HTMLElement | null;
		if (!el?.classList?.contains("markdown-preview-view") || !el.closest(".markdown-reading-view")) return;
		const doc = el.ownerDocument;
		const win = doc.defaultView;
		if (!win) return;

		let st = this.states.get(el);
		if (!st) {
			st = { last: el.scrollTop, anim: null };
			this.states.set(el, st);
		}
		const top = el.scrollTop;
		const anim = st.anim;

		if (anim) {
			if (Math.abs(top - anim.written) < OWN_WRITE_PX) return;
			if (!this.canAnimate(doc, win)) {
				// The user, or a drag, took over
				win.cancelAnimationFrame(anim.raf);
				st.anim = null;
				st.last = top;
				return;
			}
			if (Math.abs(top - anim.written) >= RETARGET_PX) {
				// Obsidian picked a new destination: glide there from where we are now
				anim.from = anim.written;
				anim.target = this.clamp(el, top);
				anim.startedAt = performance.now();
				anim.duration = this.durationFor(anim.target - anim.from);
				el.scrollTop = anim.written;
			}
			return;
		}

		const from = st.last;
		st.last = top;
		if (Math.abs(top - from) < MIN_JUMP || !this.canAnimate(doc, win)) return;
		this.animate(el, st, from, top, win);
	}

	private canAnimate(doc: Document, win: Window): boolean {
		return (
			this.host.isEnabled() &&
			!this.host.isBusy(doc) &&
			performance.now() - this.lastInput >= USER_INPUT_MS &&
			!win.matchMedia("(prefers-reduced-motion: reduce)").matches
		);
	}

	private durationFor(distance: number): number {
		return Math.min(600, 250 + Math.abs(distance) / 6);
	}

	private clamp(el: HTMLElement, top: number): number {
		return Math.max(0, Math.min(top, el.scrollHeight - el.clientHeight));
	}

	private animate(el: HTMLElement, st: ScrollerState, from: number, target: number, win: Window) {
		const anim: Anim = {
			raf: 0,
			from,
			target,
			written: from,
			startedAt: performance.now(),
			duration: this.durationFor(target - from),
		};
		st.anim = anim;
		// Undo the jump before it is painted
		el.scrollTop = from;
		anim.written = el.scrollTop;

		const tick = () => {
			if (st.anim !== anim) return;
			if (!this.canAnimate(el.ownerDocument, win)) {
				st.anim = null;
				st.last = el.scrollTop;
				return;
			}
			const t = Math.min(1, (performance.now() - anim.startedAt) / anim.duration);
			el.scrollTop = anim.from + (this.clamp(el, anim.target) - anim.from) * easeOutCubic(t);
			anim.written = el.scrollTop;
			if (t < 1) {
				anim.raf = win.requestAnimationFrame(tick);
				return;
			}
			st.anim = null;
			st.last = el.scrollTop;
		};
		anim.raf = win.requestAnimationFrame(tick);
	}
}

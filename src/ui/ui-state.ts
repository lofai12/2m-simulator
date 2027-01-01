/**
 * Lightweight UI state & scroll preservation helper for modal/window rerenders.
 * Prevents scroll-to-top jumps and focus loss when a panel updates after user actions.
 */

export interface UiSnapshot {
  scrolls: Map<string, { top: number; left: number; atBottom: boolean; prevHeight: number }>;
  focusKey: string | null;
  selectionStart: number | null;
  selectionEnd: number | null;
}

function getElementKey(el: Element, counters: Map<string, number>): string {
  const explicit = el.getAttribute('data-scroll-key');
  if (explicit) return `k:${explicit}`;
  const id = el.id;
  if (id) return `id:${id}`;
  const cls =
    typeof el.className === 'string' && el.className.trim()
      ? el.className.trim().split(/\s+/).slice(0, 2).join('.')
      : el.tagName.toLowerCase();
  const idx = counters.get(cls) ?? 0;
  counters.set(cls, idx + 1);
  return `c:${cls}#${idx}`;
}

const SCROLL_CANDIDATE_SELECTOR = [
  '[data-scroll-key]',
  '.modal-body',
  '.task-col-main',
  '.task-col-side-body',
  '.console-log',
  '.ticket-list',
  '.ticket-detail-scroll',
  '.detail-box',
  '.timeline',
  '.rw-dock-body',
  '.os-win-body',
  '.os-notif-list',
  '.os-pad',
].join(',');

export function captureUiSnapshot(root: HTMLElement): UiSnapshot {
  const scrolls = new Map<
    string,
    { top: number; left: number; atBottom: boolean; prevHeight: number }
  >();
  const counters = new Map<string, number>();

  const nodes = root.querySelectorAll<HTMLElement>(SCROLL_CANDIDATE_SELECTOR);
  nodes.forEach((el) => {
    const key = getElementKey(el, counters);
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    const atBottom = maxScroll > 4 && el.scrollTop >= maxScroll - 14;
    scrolls.set(key, {
      top: el.scrollTop,
      left: el.scrollLeft,
      atBottom,
      prevHeight: el.scrollHeight,
    });
  });

  let focusKey: string | null = null;
  let selectionStart: number | null = null;
  let selectionEnd: number | null = null;
  const active = document.activeElement;
  if (active instanceof HTMLElement && root.contains(active)) {
    const fk =
      active.getAttribute('data-focus-key') ||
      active.getAttribute('data-start-search') !== null
        ? 'start-search'
        : active.id || null;
    if (fk) {
      focusKey = fk;
      if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
        selectionStart = active.selectionStart;
        selectionEnd = active.selectionEnd;
      }
    }
  }

  return { scrolls, focusKey, selectionStart, selectionEnd };
}

export function restoreUiSnapshot(root: HTMLElement, snap: UiSnapshot): void {
  const counters = new Map<string, number>();
  const nodes = root.querySelectorAll<HTMLElement>(SCROLL_CANDIDATE_SELECTOR);
  nodes.forEach((el) => {
    const key = getElementKey(el, counters);
    const saved = snap.scrolls.get(key);
    if (!saved) return;

    // Console logs auto-follow the newest line when user was at bottom or log grew
    if (el.classList.contains('console-log') && (saved.atBottom || el.scrollHeight > saved.prevHeight)) {
      el.scrollTop = el.scrollHeight;
      return;
    }

    el.scrollTop = saved.top;
    el.scrollLeft = saved.left;
  });

  if (snap.focusKey) {
    const target =
      snap.focusKey === 'start-search'
        ? root.querySelector<HTMLElement>('[data-start-search]')
        : root.querySelector<HTMLElement>(
            `[data-focus-key="${CSS.escape(snap.focusKey)}"], #${CSS.escape(snap.focusKey)}`,
          );
    if (target) {
      target.focus({ preventScroll: true });
      if (
        (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) &&
        snap.selectionStart !== null &&
        snap.selectionEnd !== null
      ) {
        try {
          target.setSelectionRange(snap.selectionStart, snap.selectionEnd);
        } catch {
          // Some input types do not support selection range
        }
      }
    }
  }
}

/**
 * Runs a DOM render callback while preserving scroll positions across all
 * scrollable panes and preventing scroll-to-top resets after user actions.
 */
export function withPreservedUiState(root: HTMLElement, renderFn: () => void): void {
  const snap = captureUiSnapshot(root);
  renderFn();
  restoreUiSnapshot(root, snap);
}

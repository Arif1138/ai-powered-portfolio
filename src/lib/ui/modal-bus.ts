export type PortfolioModalId =
  | "command-palette"
  | "floating-assistant"
  | "mobile-nav"
  | "project-quick-view"
  | "project-compare"
  | "mobile-filter-drawer";

const MODAL_OPEN_EVENT = "portfolio:modal-open";

interface ModalOpenDetail {
  id: PortfolioModalId;
}

/**
 * Announces that a modal or drawer is opening so any other active modal/drawer
 * can close itself cleanly and prevent competing focus traps.
 */
export function announceModalOpen(id: PortfolioModalId): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ModalOpenDetail>(MODAL_OPEN_EVENT, { detail: { id } })
  );
}

/**
 * Subscribes to other modals opening and invokes `onOtherOpen` when a different
 * modal ID becomes active.
 */
export function subscribeModalOpen(
  selfId: PortfolioModalId,
  onOtherOpen: () => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<ModalOpenDetail>;
    if (custom.detail?.id && custom.detail.id !== selfId) {
      onOtherOpen();
    }
  };
  window.addEventListener(MODAL_OPEN_EVENT, handler);
  return () => window.removeEventListener(MODAL_OPEN_EVENT, handler);
}

"use client";

import { useEffect } from 'react';

const MODAL_SELECTOR = '.fixed.inset-0.z-50';
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Progressive accessibility upgrade for the listing modal.
 *
 * The modal markup is rendered inside the search page; this hook adds the
 * dialog semantics (role, aria-modal), moves focus into the dialog when it
 * opens, traps Tab/Shift+Tab inside it and closes it on Escape.
 */
export function useModalA11y() {
  useEffect(() => {
    let openDialog: HTMLElement | null = null;
    let lastFocused: HTMLElement | null = null;

    const enhance = (dialog: HTMLElement) => {
      if (dialog.dataset.a11yReady === '1') return;
      dialog.dataset.a11yReady = '1';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      const overlay = dialog.parentElement;
      if (overlay) overlay.setAttribute('aria-hidden', 'false');
      const heading = dialog.querySelector('h2, h3');
      if (heading && heading.textContent) {
        dialog.setAttribute('aria-label', heading.textContent.trim());
      } else {
        dialog.setAttribute('aria-label', 'Podrobnosti oglasa');
      }
    };

    const findDialog = (): HTMLElement | null => {
      const overlay = document.querySelector<HTMLElement>(MODAL_SELECTOR);
      if (!overlay) return null;
      // The overlay is the fixed backdrop; the dialog is its first element child.
      return (overlay.firstElementChild as HTMLElement | null) ?? null;
    };

    const closeDialog = (dialog: HTMLElement) => {
      const button = dialog.querySelector<HTMLButtonElement>('button');
      button?.click();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const dialog = openDialog;
      if (!dialog || !document.contains(dialog)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog(dialog);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    const sync = () => {
      const dialog = findDialog();
      if (dialog) {
        if (openDialog !== dialog) {
          if (!lastFocused) lastFocused = document.activeElement as HTMLElement | null;
          openDialog = dialog;
          enhance(dialog);
          dialog.setAttribute('tabindex', '-1');
          requestAnimationFrame(() => {
            const target =
              dialog.querySelector<HTMLElement>('button') ??
              dialog.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
              dialog;
            target.focus();
          });
        }
      } else if (openDialog) {
        openDialog = null;
        if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
        lastFocused = null;
      }
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('keydown', onKeyDown, true);
    sync();

    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);
}

export default function AccessibilityEnhancer() {
  useModalA11y();
  return null;
}

"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type AnimatedDialogProps = {
  isOpen: boolean;
  onClose: () => void;

  title: string;
  closeLabel: string;

  overlayClassName: string;
  modalClassName: string;
  closeButtonClassName: string;

  children: ReactNode;
};

const EXIT_DURATION = 180;

const focusableElementsSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export default function AnimatedDialog(props: AnimatedDialogProps) {
  if (!props.isOpen) {
    return null;
  }

  return <DialogContent {...props} />;
}

function DialogContent({
  onClose,
  title,
  closeLabel,
  overlayClassName,
  modalClassName,
  closeButtonClassName,
  children,
}: AnimatedDialogProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const previousFocusRef = useRef<HTMLElement | null>(null);

  const closeTimerRef = useRef<number | null>(null);

  const closeRequestedRef = useRef(false);

  const [isClosing, setIsClosing] = useState(false);

  const requestClose = useCallback(() => {
    if (closeRequestedRef.current) {
      return;
    }

    closeRequestedRef.current = true;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (reducedMotion.matches) {
      onClose();

      return;
    }

    setIsClosing(true);

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;

      onClose();
    }, EXIT_DURATION);
  }, [onClose]);

  useEffect(() => {
    const modal = modalRef.current;

    if (!modal) {
      return;
    }

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({
        preventScroll: true,
      });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      const currentModal = modalRef.current;

      if (!currentModal) {
        return;
      }

      const nestedDialogs = currentModal.querySelectorAll<HTMLElement>(
        '[role="dialog"][aria-modal="true"]',
      );

      const activeDialog =
        nestedDialogs[nestedDialogs.length - 1] ?? currentModal;

      if (event.key === "Escape") {
        /*
         * Allow nested dialogs, such as menu image zoom,
         * to handle Escape first.
         */

        if (activeDialog !== currentModal) {
          return;
        }

        event.preventDefault();

        requestClose();

        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const focusableElements = Array.from(
        activeDialog.querySelectorAll<HTMLElement>(focusableElementsSelector),
      ).filter((element) => {
        return (
          element.tabIndex >= 0 &&
          element.getClientRects().length > 0 &&
          !element.closest('[inert], [aria-hidden="true"]')
        );
      });

      if (focusableElements.length === 0) {
        event.preventDefault();

        return;
      }

      const firstElement = focusableElements[0];

      const lastElement = focusableElements[focusableElements.length - 1];

      const activeElement = document.activeElement;

      if (!activeDialog.contains(activeElement)) {
        event.preventDefault();

        firstElement.focus();

        return;
      }

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault();

        lastElement.focus();

        return;
      }

      if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault();

        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);

      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);

        closeTimerRef.current = null;
      }

      document.body.style.overflow = previousOverflow;

      document.removeEventListener("keydown", handleKeyDown);

      const previousFocus = previousFocusRef.current;

      window.requestAnimationFrame(() => {
        const anotherDialog = document.querySelector(
          '[role="dialog"][aria-modal="true"], dialog[open]',
        );

        if (!anotherDialog && previousFocus?.isConnected) {
          previousFocus.focus({
            preventScroll: true,
          });
        }
      });
    };
  }, [requestClose]);

  return (
    <div
      className={overlayClassName}
      data-mazu-dialog-overlay=""
      data-closing={isClosing}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          requestClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className={modalClassName}
        data-mazu-dialog-surface=""
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className={closeButtonClassName}
          onClick={requestClose}
          aria-label={closeLabel}
        >
          <span aria-hidden="true">×</span>
        </button>

        {children}
      </div>
    </div>
  );
}

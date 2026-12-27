"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

import { createPortal } from "react-dom";

import styles from "./admin-status-select.module.css";

type Status = "pending" | "confirmed" | "cancelled" | "completed";

type Props = {
  value: Status;
  labels: Record<Status, string>;
  label: string;
  disabled?: boolean;
  onChange: (value: Status) => void;
};

type Placement = {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  above: boolean;
};

const OPTIONS: Status[] = ["pending", "confirmed", "cancelled", "completed"];

const SELECTABLE: Status[] = ["confirmed", "cancelled", "completed"];

const MENU_HEIGHT = 196;
const GAP = 7;
const EDGE = 10;

function getPlacement(trigger: HTMLButtonElement): Placement {
  const rect = trigger.getBoundingClientRect();

  const width = Math.min(
    Math.max(rect.width, 190),
    window.innerWidth - EDGE * 2,
  );

  const below = window.innerHeight - rect.bottom - GAP - EDGE;

  const above = rect.top - GAP - EDGE;

  const opensAbove = below < MENU_HEIGHT && above > below;

  return {
    left: Math.max(
      EDGE,
      Math.min(rect.right - width, window.innerWidth - width - EDGE),
    ),

    top: opensAbove ? rect.top - GAP : rect.bottom + GAP,

    width,

    maxHeight: Math.max(0, Math.min(MENU_HEIGHT, opensAbove ? above : below)),

    above: opensAbove,
  };
}

export default function AdminStatusSelect({
  value,
  labels,
  label,
  disabled = false,
  onChange,
}: Props) {
  const id = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);

  const menuRef = useRef<HTMLDivElement>(null);

  const [placement, setPlacement] = useState<Placement | null>(null);

  const [active, setActive] = useState<Status>("confirmed");

  const isOpen = placement !== null && !disabled;

  const listId = `${id}-status-options`;

  const close = () => {
    setPlacement(null);
  };

  function open(preferred?: Status) {
    const trigger = triggerRef.current;

    if (!trigger || disabled) {
      return;
    }

    setActive(preferred ?? (value === "pending" ? "confirmed" : value));

    setPlacement(getPlacement(trigger));
  }

  function choose(status: Status) {
    if (disabled || status === "pending") {
      return;
    }

    close();

    triggerRef.current?.focus();

    if (status !== value) {
      onChange(status);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key;

    if (key === "Tab") {
      close();
      return;
    }

    if (key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();

      close();

      return;
    }

    if (key === "Enter" || key === " ") {
      event.preventDefault();

      if (isOpen) {
        choose(active);
      } else {
        open();
      }

      return;
    }

    if (
      key === "ArrowDown" ||
      key === "ArrowUp" ||
      key === "Home" ||
      key === "End"
    ) {
      event.preventDefault();

      if (!isOpen) {
        open(
          key === "ArrowUp" || key === "End"
            ? "completed"
            : key === "Home"
              ? "confirmed"
              : undefined,
        );

        return;
      }

      if (key === "Home") {
        setActive("confirmed");
      } else if (key === "End") {
        setActive("completed");
      } else {
        const index = SELECTABLE.indexOf(active);

        const step = key === "ArrowDown" ? 1 : -1;

        setActive(
          SELECTABLE[(index + step + SELECTABLE.length) % SELECTABLE.length],
        );
      }
    }
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointer = (event: PointerEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setPlacement(null);
      }
    };

    const handleScroll = (event: Event) => {
      const target = event.target;

      if (target instanceof Node && menuRef.current?.contains(target)) {
        return;
      }

      setPlacement(null);
    };

    const handleResize = () => {
      setPlacement(null);
    };

    document.addEventListener("pointerdown", handlePointer);

    window.addEventListener("scroll", handleScroll, true);

    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("pointerdown", handlePointer);

      window.removeEventListener("scroll", handleScroll, true);

      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      document.getElementById(`${id}-${active}`)?.scrollIntoView({
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [active, id, isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        className={`${styles.trigger} ${isOpen ? styles.triggerOpen : ""}`}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={isOpen ? `${id}-${active}` : undefined}
        disabled={disabled}
        onClick={() => {
          if (isOpen) {
            close();
          } else {
            open();
          }
        }}
        onKeyDown={onKeyDown}
        onBlur={close}
      >
        <span className={`${styles.dot} ${styles[value]}`} aria-hidden="true" />

        <span className={styles.triggerLabel}>{labels[value]}</span>

        <span className={styles.chevron} aria-hidden="true" />
      </button>

      {isOpen &&
        placement &&
        createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={label}
            className={`${styles.dropdown} ${
              placement.above ? styles.above : ""
            }`}
            style={{
              left: placement.left,
              top: placement.top,
              width: placement.width,
              maxHeight: placement.maxHeight,
            }}
          >
            {OPTIONS.map((status) => (
              <button
                key={status}
                id={`${id}-${status}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={value === status}
                disabled={status === "pending"}
                className={`${styles.option} ${
                  active === status ? styles.active : ""
                } ${value === status ? styles.selected : ""}`}
                onPointerDown={(event) => {
                  event.preventDefault();
                }}
                onPointerMove={() => {
                  if (status !== "pending") {
                    setActive(status);
                  }
                }}
                onClick={() => choose(status)}
              >
                <span
                  className={`${styles.dot} ${styles[status]}`}
                  aria-hidden="true"
                />

                <span>{labels[status]}</span>

                {value === status && (
                  <span className={styles.check} aria-hidden="true" />
                )}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

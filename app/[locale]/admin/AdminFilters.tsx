"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";

import { createPortal } from "react-dom";

import styles from "./admin-filters.module.css";

export type Period = "today" | "upcoming" | "past" | "all";

type Locale = "bg" | "en";

type Placement = {
  left: number;
  top: number;
  width: number;
  maxHeight: number;
  above: boolean;
};

const PERIODS: Period[] = ["today", "upcoming", "past", "all"];

/* =========================
   POPUP POSITIONING
========================= */

function getPlacement(
  trigger: HTMLButtonElement,
  minWidth: number,
  desiredHeight: number,
): Placement {
  const rect = trigger.getBoundingClientRect();

  const edge = 12;
  const gap = 7;

  const width = Math.min(
    Math.max(rect.width, minWidth),
    window.innerWidth - edge * 2,
  );

  const below = window.innerHeight - rect.bottom - gap - edge;

  const above = rect.top - gap - edge;

  const opensAbove = below < desiredHeight && above > below;

  const available = opensAbove ? above : below;

  const centered = available < Math.min(desiredHeight, 220);

  return {
    left: Math.max(edge, Math.min(rect.left, window.innerWidth - width - edge)),

    top: centered ? edge : opensAbove ? rect.top - gap : rect.bottom + gap,

    width,

    maxHeight: centered
      ? window.innerHeight - edge * 2
      : Math.max(0, available),

    above: !centered && opensAbove,
  };
}

/* =========================
   SHARED POPUP HOOK
========================= */

function usePopup(
  trigger: RefObject<HTMLButtonElement | null>,
  panel: RefObject<HTMLDivElement | null>,
  minWidth: number,
  desiredHeight: number,
) {
  const [placement, setPlacement] = useState<Placement | null>(null);

  const open = placement !== null;

  function show() {
    if (trigger.current) {
      setPlacement(getPlacement(trigger.current, minWidth, desiredHeight));
    }
  }

  function close(restoreFocus = false) {
    setPlacement(null);

    if (restoreFocus) {
      trigger.current?.focus({
        preventScroll: true,
      });
    }
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    const outside = (event: PointerEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        !trigger.current?.contains(target) &&
        !panel.current?.contains(target)
      ) {
        setPlacement(null);
      }
    };

    const reposition = () => {
      if (!trigger.current) {
        return;
      }

      const rect = trigger.current.getBoundingClientRect();

      if (rect.bottom <= 0 || rect.top >= window.innerHeight) {
        if (panel.current?.contains(document.activeElement)) {
          trigger.current.focus({
            preventScroll: true,
          });
        }

        setPlacement(null);
      } else {
        setPlacement(getPlacement(trigger.current, minWidth, desiredHeight));
      }
    };

    const scroll = (event: Event) => {
      if (
        event.target instanceof Node &&
        panel.current?.contains(event.target)
      ) {
        return;
      }

      reposition();
    };

    document.addEventListener("pointerdown", outside);

    window.addEventListener("scroll", scroll, true);

    window.addEventListener("resize", reposition);

    return () => {
      document.removeEventListener("pointerdown", outside);

      window.removeEventListener("scroll", scroll, true);

      window.removeEventListener("resize", reposition);
    };
  }, [open, minWidth, desiredHeight, trigger, panel]);

  return {
    placement,
    open,
    show,
    close,
  };
}

function popupStyle(placement: Placement) {
  return {
    left: placement.left,
    top: placement.top,
    width: placement.width,
    maxHeight: placement.maxHeight,
  };
}

/* =========================
   CUSTOM PERIOD SELECT
========================= */

type PeriodProps = {
  value: Period;
  label: string;
  labels: Record<Period, string>;
  onChange: (value: Period) => void;
};

export function AdminPeriodSelect({
  value,
  label,
  labels,
  onChange,
}: PeriodProps) {
  const id = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  const popup = usePopup(triggerRef, panelRef, 180, 200);

  const [active, setActive] = useState<Period>(value);

  const listId = `${id}-period-list`;

  function show() {
    setActive(value);

    popup.show();
  }

  function choose(period: Period) {
    popup.close(true);

    onChange(period);
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Tab") {
      popup.close();

      return;
    }

    if (event.key === "Escape" && popup.open) {
      event.preventDefault();

      popup.close(true);

      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      if (popup.open) {
        choose(active);
      } else {
        show();
      }

      return;
    }

    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();

      if (!popup.open) {
        popup.show();

        setActive(
          event.key === "Home"
            ? PERIODS[0]
            : event.key === "End"
              ? PERIODS[PERIODS.length - 1]
              : value,
        );

        return;
      }

      if (event.key === "Home") {
        setActive(PERIODS[0]);
      } else if (event.key === "End") {
        setActive(PERIODS[PERIODS.length - 1]);
      } else {
        setActive(
          (previous) =>
            PERIODS[
              (PERIODS.indexOf(previous) +
                (event.key === "ArrowDown" ? 1 : -1) +
                PERIODS.length) %
                PERIODS.length
            ],
        );
      }
    }
  }

  return (
    <div className={styles.field}>
      <span className={styles.label} id={`${id}-label`}>
        {label}
      </span>

      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-labelledby={`${id}-label`}
        aria-haspopup="listbox"
        aria-expanded={popup.open}
        aria-controls={popup.open ? listId : undefined}
        aria-activedescendant={popup.open ? `${id}-${active}` : undefined}
        className={`${styles.trigger} ${popup.open ? styles.triggerOpen : ""}`}
        onClick={() => (popup.open ? popup.close() : show())}
        onKeyDown={handleKey}
        onBlur={() => popup.close()}
      >
        <span className={styles.triggerText}>{labels[value]}</span>

        <span className={styles.chevron} aria-hidden="true" />
      </button>

      {popup.placement &&
        createPortal(
          <div
            ref={panelRef}
            id={listId}
            role="listbox"
            aria-label={label}
            className={`${styles.popup} ${
              popup.placement.above ? styles.above : ""
            }`}
            style={popupStyle(popup.placement)}
          >
            {PERIODS.map((period) => (
              <button
                key={period}
                id={`${id}-${period}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={value === period}
                className={`${styles.option} ${
                  period === active ? styles.active : ""
                } ${period === value ? styles.selected : ""}`}
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setActive(period)}
                onClick={() => choose(period)}
              >
                <span>{labels[period]}</span>

                {period === value && (
                  <span className={styles.check} aria-hidden="true" />
                )}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}

/* =========================
   CALENDAR LOCALIZATION
========================= */

const dateCopy = {
  bg: {
    placeholder: "Избери дата",
    previous: "Предишен месец",
    next: "Следващ месец",
    today: "Днес",
    clear: "Изчисти",
    close: "Затвори календара",
  },

  en: {
    placeholder: "Select date",
    previous: "Previous month",
    next: "Next month",
    today: "Today",
    clear: "Clear",
    close: "Close calendar",
  },
};

/* =========================
   DATE UTILITIES
========================= */

function dateFrom(value: string) {
  return new Date(`${value}T00:00:00Z`);
}

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(value: string, count: number) {
  const date = dateFrom(value);

  date.setUTCDate(date.getUTCDate() + count);

  return iso(date);
}

function monthStart(value: string) {
  return `${value.slice(0, 7)}-01`;
}

function addMonths(value: string, count: number) {
  const date = dateFrom(value);

  const day = date.getUTCDate();

  date.setUTCDate(1);

  date.setUTCMonth(date.getUTCMonth() + count);

  const last = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();

  date.setUTCDate(Math.min(day, last));

  return iso(date);
}

function weekOffset(value: string) {
  return (dateFrom(value).getUTCDay() + 6) % 7;
}

function format(
  value: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: "UTC",
  }).format(dateFrom(value));
}

/* =========================
   CUSTOM DATE PICKER
========================= */

type DateProps = {
  value: string;
  today: string;
  locale: Locale;
  label: string;
  onChange: (value: string) => void;
};

export function AdminDatePicker({
  value,
  today,
  locale,
  label,
  onChange,
}: DateProps) {
  const id = useId();

  const triggerRef = useRef<HTMLButtonElement>(null);

  const panelRef = useRef<HTMLDivElement>(null);

  const popup = usePopup(triggerRef, panelRef, 310, 420);

  const t = dateCopy[locale];

  const intl = locale === "bg" ? "bg-BG" : "en-GB";

  const [month, setMonth] = useState(() => monthStart(value || today));

  const [focused, setFocused] = useState(value || today);

  const focusDay = useRef(false);

  const start = addDays(month, -weekOffset(month));

  const days = Array.from({ length: 42 }, (_, index) => addDays(start, index));

  const weekdays = Array.from({ length: 7 }, (_, index) =>
    addDays("2024-01-01", index),
  );

  const selectedLabel = value
    ? format(value, intl, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : t.placeholder;

  function show() {
    setMonth(monthStart(value || today));

    setFocused(value || today);

    focusDay.current = true;

    popup.show();
  }

  useEffect(() => {
    if (popup.open && focusDay.current) {
      focusDay.current = false;

      document.getElementById(`${id}-${focused}`)?.focus({
        preventScroll: true,
      });
    }
  }, [popup.open, id, focused, month]);

  function move(value: string, focus = true) {
    focusDay.current = focus;

    setMonth(monthStart(value));

    setFocused(value);
  }

  function select(value: string) {
    onChange(value);

    popup.close(true);
  }

  /* =========================
     CALENDAR KEYBOARD NAVIGATION
  ========================= */

  function handleDayKey(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    let target: string;

    switch (event.key) {
      case "ArrowLeft":
        target = addDays(day, -1);
        break;

      case "ArrowRight":
        target = addDays(day, 1);
        break;

      case "ArrowUp":
        target = addDays(day, -7);
        break;

      case "ArrowDown":
        target = addDays(day, 7);
        break;

      case "Home":
        target = addDays(day, -weekOffset(day));
        break;

      case "End":
        target = addDays(day, 6 - weekOffset(day));
        break;

      case "PageUp":
        target = addMonths(day, event.shiftKey ? -12 : -1);
        break;

      case "PageDown":
        target = addMonths(day, event.shiftKey ? 12 : 1);
        break;

      default:
        return;
    }

    event.preventDefault();

    move(target);
  }

  /* =========================
     CALENDAR FOCUS MANAGEMENT
  ========================= */

  function handleDialogKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();

      event.stopPropagation();

      popup.close(true);

      return;
    }

    if (event.key !== "Tab") {
      return;
    }

    const buttons = Array.from(
      panelRef.current?.querySelectorAll<HTMLButtonElement>(
        "button:not(:disabled)",
      ) ?? [],
    ).filter((button) => button.tabIndex >= 0);

    if (!buttons.length) {
      return;
    }

    const first = buttons[0];

    const last = buttons[buttons.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();

      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();

      first.focus();
    }
  }

  return (
    <div className={styles.field}>
      <span className={styles.label} id={`${id}-label`}>
        {label}
      </span>

      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${selectedLabel}`}
        aria-haspopup="dialog"
        aria-expanded={popup.open}
        aria-controls={popup.open ? `${id}-calendar` : undefined}
        className={`${styles.trigger} ${popup.open ? styles.triggerOpen : ""}`}
        onClick={() => (popup.open ? popup.close(true) : show())}
      >
        <span
          className={`${styles.triggerText} ${
            !value ? styles.placeholder : ""
          }`}
        >
          {selectedLabel}
        </span>

        <span className={styles.calendarIcon} aria-hidden="true" />
      </button>

      {popup.placement &&
        createPortal(
          <div
            ref={panelRef}
            id={`${id}-calendar`}
            role="dialog"
            aria-label={label}
            className={`${styles.popup} ${styles.calendar} ${
              popup.placement.above ? styles.above : ""
            }`}
            style={popupStyle(popup.placement)}
            onKeyDown={handleDialogKey}
          >
            {/* =========================
                MONTH NAVIGATION
            ========================= */}

            <div className={styles.calendarHeader}>
              <button
                type="button"
                aria-label={t.previous}
                className={styles.monthButton}
                onClick={() => move(addMonths(focused, -1), false)}
              >
                <span className={styles.previous} aria-hidden="true" />
              </button>

              <strong
                id={`${id}-month`}
                className={styles.monthTitle}
                aria-live="polite"
              >
                {format(month, intl, {
                  month: "long",
                  year: "numeric",
                })}
              </strong>

              <button
                type="button"
                aria-label={t.next}
                className={styles.monthButton}
                onClick={() => move(addMonths(focused, 1), false)}
              >
                <span className={styles.next} aria-hidden="true" />
              </button>
            </div>

            {/* =========================
                CALENDAR GRID
            ========================= */}

            <div
              role="grid"
              aria-labelledby={`${id}-month`}
              className={styles.grid}
            >
              <div role="row" className={styles.week}>
                {weekdays.map((day) => (
                  <span
                    key={day}
                    role="columnheader"
                    aria-label={format(day, intl, {
                      weekday: "long",
                    })}
                    className={styles.weekday}
                  >
                    {format(day, intl, {
                      weekday: "short",
                    })}
                  </span>
                ))}
              </div>

              {Array.from({ length: 6 }, (_, week) => (
                <div role="row" className={styles.week} key={week}>
                  {days.slice(week * 7, week * 7 + 7).map((day) => (
                    <div
                      role="gridcell"
                      aria-selected={value === day}
                      key={day}
                    >
                      <button
                        id={`${id}-${day}`}
                        type="button"
                        tabIndex={day === focused ? 0 : -1}
                        aria-label={format(day, intl, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                        aria-current={day === today ? "date" : undefined}
                        className={`${styles.day} ${
                          monthStart(day) !== month ? styles.otherMonth : ""
                        } ${day === today ? styles.today : ""} ${
                          day === value ? styles.chosen : ""
                        }`}
                        onClick={() => select(day)}
                        onKeyDown={(event) => handleDayKey(event, day)}
                      >
                        {dateFrom(day).getUTCDate()}
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* =========================
                CALENDAR ACTIONS
            ========================= */}

            <div className={styles.calendarFooter}>
              <button
                className={styles.footerButton}
                type="button"
                onClick={() => select(today)}
              >
                {t.today}
              </button>

              <button
                className={styles.footerButton}
                type="button"
                onClick={() => select("")}
                disabled={!value}
              >
                {t.clear}
              </button>

              <button
                type="button"
                className={styles.closeButton}
                aria-label={t.close}
                onClick={() => popup.close(true)}
              >
                ×
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

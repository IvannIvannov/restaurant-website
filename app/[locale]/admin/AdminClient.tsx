"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";

import { createClient } from "../../../lib/supabase/client";

import styles from "./admin.module.css";

type Locale = "bg" | "en";

type ReservationStatus = "pending" | "confirmed" | "cancelled" | "completed";

type Reservation = {
  id: string;
  reservation_date: string;
  reservation_time: string;
  guests: number;
  seating_preference: "inside" | "outside" | "none";
  guest_name: string;
  phone: string;
  email: string;
  note: string | null;
  status: ReservationStatus;
  created_at: string;
};

type Filter = "all" | ReservationStatus;

type Period = "today" | "upcoming" | "past" | "all";

type Props = {
  locale: Locale;
  adminName: string;
};

const PAGE_SIZE = 12;

const STATUSES: ReservationStatus[] = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
];

const PERIODS: Period[] = ["today", "upcoming", "past", "all"];

const FIELDS =
  "id,reservation_date,reservation_time,guests,seating_preference,guest_name,phone,email,note,status,created_at";

const copy = {
  bg: {
    workspace: "Управление на ресторанта",
    title: "Резервации",
    overview: "Обзор",
    list: "Всички резервации",
    site: "Към сайта",
    account: "Моят профил",
    admin: "Администратор",

    today: "Днес",
    upcoming: "Предстоящи",
    past: "Минали",
    all: "Всички",

    pending: "Чакащи",
    confirmed: "Потвърдени",
    cancelled: "Отказани",
    completed: "Завършени",

    todayBookings: "Активни резервации днес",
    todayGuests: "Очаквани гости днес",
    pendingBookings: "Чакащи потвърждение",
    futureBookings: "Предстоящи резервации",

    active: "Чакащи и потвърдени",
    allDates: "Всички дати",
    nextDays: "След днес",

    week: "Следващите 7 дни",
    guestsExpected: "Очаквани гости",
    weekHelp: "Избери ден, за да видиш резервациите.",

    refresh: "Обнови",
    refreshing: "Обновяване…",
    loading: "Зареждане на резервациите…",

    search: "Търсене",
    searchPlaceholder: "Име, телефон, имейл…",
    period: "Период",
    date: "Дата",
    exactDate: "Избрана дата",
    reset: "Изчисти филтрите",

    guest: "Клиент",
    arrival: "Дата и час",
    guests: "Гости",
    zone: "Зона",
    status: "Статус",
    actions: "Действия",

    inside: "Вътре",
    outside: "Вън",
    none: "Без предпочитание",

    confirm: "Потвърди",
    cancel: "Откажи",
    complete: "Завърши",
    changeStatus: "Промени статус",

    details: "Детайли",
    hasNote: "С бележка",
    hideDetails: "Скрий детайлите",
    note: "Бележка",
    noNote: "Няма бележка",

    created: "Създадена на",
    contact: "Контакт",
    noContact: "Няма контакт",

    empty: "Няма резервации по тези критерии.",

    failed: "Не успяхме да заредим резервациите. Опитай отново.",

    updateFailed: "Статусът не е променен. Провери достъпа и опитай отново.",

    updated: "Статусът е обновен.",

    confirmCancel: "Сигурен ли си, че искаш да откажеш тази резервация?",

    previous: "Назад",
    next: "Напред",
    results: "резервации",
    page: "Страница",
    of: "от",

    language: "Език",
    navigation: "Служебна навигация",
  },

  en: {
    workspace: "Restaurant management",
    title: "Reservations",
    overview: "Overview",
    list: "All reservations",
    site: "View website",
    account: "My account",
    admin: "Administrator",

    today: "Today",
    upcoming: "Upcoming",
    past: "Past",
    all: "All",

    pending: "Pending",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    completed: "Completed",

    todayBookings: "Active bookings today",
    todayGuests: "Expected guests today",
    pendingBookings: "Awaiting confirmation",
    futureBookings: "Upcoming bookings",

    active: "Pending and confirmed",
    allDates: "All dates",
    nextDays: "After today",

    week: "Next 7 days",
    guestsExpected: "Expected guests",
    weekHelp: "Select a day to view its reservations.",

    refresh: "Refresh",
    refreshing: "Refreshing…",
    loading: "Loading reservations…",

    search: "Search",
    searchPlaceholder: "Name, phone, email…",
    period: "Period",
    date: "Date",
    exactDate: "Selected date",
    reset: "Clear filters",

    guest: "Guest",
    arrival: "Date and time",
    guests: "Guests",
    zone: "Area",
    status: "Status",
    actions: "Actions",

    inside: "Inside",
    outside: "Outside",
    none: "No preference",

    confirm: "Confirm",
    cancel: "Cancel",
    complete: "Complete",
    changeStatus: "Change status",

    details: "Details",
    hasNote: "Has note",
    hideDetails: "Hide details",
    note: "Note",
    noNote: "No note",

    created: "Created on",
    contact: "Contact",
    noContact: "No contact",

    empty: "No reservations match these filters.",

    failed: "Could not load reservations. Please try again.",

    updateFailed: "Status was not changed. Check access and try again.",

    updated: "Status updated.",

    confirmCancel: "Are you sure you want to cancel this reservation?",

    previous: "Previous",
    next: "Next",
    results: "reservations",
    page: "Page",
    of: "of",

    language: "Language",
    navigation: "Staff navigation",
  },
};

function sofiaDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);

  value.setUTCDate(value.getUTCDate() + days);

  return value.toISOString().slice(0, 10);
}

function isActive(reservation: Reservation) {
  return reservation.status === "pending" || reservation.status === "confirmed";
}

async function getReservations(signal: AbortSignal): Promise<Reservation[]> {
  const supabase = createClient();

  const reservations: Reservation[] = [];

  const batchSize = 500;

  for (let from = 0; ; from += batchSize) {
    const { data, error } = await supabase
      .from("reservations")
      .select(FIELDS)
      .order("reservation_date", {
        ascending: true,
      })
      .order("reservation_time", {
        ascending: true,
      })
      .order("id", {
        ascending: true,
      })
      .range(from, from + batchSize - 1)
      .abortSignal(signal);

    if (error) {
      throw error;
    }

    if (signal.aborted) {
      return [];
    }

    const batch = (data ?? []) as Reservation[];

    reservations.push(...batch);

    if (batch.length < batchSize) {
      return reservations;
    }
  }
}

export default function AdminClient({ locale, adminName }: Props) {
  const t = copy[locale];

  const intlLocale = locale === "bg" ? "bg-BG" : "en-GB";

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [today, setToday] = useState(sofiaDate);

  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [loadError, setLoadError] = useState(false);

  const [notice, setNotice] = useState<"updated" | "updateFailed" | null>(null);

  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<Period>("all");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState<Filter>("all");
  const [activeOnly, setActiveOnly] = useState(false);

  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void getReservations(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setReservations(data);
          setLoadError(false);
          setLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error("Reservation load failed", error);

          setLoadError(true);
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setToday(sofiaDate());
    }, 60_000);

    return () => window.clearInterval(timer);
  }, []);

  const formatDay = (
    value: string,
    options: Intl.DateTimeFormatOptions = {
      day: "2-digit",
      month: "short",
      year: "numeric",
    },
  ) =>
    new Intl.DateTimeFormat(intlLocale, {
      ...options,
      timeZone: "UTC",
    }).format(new Date(`${value}T00:00:00Z`));

  const formatCreated = (value: string) =>
    new Intl.DateTimeFormat(intlLocale, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Europe/Sofia",
    }).format(new Date(value));

  const stats = useMemo(() => {
    const active = reservations.filter(isActive);

    const todayRows = active.filter((row) => row.reservation_date === today);

    const days = Array.from(
      {
        length: 7,
      },
      (_, index) => {
        const day = addDays(today, index);

        const rows = active.filter((row) => row.reservation_date === day);

        return {
          day,
          count: rows.length,
          guests: rows.reduce((sum, row) => sum + row.guests, 0),
        };
      },
    );

    return {
      todayBookings: todayRows.length,

      todayGuests: todayRows.reduce((sum, row) => sum + row.guests, 0),

      pending: reservations.filter((row) => row.status === "pending").length,

      upcoming: active.filter((row) => row.reservation_date > today).length,

      days,
    };
  }, [reservations, today]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();

    const digits = term.replace(/\D/g, "");

    return reservations
      .filter((row) => {
        if (date && row.reservation_date !== date) {
          return false;
        }

        if (!date && period === "today" && row.reservation_date !== today) {
          return false;
        }

        if (!date && period === "upcoming" && row.reservation_date <= today) {
          return false;
        }

        if (!date && period === "past" && row.reservation_date >= today) {
          return false;
        }

        if (activeOnly && !isActive(row)) {
          return false;
        }

        if (status !== "all" && row.status !== status) {
          return false;
        }

        if (!term) {
          return true;
        }

        return (
          [row.guest_name, row.email, row.phone, row.note ?? ""].some((value) =>
            value.toLocaleLowerCase().includes(term),
          ) ||
          (digits.length >= 3 &&
            /^[+\d\s().-]+$/.test(term) &&
            row.phone.replace(/\D/g, "").includes(digits))
        );
      })
      .sort((a, b) => {
        const aPast = a.reservation_date < today;
        const bPast = b.reservation_date < today;

        if (aPast !== bPast) {
          return aPast ? 1 : -1;
        }

        const dayOrder = a.reservation_date.localeCompare(b.reservation_date);

        if (dayOrder) {
          return aPast ? -dayOrder : dayOrder;
        }

        return a.reservation_time.localeCompare(b.reservation_time);
      });
  }, [reservations, date, period, today, activeOnly, status, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const currentPage = Math.min(page, pageCount);

  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const peakGuests = Math.max(1, ...stats.days.map((day) => day.guests));

  const dataAvailable = !loading && !loadError;

  function resetFilters() {
    setSearch("");
    setDate("");
    setPeriod("all");
    setStatus("all");
    setActiveOnly(false);
    setPage(1);
    setExpanded(null);
  }

  function quickFilter(
    nextPeriod: Period,
    nextStatus: Filter = "all",
    specificDate = "",
    onlyActive = false,
  ) {
    setSearch("");
    setDate(specificDate);
    setPeriod(nextPeriod);
    setStatus(nextStatus);
    setActiveOnly(onlyActive);
    setPage(1);
    setExpanded(null);

    document.getElementById("reservations")?.scrollIntoView({
      block: "start",
      behavior: "instant",
    });
  }

  function refresh() {
    setLoading(true);
    setLoadError(false);
    setNotice(null);

    setReload((value) => value + 1);
  }

  async function updateStatus(row: Reservation, nextStatus: ReservationStatus) {
    if (updating || nextStatus === row.status) {
      return;
    }

    if (nextStatus === "cancelled" && !window.confirm(t.confirmCancel)) {
      return;
    }

    setUpdating(row.id);
    setNotice(null);

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("reservations")
        .update({
          status: nextStatus,
        })
        .eq("id", row.id)
        .select("id,status")
        .maybeSingle();

      if (error || !data || data.status !== nextStatus) {
        throw error ?? new Error("No updated reservation returned");
      }

      setReservations((previous) =>
        previous.map((item) =>
          item.id === row.id
            ? {
                ...item,
                status: nextStatus,
              }
            : item,
        ),
      );

      setNotice("updated");
    } catch (error) {
      console.error("Reservation update failed", error);

      setNotice("updateFailed");
    } finally {
      setUpdating(null);
    }
  }

  const metricCards = [
    {
      label: t.todayBookings,
      value: stats.todayBookings,
      hint: t.active,
      tone: "green",
      onClick: () => quickFilter("today", "all", "", true),
    },
    {
      label: t.todayGuests,
      value: stats.todayGuests,
      hint: t.active,
      tone: "neutral",
      onClick: () => quickFilter("today", "all", "", true),
    },
    {
      label: t.pendingBookings,
      value: stats.pending,
      hint: t.allDates,
      tone: "amber",
      onClick: () => quickFilter("all", "pending"),
    },
    {
      label: t.futureBookings,
      value: stats.upcoming,
      hint: t.nextDays,
      tone: "neutral",
      onClick: () => quickFilter("upcoming", "all", "", true),
    },
  ];

  return (
    <main className={styles.main}>
      <aside className={styles.sidebar}>
        <Link
          href={`/${locale}`}
          className={styles.brand}
          prefetch={false}
          aria-label={`MAZU — ${t.site}`}
        >
          <span className={styles.brandName}>MAZU</span>

          <span className={styles.brandCaption}>BAR &amp; RESTAURANT</span>
        </Link>

        <nav className={styles.nav} aria-label={t.navigation}>
          <a href="#overview" className={styles.navLink}>
            <span aria-hidden="true">▦</span>

            {t.overview}
          </a>

          <a
            href="#reservations"
            className={`${styles.navLink} ${styles.navActive}`}
          >
            <span aria-hidden="true">☷</span>

            {t.title}
          </a>
        </nav>

        <div className={styles.sidebarBottom}>
          <Link
            className={styles.navLink}
            href={`/${locale}/account`}
            prefetch={false}
          >
            <span aria-hidden="true">○</span>

            {t.account}
          </Link>

          <Link className={styles.navLink} href={`/${locale}`} prefetch={false}>
            <span className={styles.externalMark} aria-hidden="true" />

            {t.site}
          </Link>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>{t.workspace}</div>

          <div className={styles.topbarActions}>
            <nav className={styles.languages} aria-label={t.language}>
              <Link
                href="/bg/admin"
                aria-current={locale === "bg" ? "page" : undefined}
              >
                BG
              </Link>

              <Link
                href="/en/admin"
                aria-current={locale === "en" ? "page" : undefined}
              >
                EN
              </Link>
            </nav>

            <Link
              href={`/${locale}/account`}
              className={styles.identity}
              prefetch={false}
            >
              <span className={styles.avatar} aria-hidden="true">
                {(adminName.trim()[0] || "M").toUpperCase()}
              </span>

              <span className={styles.identityText}>
                <strong>{adminName || t.admin}</strong>

                <small>{t.admin}</small>
              </span>
            </Link>
          </div>
        </header>

        <div className={styles.content}>
          <section
            id="overview"
            className={styles.overview}
            aria-label={t.overview}
          >
            <div className={styles.heading}>
              <div>
                <p className={styles.currentDate}>
                  {formatDay(today, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>

                <h1>{t.title}</h1>
              </div>

              <button
                type="button"
                className={styles.refresh}
                onClick={refresh}
                disabled={loading || updating !== null}
              >
                <span aria-hidden="true">↻</span>

                {loading ? t.refreshing : t.refresh}
              </button>
            </div>

            <div className={styles.metrics}>
              {metricCards.map((metric) => (
                <button
                  key={metric.label}
                  type="button"
                  className={`${styles.metric} ${styles[metric.tone]}`}
                  onClick={metric.onClick}
                  disabled={!dataAvailable}
                >
                  <span className={styles.metricLabel}>{metric.label}</span>

                  <strong>{dataAvailable ? metric.value : "—"}</strong>

                  <span className={styles.metricHint}>
                    {metric.hint}

                    <span className={styles.metricArrow} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>

            <section className={styles.weekPanel} aria-labelledby="week-title">
              <div className={styles.sectionHeading}>
                <div>
                  <h2 id="week-title">{t.week}</h2>

                  <p>{t.weekHelp}</p>
                </div>

                <span className={styles.legend}>
                  <i aria-hidden="true" />

                  {t.guestsExpected}
                </span>
              </div>

              <div className={styles.weekGrid}>
                {stats.days.map((day) => (
                  <button
                    key={day.day}
                    type="button"
                    className={`${styles.day} ${
                      day.day === today ? styles.dayToday : ""
                    }`}
                    disabled={!dataAvailable}
                    onClick={() => quickFilter("all", "all", day.day, true)}
                    aria-label={`${formatDay(day.day)} — ${day.guests} ${t.guestsExpected}, ${day.count} ${t.results}`}
                  >
                    <span className={styles.dayName}>
                      {day.day === today
                        ? t.today
                        : formatDay(day.day, {
                            weekday: "short",
                          })}
                    </span>

                    <span className={styles.dayDate}>
                      {formatDay(day.day, {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>

                    <strong>{dataAvailable ? day.guests : "—"}</strong>

                    <span className={styles.barTrack}>
                      <span
                        style={{
                          width: `${
                            dataAvailable ? (day.guests / peakGuests) * 100 : 0
                          }%`,
                        }}
                      />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </section>

          <section
            id="reservations"
            className={styles.reservationPanel}
            aria-labelledby="reservations-title"
          >
            <div className={styles.listHeading}>
              <h2 id="reservations-title">{t.list}</h2>

              <span className={styles.resultCount} aria-live="polite">
                {dataAvailable ? filtered.length : "—"} {t.results}
              </span>
            </div>

            <div className={styles.toolbar}>
              <label className={styles.searchField}>
                <span>{t.search}</span>

                <input
                  type="search"
                  value={search}
                  placeholder={t.searchPlaceholder}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </label>

              <label>
                <span>{t.period}</span>

                <select
                  value={date ? "all" : period}
                  onChange={(event) => {
                    setPeriod(event.target.value as Period);
                    setDate("");
                    setPage(1);
                  }}
                >
                  {PERIODS.map((item) => (
                    <option key={item} value={item}>
                      {t[item]}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>{t.exactDate}</span>

                <input
                  type="date"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setPeriod("all");
                    setPage(1);
                  }}
                />
              </label>

              <button
                type="button"
                className={styles.clear}
                onClick={resetFilters}
              >
                {t.reset}
              </button>
            </div>

            <div className={styles.filters} aria-label={t.status}>
              {(["all", ...STATUSES] as Filter[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    status === item && !activeOnly
                      ? styles.filterActive
                      : styles.filter
                  }
                  aria-pressed={status === item && !activeOnly}
                  onClick={() => {
                    setStatus(item);
                    setActiveOnly(false);
                    setPage(1);
                  }}
                >
                  {t[item]}
                </button>
              ))}

              <button
                type="button"
                className={activeOnly ? styles.filterActive : styles.filter}
                aria-pressed={activeOnly}
                onClick={() => {
                  setStatus("all");
                  setActiveOnly((value) => !value);
                  setPage(1);
                }}
              >
                {t.active}
              </button>
            </div>

            {notice && (
              <p
                role={notice === "updateFailed" ? "alert" : "status"}
                className={
                  notice === "updateFailed" ? styles.error : styles.success
                }
              >
                {t[notice]}
              </p>
            )}

            {loading ? (
              <div className={styles.empty} role="status">
                {t.loading}
              </div>
            ) : loadError ? (
              <div className={styles.empty} role="alert">
                <p>{t.failed}</p>

                <button
                  type="button"
                  className={styles.refresh}
                  onClick={refresh}
                >
                  {t.refresh}
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className={styles.empty}>
                {t.empty}

                <button
                  type="button"
                  className={styles.clear}
                  onClick={resetFilters}
                >
                  {t.reset}
                </button>
              </div>
            ) : (
              <>
                <div className={styles.tableWrap}>
                  <table className={styles.table} aria-label={t.list}>
                    <thead>
                      <tr>
                        <th scope="col">{t.guest}</th>

                        <th scope="col">{t.arrival}</th>

                        <th scope="col">
                          {t.guests} / {t.zone}
                        </th>

                        <th scope="col">{t.status}</th>

                        <th scope="col">{t.actions}</th>
                      </tr>
                    </thead>

                    <tbody>
                      {visible.map((row) => {
                        const isExpanded = expanded === row.id;

                        const detailId = `details-${row.id}`;

                        return (
                          <Fragment key={row.id}>
                            <tr
                              className={`${styles.bookingRow} ${
                                isExpanded ? styles.expandedRow : ""
                              }`}
                            >
                              <td className={styles.customerCell}>
                                <strong>{row.guest_name}</strong>

                                {row.phone && (
                                  <a
                                    href={`tel:${row.phone.replace(
                                      /[^+\d]/g,
                                      "",
                                    )}`}
                                  >
                                    {row.phone}
                                  </a>
                                )}

                                {row.email && (
                                  <a href={`mailto:${row.email}`}>
                                    {row.email}
                                  </a>
                                )}

                                {!row.phone && !row.email && (
                                  <small>{t.noContact}</small>
                                )}

                                {row.note && (
                                  <span className={styles.noteFlag}>
                                    {t.hasNote}
                                  </span>
                                )}
                              </td>

                              <td>
                                <span className={styles.mobileLabel}>
                                  {t.arrival}
                                </span>

                                <strong>
                                  {row.reservation_time.slice(0, 5)}
                                </strong>

                                <small>{formatDay(row.reservation_date)}</small>
                              </td>

                              <td>
                                <span className={styles.mobileLabel}>
                                  {t.guests} / {t.zone}
                                </span>

                                <strong>
                                  {row.guests}{" "}
                                  {t.guests.toLocaleLowerCase(intlLocale)}
                                </strong>

                                <small>{t[row.seating_preference]}</small>
                              </td>

                              <td>
                                <span className={styles.mobileLabel}>
                                  {t.status}
                                </span>

                                <span
                                  className={`${styles.status} ${
                                    styles[`status_${row.status}`]
                                  }`}
                                >
                                  <i aria-hidden="true" />

                                  {t[row.status]}
                                </span>
                              </td>

                              <td className={styles.actionCell}>
                                <select
                                  className={styles.statusSelect}
                                  aria-label={`${t.changeStatus} — ${row.guest_name}`}
                                  value={row.status}
                                  disabled={updating !== null}
                                  onChange={(event) =>
                                    void updateStatus(
                                      row,
                                      event.target.value as ReservationStatus,
                                    )
                                  }
                                >
                                  <option value="pending" disabled>
                                    {t.pending}
                                  </option>

                                  <option value="confirmed">
                                    {t.confirmed}
                                  </option>

                                  <option value="cancelled">
                                    {t.cancelled}
                                  </option>

                                  <option value="completed">
                                    {t.completed}
                                  </option>
                                </select>

                                <button
                                  type="button"
                                  className={styles.detailsButton}
                                  aria-expanded={isExpanded}
                                  aria-controls={
                                    isExpanded ? detailId : undefined
                                  }
                                  onClick={() =>
                                    setExpanded(isExpanded ? null : row.id)
                                  }
                                >
                                  {isExpanded ? t.hideDetails : t.details}

                                  <span aria-hidden="true">
                                    {isExpanded ? "−" : "+"}
                                  </span>
                                </button>
                              </td>
                            </tr>

                            {isExpanded && (
                              <tr id={detailId} className={styles.detailRow}>
                                <td colSpan={5}>
                                  <div className={styles.detailGrid}>
                                    <div>
                                      <h3>{t.note}</h3>

                                      <p>{row.note || t.noNote}</p>
                                    </div>

                                    <div>
                                      <h3>{t.created}</h3>

                                      <p>{formatCreated(row.created_at)}</p>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className={styles.pagination}>
                  <span>
                    {t.page} {currentPage} {t.of} {pageCount}
                  </span>

                  <div>
                    <button
                      type="button"
                      disabled={currentPage === 1}
                      onClick={() => {
                        setPage(currentPage - 1);
                        setExpanded(null);
                      }}
                    >
                      ← {t.previous}
                    </button>

                    <button
                      type="button"
                      disabled={currentPage === pageCount}
                      onClick={() => {
                        setPage(currentPage + 1);
                        setExpanded(null);
                      }}
                    >
                      {t.next} →
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

import { createClient } from "../../../../lib/supabase/client";

import {
  EVENT_FIELDS,
  getSofiaDate,
  isEventImageUrl,
  type EventRow,
} from "../../../../lib/events";

import CloudinaryImage from "../../CloudinaryImage";

import { AdminDatePicker } from "../AdminFilters";

import EventPhotoUpload from "./EventPhotoUpload";

import styles from "./event-manager.module.css";
import adminStyles from "../admin.module.css";

type Locale = "bg" | "en";

type Filter = "all" | "upcoming" | "draft" | "past" | "archived";

type Draft = Omit<EventRow, "id" | "start_time"> & {
  start_time: string;
};

type Booking = {
  id: string;
  guest_name: string;
  reservation_date: string;
  reservation_time: string;
  guests: number;
  status: string;
  phone: string;
  email: string;
};

type BookingResult = {
  key: string;
  rows: Booking[];
  total: number;
  failed: boolean;
};

const PAGE_SIZE = 12;

const FILTERS: Filter[] = ["all", "upcoming", "draft", "past", "archived"];

const copy = {
  bg: {
    title: "Събития",
    description: "Управлявай събитията, видимостта и резервациите.",

    add: "Ново събитие",
    edit: "Редактирай събитие",
    create: "Създай събитие",
    save: "Запази промените",
    saving: "Запазване…",
    cancel: "Отказ",
    refresh: "Обнови",
    search: "Търси събитие",

    all: "Всички",
    upcoming: "Предстоящи",
    draft: "Чернови",
    past: "Минали",
    archived: "Архив",

    published: "Публикувано",
    open: "Отворени резервации",
    closed: "Затворени резервации",

    nameBg: "Заглавие на български",
    nameEn: "Заглавие на английски",
    categoryBg: "Категория на български",
    categoryEn: "Категория на английски",

    date: "Дата",
    time: "Начален час (незадължително)",
    slug: "Адрес на събитието",

    framing: "Позиция на снимката",
    center: "Център",
    top: "Горна част",

    show: "Покажи на сайта",
    booking: "Приемай резервации",

    homepage:
      "Началната страница показва трите най-близки публикувани събития.",

    timeHelp:
      "Началният час е информативен. Клиентът избира час от стандартния график.",

    slugHelp:
      "Адресът остава постоянен след създаване. Използвай латиница и тирета.",

    list: "Всички събития",
    empty: "Няма събития по тези критерии.",
    loading: "Зареждане…",

    failed: "Не успяхме да заредим информацията. Опитай отново.",

    invalid:
      "Попълни задължителните полета, избери валидна дата и добави снимка.",

    duplicate: "Този адрес вече се използва. Избери различен.",

    dateLocked: "Датата не може да бъде променена, ако вече има резервации.",

    saved: "Събитието е запазено.",

    saveFailed: "Промените не са запазени. Провери достъпа и въведените данни.",

    archive: "Архивирай",
    restore: "Възстанови като чернова",

    archiveQuestion:
      "Да архивираме ли събитието? То ще бъде скрито, а резервациите ще се запазят.",

    bookings: "Резервации",
    noBookings: "Няма свързани резервации.",

    guest: "Клиент",
    guests: "Гости",
    arrival: "Дата и час",
    status: "Статус",

    pending: "Чакаща",
    confirmed: "Потвърдена",
    cancelled: "Отказана",
    completed: "Завършена",

    previous: "Назад",
    next: "Напред",
    close: "Затвори",
  },

  en: {
    title: "Events",
    description: "Manage events, visibility and reservations.",

    add: "New event",
    edit: "Edit event",
    create: "Create event",
    save: "Save changes",
    saving: "Saving…",
    cancel: "Cancel",
    refresh: "Refresh",
    search: "Search events",

    all: "All",
    upcoming: "Upcoming",
    draft: "Drafts",
    past: "Past",
    archived: "Archived",

    published: "Published",
    open: "Reservations open",
    closed: "Reservations closed",

    nameBg: "Bulgarian title",
    nameEn: "English title",
    categoryBg: "Bulgarian category",
    categoryEn: "English category",

    date: "Date",
    time: "Start time (optional)",
    slug: "Event URL slug",

    framing: "Image positioning",
    center: "Center",
    top: "Upper section",

    show: "Show on website",
    booking: "Accept reservations",

    homepage: "The homepage displays the next three published events.",

    timeHelp:
      "Start time is informational. Guests choose from the standard reservation time slots.",

    slugHelp:
      "The URL stays permanent after creation. Use Latin letters and hyphens.",

    list: "All events",
    empty: "No events match these filters.",
    loading: "Loading…",

    failed: "Could not load the information. Please try again.",

    invalid:
      "Complete the required fields, select a valid date and add a photo.",

    duplicate: "This URL slug is already in use. Choose another.",

    dateLocked: "The date cannot be changed once reservations exist.",

    saved: "Event saved.",

    saveFailed:
      "Changes were not saved. Check access and the information entered.",

    archive: "Archive",
    restore: "Restore as draft",

    archiveQuestion:
      "Archive this event? It will be hidden while its reservations remain saved.",

    bookings: "Reservations",
    noBookings: "No linked reservations.",

    guest: "Guest",
    guests: "Guests",
    arrival: "Date and time",
    status: "Status",

    pending: "Pending",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    completed: "Completed",

    previous: "Previous",
    next: "Next",
    close: "Close",
  },
};

function emptyDraft(): Draft {
  return {
    slug: "",
    event_date: getSofiaDate(),
    start_time: "",
    title_bg: "",
    title_en: "",
    label_bg: "",
    label_en: "",
    image_url: "",
    image_position: "default",
    published: false,
    reservations_enabled: false,
    archived: false,
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

async function listEvents(signal: AbortSignal) {
  const supabase = createClient();

  const result: EventRow[] = [];

  const size = 200;

  for (let offset = 0; ; offset += size) {
    const { data, error } = await supabase
      .from("restaurant_events")
      .select(EVENT_FIELDS)
      .order("event_date", {
        ascending: false,
      })
      .order("id")
      .range(offset, offset + size - 1)
      .abortSignal(signal);

    if (error) {
      throw error;
    }

    const batch = (data ?? []) as EventRow[];

    result.push(...batch);

    if (batch.length < size || signal.aborted) {
      return result;
    }
  }
}

export default function EventManager({ locale }: { locale: Locale }) {
  const t = copy[locale];

  const today = getSofiaDate();

  const [rows, setRows] = useState<EventRow[]>([]);

  const [filter, setFilter] = useState<Filter>("all");

  const [search, setSearch] = useState("");

  const [reload, setReload] = useState(0);

  const [loaded, setLoaded] = useState<number | null>(null);

  const [loadError, setLoadError] = useState(false);

  const [editor, setEditor] = useState<{
    id: string | null;
    draft: Draft;
  } | null>(null);

  const [busy, setBusy] = useState(false);

  const [uploading, setUploading] = useState(false);

  const [message, setMessage] = useState("");

  const [messageError, setMessageError] = useState(false);

  const [formError, setFormError] = useState("");

  const [archiveId, setArchiveId] = useState<string | null>(null);

  const [bookingEvent, setBookingEvent] = useState<EventRow | null>(null);

  const [bookingPage, setBookingPage] = useState(0);

  const [bookingReload, setBookingReload] = useState(0);

  const [bookingResult, setBookingResult] = useState<BookingResult | null>(
    null,
  );

  const editorRef = useRef<HTMLElement>(null);

  const bookingsRef = useRef<HTMLElement>(null);

  const bookingId = bookingEvent?.id ?? null;

  const bookingKey = `${bookingId}:${bookingPage}:${bookingReload}`;

  const ready = loaded === reload;

  const locked = busy || uploading;

  const editorOpen = editor !== null;

  useEffect(() => {
    const controller = new AbortController();

    void listEvents(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) {
          return;
        }

        setRows(data);
        setLoadError(false);
        setLoaded(reload);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Event list error:", error);

        setLoadError(true);
        setLoaded(reload);
      });

    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (!bookingId) {
      return;
    }

    const controller = new AbortController();

    async function loadBookings() {
      const supabase = createClient();

      const { data, error, count } = await supabase
        .from("reservations")
        .select(
          "id,guest_name,reservation_date,reservation_time,guests,status,phone,email",
          {
            count: "exact",
          },
        )
        .eq("event_id", bookingId)
        .order("reservation_date")
        .order("reservation_time")
        .order("id")
        .range(bookingPage * PAGE_SIZE, (bookingPage + 1) * PAGE_SIZE - 1)
        .abortSignal(controller.signal);

      if (error) {
        throw error;
      }

      return {
        key: bookingKey,
        rows: (data ?? []) as Booking[],
        total: count ?? 0,
        failed: false,
      };
    }

    void loadBookings()
      .then((result) => {
        if (!controller.signal.aborted) {
          setBookingResult(result);
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        console.error("Event reservations error:", error);

        setBookingResult({
          key: bookingKey,
          rows: [],
          total: 0,
          failed: true,
        });
      });

    return () => controller.abort();
  }, [bookingId, bookingKey, bookingPage]);

  const editorKey = editor ? (editor.id ?? "new") : null;

  useEffect(() => {
    if (editorKey !== null) {
      editorRef.current?.focus();
    }
  }, [editorKey]);

  function openEditor(row?: EventRow) {
    if (locked || editorOpen) {
      return;
    }

    setFormError("");
    setMessage("");
    setMessageError(false);
    setArchiveId(null);

    if (!row) {
      setEditor({
        id: null,
        draft: emptyDraft(),
      });

      return;
    }

    const { id, ...values } = row;

    setEditor({
      id,
      draft: {
        ...values,
        start_time: row.start_time?.slice(0, 5) ?? "",
      },
    });
  }

  function closeEditor() {
    if (locked) {
      return;
    }

    setEditor(null);
    setFormError("");
  }

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setEditor((current) =>
      current
        ? {
            ...current,
            draft: {
              ...current.draft,
              [key]: value,
            },
          }
        : null,
    );

    setFormError("");
  }

  function displayDate(value: string) {
    return new Intl.DateTimeFormat(locale === "bg" ? "bg-BG" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${value}T00:00:00Z`));
  }

  function eventTitle(row: EventRow) {
    return locale === "bg" ? row.title_bg : row.title_en;
  }

  const searchTerm = search.trim().toLowerCase();

  const filtered = rows
    .filter((row) => {
      if (filter === "archived" && !row.archived) {
        return false;
      }

      if (filter !== "all" && filter !== "archived" && row.archived) {
        return false;
      }

      if (filter === "upcoming" && (!row.published || row.event_date < today)) {
        return false;
      }

      if (filter === "past" && row.event_date >= today) {
        return false;
      }

      if (filter === "draft" && row.published) {
        return false;
      }

      return (
        !searchTerm ||
        [row.title_bg, row.title_en, row.slug, row.event_date].some((value) =>
          value.toLowerCase().includes(searchTerm),
        )
      );
    })
    .sort((a, b) => {
      const aUpcoming = !a.archived && a.event_date >= today;

      const bUpcoming = !b.archived && b.event_date >= today;

      if (aUpcoming !== bUpcoming) {
        return aUpcoming ? -1 : 1;
      }

      return aUpcoming
        ? a.event_date.localeCompare(b.event_date)
        : b.event_date.localeCompare(a.event_date);
    });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editor || locked) {
      return;
    }

    const draft = editor.draft;

    const slug = editor.id ? draft.slug : slugify(draft.slug || draft.title_en);

    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.event_date);

    if (
      !slug ||
      !validDate ||
      !draft.title_bg.trim() ||
      !draft.title_en.trim() ||
      !draft.label_bg.trim() ||
      !draft.label_en.trim() ||
      !isEventImageUrl(draft.image_url.trim())
    ) {
      setFormError(t.invalid);
      return;
    }

    const values = {
      slug,

      event_date: draft.event_date,

      start_time: draft.start_time || null,

      title_bg: draft.title_bg.trim(),

      title_en: draft.title_en.trim(),

      label_bg: draft.label_bg.trim(),

      label_en: draft.label_en.trim(),

      image_url: draft.image_url.trim(),

      image_position: draft.image_position,

      published: !draft.archived && draft.published,

      reservations_enabled: !draft.archived && draft.reservations_enabled,

      archived: draft.archived,
    };

    setBusy(true);
    setFormError("");
    setMessage("");
    setMessageError(false);

    try {
      const supabase = createClient();

      const query = editor.id
        ? supabase.from("restaurant_events").update(values).eq("id", editor.id)
        : supabase.from("restaurant_events").insert(values);

      const { data, error } = await query.select("id").single();

      if (error || !data) {
        setFormError(
          error?.code === "23505"
            ? t.duplicate
            : error?.message.includes("date cannot be changed")
              ? t.dateLocked
              : t.saveFailed,
        );

        return;
      }

      setEditor(null);
      setMessage(t.saved);

      setReload((current) => current + 1);
    } catch (error) {
      console.error("Event save error:", error);

      setFormError(t.saveFailed);
    } finally {
      setBusy(false);
    }
  }

  async function toggleArchive(row: EventRow) {
    if (locked || editorOpen) {
      return;
    }

    setBusy(true);
    setMessage("");
    setMessageError(false);
    setFormError("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("restaurant_events")
        .update({
          archived: !row.archived,
          published: false,
          reservations_enabled: false,
        })
        .eq("id", row.id)
        .select("id")
        .single();

      if (error || !data) {
        throw error ?? new Error("No row updated");
      }

      setArchiveId(null);

      setMessage(t.saved);

      setReload((current) => current + 1);
    } catch (error) {
      console.error("Archive error:", error);

      setMessage(t.saveFailed);
      setMessageError(true);
    } finally {
      setBusy(false);
    }
  }

  function showBookings(row: EventRow) {
    setBookingEvent(row);

    setBookingPage(0);

    setBookingReload((current) => current + 1);

    requestAnimationFrame(() => {
      bookingsRef.current?.focus({
        preventScroll: false,
      });
    });
  }

  const draft = editor?.draft;

  const activeBookingResult =
    bookingResult?.key === bookingKey ? bookingResult : null;

  return (
    <div className={adminStyles.content}>
      <div className={styles.manager}>
        <header className={styles.heading}>
          <div>
            <h1>{t.title}</h1>

            <p>{t.description}</p>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.secondary}
              disabled={locked || !ready}
              onClick={() => setReload((current) => current + 1)}
            >
              {t.refresh}
            </button>

            <button
              type="button"
              className={styles.primary}
              disabled={locked || editorOpen}
              onClick={() => openEditor()}
            >
              {t.add}

              <span aria-hidden="true"> +</span>
            </button>
          </div>
        </header>

        <p className={styles.help}>{t.homepage}</p>

        {message && (
          <p
            className={messageError ? styles.error : styles.notice}
            role={messageError ? "alert" : "status"}
          >
            {message}
          </p>
        )}

        {editor && draft && (
          <section
            className={styles.panel}
            ref={editorRef}
            tabIndex={-1}
            aria-labelledby="event-editor-title"
          >
            <div className={styles.panelHeading}>
              <h2 id="event-editor-title">{editor.id ? t.edit : t.create}</h2>

              <button
                type="button"
                className={styles.secondary}
                disabled={locked}
                onClick={closeEditor}
              >
                {t.close}
              </button>
            </div>

            <form onSubmit={save}>
              <fieldset disabled={locked} className={styles.fieldset}>
                <div className={styles.formGrid}>
                  <label>
                    {t.nameBg}

                    <input
                      value={draft.title_bg}
                      maxLength={120}
                      required
                      onChange={(event) =>
                        change("title_bg", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    {t.nameEn}

                    <input
                      value={draft.title_en}
                      maxLength={120}
                      required
                      onChange={(event) =>
                        change("title_en", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    {t.categoryBg}

                    <input
                      value={draft.label_bg}
                      maxLength={60}
                      required
                      onChange={(event) =>
                        change("label_bg", event.target.value)
                      }
                    />
                  </label>

                  <label>
                    {t.categoryEn}

                    <input
                      value={draft.label_en}
                      maxLength={60}
                      required
                      onChange={(event) =>
                        change("label_en", event.target.value)
                      }
                    />
                  </label>

                  <div className={styles.dateField}>
                    <AdminDatePicker
                      value={draft.event_date}
                      today={today}
                      locale={locale}
                      label={t.date}
                      onChange={(value) => change("event_date", value)}
                    />

                    {editor.id && <small>{t.dateLocked}</small>}
                  </div>

                  <label>
                    {t.time}

                    <input
                      type="time"
                      value={draft.start_time}
                      onChange={(event) =>
                        change("start_time", event.target.value)
                      }
                    />

                    <small>{t.timeHelp}</small>
                  </label>

                  <label className={styles.full}>
                    {t.slug}

                    <input
                      value={draft.slug}
                      readOnly={Boolean(editor.id)}
                      placeholder={slugify(draft.title_en)}
                      maxLength={100}
                      onChange={(event) => change("slug", event.target.value)}
                    />

                    <small>{t.slugHelp}</small>
                  </label>

                  <div className={styles.full}>
                    <EventPhotoUpload
                      key={editor.id ?? "new"}
                      locale={locale}
                      value={draft.image_url}
                      disabled={locked}
                      onChange={(value) => change("image_url", value)}
                      onUploadingChange={setUploading}
                    />

                    {isEventImageUrl(draft.image_url.trim()) && (
                      <div className={styles.preview}>
                        <CloudinaryImage
                          src={draft.image_url.trim()}
                          alt={draft.title_bg || draft.title_en || ""}
                          fill
                          sizes="240px"
                          quality={70}
                          style={{
                            objectFit: "cover",
                            objectPosition:
                              draft.image_position === "kris"
                                ? "center 20%"
                                : "center",
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className={styles.full}>
                    <span className={styles.label}>{t.framing}</span>

                    <div
                      className={styles.filters}
                      role="group"
                      aria-label={t.framing}
                    >
                      <button
                        type="button"
                        aria-pressed={draft.image_position === "default"}
                        onClick={() => change("image_position", "default")}
                      >
                        {t.center}
                      </button>

                      <button
                        type="button"
                        aria-pressed={draft.image_position === "kris"}
                        onClick={() => change("image_position", "kris")}
                      >
                        {t.top}
                      </button>
                    </div>
                  </div>

                  {!draft.archived && (
                    <div className={styles.toggles}>
                      <label>
                        <input
                          type="checkbox"
                          checked={draft.published}
                          onChange={(event) =>
                            change("published", event.target.checked)
                          }
                        />

                        {t.show}
                      </label>

                      <label>
                        <input
                          type="checkbox"
                          checked={draft.reservations_enabled}
                          onChange={(event) =>
                            change("reservations_enabled", event.target.checked)
                          }
                        />

                        {t.booking}
                      </label>
                    </div>
                  )}
                </div>
              </fieldset>

              {formError && (
                <p className={styles.error} role="alert">
                  {formError}
                </p>
              )}

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondary}
                  disabled={locked}
                  onClick={closeEditor}
                >
                  {t.cancel}
                </button>

                <button
                  type="submit"
                  className={styles.primary}
                  disabled={locked}
                >
                  {busy ? t.saving : editor.id ? t.save : t.create}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className={styles.panel} aria-labelledby="event-list-title">
          <div className={styles.panelHeading}>
            <h2 id="event-list-title">
              {t.list}

              <small>{ready && !loadError ? rows.length : ""}</small>
            </h2>

            <input
              className={styles.search}
              type="search"
              aria-label={t.search}
              placeholder={t.search}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div
            className={styles.filters}
            role="group"
            aria-label={locale === "bg" ? "Филтри" : "Filters"}
          >
            {FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {t[value]}
              </button>
            ))}
          </div>

          {!ready ? (
            <p className={styles.empty} role="status">
              {t.loading}
            </p>
          ) : loadError ? (
            <p className={styles.error} role="alert">
              {t.failed}
            </p>
          ) : filtered.length === 0 ? (
            <p className={styles.empty}>{t.empty}</p>
          ) : (
            <div className={styles.grid}>
              {filtered.map((row, index) => (
                <article key={row.id} className={styles.card}>
                  <div className={styles.photo}>
                    <CloudinaryImage
                      src={row.image_url}
                      alt={eventTitle(row)}
                      fill
                      sizes="(max-width: 700px) 85vw, 320px"
                      quality={70}
                      loading={index < 4 ? "eager" : "lazy"}
                      decoding="async"
                      style={{
                        objectFit: "cover",
                        objectPosition:
                          row.image_position === "kris"
                            ? "center 20%"
                            : "center",
                      }}
                    />
                  </div>

                  <div className={styles.cardBody}>
                    <div className={styles.badges}>
                      <span
                        data-tone={
                          row.archived
                            ? "neutral"
                            : row.published
                              ? "green"
                              : "amber"
                        }
                      >
                        {row.archived
                          ? t.archived
                          : row.published
                            ? t.published
                            : t.draft}
                      </span>

                      {row.event_date < today && (
                        <span data-tone="neutral">{t.past}</span>
                      )}
                    </div>

                    <h3>{eventTitle(row)}</h3>

                    <p className={styles.date}>
                      {displayDate(row.event_date)}

                      {row.start_time ? ` · ${row.start_time.slice(0, 5)}` : ""}
                    </p>

                    <p className={styles.help}>
                      {row.published &&
                      row.reservations_enabled &&
                      !row.archived &&
                      row.event_date >= today
                        ? t.open
                        : t.closed}
                    </p>

                    <div className={styles.cardActions}>
                      <button
                        type="button"
                        className={styles.secondary}
                        disabled={locked || editorOpen}
                        onClick={() => openEditor(row)}
                      >
                        {locale === "bg" ? "Редакция" : "Edit"}
                      </button>

                      <button
                        type="button"
                        className={styles.secondary}
                        onClick={() => showBookings(row)}
                      >
                        {t.bookings}
                      </button>

                      <button
                        type="button"
                        className={styles.textButton}
                        disabled={locked || editorOpen}
                        onClick={() =>
                          row.archived
                            ? void toggleArchive(row)
                            : setArchiveId(row.id)
                        }
                      >
                        {row.archived ? t.restore : t.archive}
                      </button>
                    </div>

                    {archiveId === row.id && (
                      <div className={styles.confirm}>
                        <p>{t.archiveQuestion}</p>

                        <div className={styles.actions}>
                          <button
                            type="button"
                            className={styles.secondary}
                            disabled={locked}
                            onClick={() => setArchiveId(null)}
                          >
                            {t.cancel}
                          </button>

                          <button
                            type="button"
                            className={styles.primary}
                            disabled={locked || editorOpen}
                            onClick={() => void toggleArchive(row)}
                          >
                            {t.archive}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {bookingEvent && (
          <section
            className={styles.panel}
            ref={bookingsRef}
            tabIndex={-1}
            aria-labelledby="event-bookings-title"
          >
            <div className={styles.panelHeading}>
              <h2 id="event-bookings-title">
                {eventTitle(bookingEvent)}
                {" — "}
                {t.bookings}

                {activeBookingResult && !activeBookingResult.failed
                  ? ` (${activeBookingResult.total})`
                  : ""}
              </h2>

              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => setBookingReload((current) => current + 1)}
                >
                  {t.refresh}
                </button>

                <button
                  type="button"
                  className={styles.secondary}
                  onClick={() => setBookingEvent(null)}
                >
                  {t.close}
                </button>
              </div>
            </div>

            {!activeBookingResult ? (
              <p className={styles.empty} role="status">
                {t.loading}
              </p>
            ) : activeBookingResult.failed ? (
              <p className={styles.error} role="alert">
                {t.failed}
              </p>
            ) : activeBookingResult.rows.length === 0 ? (
              <p className={styles.empty}>{t.noBookings}</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>{t.guest}</th>
                      <th>{t.arrival}</th>
                      <th>{t.guests}</th>
                      <th>{t.status}</th>
                    </tr>
                  </thead>

                  <tbody>
                    {activeBookingResult.rows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.guest_name}</strong>

                          <small>{row.phone}</small>

                          <small>{row.email}</small>
                        </td>

                        <td>
                          {displayDate(row.reservation_date)}

                          <small>{row.reservation_time.slice(0, 5)}</small>
                        </td>

                        <td>{row.guests}</td>

                        <td>
                          {t[
                            row.status as
                              | "pending"
                              | "confirmed"
                              | "cancelled"
                              | "completed"
                          ] ?? row.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeBookingResult &&
              !activeBookingResult.failed &&
              activeBookingResult.total > PAGE_SIZE && (
                <div className={styles.formActions}>
                  <button
                    type="button"
                    className={styles.secondary}
                    disabled={bookingPage === 0}
                    onClick={() => setBookingPage((current) => current - 1)}
                  >
                    {t.previous}
                  </button>

                  <span>
                    {bookingPage + 1}
                    {" / "}
                    {Math.ceil(activeBookingResult.total / PAGE_SIZE)}
                  </span>

                  <button
                    type="button"
                    className={styles.secondary}
                    disabled={
                      (bookingPage + 1) * PAGE_SIZE >= activeBookingResult.total
                    }
                    onClick={() => setBookingPage((current) => current + 1)}
                  >
                    {t.next}
                  </button>
                </div>
              )}
          </section>
        )}
      </div>
    </div>
  );
}

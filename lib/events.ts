export type EventLocale = "bg" | "en";

export type ReservationSelection = {
  date: string;
  event: string;
};

export type EventRow = {
  id: string;
  slug: string;
  event_date: string;
  start_time: string | null;
  title_bg: string;
  title_en: string;
  label_bg: string;
  label_en: string;
  image_url: string;
  image_position: "default" | "kris";
  published: boolean;
  reservations_enabled: boolean;
  archived: boolean;
};

export type UpcomingEvent = {
  id: string;
  slug: string;
  reservationDate: string;
  startTime: string | null;
  image: string;
  imagePosition: "default" | "kris";
  reservationsEnabled: boolean;

  bg: {
    title: string;
    label: string;
  };

  en: {
    title: string;
    label: string;
  };
};

export const EVENT_IMAGE_BUCKET = "event-images";

export const EVENT_FIELDS =
  "id,slug,event_date,start_time,title_bg,title_en,label_bg,label_en,image_url,image_position,published,reservations_enabled,archived";

export function toUpcomingEvent(row: EventRow): UpcomingEvent {
  return {
    id: row.id,
    slug: row.slug,
    reservationDate: row.event_date,
    startTime: row.start_time?.slice(0, 5) ?? null,
    image: row.image_url,
    imagePosition: row.image_position,
    reservationsEnabled: row.reservations_enabled,

    bg: {
      title: row.title_bg,
      label: row.label_bg,
    },

    en: {
      title: row.title_en,
      label: row.label_en,
    },
  };
}

const sofiaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Sofia",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getSofiaDate(now = new Date()): string {
  const parts = sofiaDateFormatter.formatToParts(now);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function isSupabaseEventImageUrl(value: string) {
  return /^https:\/\/cfisagnehyutxgduompu\.supabase\.co\/storage\/v1\/object\/public\/event-images\/[0-9a-f-]{36}\.(jpg|webp)$/.test(
    value,
  );
}

export function isEventImageUrl(value: string) {
  if (value.length > 1000) {
    return false;
  }

  const isCloudinary =
    /^https:\/\/res\.cloudinary\.com\/(dznyfk4z6|mxjelcos)\/image\/upload\/v\d+\/[A-Za-z0-9_./%-]+\.(jpg|jpeg|png|webp|avif|heic|heif)$/i.test(
      value,
    );

  return isCloudinary || isSupabaseEventImageUrl(value);
}

export function readReservationSelection(
  params: Pick<URLSearchParams, "get">,
): ReservationSelection | null {
  const date = params.get("date");
  const event = params.get("event");

  return date === null && event === null
    ? null
    : {
        date: date ?? "",
        event: event ?? "",
      };
}

export function getReservationPath(
  locale: EventLocale,
  selection?: ReservationSelection | null,
): string {
  const path = `/${locale}/reservations`;

  if (!selection) {
    return path;
  }

  return `${path}?${new URLSearchParams(selection).toString()}`;
}

export function getReservationNote(
  event: UpcomingEvent | null,
  note: string,
): string | null {
  const eventNote = event
    ? `Събитие / Event: ${event.bg.title} / ${event.en.title}`
    : "";

  return [eventNote, note.trim()].filter(Boolean).join("\n") || null;
}

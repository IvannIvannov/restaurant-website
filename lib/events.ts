export type EventLocale = "bg" | "en";

export type ReservationSelection = {
  date: string;
  event: string;
};

const events = [
  {
    reservationDate: "2026-12-10",
    slug: "kris-siyana",
    image:
      "https://res.cloudinary.com/dznyfk4z6/image/upload/v1795178275/1778273826853817_wftys1.jpg",
    imagePosition: "kris",
    bg: {
      label: "Музика на живо",
      title: "Крис и Сияна",
    },
    en: {
      label: "Live music",
      title: "Kris & Siyana",
    },
  },
  {
    reservationDate: "2026-12-18",
    slug: "aris-zarimis",
    image:
      "https://res.cloudinary.com/dznyfk4z6/image/upload/v1795177646/469755063_122197107638165889_6318541981461741598_n_nnsj5x.webp",
    imagePosition: "default",
    bg: {
      label: "Музика на живо",
      title: "Арис Заримис",
    },
    en: {
      label: "Live music",
      title: "Aris Zarimis",
    },
  },
  {
    reservationDate: "2026-12-31",
    slug: "new-years-eve",
    image:
      "https://res.cloudinary.com/dznyfk4z6/image/upload/v1795178955/ca02825e-0b07-4194-9e89-3df6445c6dbf_mh5b1t.png",
    imagePosition: "default",
    bg: {
      label: "Специална вечер",
      title: "Новогодишна вечер",
    },
    en: {
      label: "Special evening",
      title: "New Year's Eve",
    },
  },
];

export type UpcomingEvent = (typeof events)[number];

const sofiaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Sofia",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getSofiaDate(now = new Date()): string {
  const parts = sofiaDateFormatter.formatToParts(now);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

export function getUpcomingEvents(now = new Date()): UpcomingEvent[] {
  const today = getSofiaDate(now);

  return events
    .filter((event) => event.reservationDate >= today)
    .sort((a, b) => a.reservationDate.localeCompare(b.reservationDate));
}

export function getReservationEvent(
  selection: ReservationSelection | null | undefined,
  now = new Date(),
): UpcomingEvent | null {
  if (!selection) {
    return null;
  }

  return (
    getUpcomingEvents(now).find(
      (event) =>
        event.slug === selection.event &&
        event.reservationDate === selection.date,
    ) ?? null
  );
}

export function readReservationSelection(
  params: Pick<URLSearchParams, "get">,
): ReservationSelection | null {
  const date = params.get("date");
  const event = params.get("event");

  if (date === null && event === null) {
    return null;
  }

  return {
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

  const params = new URLSearchParams({
    date: selection.date,
    event: selection.event,
  });

  return `${path}?${params.toString()}`;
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

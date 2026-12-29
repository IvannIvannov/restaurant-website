import Link from "next/link";

import Reveal from "./Reveal";
import CloudinaryImage from "./CloudinaryImage";

import { getReservationPath, type UpcomingEvent } from "../../lib/events";

import styles from "./upcoming-events.module.css";

type Locale = "bg" | "en";

type UpcomingEventsProps = {
  locale: Locale;
  upcomingEvents: UpcomingEvent[];
};

function formatEventDate(date: string) {
  return `${date.slice(8, 10)}.${date.slice(5, 7)}`;
}

const copy = {
  bg: {
    eyebrow: "Предстоящи събития",
    title: "Вечери, които си струва да очакваш",
    reserve: "Запази маса",
    closed: "Резервациите са затворени",
  },

  en: {
    eyebrow: "Upcoming events",
    title: "Evenings worth looking forward to",
    reserve: "Reserve a table",
    closed: "Reservations closed",
  },
};

const EVENT_IMAGE_SIZES =
  "(max-width: 420px) 82vw, " +
  "(max-width: 720px) min(78vw, 330px), " +
  "(max-width: 1000px) calc((100vw - 92px) / 3), " +
  "(max-width: 1392px) calc((100vw - 156px) / 3), " +
  "412px";

const TWO_EVENT_IMAGE_SIZES =
  "(max-width: 420px) 82vw, " +
  "(max-width: 720px) min(78vw, 330px), " +
  "(max-width: 1000px) calc((100vw - 76px) / 2), " +
  "(max-width: 1174px) calc((100vw - 134px) / 2), " +
  "520px";

const SINGLE_EVENT_IMAGE_SIZES =
  "(max-width: 456px) calc(100vw - 36px), " +
  "(max-width: 720px) 420px, " +
  "520px";

export default function UpcomingEvents({
  locale,
  upcomingEvents,
}: UpcomingEventsProps) {
  if (upcomingEvents.length === 0) {
    return null;
  }

  const t = copy[locale];

  const eventCount = upcomingEvents.length;

  const galleryClass =
    eventCount === 1
      ? styles.gallerySingle
      : eventCount === 2
        ? styles.galleryPair
        : "";

  const imageSizes =
    eventCount === 1
      ? SINGLE_EVENT_IMAGE_SIZES
      : eventCount === 2
        ? TWO_EVENT_IMAGE_SIZES
        : EVENT_IMAGE_SIZES;

  return (
    <section id="upcoming-events" className={styles.section}>
      <div className={styles.inner}>
        <Reveal amount={0.2}>
          <header className={styles.header}>
            <p className={styles.eyebrow}>{t.eyebrow}</p>

            <h2>{t.title}</h2>
          </header>
        </Reveal>

        <div className={`${styles.gallery} ${galleryClass}`}>
          {upcomingEvents.map((event, index) => {
            const translation = event[locale];

            const card = (
              <>
                <div className={styles.visual}>
                  <CloudinaryImage
                    src={event.image}
                    alt={translation.title}
                    fill
                    sizes={imageSizes}
                    quality={70}
                    loading="lazy"
                    decoding="async"
                    className={`${styles.image} ${
                      event.imagePosition === "kris" ? styles.krisImage : ""
                    }`}
                  />

                  <div className={styles.overlay} />

                  <div className={styles.hoverContent}>
                    <span>{translation.label}</span>

                    <p>{event.reservationsEnabled ? t.reserve : t.closed}</p>
                  </div>
                </div>

                <div className={styles.meta}>
                  <div className={styles.eventInfo}>
                    <span className={styles.label}>
                      {translation.label}

                      {event.startTime ? ` · ${event.startTime}` : ""}
                    </span>

                    <div className={styles.titleRow}>
                      <h3>{translation.title}</h3>

                      <time
                        className={styles.eventDate}
                        dateTime={event.reservationDate}
                      >
                        {formatEventDate(event.reservationDate)}
                      </time>
                    </div>
                  </div>

                  <span className={styles.arrow} aria-hidden="true">
                    {event.reservationsEnabled ? "↗" : "–"}
                  </span>
                </div>
              </>
            );

            return (
              <Reveal
                key={event.slug}
                className={styles.eventReveal}
                delay={index * 0.12}
                amount={0.12}
              >
                <article
                  className={`${styles.event} ${
                    eventCount === 3 && index === 1 ? styles.centerEvent : ""
                  }`}
                >
                  {event.reservationsEnabled ? (
                    <Link
                      href={getReservationPath(locale, {
                        date: event.reservationDate,
                        event: event.slug,
                      })}
                      className={styles.eventLink}
                      prefetch={false}
                    >
                      {card}
                    </Link>
                  ) : (
                    <div className={styles.eventLink}>
                      {card}

                      <p className={styles.label}>{t.closed}</p>
                    </div>
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

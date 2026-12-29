import Image from "next/image";
import Link from "next/link";

import type { ReactNode } from "react";

import styles from "./admin.module.css";

type Props = {
  locale: "bg" | "en";
  adminName: string;
  active: "reservations" | "events";
  children: ReactNode;
};

const LOGO_URL =
  "https://res.cloudinary.com/dznyfk4z6/image/upload/c_limit,w_320/q_auto:good/f_auto/v1795081820/MAZU_Bar_Restaurant_Logo_eiqi6g.png";

export default function AdminShell({
  locale,
  adminName,
  active,
  children,
}: Props) {
  const bg = locale === "bg";

  const base = `/${locale}/admin`;

  const langSuffix =
    active === "events" ? "/admin/events" : "/admin";

  const navClass = (selected: boolean) =>
    `${styles.navLink} ${selected ? styles.navActive : ""}`;

  return (
    <main className={styles.main}>
      <aside className={styles.sidebar}>
        <Link
          href={`/${locale}`}
          className={styles.brand}
          prefetch={false}
        >
          <Image
            src={LOGO_URL}
            alt="MAZU Bar Restaurant"
            width={320}
            height={320}
            unoptimized
            loading="eager"
            className={styles.brandLogo}
          />
        </Link>

        <nav
          className={styles.nav}
          aria-label={
            bg ? "Служебна навигация" : "Staff navigation"
          }
        >
          <Link
            href={
              active === "reservations"
                ? "#overview"
                : `${base}#overview`
            }
            className={styles.navLink}
            prefetch={false}
          >
            <span aria-hidden="true">▦</span>

            {bg ? "Обзор" : "Overview"}
          </Link>

          <Link
            href={
              active === "reservations"
                ? "#reservations"
                : `${base}#reservations`
            }
            className={navClass(active === "reservations")}
            aria-current={
              active === "reservations" ? "page" : undefined
            }
            prefetch={false}
          >
            <span aria-hidden="true">☷</span>

            {bg ? "Резервации" : "Reservations"}
          </Link>

          <Link
            href={`${base}/events`}
            className={navClass(active === "events")}
            aria-current={
              active === "events" ? "page" : undefined
            }
            prefetch={false}
          >
            <span aria-hidden="true">◇</span>

            {bg ? "Събития" : "Events"}
          </Link>
        </nav>

        <div className={styles.sidebarBottom}>
          <Link
            className={styles.navLink}
            href={`/${locale}/account`}
            prefetch={false}
          >
            <span aria-hidden="true">○</span>

            {bg ? "Моят профил" : "My account"}
          </Link>

          <Link
            className={styles.navLink}
            href={`/${locale}`}
            prefetch={false}
          >
            <span
              className={styles.externalMark}
              aria-hidden="true"
            />

            {bg ? "Към сайта" : "View website"}
          </Link>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarTitle}>
            {bg
              ? "Управление на ресторанта"
              : "Restaurant management"}
          </div>

          <div className={styles.topbarActions}>
            <nav
              className={styles.languages}
              aria-label={bg ? "Език" : "Language"}
            >
              <Link
                href={`/bg${langSuffix}`}
                aria-current={bg ? "page" : undefined}
                prefetch={false}
              >
                BG
              </Link>

              <Link
                href={`/en${langSuffix}`}
                aria-current={!bg ? "page" : undefined}
                prefetch={false}
              >
                EN
              </Link>
            </nav>

            <Link
              href={`/${locale}/account`}
              className={styles.identity}
              prefetch={false}
            >
              <span
                className={styles.avatar}
                aria-hidden="true"
              >
                {(adminName.trim()[0] || "M").toUpperCase()}
              </span>

              <span className={styles.identityText}>
                <strong>
                  {adminName ||
                    (bg ? "Администратор" : "Administrator")}
                </strong>

                <small>
                  {bg ? "Администратор" : "Administrator"}
                </small>
              </span>
            </Link>
          </div>
        </header>

        {children}
      </div>
    </main>
  );
}
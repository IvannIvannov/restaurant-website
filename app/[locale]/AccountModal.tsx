"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createClient } from "../../lib/supabase/client";

import styles from "./account-modal.module.css";

type Locale = "bg" | "en";

type Status = "pending" | "confirmed" | "cancelled" | "completed";

type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
};

type Reservation = {
  id: string;
  reservation_date: string;
  reservation_time: string;
  guests: number;
  seating_preference: "inside" | "outside" | "none";
  status: Status;
};

type Props = {
  locale: Locale;
  isOpen: boolean;
  onClose: () => void;
  onLoggedOut: () => void;
};

const copy = {
  bg: {
    title: "Моят акаунт",
    description: "Управлявай личните си данни и резервациите си.",
    close: "Затвори",

    personalInfo: "Лични данни",
    name: "Име",
    email: "Имейл",
    phone: "Телефон",
    customer: "Клиент",
    admin: "Администратор",
    adminPanel: "Административен панел",
    noPhone: "Не е добавен",

    edit: "Редактирай",
    save: "Запази промените",
    saving: "Запазване…",
    cancel: "Отказ",

    reservations: "Моите резервации",
    reserve: "Запази маса",

    empty: "Нямаш предстоящи резервации",
    emptyText: "Новите ти резервации ще се появяват тук.",

    guests: "Гости",
    seating: "Зона",
    inside: "Вътре",
    outside: "Вън",
    none: "Без предпочитание",

    pending: "Очаква потвърждение",
    confirmed: "Потвърдена",
    cancelled: "Отказана",
    completed: "Завършена",

    cancelBooking: "Откажи резервацията",
    cancelling: "Отказване…",
    confirm: "Сигурни ли сте, че искате да откажете тази резервация?",

    updated: "Профилът е обновен успешно.",
    cancelledMessage: "Резервацията е отказана.",

    loadError: "Неуспешно зареждане на профила.",
    reservationError: "Резервациите не могат да бъдат заредени.",
    saveError: "Неуспешно обновяване на профила.",
    cancelError: "Резервацията не можа да бъде отказана.",

    logout: "Изход",
    loggingOut: "Излизане…",
    logoutError: "Неуспешно излизане.",

    loading: "Зареждане на профила…",
  },

  en: {
    title: "My account",
    description: "Manage your personal details and reservations.",
    close: "Close",

    personalInfo: "Personal information",
    name: "Name",
    email: "Email",
    phone: "Phone",
    customer: "Customer",
    admin: "Administrator",
    adminPanel: "Admin dashboard",
    noPhone: "Not added",

    edit: "Edit",
    save: "Save changes",
    saving: "Saving…",
    cancel: "Cancel",

    reservations: "My reservations",
    reserve: "Reserve a table",

    empty: "No upcoming reservations",
    emptyText: "Your new reservations will appear here.",

    guests: "Guests",
    seating: "Seating",
    inside: "Inside",
    outside: "Outside",
    none: "No preference",

    pending: "Pending confirmation",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    completed: "Completed",

    cancelBooking: "Cancel reservation",
    cancelling: "Cancelling…",
    confirm: "Are you sure you want to cancel this reservation?",

    updated: "Profile updated successfully.",
    cancelledMessage: "Your reservation has been cancelled.",

    loadError: "Unable to load your profile.",
    reservationError: "Unable to load your reservations.",
    saveError: "Unable to update your profile.",
    cancelError: "The reservation could not be cancelled.",

    logout: "Log out",
    loggingOut: "Logging out…",
    logoutError: "Unable to sign out.",

    loading: "Loading your account…",
  },
};

export default function AccountModal(props: Props) {
  return props.isOpen ? <AccountDialog key={props.locale} {...props} /> : null;
}

function AccountDialog({ locale, onClose, onLoggedOut }: Props) {
  const t = copy[locale];

  const dialogRef = useRef<HTMLDialogElement>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");

  const [reservations, setReservations] = useState<Reservation[] | null>(null);

  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Native dialog and scroll management.

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;

    dialog.showModal();

    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();

      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Load profile and reservations.

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw authError ?? new Error("Missing user");
        }

        const today = new Date().toISOString().slice(0, 10);

        const [profileResult, bookingResult] = await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, phone, role")
            .eq("id", user.id)
            .single(),

          supabase
            .from("reservations")
            .select(
              "id, reservation_date, reservation_time, guests, seating_preference, status",
            )
            .eq("user_id", user.id)
            .gte("reservation_date", today)
            .order("reservation_date", { ascending: true })
            .order("reservation_time", { ascending: true }),
        ]);

        if (!active) return;

        if (profileResult.error) {
          throw profileResult.error;
        }

        setProfile(profileResult.data);

        setEmail(user.email ?? "");

        setReservations(
          bookingResult.error ? null : (bookingResult.data ?? []),
        );
      } catch {
        if (active) {
          setError(t.loadError);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [t.loadError]);

  // Update personal information.

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!profile || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data, error: saveError } = await createClient()
        .from("profiles")
        .update({
          full_name: name.trim(),
          phone: phone.trim() || null,
        })
        .eq("id", profile.id)
        .select("id, full_name, phone, role")
        .single();

      if (saveError) {
        throw saveError;
      }

      setProfile(data);
      setEditing(false);
      setMessage(t.updated);
    } catch {
      setError(t.saveError);
    } finally {
      setSaving(false);
    }
  }

  // Cancel an existing reservation.

  async function cancelReservation(id: string) {
    if (cancellingId || !window.confirm(t.confirm)) {
      return;
    }

    setCancellingId(id);
    setError("");
    setMessage("");

    try {
      const { error: rpcError } = await createClient().rpc(
        "cancel_own_reservation",
        {
          reservation_id: id,
        },
      );

      if (rpcError) {
        throw rpcError;
      }

      setReservations(
        (current) =>
          current?.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: "cancelled",
                }
              : item,
          ) ?? null,
      );

      setMessage(t.cancelledMessage);
    } catch {
      setError(t.cancelError);
    } finally {
      setCancellingId(null);
    }
  }

  // Sign out.

  async function logout() {
    setLoggingOut(true);
    setError("");
    setMessage("");

    try {
      const { error: logoutError } = await createClient().auth.signOut();

      if (logoutError) {
        throw logoutError;
      }

      onClose();
      onLoggedOut();
    } catch {
      setError(t.logoutError);
    } finally {
      setLoggingOut(false);
    }
  }

  const initials = (profile?.full_name?.trim() || email || "MA")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="account-modal-title"
      onCancel={(event) => {
        event.preventDefault();

        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const rect = event.currentTarget.getBoundingClientRect();

        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        ) {
          onClose();
        }
      }}
    >
      <header className={styles.header}>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label={t.close}
        >
          ×
        </button>

        <h2 id="account-modal-title">{t.title}</h2>

        <p>{t.description}</p>
      </header>

      <div className={styles.body} aria-busy={loading}>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className={styles.success} role="status">
            {message}
          </p>
        )}

        {loading ? (
          <p className={styles.loading} role="status">
            {t.loading}
          </p>
        ) : profile ? (
          <div className={styles.grid}>
            {/* PERSONAL INFORMATION */}

            <section className={styles.card}>
              <div className={styles.identity}>
                <div className={styles.avatar} aria-hidden="true">
                  {initials}
                </div>

                <div className={styles.identityText}>
                  <strong>{profile.full_name || email}</strong>

                  <span>{profile.role === "admin" ? t.admin : t.customer}</span>
                </div>
              </div>

              <div className={styles.sectionHeader}>
                <h3>{t.personalInfo}</h3>

                {!editing && (
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => {
                      setName(profile.full_name ?? "");
                      setPhone(profile.phone ?? "");
                      setEditing(true);
                    }}
                  >
                    {t.edit}
                  </button>
                )}
              </div>

              {editing ? (
                <form className={styles.form} onSubmit={saveProfile}>
                  <label>
                    {t.name}

                    <input
                      type="text"
                      autoComplete="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      disabled={saving}
                    />
                  </label>

                  <label>
                    {t.phone}

                    <input
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      disabled={saving}
                    />
                  </label>

                  <div className={styles.formActions}>
                    <button
                      type="button"
                      className={styles.secondary}
                      disabled={saving}
                      onClick={() => setEditing(false)}
                    >
                      {t.cancel}
                    </button>

                    <button
                      type="submit"
                      className={styles.primary}
                      disabled={saving}
                    >
                      {saving ? t.saving : t.save}
                    </button>
                  </div>
                </form>
              ) : (
                <dl className={styles.details}>
                  <div>
                    <dt>{t.name}</dt>
                    <dd>{profile.full_name || "—"}</dd>
                  </div>

                  <div>
                    <dt>{t.email}</dt>
                    <dd>{email || "—"}</dd>
                  </div>

                  <div>
                    <dt>{t.phone}</dt>
                    <dd>{profile.phone || t.noPhone}</dd>
                  </div>
                </dl>
              )}
            </section>

            {/* RESERVATIONS */}

            <section className={styles.card}>
              <div className={styles.sectionHeader}>
                <h3>{t.reservations}</h3>

                <Link
                  className={styles.primary}
                  href={`/${locale}/reservations`}
                  prefetch={false}
                  onClick={onClose}
                >
                  {t.reserve}

                  <span aria-hidden="true">→</span>
                </Link>
              </div>

              {reservations === null ? (
                <p className={styles.error} role="alert">
                  {t.reservationError}
                </p>
              ) : reservations.length === 0 ? (
                <div className={styles.empty}>
                  <span className={styles.calendarIcon} aria-hidden="true" />

                  <h4>{t.empty}</h4>

                  <p>{t.emptyText}</p>
                </div>
              ) : (
                <div className={styles.bookingList}>
                  {reservations.map((item) => (
                    <article key={item.id} className={styles.booking}>
                      <div className={styles.bookingTop}>
                        <div>
                          <time
                            className={styles.date}
                            dateTime={item.reservation_date}
                          >
                            {new Date(
                              item.reservation_date + "T12:00:00",
                            ).toLocaleDateString(
                              locale === "bg" ? "bg-BG" : "en-GB",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </time>

                          <span className={styles.time}>
                            {item.reservation_time.slice(0, 5)}
                          </span>
                        </div>

                        <span
                          className={`${styles.status} ${styles[item.status]}`}
                        >
                          {t[item.status]}
                        </span>
                      </div>

                      <dl className={styles.bookingDetails}>
                        <div>
                          <dt>{t.guests}</dt>
                          <dd>{item.guests}</dd>
                        </div>

                        <div>
                          <dt>{t.seating}</dt>
                          <dd>{t[item.seating_preference]}</dd>
                        </div>
                      </dl>

                      {(item.status === "pending" ||
                        item.status === "confirmed") && (
                        <button
                          className={styles.cancelBooking}
                          type="button"
                          disabled={cancellingId !== null}
                          onClick={() => void cancelReservation(item.id)}
                        >
                          {cancellingId === item.id
                            ? t.cancelling
                            : t.cancelBooking}
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}

        {/* FOOTER ACTIONS */}

        {!loading && (
          <footer className={styles.footer}>
            {profile?.role === "admin" && (
              <Link
                className={styles.secondary}
                href={`/${locale}/admin`}
                prefetch={false}
                onClick={onClose}
              >
                {t.adminPanel}

                <span aria-hidden="true">→</span>
              </Link>
            )}

            <button
              type="button"
              className={styles.logout}
              disabled={loggingOut}
              onClick={() => void logout()}
            >
              {loggingOut ? t.loggingOut : t.logout}

              <span aria-hidden="true">→</span>
            </button>
          </footer>
        )}
      </div>
    </dialog>
  );
}

import Link from "next/link";

import { notFound, redirect } from "next/navigation";

import type { Metadata } from "next";

import { createClient } from "../../../../lib/supabase/server";

import AdminShell from "../AdminShell";
import EventManager from "../events/EventManager";

import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Event management",

  robots: {
    index: false,
    follow: false,
  },
};

type PageProps = {
  params: Promise<{
    locale: string;
  }>;
};

export default async function AdminEventsPage({ params }: PageProps) {
  const { locale } = await params;

  if (locale !== "bg" && locale !== "en") {
    notFound();
  }

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect(`/${locale}/login`);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role,full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return (
      <main className={styles.centerState}>
        <h1>
          {locale === "bg"
            ? "Нямаш достъп до административния панел."
            : "You do not have access to the admin panel."}
        </h1>

        <Link href={`/${locale}`}>
          {locale === "bg" ? "Към началната страница" : "Back to homepage"}
        </Link>
      </main>
    );
  }

  return (
    <AdminShell
      locale={locale}
      adminName={profile.full_name || ""}
      active="events"
    >
      <EventManager locale={locale} />
    </AdminShell>
  );
}

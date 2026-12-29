import { notFound, redirect } from "next/navigation";

import { getCurrentUser } from "../../../lib/supabase/server";
import { readReservationSelection } from "../../../lib/events";

import ReservationClient from "./ReservationClient";

type PageProps = {
  params: Promise<{
    locale: string;
  }>;

  searchParams: Promise<{
    date?: string | string[];
    event?: string | string[];
  }>;
};

export default async function ReservationsPage({
  params,
  searchParams,
}: PageProps) {
  const { locale } = await params;

  if (locale !== "bg" && locale !== "en") {
    notFound();
  }

  const query = await searchParams;

  const reservationParams = new URLSearchParams();

  if (typeof query.date === "string") {
    reservationParams.set("date", query.date);
  }

  if (typeof query.event === "string") {
    reservationParams.set("event", query.event);
  }

  const selection = readReservationSelection(reservationParams);
  const user = await getCurrentUser();

  if (!user) {
    reservationParams.set("auth", "login");
    reservationParams.set("booking", "1");

    redirect(`/${locale}?${reservationParams.toString()}`);
  }

  return (
    <ReservationClient
      key={selection ? `${selection.event}-${selection.date}` : "standard"}
      selection={selection}
    />
  );
}

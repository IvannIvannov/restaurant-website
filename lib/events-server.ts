import { createClient } from "./supabase/server";

import {
  EVENT_FIELDS,
  getSofiaDate,
  toUpcomingEvent,
  type EventRow,
  type UpcomingEvent,
} from "./events";

export async function getUpcomingEvents(): Promise<UpcomingEvent[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("restaurant_events")
    .select(EVENT_FIELDS)
    .eq("published", true)
    .eq("archived", false)
    .gte("event_date", getSofiaDate())
    .order("event_date")
    .order("start_time")
    .order("slug")
    .limit(3);

  if (error) {
    console.error("Could not load upcoming events:", error.message);

    return [];
  }

  return (data as EventRow[]).map(toUpcomingEvent);
}

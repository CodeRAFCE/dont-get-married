import "server-only";
import type { WeddingRecord } from "../models/wedding";

/** The wedding as the API returns it: `id` for `_id`, no internal counters. */
export type WeddingDto = {
  id: string;
  partnerOneName: string;
  partnerTwoName: string;
  title: string;
  /** `YYYY-MM-DD` */
  weddingDate: string;
  timezone: string;
  location: string | null;
  description: string | null;
  status: "active" | "archived";
};

export function toWeddingDto(wedding: WeddingRecord): WeddingDto {
  return {
    id: wedding._id.toString(),
    partnerOneName: wedding.partnerOneName,
    partnerTwoName: wedding.partnerTwoName,
    title: wedding.title,
    weddingDate: wedding.weddingDate,
    timezone: wedding.timezone,
    location: wedding.location ?? null,
    description: wedding.description ?? null,
    status: wedding.status,
  };
}

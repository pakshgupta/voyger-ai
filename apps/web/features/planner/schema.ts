import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { z } from "zod";

/** One plan is a single AI response; longer trips would be cut off. */
export const MAX_TRIP_DAYS = 14;
export const MAX_TRAVELERS = 20;

export const INTERESTS = [
  "Food",
  "Culture",
  "History",
  "Nature",
  "Adventure",
  "Relaxation",
  "Nightlife",
  "Shopping",
  "Photography",
  "Family",
] as const;

export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "INR",
  "JPY",
  "AUD",
  "CAD",
] as const;

/** Today as "yyyy-MM-dd" in the traveler's own calendar. */
export const todayISO = () => format(new Date(), "yyyy-MM-dd");

export const plannerSchema = z
  .object({
    destination: z
      .string()
      .trim()
      .min(2, "Tell Voyager where you'd like to go.")
      .max(120, "That's a bit long. Try a city or region."),
    startDate: z.string().min(1, "Pick a start date."),
    endDate: z.string().min(1, "Pick an end date."),
    travelers: z.number().int().min(1).max(MAX_TRAVELERS),
    /** Kept as text so an empty field means "no budget". */
    budget: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || (Number.isFinite(Number(v)) && Number(v) > 0),
        "Enter an amount above zero, or leave it blank.",
      ),
    currency: z.string().length(3),
    /** Optional: enables flight options. */
    origin: z
      .string()
      .trim()
      .max(120, "That's a bit long. Try a city or airport."),
    interests: z.array(z.string()).max(10),
  })
  .superRefine((data, ctx) => {
    if (!data.startDate || !data.endDate) return;

    if (data.startDate < todayISO()) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Choose a date from today onwards.",
      });
    }

    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "The trip can't end before it starts.",
      });
      return;
    }

    const days =
      differenceInCalendarDays(
        parseISO(data.endDate),
        parseISO(data.startDate),
      ) + 1;

    if (days > MAX_TRIP_DAYS) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: `Voyager plans up to ${MAX_TRIP_DAYS} days at a time.`,
      });
    }
  });

export type PlannerFormValues = z.infer<typeof plannerSchema>;

export const defaultFormValues: PlannerFormValues = {
  destination: "",
  startDate: "",
  endDate: "",
  travelers: 2,
  budget: "",
  currency: "USD",
  origin: "",
  interests: [],
};

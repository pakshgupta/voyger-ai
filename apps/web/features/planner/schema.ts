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

/**
 * Shown until the live list (GET /currencies, FreeCurrencyAPI) arrives, and
 * if it can't be fetched. INR first: most trips are planned in rupees.
 */
export const CURRENCIES = [
  "INR",
  "USD",
  "EUR",
  "GBP",
  "AUD",
  "CAD",
  "SGD",
  "THB",
  "MYR",
  "IDR",
  "JPY",
  "CHF",
  "NZD",
  "HKD",
  "CNY",
  "KRW",
] as const;

export const TRAVEL_MODES = [
  { id: "own_vehicle", label: "My car or bike" },
  { id: "bus", label: "Bus" },
  { id: "train", label: "Train" },
  { id: "flight", label: "Flight" },
  { id: "unsure", label: "Not sure yet" },
] as const;

export const STAY_TYPES = [
  { id: "hotel", label: "Hotel", hint: "Listed prices" },
  { id: "budget", label: "Budget stay", hint: "Hostels, homestays, guest houses" },
  { id: "none", label: "No stay needed", hint: "Day trips, or with friends and family" },
] as const;

export type TravelMode = (typeof TRAVEL_MODES)[number]["id"];
export type StayType = (typeof STAY_TYPES)[number]["id"];

/** Today as "yyyy-MM-dd" in the traveler's own calendar. */
export const todayISO = () => format(new Date(), "yyyy-MM-dd");

export const plannerSchema = z
  .object({
    destination: z
      .string()
      .trim()
      .min(2, "Tell Voyager where you'd like to go.")
      .max(120, "That's a bit long. Try a city or region."),
    /** Optional; blank lets Voyager name the trip. */
    tripName: z
      .string()
      .trim()
      .max(120, "Keep the name under 120 characters.")
      .refine(
        (v) => v === "" || v.length >= 3,
        "Use at least 3 characters, or leave it blank.",
      ),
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
    /** Where the trip starts: sets travel costs, and flights when flying. */
    origin: z
      .string()
      .trim()
      .min(2, "Where are you starting from? It shapes the budget.")
      .max(120, "That's a bit long. Try a city or town."),
    travelMode: z.enum(["own_vehicle", "bus", "train", "flight", "unsure"]),
    stayType: z.enum(["hotel", "budget", "none"]),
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
  tripName: "",
  startDate: "",
  endDate: "",
  travelers: 2,
  budget: "",
  currency: "INR",
  origin: "",
  travelMode: "unsure",
  stayType: "hotel",
  interests: [],
};

"use client";

const sections = [
  "Overview",
  "Today",
  "Weather",
  "Bookings",
  "Route",
  "Tips",
  "Reflection",
];

export function TripNavigation() {
  return (
    <nav className="sticky top-20 z-40 rounded-[28px] border bg-background/90 p-4 backdrop-blur-xl">
      <div className="flex gap-3 overflow-x-auto">
        {sections.map((section) => (
          <button
            key={section}
            className="rounded-full px-5 py-2 text-sm font-medium transition hover:bg-muted"
          >
            {section}
          </button>
        ))}
      </div>
    </nav>
  );
}

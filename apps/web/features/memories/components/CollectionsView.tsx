import { Camera, Coffee, Mountain, Sunset, Trees, Users } from "lucide-react";

import { Card } from "@/components/ui/card";

const collections = [
  {
    title: "Best Sunsets",
    icon: Sunset,
    count: 18,
  },
  {
    title: "Food Adventures",
    icon: Coffee,
    count: 42,
  },
  {
    title: "Peaceful Moments",
    icon: Trees,
    count: 23,
  },
  {
    title: "Moments with Friends",
    icon: Users,
    count: 15,
  },
  {
    title: "Nature Escapes",
    icon: Mountain,
    count: 21,
  },
  {
    title: "Best Photos",
    icon: Camera,
    count: 30,
  },
];

export function CollectionsView() {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {collections.map((collection) => {
        const Icon = collection.icon;

        return (
          <Card
            key={collection.title}
            className="group rounded-[30px] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="h-7 w-7" />
            </div>

            <h3 className="mt-6 text-2xl font-bold">{collection.title}</h3>

            <p className="mt-2 text-muted-foreground">
              AI grouped memories with similar emotions, places and experiences.
            </p>

            <div className="mt-6 text-3xl font-black text-primary">
              {collection.count}
            </div>

            <div className="text-sm text-muted-foreground">memories</div>
          </Card>
        );
      })}
    </div>
  );
}

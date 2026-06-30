import { Star, Utensils } from "lucide-react";
import Image from "next/image";

import { Card } from "@/components/ui/card";

import type { MemoryBookRestaurant } from "../types";

interface RestaurantListProps {
  restaurants: MemoryBookRestaurant[];
}

export function RestaurantList({ restaurants }: RestaurantListProps) {
  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Restaurants</h2>

        <p className="mt-2 text-muted-foreground">
          Places where this journey became unforgettable.
        </p>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {restaurants.map((restaurant) => (
          <Card key={restaurant.id} className="overflow-hidden rounded-[28px]">
            <div className="grid lg:grid-cols-[220px_1fr]">
              <div className="relative h-60">
                <Image
                  src={restaurant.image}
                  alt={restaurant.name}
                  fill
                  className="object-cover"
                />
              </div>

              <div className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center gap-2 text-primary">
                    <Utensils className="h-4 w-4" />

                    {restaurant.cuisine}
                  </div>

                  <h3 className="mt-3 text-2xl font-bold">{restaurant.name}</h3>
                </div>

                <div className="mt-8 flex items-center gap-2">
                  <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />

                  <span className="font-semibold">{restaurant.rating}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

import Image from "next/image";
import * as React from "react";

import { cn } from "@/lib/utils";
import { BaseCard } from "./BaseCard";

interface ImageCardProps extends React.HTMLAttributes<HTMLDivElement> {
  image: string;

  alt: string;

  title: string;

  subtitle?: string;

  badge?: React.ReactNode;

  footer?: React.ReactNode;

  imageHeight?: string;
}

export function ImageCard({
  image,
  alt,
  title,
  subtitle,
  badge,
  footer,
  imageHeight = "h-72",
  className,
  ...props
}: ImageCardProps) {
  return (
    <BaseCard
      hover
      padding="none"
      className={cn("overflow-hidden", className)}
      {...props}
    >
      <div className={cn("relative overflow-hidden", imageHeight)}>
        <Image
          src={image}
          alt={alt}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

        {badge && <div className="absolute left-5 top-5">{badge}</div>}

        <div className="absolute bottom-5 left-5 right-5 text-white">
          <h3 className="text-3xl font-bold">{title}</h3>

          {subtitle && <p className="mt-2 text-white/90">{subtitle}</p>}
        </div>
      </div>

      {footer && <div className="p-6">{footer}</div>}
    </BaseCard>
  );
}

interface GalleryCaptionProps {
  caption: string;
}

export function GalleryCaption({ caption }: GalleryCaptionProps) {
  return (
    <div className="mx-auto mt-6 max-w-3xl text-center">
      <p className="text-lg leading-8 text-white/90">{caption}</p>
    </div>
  );
}

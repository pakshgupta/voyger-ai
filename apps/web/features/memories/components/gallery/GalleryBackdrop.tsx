interface GalleryBackdropProps {
  onClose: () => void;
}

export function GalleryBackdrop({ onClose }: GalleryBackdropProps) {
  return (
    <button
      aria-label="Close gallery"
      onClick={onClose}
      className="absolute inset-0 bg-black/90 backdrop-blur-xl"
    />
  );
}

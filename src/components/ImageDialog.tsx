import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

type ImageDialogProps = {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
  label: string;
};

export function ImageDialog({ open, onClose, src, alt, label }: ImageDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="image-dialog"
      aria-label={label}
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <button type="button" className="dialog-close" onClick={onClose} aria-label="Close"><X /></button>
      {open && <img src={src} alt={alt} decoding="async" />}
    </dialog>
  );
}

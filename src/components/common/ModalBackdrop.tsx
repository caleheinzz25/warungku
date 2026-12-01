import { JSX } from "solid-js";

export interface ModalBackdropProps {
  isOpen: boolean;
  onClose: () => void;
  children: JSX.Element;
  maxWidth?: string;
  class?: string;
}

export function ModalBackdrop(props: ModalBackdropProps) {
  if (!props.isOpen) return null;

  return (
    <div
      class="wb-modal-backdrop"
      onClick={() => props.onClose()}
    >
      <div
        class={`wb-modal-card ${props.class || ""}`}
        style={props.maxWidth ? { "max-width": props.maxWidth } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {props.children}
      </div>
    </div>
  );
}

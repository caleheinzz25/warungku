import { Show, createSignal } from "solid-js";
import type { SembakoItem } from "../../types";

export interface ItemIconProps {
  type: SembakoItem["iconType"];
  imageUrl?: string;
  size?: number;
  class?: string;
}

export function ItemIcon(props: ItemIconProps) {
  const size = props.size || 20;
  const [imgError, setImgError] = createSignal(false);

  return (
    <div class={props.class || "item-icon-box"}>
      <Show
        when={props.imageUrl && !imgError()}
        fallback={
          <>
            {props.type === "rice" && (
              <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
                <circle cx="9" cy="9" r="1.8" fill="#0b6644" />
                <circle cx="15" cy="9" r="1.8" fill="#0b6644" />
                <circle cx="12" cy="12" r="1.8" fill="#0b6644" />
                <circle cx="9" cy="15" r="1.8" fill="#0b6644" />
                <circle cx="15" cy="15" r="1.8" fill="#0b6644" />
                <path
                  d="M12 5v2M12 17v2M5 12h2M17 12h2"
                  stroke="#0b6644"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            )}

            {props.type === "oil" && (
              <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3.5C12 3.5 6.5 10 6.5 14.5C6.5 17.5376 8.96243 20 12 20C15.0376 20 17.5 17.5376 17.5 14.5C17.5 10 12 3.5 12 3.5Z"
                  stroke="#9a3412"
                  stroke-width="2"
                  stroke-linejoin="round"
                />
              </svg>
            )}

            {props.type === "egg" && (
              <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 4C8.5 4 6.5 8.8 6.5 13.2C6.5 17.2 8.96 20 12 20C15.04 20 17.5 17.2 17.5 13.2C17.5 8.8 15.5 4 12 4Z"
                  stroke="#9a3412"
                  stroke-width="2"
                />
              </svg>
            )}

            {props.type === "sugar" && (
              <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
                <circle
                  cx="12"
                  cy="12"
                  r="7.5"
                  stroke="#0b6644"
                  stroke-width="2"
                  stroke-dasharray="18 4"
                />
                <circle cx="10" cy="11" r="1.2" fill="#0b6644" />
                <circle cx="14" cy="13" r="1.2" fill="#0b6644" />
                <circle cx="11" cy="15" r="1.2" fill="#0b6644" />
              </svg>
            )}

            {props.type === "soap" && (
              <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 3h6M12 3v4M7 7h10l1 13H6L7 7z"
                  stroke="#0369a1"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            )}

            {props.type === "custom" && (
              <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
                <circle
                  cx="12"
                  cy="12"
                  r="7.5"
                  stroke="#0b6644"
                  stroke-width="2"
                  stroke-dasharray="18 4"
                />
                <circle cx="10" cy="11" r="1.2" fill="#0b6644" />
                <circle cx="14" cy="13" r="1.2" fill="#0b6644" />
                <circle cx="11" cy="15" r="1.2" fill="#0b6644" />
              </svg>
            )}
          </>
        }
      >
        <img
          src={props.imageUrl}
          alt="Icon"
          onError={() => setImgError(true)}
          style={{
            width: `${size}px`,
            height: `${size}px`,
            "object-fit": "contain",
            "border-radius": "4px",
          }}
        />
      </Show>
    </div>
  );
}

/** What a kit's text field takes, whichever library draws it. */
import type { CSSProperties } from "vue";

/** The props of a kit's text field. @public */
export interface KitInputProps {
  value: string;
  type?:
    | "text"
    | "search"
    | "number"
    | "date"
    | "datetime-local"
    | "time"
    | "email"
    | "url"
    | "tel"
    | "textarea";
  disabled?: boolean;
  inputStyle?: CSSProperties;
  /** Takes the native field when it is mounted, and `null` when it goes. */
  inputRef?: (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  /** A class for the native field, beside the one its wrapper takes. */
  inputClass?: string;
}

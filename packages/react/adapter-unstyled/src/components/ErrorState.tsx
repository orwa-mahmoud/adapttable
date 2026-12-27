/** Load failure, with a retry. */
import type { KitErrorProps } from "@adapttable/react/adapter";

import type { DataTableClassNames } from "../types";

/** Inline error with optional retry. */
export function ErrorState({
  error,
  labels,
  onRetry,
  retrying,
  classNames,
}: Readonly<KitErrorProps & { classNames: DataTableClassNames }>) {
  return (
    <div role="alert" data-adapttable-part="error" className={classNames.error}>
      <strong>{labels.errorTitle}</strong>
      <p>{labels.errorMessage}</p>
      <small>{error.message}</small>
      {onRetry && (
        <button
          type="button"
          disabled={retrying}
          onClick={onRetry}
          data-adapttable-part="retry-button"
          className={classNames.retryButton}
        >
          {labels.retry}
        </button>
      )}
    </div>
  );
}

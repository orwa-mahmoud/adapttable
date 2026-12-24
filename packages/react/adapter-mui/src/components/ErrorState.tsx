/** Load failure, with a retry. */
import type { KitErrorProps } from "@adapttable/react/adapter";
import { Alert, Button } from "@mui/material";

/** Error alert. */
export function ErrorState({
  error,
  labels,
  onRetry,
  retrying,
}: Readonly<KitErrorProps>) {
  return (
    <Alert
      data-adapttable-part="error"
      severity="error"
      action={
        onRetry ? (
          <Button
            color="inherit"
            size="small"
            data-adapttable-part="retry-button"
            disabled={retrying}
            onClick={onRetry}
          >
            {labels.retry}
          </Button>
        ) : undefined
      }
    >
      <strong>{labels.errorTitle}</strong> — {error.message}
    </Alert>
  );
}

/** Load failure, with a retry. */
import type { KitErrorProps } from "@adapttable/react/adapter";
import { Alert, Button } from "antd";

/** Error banner with optional retry. */
export function ErrorState({
  error,
  labels,
  onRetry,
  retrying,
}: Readonly<KitErrorProps>) {
  return (
    <Alert
      data-adapttable-part="error"
      type="error"
      showIcon
      title={labels.errorTitle}
      description={error.message}
      action={
        onRetry ? (
          <Button
            size="small"
            danger
            data-adapttable-part="retry-button"
            disabled={retrying}
            onClick={onRetry}
          >
            {labels.retry}
          </Button>
        ) : undefined
      }
    />
  );
}

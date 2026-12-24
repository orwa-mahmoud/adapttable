/** Load failure, with a retry. */
import type { KitErrorProps } from "@adapttable/react/adapter";
import { Alert, Button } from "@chakra-ui/react";

/** Error alert with retry. */
export function ErrorState({
  error,
  labels,
  onRetry,
  retrying,
}: Readonly<KitErrorProps>) {
  return (
    <Alert.Root
      data-adapttable-part="error"
      role="alert"
      status="error"
      borderRadius="md"
    >
      <Alert.Indicator />
      <Alert.Content flex="1">
        <Alert.Title fontWeight="bold">{labels.errorTitle}</Alert.Title>
        <Alert.Description fontSize="sm">{error.message}</Alert.Description>
      </Alert.Content>
      {onRetry && (
        <Button
          size="sm"
          data-adapttable-part="retry-button"
          disabled={retrying}
          onClick={onRetry}
        >
          {labels.retry}
        </Button>
      )}
    </Alert.Root>
  );
}

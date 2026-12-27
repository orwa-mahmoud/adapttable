import { FilterDrawer } from "@adapttable/mantine";
import { MantineProvider } from "@mantine/core";
import type { ComponentProps } from "react";

/** The Feature Lab's options drawer. It arrives when a reader asks for it. */
export default function LabDrawer({
  dark,
  ...drawer
}: Readonly<ComponentProps<typeof FilterDrawer> & { dark: boolean }>) {
  return (
    <MantineProvider forceColorScheme={dark ? "dark" : "light"}>
      <FilterDrawer {...drawer} />
    </MantineProvider>
  );
}

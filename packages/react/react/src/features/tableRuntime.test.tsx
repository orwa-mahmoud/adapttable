import { resetDevWarnings } from "@adapttable/core/binding";
import { fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { NativeTable, type Person } from "../kit/nativeKit.test-utils";
import { densityChooser } from "./density";
import { commandPalette, contextMenu, print } from "./factories";
import { type FeatureProviderProps, useTableRuntime } from "./providers";
import type { StaticTableFeature } from "./tableFeature";
import { TABLE_RUNTIME_RENDER } from "./tableRuntime";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
  { id: "2", name: "Bob", team: "Web", age: 41, active: false, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];

/** A host's own provider: a button that reads the table when it is pressed. */
function CountProvider({
  children,
}: Readonly<FeatureProviderProps>): ReactNode {
  const runtime = useTableRuntime();
  const [count, setCount] = useState<number>();
  return (
    <>
      <button
        type="button"
        onClick={() => setCount(runtime.view()?.rows.length ?? 0)}
      >
        Count
      </button>
      <output>{count}</output>
      {children}
    </>
  );
}

const reader: StaticTableFeature = {
  id: "count",
  provider: { Provider: CountProvider },
};

describe("a host provider that reads the table", () => {
  const warn = vi.fn<(message: string) => void>();
  beforeEach(() => {
    resetDevWarnings();
    warn.mockReset();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const press = (feature: StaticTableFeature) => {
    render(<NativeTable rows={ROWS} columns={COLUMNS} composes={[feature]} />);
    fireEvent.click(screen.getByRole("button", { name: "Count" }));
    return warn.mock.calls.map(([message]) => message).join("\n");
  };

  it("reads the rows when its feature brings the runtime", () => {
    const said = press({ ...reader, renders: [TABLE_RUNTIME_RENDER] });
    expect(screen.getByText("2", { selector: "output" })).toBeInTheDocument();
    expect(said).not.toContain("useTableRuntime");
  });

  it("is told what to add when nothing brings it", () => {
    const said = press(reader);
    expect(said).toContain("useTableRuntime()");
    expect(said).toContain("TABLE_RUNTIME_RENDER");
  });

  it("reads the controls the table's features brought", () => {
    let view: ReturnType<ReturnType<typeof useTableRuntime>["view"]>;
    function ReadProvider({
      children,
    }: Readonly<FeatureProviderProps>): ReactNode {
      const runtime = useTableRuntime();
      return (
        <>
          <button type="button" onClick={() => (view = runtime.view())}>
            Read
          </button>
          {children}
        </>
      );
    }
    render(
      <NativeTable
        rows={ROWS}
        columns={COLUMNS}
        composes={[
          densityChooser(),
          commandPalette(),
          contextMenu(),
          print(() => undefined, { button: true }),
          {
            id: "read",
            provider: { Provider: ReadProvider },
            renders: [TABLE_RUNTIME_RENDER],
          },
        ]}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Read" }));
    expect(view?.rows).toHaveLength(2);
    expect(view).toMatchObject({
      density: expect.anything(),
      commandPalette: expect.anything(),
      contextMenu: expect.anything(),
      print: expect.anything(),
    });
    expect(view?.find).toBeUndefined();
  });
});

import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { useFrontendData, useServerData } from "@adapttable/react";
import { fireEvent, screen } from "@testing-library/react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `retryPart.test.tsx` suite: a failed load's Retry button.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function retryButtonTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table: DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    const columns = [{ key: "id" }];
    const failed = (isFetching: boolean) => {
      const refetch = vi.fn();
      function Failed() {
        const source = useFrontendData<{ id: string }>({
          data: [],
          columns,
          error: new Error("offline"),
          refetch,
          isFetching,
        });
        return (
          <DataTable
            source={source}
            columns={columns}
            rowKey={(row) => row.id}
          />
        );
      }
      render(<Failed />);
      return { refetch, retry: screen.getByRole("button", { name: "Retry" }) };
    };

    describe("a failed load's retry", () => {
      it("asks again from a button every kit names alike", () => {
        const { refetch, retry } = failed(false);
        expect(retry).toHaveAttribute("data-adapttable-part", "retry-button");
        expect(retry).toBeEnabled();
        fireEvent.click(retry);
        expect(refetch).toHaveBeenCalledOnce();
      });

      it.each([
        ["rows", false],
        ["cards", true],
      ] as const)(
        "stands under the %s an infinite list has loaded",
        (_, mobile) => {
          const refetch = vi.fn();
          const answer = { rows: [{ id: "Ada" }, { id: "Bea" }], total: 9 };
          function List() {
            const source = useServerData<{ id: string }>({
              ...answer,
              paginationMode: "infinite",
              error: new Error("offline"),
              onQueryChange: refetch,
              urlSync: false,
            });
            return (
              <DataTable
                source={source}
                columns={columns}
                rowKey={(row) => row.id}
                forceMobile={mobile}
                features={[kit.features.cards()]}
              />
            );
          }
          render(<List />);
          expect(screen.getByText("Ada")).toBeVisible();
          expect(screen.getByText("Bea")).toBeVisible();
          refetch.mockClear();
          fireEvent.click(screen.getByRole("button", { name: "Retry" }));
          expect(refetch).toHaveBeenCalledOnce();
        }
      );

      it("waits for the retry that is under way", () => {
        const { refetch, retry } = failed(true);
        expect(retry).toBeDisabled();
        fireEvent.click(retry);
        expect(refetch).not.toHaveBeenCalled();
      });
    });
  });
}

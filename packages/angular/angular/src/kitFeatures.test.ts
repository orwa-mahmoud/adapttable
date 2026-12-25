import { FILTER_ENGINE, FILTER_ENGINE_IMPL } from "@adapttable/core/binding";

import { injectExportCsv } from "./export/exportHandler";
import { withFeatureCode } from "./featureCode";
import { featureImplementation } from "./featureHost";
import {
  FEATURE_IMPLEMENTATIONS,
  type GroupingImplementation,
  type RowPinningImplementation,
  type RowReorderImplementation,
} from "./featureImplementations";
import { FIND_IN_TABLE_IMPLEMENTATION } from "./find/findInTableImplementation";
import { groupHeaders } from "./grouping/groupHeaders";
import { groupingModel } from "./grouping/groupingModel";
import {
  coreExportCsv,
  coreFilters,
  coreFindInTable,
  coreHeaderFilters,
} from "./kitFeatures";
import { rowPinningModel } from "./rows/rowPinningModel";
import { rowReorderModel } from "./rows/rowReorderModel";
import { withFeatureImplementation } from "./withFeatureImplementation";

describe("the code a feature brings", () => {
  it("files the complete built-in registry", () => {
    expect(featureImplementation([coreFilters([])], FILTER_ENGINE)).toBe(
      FILTER_ENGINE_IMPL
    );
  });

  it("finds nothing when no composed feature brings the key", () => {
    expect(
      featureImplementation([{ id: "column-menu" }], FILTER_ENGINE)
    ).toBeUndefined();
  });

  it("returns the implementation a later feature brings", () => {
    const replacement = { ...FILTER_ENGINE_IMPL };
    const later = withFeatureImplementation(
      { id: "custom-engine" },
      FILTER_ENGINE,
      replacement
    );
    expect(featureImplementation([coreFilters([]), later], FILTER_ENGINE)).toBe(
      replacement
    );
  });

  it("keeps the implementations a feature already carries", () => {
    const feature = withFeatureImplementation(
      coreFilters([]),
      FEATURE_IMPLEMENTATIONS.exportCsv,
      injectExportCsv
    );
    expect(featureImplementation([feature], FILTER_ENGINE)).toBe(
      FILTER_ENGINE_IMPL
    );
    expect(
      featureImplementation([feature], FEATURE_IMPLEMENTATIONS.exportCsv)
    ).toBe(injectExportCsv);
  });
});

describe("a host's own implementation of a built-in feature", () => {
  const KEYS = FEATURE_IMPLEMENTATIONS;

  it("comes with what runs it over the table and draws it", () => {
    const grouping = withFeatureImplementation(
      { id: "my-grouping" },
      KEYS.grouping,
      {} as GroupingImplementation
    );
    expect(featureImplementation([grouping], KEYS.groupingModel)).toBe(
      groupingModel
    );
    expect(featureImplementation([grouping], KEYS.groupHeaders)).toBe(
      groupHeaders
    );
    const reorder = withFeatureImplementation(
      { id: "my-reorder" },
      KEYS.rowReorder,
      {} as RowReorderImplementation
    );
    expect(featureImplementation([reorder], KEYS.rowReorderModel)).toBe(
      rowReorderModel
    );
    const pinning = withFeatureImplementation(
      { id: "my-pinning" },
      KEYS.rowPinning,
      {} as RowPinningImplementation
    );
    expect(featureImplementation([pinning], KEYS.rowPinningModel)).toBe(
      rowPinningModel
    );
  });

  it("keeps a model the host files with it", () => {
    const own: typeof groupingModel = () => undefined;
    const feature = withFeatureImplementation(
      withFeatureCode({ id: "my-grouping" }, KEYS.groupingModel, own),
      KEYS.grouping,
      {} as GroupingImplementation
    );
    expect(featureImplementation([feature], KEYS.groupingModel)).toBe(own);
    expect(featureImplementation([feature], KEYS.groupHeaders)).toBe(
      groupHeaders
    );
  });
});

describe("the core factories a kit extends", () => {
  it("bring the filter engine with filters and header filters", () => {
    expect(featureImplementation([coreFilters([])], FILTER_ENGINE)).toBe(
      FILTER_ENGINE_IMPL
    );
    expect(featureImplementation([coreHeaderFilters()], FILTER_ENGINE)).toBe(
      FILTER_ENGINE_IMPL
    );
  });

  it("bring the export with the export option the table reads", () => {
    const feature = coreExportCsv();
    expect(feature.apply?.({})).toMatchObject({ exportCsv: true });
    expect(
      featureImplementation([feature], FEATURE_IMPLEMENTATIONS.exportCsv)
    ).toBe(injectExportCsv);
  });

  it("bring find with the option that opens the bar", () => {
    const feature = coreFindInTable();
    expect(feature.apply?.({})).toMatchObject({ findInTable: true });
    expect(
      featureImplementation([feature], FEATURE_IMPLEMENTATIONS.findInTable)
    ).toBe(FIND_IN_TABLE_IMPLEMENTATION);
  });
});

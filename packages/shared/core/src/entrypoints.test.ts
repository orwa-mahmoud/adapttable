/**
 * Every published subpath is a promise about where a name lives.
 *
 * These modules hold no logic — they are the doors — so what has to be checked
 * is that each door opens and that the names behind it are the ones the export
 * map, the docs and the codemod send people to. A barrel that silently stops
 * forwarding a name breaks a consumer's import with no test failing anywhere
 * else, because every inner module still passes its own suite.
 */
import { describe, expect, it } from "vitest";

import * as binding from "./binding";
import * as bindingExports from "./bindingExports";
import * as conformance from "./conformance";
import * as editing from "./editing";
import * as engine from "./engine";
import * as formula from "./formula";
import * as grouping from "./grouping";
import * as main from "./index";
import * as pdf from "./pdf";
import * as pivot from "./pivot";
import * as query from "./query";
import * as selection from "./selection";
import * as stream from "./stream";
import * as xlsx from "./xlsx";

describe("@adapttable/core/conformance", () => {
  it("opens the suite and its scenario data, with no runner in it", () => {
    expect(typeof conformance.tableConformanceTests).toBe("function");
    expect(conformance.CONFORMANCE_ROWS.length).toBeGreaterThan(0);
    expect(conformance.CONFORMANCE_COLUMNS.length).toBeGreaterThan(0);
    expect(Object.keys(conformance).sort((a, b) => a.localeCompare(b))).toEqual(
      [
        "collectConformanceTests",
        "CONFORMANCE_COLUMNS",
        "CONFORMANCE_ROWS",
        "featureLifecycleConformanceTests",
        "savedViewConformanceTests",
        "tableConformanceTests",
      ]
    );
  });
});

describe("@adapttable/core/formula", () => {
  it("opens the formula builder and its evaluator", () => {
    expect(typeof formula.buildFormulaColumns).toBe("function");
    expect(typeof formula.evaluateFormula).toBe("function");
  });
});

describe("@adapttable/core/pivot", () => {
  it("opens the pivot model and the aggregators it reads", () => {
    expect(typeof pivot.pivot).toBe("function");
    expect(typeof pivot.isPivotReady).toBe("function");
    expect(pivot.PIVOT_ZONES.length).toBeGreaterThan(0);
  });
});

describe("@adapttable/core/query", () => {
  it("opens the URL codecs a query-tier host serializes with", () => {
    expect(typeof query.parseFilterTree).toBe("function");
    expect(typeof query.serializeFilterTree).toBe("function");
    expect(typeof query.serializeFormulaColumns).toBe("function");
  });
});

describe("@adapttable/core/stream", () => {
  it("opens the wire parser and the socket opener, and no React hook", () => {
    expect(typeof stream.parseRowPatchFrame).toBe("function");
    expect(typeof stream.openRowPatchStream).toBe("function");
    expect(Object.keys(stream).some((name) => name.startsWith("use"))).toBe(
      false
    );
  });
});

describe("the export writers", () => {
  it("opens xlsx behind its own subpath", () => {
    expect(typeof xlsx.buildTableXlsx).toBe("function");
    expect(typeof xlsx.xlsxWriter).toBe("function");
  });

  it("opens pdf behind its own subpath", () => {
    expect(typeof pdf.buildTablePdf).toBe("function");
    expect(typeof pdf.pdfWriter).toBe("function");
  });
});

describe("the binding barrel", () => {
  it("forwards the engine machinery a binding assembles a table from", () => {
    expect(typeof bindingExports.resolveContextTarget).toBe("function");
    expect(typeof bindingExports.contextMenuItems).toBe("function");
  });

  it("carries no React of its own", () => {
    for (const value of Object.values(bindingExports)) {
      expect(typeof value).not.toBe("symbol");
    }
    expect(Object.keys(bindingExports).length).toBeGreaterThan(0);
  });
});

describe("@adapttable/core/binding", () => {
  it("opens the adapter machinery the main entry marks for removal", () => {
    expect(typeof binding.columnGroupId).toBe("function");
    expect(typeof binding.insertExtraRows).toBe("function");
    expect(typeof binding.flattenColumnTree).toBe("function");
  });

  it("serves the binding machinery the main entry does not", () => {
    for (const name of ["columnGroupId", "insertExtraRows", "pinnedRowPart"]) {
      expect(typeof Reflect.get(binding, name)).toBe("function");
      expect(name in main).toBe(false);
    }
  });

  it("serves the Excel writer from its own entry only", () => {
    // The main entry must not reach the workbook code: an export that loads
    // the writer on demand would otherwise ship it with every table.
    expect(typeof xlsx.xlsxWriter).toBe("function");
    expect("xlsxWriter" in main).toBe(false);
    expect("buildTableXlsx" in main).toBe(false);
  });
});

describe("the focused domain entries", () => {
  it("serves the same engine the root serves", () => {
    expect(engine.createBasicTableEngine).toBe(main.createBasicTableEngine);
    expect(engine.createNeutralTable).toBe(main.createNeutralTable);
  });

  it("serves the grouped engine and the grouped incremental view off the main entry", () => {
    expect(typeof engine.createTableEngine).toBe("function");
    expect(typeof grouping.createIncrementalView).toBe("function");
    expect("createTableEngine" in main).toBe(false);
    expect("createIncrementalView" in main).toBe(false);
  });

  // Names a specialty entry owns. The root keeps the query and engine names.
  const SPECIALTY: Record<string, readonly string[]> = {
    editing: [
      "asBatchGesture",
      "asGesture",
      "createBatchEditStore",
      "createCellEditSession",
      "createEditHistory",
      "createRowEditStore",
      "editableCellController",
      "editorInputType",
      "editorSelectOptions",
      "editorValidationProps",
      "formatMultiDraft",
      "hasEditableColumns",
      "isCellEditable",
      "isRowContested",
      "liveRowChanged",
      "normalizeEditorOptions",
      "parseCellEditValue",
      "readCellValue",
      "resolveCellEditor",
      "resolveRowEditTrigger",
      "rowEditConflict",
      "rowEditControls",
    ],
    pivot: [
      "assignField",
      "availableFields",
      "EMPTY_PIVOT_CONFIG",
      "isPivotReady",
      "measureLabel",
      "moveField",
      "pivot",
      "PIVOT_BLANK",
      "PIVOT_ROW_COLUMN_KEY",
      "pivotLeafColumnKey",
      "pivotRowCaption",
      "removeField",
      "serverPivotResult",
      "setMeasureAgg",
    ],
    formula: [
      "buildFormulaColumns",
      "evaluateFormula",
      "FORMULA_BLANK",
      "FORMULA_ERRORS",
      "FORMULA_FUNCTIONS",
      "formulaBoolean",
      "formulaDisplay",
      "formulaError",
      "formulaNumber",
      "formulaRefs",
      "formulaSortValue",
      "formulaText",
      "isFormulaError",
      "parseFormula",
      "toFormulaValue",
    ],
    grouping: [
      "buildGroupedFlatModel",
      "formatGroupLabel",
      "groupAggregateEntries",
      "groupRowLayout",
      "groupSelectionState",
      "groupValueKey",
      "serializeGroupAggregateOverrides",
      "withGroupAggregateOverrides",
      "withQueryAggregateOverrides",
    ],
    stream: [
      "isStreamLive",
      "isStreamSettled",
      "openRowPatchStream",
      "parseRowPatchFrame",
    ],
    selection: ["createAllMatchingScope"],
  };
  const ENTRIES: Record<string, object> = {
    editing,
    pivot,
    formula,
    grouping,
    stream,
    selection,
  };

  it.each(Object.entries(SPECIALTY))(
    "serves the %s names on their own entry only",
    (entry, names) => {
      for (const name of names) {
        expect(Reflect.get(ENTRIES[entry] ?? {}, name), name).toBeDefined();
        expect(name in main, name).toBe(false);
      }
    }
  );

  it("leaves the incremental cache off the engine door", () => {
    expect("createIncrementalView" in engine).toBe(false);
    expect("attachIncrementalView" in engine).toBe(false);
  });
});

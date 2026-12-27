/** Schema pieces more than one command publishes. */
import type { JsonSchema } from "../types";

const DRAFT = "https://json-schema.org/draft/2020-12/schema";

/** A closed object schema. Pure, so an unused schema costs a bundle nothing. */
/*#__NO_SIDE_EFFECTS__*/
export function objectSchema(
  properties: Record<string, JsonSchema>,
  required: readonly string[] = []
): JsonSchema {
  return {
    $schema: DRAFT,
    type: "object",
    additionalProperties: false,
    properties,
    required,
  };
}

const REVISION: JsonSchema = { type: "integer", minimum: 1 };

/** A view change that names nothing but its new revision. */
export const OK_OUTPUT = objectSchema({
  ok: { type: "boolean", const: true },
  revision: REVISION,
});

/** A view change that also names what landed. */
/*#__NO_SIDE_EFFECTS__*/
export function okWith(properties: Record<string, JsonSchema>): JsonSchema {
  return objectSchema({
    ok: { type: "boolean", const: true },
    revision: REVISION,
    ...properties,
  });
}

/** One level of a sort: a column id and its direction. */
export const SORT_LEVEL: JsonSchema = objectSchema(
  {
    key: { type: "string" },
    dir: { type: "string", enum: ["asc", "desc"] },
  },
  ["key"]
);

/** A list of strings. */
export const STRING_LIST: JsonSchema = {
  type: "array",
  items: { type: "string" },
};

/** What every governed write returns. */
export const WRITE_RESULT = objectSchema({
  proposals: {
    type: "array",
    items: objectSchema({
      rowKey: { type: "string" },
      column: { type: "string" },
      before: {},
      after: {},
    }),
  },
  applied: { type: "boolean" },
  approval: {
    type: "string",
    enum: [
      "pending",
      "approved",
      "partial",
      "rejected",
      "cancelled",
      "not-required",
    ],
  },
  approvalReason: { type: "string" },
  results: {
    type: "array",
    items: objectSchema({
      rowKey: { type: "string" },
      column: { type: "string" },
      ok: { type: "boolean" },
      error: objectSchema({
        code: { type: "string" },
        message: { type: "string" },
      }),
    }),
  },
});

/** The scopes a row position is read in. */
export const SCOPE: JsonSchema = {
  type: "string",
  enum: ["visible", "page", "full"],
};

/** A non-empty string. */
export const ID: JsonSchema = { type: "string", minLength: 1 };

/** A list of non-empty strings. */
export const ID_LIST: JsonSchema = { type: "array", items: ID };

/** A 1-based row position. */
export const POSITION: JsonSchema = { type: "integer", minimum: 1 };

/** A row reference that carries the revision its position was read at. */
export const ROW_KEY_OR_POSITION = objectSchema({
  rowKey: ID,
  position: POSITION,
  scope: SCOPE,
  expectedRevision: REVISION,
});

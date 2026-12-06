/**
 * The row window the shell loads after the first paint.
 *
 * The kit already ships a module named `virtualize`. This file is the import
 * the shell waits on, so a test can delay that request without stopping the
 * table itself.
 */
export { virtualize } from "../specialized/virtualize";

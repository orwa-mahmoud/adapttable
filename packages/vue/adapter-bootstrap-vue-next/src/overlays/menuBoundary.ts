/**
 * Keeps a floating menu inside the window. The library asks whether the value
 * is an element while it is set up, which a server, having none, cannot answer;
 * nothing floats there.
 */
export const MENU_BOUNDARY: "viewport" | undefined =
  typeof Element === "undefined" ? undefined : "viewport";

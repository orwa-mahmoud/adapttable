/**
 * jsdom has no Fullscreen API: promote the element the way a browser does.
 *
 * @returns Takes the API away again.
 */
export function grantFullscreen(): () => void {
  const promoted: Element[] = [];
  Object.defineProperty(document, "fullscreenElement", {
    get: () => promoted.at(-1) ?? null,
    configurable: true,
  });
  Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
    value(this: HTMLElement) {
      promoted.push(this);
      document.dispatchEvent(new Event("fullscreenchange"));
      return Promise.resolve();
    },
    configurable: true,
  });
  return () => {
    Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
    Object.defineProperty(document, "fullscreenElement", {
      value: null,
      configurable: true,
    });
  };
}

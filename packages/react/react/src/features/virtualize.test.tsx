import { fireEvent, render, screen } from "@testing-library/react";
import { useMemo, useRef, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { KEYED_WINDOW_RENDER } from "../virtual/windowForwards";
import {
  extendFeature,
  FeatureProviders,
  FeatureSlot,
  useFeatureSlotFilled,
} from "./providers";
import { KEYED_WINDOW, type KeyedWindowSlotProps } from "./slotKeys";
import { applyTableFeatures, type TableFeature } from "./tableFeature";
import { virtualize } from "./virtualize";

/**
 * The window a kit that assembles its own body asks for.
 *
 * antd renders through its own table, so it cannot take `CHROME_BODY`; it asks
 * `KEYED_WINDOW` instead. Only `virtualize` fills it, which is what keeps
 * `@tanstack/react-virtual` out of a plain table's graph — so both answers
 * matter: the real window when the feature is composed, and every index when
 * it is not.
 */
const KEYS = ["a", "b", "c"];

function Asking() {
  const filled = useFeatureSlotFilled(KEYED_WINDOW);
  const props: KeyedWindowSlotProps = {
    keys: KEYS,
    enabled: false,
    estimateSize: 48,
    children: (window) => (
      <p data-testid="window" data-scroll={typeof window.scrollToIndex}>
        {filled ? "filled" : "empty"}:{window.indices.join(",")}:
        {String(window.paddingTop)}/{String(window.paddingBottom)}
      </p>
    ),
  };
  return filled ? (
    <FeatureSlot slot={KEYED_WINDOW} props={props} />
  ) : (
    props.children({
      enabled: false,
      indices: KEYS.map((_, index) => index),
      paddingTop: 0,
      paddingBottom: 0,
    })
  );
}

const mount = (features: readonly TableFeature[]) =>
  render(
    <FeatureProviders props={applyTableFeatures({ features })}>
      <Asking />
    </FeatureProviders>
  );

describe("virtualize fills the keyed window", () => {
  it("answers with a real window once the feature is composed", () => {
    mount([virtualize()]);
    // Windowing is off in this ask, so the real hook hands back every index —
    // what matters is that the hook, not the stand-in, produced it.
    expect(screen.getByTestId("window")).toHaveTextContent("filled:0,1,2:0/0");
    // …and the scroll a kit calls to bring an entry into it.
    expect(screen.getByTestId("window")).toHaveAttribute(
      "data-scroll",
      "function"
    );
  });

  it("leaves the slot empty without it, and the caller renders the lot", () => {
    mount([]);
    expect(screen.getByTestId("window")).toHaveTextContent("empty:0,1,2:0/0");
  });

  it("fills it from a feature of the kit's own that takes the window alone", () => {
    mount([extendFeature({ id: "kit-window" }, [KEYED_WINDOW_RENDER])]);
    expect(screen.getByTestId("window")).toHaveTextContent("filled:0,1,2:0/0");
  });

  it("carries the windowing knobs the factory was given", () => {
    const feature = virtualize({
      estimateRowSize: 72,
      virtualizeColumns: true,
    });
    expect(applyTableFeatures({ features: [feature] })).toMatchObject({
      virtualize: true,
      estimateRowSize: 72,
      virtualizeColumns: true,
    });
    expect(applyTableFeatures({ features: [virtualize(false)] })).toMatchObject(
      {
        virtualize: false,
      }
    );
  });
});

describe("a keyed window over a card list", () => {
  function CardList() {
    return (
      <FeatureSlot
        slot={KEYED_WINDOW}
        props={{
          // A card list is counted from its entries; the keys are not read.
          keys: [],
          cards: [{ key: "team", full: true }, { key: "a" }, { key: "b" }],
          enabled: false,
          estimateSize: 132,
          children: (window) => (
            <p data-testid="cards" data-scroll={typeof window.scrollToIndex}>
              {window.indices.join(",")}
            </p>
          ),
        }}
      />
    );
  }

  it("hands back every card, by its own index, while windowing is off", () => {
    render(
      <FeatureProviders
        props={applyTableFeatures({ features: [virtualize()] })}
      >
        <CardList />
      </FeatureProviders>
    );
    expect(screen.getByTestId("cards")).toHaveTextContent("0,1,2");
    expect(screen.getByTestId("cards")).toHaveAttribute(
      "data-scroll",
      "function"
    );
  });
});

describe("a windowed card list, two cards to a line", () => {
  const LINE = 100;
  const BOX = 400;
  const CARDS = Array.from({ length: 21 }, (_, index) => ({
    key: `card ${String(index)}`,
  }));
  const LINES = Math.ceil(CARDS.length / 2);

  // What a browser would have laid out, which jsdom does not.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(BOX);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(400);
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(BOX);
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(
      LINES * LINE
    );
    const real = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation((target) =>
      target.matches('[data-adapttable-part="cards"]')
        ? ({
            display: "grid",
            gridTemplateColumns: "200px 200px",
            rowGap: "0px",
          } as CSSStyleDeclaration)
        : real(target)
    );
    Element.prototype.scrollTo = function (this: Element, options) {
      if (typeof options === "object") this.scrollTop = options.top ?? 0;
    };
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, "scrollTo");
  });

  function Box({ onEndReached }: { readonly onEndReached: () => void }) {
    // State, as a table keeps it: the list draws again once its box is there.
    const [node, setNode] = useState<HTMLDivElement | null>(null);
    const box = useMemo(() => ({ current: node }), [node]);
    return (
      <div ref={setNode} data-testid="box">
        <FeatureSlot
          slot={KEYED_WINDOW}
          props={{
            keys: [],
            cards: CARDS,
            enabled: true,
            estimateSize: LINE,
            overscan: 0,
            listRoot: box,
            getScrollElement: () => box.current,
            onEndReached,
            children: (window) => (
              <div data-adapttable-part="cards">
                {window.indices.map((index) => (
                  <p key={index}>{CARDS[index]!.key}</p>
                ))}
                <button
                  type="button"
                  onClick={() => window.scrollToIndex?.(CARDS.length - 1)}
                >
                  Last
                </button>
              </div>
            ),
          }}
        />
      </div>
    );
  }

  it("scrolls to a card by its own place, and asks for more at the last one", () => {
    const onEndReached = vi.fn();
    render(
      <FeatureProviders
        props={applyTableFeatures({ features: [virtualize()] })}
      >
        <Box onEndReached={onEndReached} />
      </FeatureProviders>
    );
    expect(screen.getByText("card 0")).toBeInTheDocument();
    expect(screen.queryByText("card 20")).toBeNull();
    expect(onEndReached).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Last" }));
    const box = screen.getByTestId("box");
    expect(box.scrollTop).toBe(LINES * LINE - BOX);
    fireEvent.scroll(box);
    expect(screen.getByText("card 20")).toBeInTheDocument();
    expect(screen.queryByText("card 0")).toBeNull();
    // The last line holds one card: the end is counted in cards, not lines.
    expect(onEndReached).toHaveBeenCalled();
  });
});

/** Where the list starts on the page, and how far the page is scrolled. */
const LIST_TOP = 2000;
const SCROLLED = 2500;
const ENTRY = 50;

function PageList() {
  const root = useRef<HTMLDivElement | null>(null);
  const keys = Array.from({ length: 200 }, (_, index) => `k${String(index)}`);
  return (
    <div ref={root}>
      <FeatureSlot
        slot={KEYED_WINDOW}
        props={{
          keys,
          enabled: true,
          estimateSize: ENTRY,
          overscan: 0,
          listRoot: root,
          children: (window) => (
            <div data-adapttable-part="tbody" data-testid="list">
              {window.indices[0]}
            </div>
          ),
        }}
      />
    </div>
  );
}

describe("a page-scrolled keyed window", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.scrollY = 0;
  });

  it("measures where its list starts, so it covers the entries on screen", () => {
    window.scrollY = SCROLLED;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        const top =
          this.getAttribute("data-adapttable-part") === "tbody"
            ? LIST_TOP - window.scrollY
            : 0;
        return DOMRect.fromRect({ x: 0, y: top, width: 800, height: 0 });
      }
    );
    render(
      <FeatureProviders
        props={applyTableFeatures({ features: [virtualize()] })}
      >
        <PageList />
      </FeatureProviders>
    );
    // 500px into the list is entry 10; a window that thought the list began
    // at the top of the page would start at entry 50.
    expect(screen.getByTestId("list")).toHaveTextContent(
      String((SCROLLED - LIST_TOP) / ENTRY)
    );
  });
});

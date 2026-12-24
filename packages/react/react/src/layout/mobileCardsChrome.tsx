/**
 * The one mobile card list every React kit renders.
 *
 * The list, the virtual spacers and the summary card's place live here.
 * A kit fills the card slot with its own card element and the fields inside
 * it. The kit's public card list keeps the same props and forwards them here.
 *
 * The list is a grid: as many equal cards on a line as its own width allows.
 * Whatever is not a card (a spacer, a group heading, an extra row, the
 * summary) takes a line of its own.
 */

import { treeCardStyle } from "@adapttable/core";
import {
  CARD_LINE_ATTRIBUTE,
  cardListStyle,
  FULL_LINE_STYLE,
} from "@adapttable/core/binding";
import {
  type CSSProperties,
  type ElementType,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";

/**
 * The list elements a kit draws. Absent, the structure uses the native
 * element of that part.
 *
 * @public
 */
export interface MobileCardsHosts {
  /** The scroll region around the list. */
  readonly Section: ElementType;
  /** The card list. */
  readonly List: ElementType;
  /** One card, spacer or summary. */
  readonly Card: ElementType;
}

/**
 * Class names the structure itself writes.
 *
 * @public
 */
export interface MobileCardsChromeClassNames {
  /** The scroll region. */
  readonly scrollBox?: string;
  /** The card list. */
  readonly cards?: string;
  /** A virtual spacer. */
  readonly virtualSpacer?: string;
  /** One card. */
  readonly card?: string;
  /** The summary card. */
  readonly summaryCard?: string;
  /** One field row inside a card. */
  readonly cardRow?: string;
  /** A field's label. */
  readonly cardLabel?: string;
  /** A field's value. */
  readonly cardValue?: string;
}

/**
 * One card the structure places in the list.
 *
 * @public
 */
export interface MobileCardSlot {
  /** Stable key. */
  readonly key: string;
  /** Part name. Absent, the card has the card part. */
  readonly part?: string;
  /** Extra props for the card element, after the structure's own. */
  readonly props?: Record<string, unknown>;
  /** What the card shows. */
  readonly content: ReactNode;
  /**
   * Takes a whole line of the list: a group heading, an extra row, the
   * summary. A row's card says so in its own style instead.
   */
  readonly fullLine?: boolean;
  /** How deep a group heading is nested: its element steps in by it. */
  readonly level?: number;
  /**
   * The line this slot begins, in a list windowed by lines. With it, the
   * slot's element carries the line and is the one measured.
   */
  readonly line?: number;
  /** The window's measure callback for that line. */
  readonly measure?: (node: Element | null) => void;
}

/**
 * What a kit passes to {@link MobileCardsChrome}.
 *
 * @public
 */
export interface MobileCardsChromeProps {
  /** Accessible region props, role and label included. */
  readonly regionProps: Record<string, unknown>;
  /** Reading direction, when the table sets one. */
  readonly dir?: string;
  /** Ref for the scroll region. */
  readonly scrollRef?: Ref<HTMLElement>;
  /** Region style, height included. */
  readonly style?: CSSProperties;
  /** Classes for the parts the structure writes. */
  readonly classNames?: MobileCardsChromeClassNames;
  /** Props for the list element, after the structure's own. */
  readonly listProps?: Record<string, unknown>;
  /**
   * List style, over the structure's own: no margin, no padding, and a grid
   * of equal cards. A kit adds its gap and padding. A native list with the
   * host's own `cards` class is the host's to lay out, and gets no grid.
   */
  readonly listStyle?: CSSProperties;
  /** One card on a line whatever the width: the list of a tree. */
  readonly oneCardPerLine?: boolean;
  /** Kit elements. Absent parts use the native element. */
  readonly hosts?: Partial<MobileCardsHosts>;
  /** Pixel height standing in for cards above the window. */
  readonly paddingTop?: number;
  /** Pixel height standing in for cards below the window. */
  readonly paddingBottom?: number;
  /** Cards, extras and group headers, in reading order. */
  readonly cards: readonly MobileCardSlot[];
  /** Summary card contents. Absent, there is no summary card. */
  readonly summary?: ReactNode;
}

/** A slot's own style, with the whole line when it takes one. */
function slotStyle(card: MobileCardSlot): CSSProperties | undefined {
  const own = card.props?.style;
  const base =
    typeof own === "object" && own !== null
      ? (own as CSSProperties)
      : undefined;
  return card.fullLine === true
    ? { ...FULL_LINE_STYLE, ...base, ...treeCardStyle(card.level ?? 0) }
    : base;
}

/** What a slot's element carries when it begins a line of the window. */
function slotLine(card: MobileCardSlot): Record<string, unknown> | undefined {
  return card.line === undefined
    ? undefined
    : { ref: card.measure, [CARD_LINE_ATTRIBUTE]: card.line };
}

/**
 * Mobile card layout shared by every React kit.
 *
 * @public
 */
export function MobileCardsChrome(
  props: Readonly<MobileCardsChromeProps>
): ReactElement {
  const names = props.classNames ?? {};
  const { scrollRef } = props;
  const Section = props.hosts?.Section ?? "section";
  const List = props.hosts?.List ?? "ul";
  const Card = props.hosts?.Card ?? "li";
  // A kit's own list element is not a native list, so the structure may put
  // an element of its own between the list and an item.
  const hosted = props.hosts?.List !== undefined;
  const grid =
    !hosted && names.cards !== undefined
      ? undefined
      : cardListStyle(props.oneCardPerLine === true);
  const top = props.paddingTop ?? 0;
  const bottom = props.paddingBottom ?? 0;
  const spacer = (height: number): ReactElement =>
    hosted ? (
      <div
        aria-hidden="true"
        data-adapttable-part="virtual-spacer"
        className={names.virtualSpacer}
        style={{ height, ...FULL_LINE_STYLE }}
      />
    ) : (
      <Card
        data-adapttable-part="virtual-spacer"
        className={names.virtualSpacer}
        style={{ display: "block", height, ...FULL_LINE_STYLE }}
      />
    );
  return (
    <Section
      {...props.regionProps}
      dir={props.dir}
      ref={scrollRef}
      className={names.scrollBox}
      style={props.style}
    >
      <List
        {...props.listProps}
        data-adapttable-part="cards"
        className={names.cards}
        style={{ margin: 0, padding: 0, ...grid, ...props.listStyle }}
      >
        {top > 0 && spacer(top)}
        {props.cards.map((card) =>
          // A slot that draws its own element has none to take the line, so
          // the structure gives it one.
          hosted && card.props?.["data-passthrough"] != null ? (
            <div
              key={card.key}
              style={{ ...FULL_LINE_STYLE, ...slotStyle(card) }}
              {...slotLine(card)}
            >
              {card.content}
            </div>
          ) : (
            <Card
              key={card.key}
              data-adapttable-part={card.part ?? "card"}
              className={names.card}
              {...card.props}
              {...slotLine(card)}
              style={slotStyle(card)}
            >
              {card.content}
            </Card>
          )
        )}
        {bottom > 0 && spacer(bottom)}
        {hosted && props.summary != null && props.summary !== false ? (
          <div style={FULL_LINE_STYLE}>{props.summary}</div>
        ) : (
          props.summary
        )}
      </List>
    </Section>
  );
}

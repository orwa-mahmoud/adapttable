/**
 * Find-bar layout. Structure only — adapters pass the search field and
 * the previous / next / close buttons the reader clicks.
 */
import { type TableLabels } from "@adapttable/core";
import {
  FIND_LABELS,
  type FindButtonKind,
  type FindButtonProps,
  type FindInTableState,
  findMatchCountText,
  type FindSearchProps,
  type FindStrings,
  handleFindBarKey,
  resolveFeatureLabels,
} from "@adapttable/core/binding";
import { focusEditorOnMount } from "@adapttable/core/editing";
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  ElementRef,
  inject,
  input,
  type Signal,
  type Type,
} from "@angular/core";

import { AdaptControl } from "../control";
import { focusedElement } from "../focus/focusedElement";
import { type FocusOrigin, focusOrigin, returnFocus } from "../focus/focusNear";

const FIND_GROUPS = [FIND_LABELS] as const;

/** The glyph of each of the find bar's buttons. */
const FIND_GLYPH: Readonly<Record<FindButtonKind, string>> = {
  previous: "↑",
  next: "↓",
  close: "✕",
};

/**
 * What a kit's find bar button is given: the control, and its glyph.
 *
 * @public
 */
export interface FindButtonSlotProps extends FindButtonProps {
  /** The glyph to draw. */
  readonly glyph: string;
}

/**
 * The input of a kit's find bar. It takes the focus when the bar opens, and
 * hands on what is typed and the keys the bar owns.
 *
 * @public
 */
@Directive({
  selector: "input[adaptFindField]",
  host: {
    "(input)": "adaptFindField().onChange(field.value)",
    "(keydown)": "adaptFindField().onKeyDown($event)",
  },
})
export class AdaptFindField {
  /** The search field's props. */
  readonly adaptFindField = input.required<FindSearchProps>();

  protected readonly field =
    inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => {
      // Not the element itself: core holds a focus back from an editor when the
      // reader is outside the table, and a host may open find from there.
      this.adaptFindField().focusRef({
        focus: () => {
          this.field.focus();
        },
      });
    });
  }
}

/**
 * The kit's controls for `AdaptFindBarChrome`. Each is a standalone
 * component with one `props` input: `FindSearchProps` or
 * `FindButtonSlotProps`.
 *
 * @public
 */
export interface FindBarSlots {
  /** The search box. */
  readonly Search: Type<unknown>;
  /** A previous, next or close button. */
  readonly Button: Type<unknown>;
}

/**
 * Renders the find bar, or nothing when it is closed — so an adapter renders
 * it unconditionally and the opt-in promise still holds.
 *
 * Enter walks forward, Shift+Enter walks back and Escape closes, which is
 * what every find bar does and therefore what nobody should have to learn.
 *
 * @public
 */
@Component({
  selector: "adapt-find-bar-chrome",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AdaptControl],
  host: { style: "display: contents" },
  template: `
    @if (find().open) {
      <div
        data-adapttable-part="find-bar"
        [class]="className()"
        style="display: flex; align-items: center; gap: 0.5em; padding: 0.25em 0"
      >
        <ng-container
          [adaptControl]="slots().Search"
          [adaptControlProps]="searchProps()"
        />
        <output data-adapttable-part="find-count">{{ count() }}</output>
        <ng-container
          [adaptControl]="slots().Button"
          [adaptControlProps]="previousProps()"
        />
        <ng-container
          [adaptControl]="slots().Button"
          [adaptControlProps]="nextProps()"
        />
        <ng-container
          [adaptControl]="slots().Button"
          [adaptControlProps]="closeProps()"
        />
      </div>
    }
  `,
})
export class AdaptFindBarChrome {
  /** The find state, straight from the table. */
  readonly find = input.required<FindInTableState>();
  /** Labels; falls back to the built-in English. */
  readonly labels = input<TableLabels>();
  protected readonly copy: Signal<FindStrings> = computed(() =>
    resolveFeatureLabels(this.labels(), FIND_GROUPS)
  );
  /** A kit's own class for the bar. */
  readonly className = input<string>();
  /** The kit's search field and buttons. */
  readonly slots = input.required<FindBarSlots>();

  /** What find was opened from: focus returns there when the bar closes. */
  private opener: FocusOrigin | undefined;

  private readonly takeFocus = (field: { focus: () => void } | null): void => {
    if (field) this.opener ??= focusOrigin();
    focusEditorOnMount(field);
  };

  constructor() {
    afterRenderEffect(() => {
      const { opener } = this;
      if (this.find().open || !opener) return;
      this.opener = undefined;
      // A grid takes the focus to the last match in this same render.
      queueMicrotask(() => {
        const now = focusedElement();
        if (now !== null && now !== document.body && now.isConnected) return;
        returnFocus(opener);
      });
    });
  }

  /** "3 of 12", or the host's own wording. */
  protected readonly count = computed(() => {
    const find = this.find();
    return findMatchCountText(this.copy(), find.index, find.matches.length);
  });

  /** The search field's props, including the keys the bar owns. */
  protected readonly searchProps = computed((): FindSearchProps => {
    const find = this.find();
    const labels = this.copy();
    return {
      label: labels.findInTable,
      placeholder: labels.findPlaceholder,
      value: find.query,
      focusRef: this.takeFocus,
      onChange: find.setQuery,
      onKeyDown: (event) => {
        handleFindBarKey(event, find);
      },
    };
  });

  /** Previous match. */
  protected readonly previousProps = computed((): FindButtonSlotProps => {
    const find = this.find();
    return {
      label: this.copy().findPrevious,
      part: "find-previous",
      kind: "previous",
      glyph: FIND_GLYPH.previous,
      disabled: find.matches.length === 0,
      onClick: find.previous,
    };
  });

  /** Next match. */
  protected readonly nextProps = computed((): FindButtonSlotProps => {
    const find = this.find();
    return {
      label: this.copy().findNext,
      part: "find-next",
      kind: "next",
      glyph: FIND_GLYPH.next,
      disabled: find.matches.length === 0,
      onClick: find.next,
    };
  });

  /** Close the bar. */
  protected readonly closeProps = computed((): FindButtonSlotProps => ({
    label: this.copy().findClose,
    part: "find-close",
    kind: "close",
    glyph: FIND_GLYPH.close,
    onClick: () => {
      this.find().setOpen(false);
    },
  }));
}

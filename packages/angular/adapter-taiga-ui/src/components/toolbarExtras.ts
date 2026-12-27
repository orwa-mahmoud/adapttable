import {
  injectDensityToolbar,
  injectExportToolbar,
  injectFullscreenToolbar,
  injectPrintToolbar,
  injectUndoRedoToolbar,
} from "@adapttable/angular";
import {
  AdaptExportAnnouncer,
  AdaptExportProgressChrome,
  type ExportProgressSlots,
  type ExportProgressSurfaceSlotProps,
  type ToolbarEntrySlotProps,
} from "@adapttable/angular/adapter";
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { TuiHintDirective, TuiLoader } from "@taiga-ui/core";
import { TuiProgressBar } from "@taiga-ui/kit";

import { TAIGA_CONTROLS } from "../taigaControls";
import { AdaptTopLayer } from "../topLayer";

/**
 * The toolbar's optional controls, drawn natively. Each renders through the
 * toolbar-extras slot, so a table that never composes a feature carries
 * neither its handler nor its button.
 */

/** Switches between comfortable and compact rows. @internal */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-density-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      <button
        tuiButton
        size="s"
        appearance="secondary"
        type="button"
        data-adapttable-part="density-toggle"
        [attr.aria-label]="
          p.labels.density +
          ': ' +
          (p.density === 'compact'
            ? p.labels.densityCompact
            : p.labels.densityComfortable)
        "
        (click)="
          p.onDensityChange(p.density === 'compact' ? 'comfortable' : 'compact')
        "
      >
        {{
          p.density === "compact"
            ? p.labels.densityCompact
            : p.labels.densityComfortable
        }}
      </button>
    }
  `,
})
export class AdaptDensityButton {
  /** The slot's props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** What the control draws, from its feature's state. */
  protected readonly state = injectDensityToolbar();
}

/** Takes the table fullscreen, and back. @internal */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-fullscreen-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      @if (p.onToggleFullscreen; as toggle) {
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-adapttable-part="fullscreen-toggle"
          [attr.aria-label]="
            p.isFullscreen ? p.labels.exitFullscreen : p.labels.enterFullscreen
          "
          (click)="toggle()"
        >
          {{ p.isFullscreen ? "✕" : "⛶" }}
        </button>
      }
    }
  `,
})
export class AdaptFullscreenButton {
  /** The slot's props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** What the control draws, from its feature's state. */
  protected readonly state = injectFullscreenToolbar();
}

/** The server-export progress surface. @internal */
@Component({
  imports: [AdaptTopLayer, ...TAIGA_CONTROLS, TuiProgressBar],
  selector: "adapt-export-progress-surface",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <section
      adaptTopLayer
      [attr.aria-label]="p.heading"
      data-adapttable-part="export-progress-surface"
      style="position: fixed; z-index: 40; inset: auto; inset-inline-end: 16px; bottom: 16px; margin: 0; width: 320px; max-width: calc(100vw - 32px); padding: 16px; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 8px; background: Canvas; color: CanvasText"
    >
      <div style="display: flex; align-items: center; gap: 8px">
        <strong style="flex: 1">{{ p.heading }}</strong>
        @if (p.dismiss; as dismiss) {
          <button
            tuiButton
            size="s"
            appearance="secondary"
            type="button"
            data-adapttable-part="export-progress-dismiss"
            (click)="dismiss.onAction()"
          >
            {{ dismiss.label }}
          </button>
        }
      </div>
      @if (p.status === "busy") {
        <progress
          tuiProgressBar
          data-adapttable-part="export-progress-bar"
          max="100"
          [attr.value]="p.progress ?? null"
          [attr.aria-label]="p.progressLabel"
          style="margin-block: 12px"
        ></progress>
      }
      @if (p.message) {
        <p data-adapttable-part="export-progress-message">{{ p.message }}</p>
      }
      @if (p.error) {
        <p data-adapttable-part="export-progress-message">{{ p.error }}</p>
      }
      <div
        data-adapttable-part="export-progress-actions"
        style="display: flex; justify-content: flex-end; gap: 8px"
      >
        @if (p.cancel; as cancel) {
          <button
            tuiButton
            size="s"
            appearance="secondary"
            type="button"
            data-adapttable-part="export-progress-cancel"
            (click)="cancel.onAction()"
          >
            {{ cancel.label }}
          </button>
        }
        @if (p.retry; as retry) {
          <button
            tuiButton
            size="s"
            appearance="secondary"
            type="button"
            data-adapttable-part="export-progress-retry"
            (click)="retry.onAction()"
          >
            {{ retry.label }}
          </button>
        }
        @if (p.download; as download) {
          <a
            [href]="download.url"
            download
            data-adapttable-part="export-progress-download"
          >
            {{ download.label }}
          </a>
        }
      </div>
    </section>
  `,
})
export class AdaptExportProgressSurface {
  /** The view from the progress chrome. */
  readonly props = input.required<ExportProgressSurfaceSlotProps>();
}

const EXPORT_SLOTS: ExportProgressSlots = {
  Surface: AdaptExportProgressSurface,
};

/** Exports the current view, and says how it went. @internal */
@Component({
  selector: "adapt-export-button",
  imports: [
    ...TAIGA_CONTROLS,
    TuiHintDirective,
    TuiLoader,
    AdaptExportAnnouncer,
    AdaptExportProgressChrome,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      @if (p.onExportCsv; as start) {
        @let reason = p.exportDisabled ? p.exportDisabledReason : undefined;
        <span
          [tuiHint]="reason"
          [style.display]="reason ? 'inline-flex' : 'contents'"
        >
          <button
            tuiButton
            size="s"
            appearance="secondary"
            type="button"
            data-adapttable-part="export-csv-button"
            style="flex-shrink: 0; white-space: nowrap"
            [style.pointer-events]="reason ? 'none' : null"
            [disabled]="p.exportBusy === true || p.exportDisabled === true"
            [attr.aria-busy]="p.exportBusy"
            [attr.title]="reason ?? null"
            (click)="start()"
          >
            @if (p.exportBusy) {
              <tui-loader
                aria-hidden="true"
                size="xs"
                [inheritColor]="true"
                data-taiga-part="export-spinner"
                style="display: inline-flex"
              />
            }
            {{ p.exportLabel }}
          </button>
        </span>
        <adapt-export-progress-chrome
          [progress]="p.exportProgressState ?? null"
          [labels]="p.labels"
          [slots]="slots"
        />
        <adapt-export-announcer [announcement]="p.exportAnnouncement" />
      }
    }
  `,
})
export class AdaptExportButton {
  /** The slot's props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** What the control draws, from its feature's state. */
  protected readonly state = injectExportToolbar();

  /** The progress surface. */
  protected readonly slots = EXPORT_SLOTS;
}

/** Prints the table. @internal */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-print-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      @if (p.onPrint; as print) {
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-adapttable-part="print-button"
          (click)="print()"
        >
          {{ p.printLabel }}
        </button>
      }
    }
  `,
})
export class AdaptPrintButton {
  /** The slot's props. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** What the control draws, from its feature's state. */
  protected readonly state = injectPrintToolbar();
}

/** Native controls for the table's edit history. @internal */
@Component({
  imports: [...TAIGA_CONTROLS],
  selector: "adapt-undo-redo-buttons",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      @if (p.onUndo && p.onRedo) {
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-adapttable-part="undo-button"
          [class]="p.classNames?.['undoButton']"
          [disabled]="p.canUndo !== true"
          (click)="p.onUndo()"
        >
          {{ p.undoLabel }}
        </button>
        <button
          tuiButton
          size="s"
          appearance="secondary"
          type="button"
          data-adapttable-part="redo-button"
          [class]="p.classNames?.['redoButton']"
          [disabled]="p.canRedo !== true"
          (click)="p.onRedo()"
        >
          {{ p.redoLabel }}
        </button>
      }
    }
  `,
})
export class AdaptUndoRedoButtons {
  /** The current history controls and labels. */
  readonly props = input.required<ToolbarEntrySlotProps>();
  /** What the control draws, from its feature's state. */
  protected readonly state = injectUndoRedoToolbar();
}

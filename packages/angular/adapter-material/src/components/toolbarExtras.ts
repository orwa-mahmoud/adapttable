/**
 * The toolbar's optional controls, drawn natively. Each renders through the
 * toolbar-extras slot, so a table that never composes a feature carries
 * neither its handler nor its button.
 */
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
import { MatButtonModule } from "@angular/material/button";
import { MatCard } from "@angular/material/card";
import { MatProgressBar } from "@angular/material/progress-bar";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { MatTooltip } from "@angular/material/tooltip";

/** Switches between comfortable and compact rows. @internal */
@Component({
  imports: [MatButtonModule],
  selector: "adapt-density-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      <button
        mat-button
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
  imports: [MatButtonModule],
  selector: "adapt-fullscreen-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      @if (p.onToggleFullscreen; as toggle) {
        <button
          mat-button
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
  imports: [MatButtonModule, MatCard, MatProgressBar],
  selector: "adapt-export-progress-surface",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let p = props();
    <mat-card
      role="region"
      [attr.aria-label]="p.heading"
      data-adapttable-part="export-progress-surface"
      style="position: fixed; z-index: 40; inset-inline-end: 16px; bottom: 16px; width: 320px; max-width: calc(100vw - 32px); padding: 16px"
    >
      <div style="display: flex; align-items: center; gap: 8px">
        <strong style="flex: 1">{{ p.heading }}</strong>
        @if (p.dismiss; as dismiss) {
          <button
            mat-button
            type="button"
            data-adapttable-part="export-progress-dismiss"
            (click)="dismiss.onAction()"
          >
            {{ dismiss.label }}
          </button>
        }
      </div>
      @if (p.status === "busy") {
        <mat-progress-bar
          data-adapttable-part="export-progress-bar"
          [mode]="p.progress === undefined ? 'indeterminate' : 'determinate'"
          [value]="p.progress ?? 0"
          [attr.aria-label]="p.progressLabel"
          style="margin-block: 12px"
        />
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
            mat-button
            type="button"
            data-adapttable-part="export-progress-cancel"
            (click)="cancel.onAction()"
          >
            {{ cancel.label }}
          </button>
        }
        @if (p.retry; as retry) {
          <button
            mat-button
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
    </mat-card>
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
    MatButtonModule,
    MatProgressSpinner,
    MatTooltip,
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
          [matTooltip]="reason ?? ''"
          [style.display]="reason ? 'inline-flex' : 'contents'"
        >
          <button
            mat-button
            type="button"
            data-adapttable-part="export-csv-button"
            style="flex-shrink: 0; white-space: nowrap"
            [disabled]="p.exportBusy === true || p.exportDisabled === true"
            [attr.aria-busy]="p.exportBusy"
            [attr.title]="reason ?? null"
            (click)="start()"
          >
            @if (p.exportBusy) {
              <mat-spinner
                aria-hidden="true"
                class="adapt-material-export-spinner"
                diameter="16"
                style="display: inline-block; vertical-align: middle"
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
  imports: [MatButtonModule],
  selector: "adapt-print-button",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      @if (p.onPrint; as print) {
        <button
          mat-button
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
  imports: [MatButtonModule],
  selector: "adapt-undo-redo-buttons",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (state(); as p) {
      @if (p.onUndo && p.onRedo) {
        <button
          mat-stroked-button
          type="button"
          data-adapttable-part="undo-button"
          [class]="p.classNames?.['undoButton']"
          [disabled]="p.canUndo !== true"
          (click)="p.onUndo()"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12" />
          </svg>
          {{ p.undoLabel }}
        </button>
        <button
          mat-stroked-button
          type="button"
          data-adapttable-part="redo-button"
          [class]="p.classNames?.['redoButton']"
          [disabled]="p.canRedo !== true"
          (click)="p.onRedo()"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path d="m15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12" />
          </svg>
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

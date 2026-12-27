import type { Kit, KitInfo } from "../detect";
import {
  columnRows,
  DOCS_ORIGIN,
  featureCalls,
  featureImports,
  type FrameworkTemplate,
  peopleRows,
  personInterface,
} from "../starter";

/** A standalone component rendering the kit's `AdaptDataTable`. */
function component(info: KitInfo): string {
  return `/** Starter table scaffolded by \`npx @adapttable/cli init\` (${info.label}). */
import { Component } from "@angular/core";
import type { ColumnDef } from "@adapttable/angular";
import { AdaptDataTable } from "${info.adapter}";
${featureImports(info)}
${personInterface()}
@Component({
  selector: "people-table",
  standalone: true,
  imports: [AdaptDataTable],
  template: \`
    <adapt-data-table
      [data]="people"
      [columns]="columns"
      [rowKey]="rowKey"
      [features]="features"
    />
  \`,
})
export class PeopleTable {
  readonly people: Person[] = [
${peopleRows("    ")}  ];

  readonly columns: ColumnDef<Person>[] = [
${columnRows("    ")}  ];

  readonly rowKey = (row: Person) => row.id;
  readonly features = [${featureCalls()}];
}
`;
}

/**
 * What a reader is told about the 1 MB at which `ng new` stops a production
 * build, by when a table of the kit, with the kit's own stylesheet, passes it.
 */
const raiseBudget = (passes: string): string =>
  `ng new stops a production build at 1MB and ${passes}: in angular.json, under configurations.production, set the initial budget's maximumWarning to 2MB and maximumError to 2.5MB.`;

/** The styles and providers a kit needs in its host, by kit. */
const KIT_SETUP: Partial<Record<Kit, string>> = {
  "angular-aria":
    "Import @angular/cdk/overlay-prebuilt.css and @adapttable/angular-aria/styles.css.",
  "angular-cdk":
    "Import @angular/cdk/overlay-prebuilt.css and @adapttable/angular-cdk/styles.css.",
  "ngx-bootstrap":
    "Use zoneless Angular 22 and import @adapttable/ngx-bootstrap/styles.css. Do not load global Bootstrap CSS or JavaScript.",
  "angular-material": `Configure an Angular Material Sass theme and import @adapttable/angular-material/styles.css plus @angular/cdk/overlay-prebuilt.css. ${raiseBudget("a table of this kit passes that with a few features")}`,
  "ng-bootstrap":
    "Add @angular/localize/init to the build's polyfills in angular.json (ng add @angular/localize does it) and import @adapttable/ng-bootstrap/styles.css. Do not load global Bootstrap CSS or JavaScript.",
  spartan:
    "Import @angular/cdk/overlay-prebuilt.css and @adapttable/spartan/styles.css; the kit's stylesheet is plain CSS and needs no Tailwind build.",
  "taiga-ui":
    "Register provideAdaptTaiga() from @adapttable/taiga-ui in bootstrap providers, and add node_modules/@taiga-ui/icons/src to the build's assets in angular.json with the output assets/taiga-ui/icons.",
  "ng-zorro": `NG-ZORRO requires Angular 22 and ng-zorro-antd 22.1.1-compatible peers. Match any missing Angular peers to your installed Angular version. Add @import "ng-zorro-antd/ng-zorro-antd.min.css"; to your global stylesheet, and provideNzI18n(en_US) from ng-zorro-antd/i18n to your bootstrap providers so its own texts are English. ${raiseBudget("this kit's first table is larger")}`,
};

/** The docs page that covers a kit's setup, where its slug is not the kit id. */
const GUIDE_SLUGS: Readonly<Partial<Record<Kit, string>>> = {
  "angular-material": "material",
  "angular-aria": "aria",
};

/** The Angular starter: one standalone component, imported by a host component. */
export const ANGULAR_TEMPLATE: FrameworkTemplate = {
  label: "Angular",
  bindings: ["@adapttable/angular"],
  keepsHostPeers: true,
  component,
  componentPath: "src/app/peopleTable.ts",
  setupFiles: () => [],
  hostSetup: (info) => {
    const setup = KIT_SETUP[info.kit];
    return [
      '3. Import { PeopleTable } from "./peopleTable" in your host component, add PeopleTable to its imports, and render <people-table />.',
      ...(setup ? [`   ${setup}`] : []),
    ];
  },
  guideUrl: (info) =>
    `${DOCS_ORIGIN}/angular/${GUIDE_SLUGS[info.kit] ?? info.kit}/`,
};

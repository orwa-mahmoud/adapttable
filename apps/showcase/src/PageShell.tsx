import type { ConfirmRequest } from "@adapttable/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  type ReactNode,
  startTransition,
  useEffect,
  useRef,
  useState,
} from "react";

import { installSiteEvents } from "../../../scripts/site-events.mjs";
import { DEMO_CONFIRM_EVENT } from "./data";
import {
  readShowcaseTheme,
  storeShowcaseTheme,
  updateShowcaseThemeUrl,
} from "./matrix/theme";
import { AppNav, Footer } from "./sections";
import {
  type DemoNotice,
  listenForNotices,
  noticeStyle,
} from "./shared/demoNotice";
import { StarTheRepo } from "./StarTheRepo";

const queryClient = new QueryClient();

/**
 * Shared chrome for every demo page: theme state, the app nav (page tabs),
 * footer, and the notice/confirm overlays the adapter demos dispatch to.
 * `root` is the relative prefix back to the demo home ("." on the home
 * page, ".." on subpages) so plain static links work from any depth.
 */
export function PageShell({
  active,
  root,
  surface,
  children,
}: Readonly<{
  /** The page's own id — see the note on the nav's page ids in `sections.tsx`. */
  active: string;
  root: string;
  /** Which part of the site this page reports as: one of `SITE_SURFACE`. */
  surface: string;
  children: (dark: boolean) => ReactNode;
}>) {
  // Each demo page is its own static app, so the theme must live in
  // storage to survive page-to-page navigation.
  const [dark, setDark] = useState(readShowcaseTheme);
  const [notice, setNotice] = useState<DemoNotice | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(
    null
  );

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    storeShowcaseTheme(dark);
  }, [dark]);

  useEffect(() => installSiteEvents(surface), [surface]);

  useEffect(() => {
    const onConfirm = (event: Event) => {
      setConfirmRequest((event as CustomEvent<ConfirmRequest>).detail);
    };
    const stopNotices = listenForNotices(setNotice);
    window.addEventListener(DEMO_CONFIRM_EVENT, onConfirm);
    return () => {
      stopNotices();
      window.removeEventListener(DEMO_CONFIRM_EVENT, onConfirm);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AppNav
        active={active}
        root={root}
        dark={dark}
        onToggleDark={() => {
          const next = !dark;
          updateShowcaseThemeUrl(next);
          startTransition(() => setDark(next));
        }}
      />
      <main>{children(dark)}</main>
      <StarTheRepo />
      <Footer root={root} />

      {notice && (
        <div role="status" style={noticeStyle(notice)}>
          {notice.message}
        </div>
      )}
      {confirmRequest && (
        <ConfirmDialog
          request={confirmRequest}
          onDone={() => setConfirmRequest(null)}
        />
      )}
    </QueryClientProvider>
  );
}

/**
 * The host's own confirmation. The browser's modal dialog takes the focus,
 * closes on Escape and hands the focus back to the button that asked.
 */
function ConfirmDialog({
  request,
  onDone,
}: Readonly<{ request: ConfirmRequest; onDone: () => void }>) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="demo-confirm"
      aria-label={request.title}
      onClose={onDone}
    >
      <h2>{request.title}</h2>
      <p>{request.message}</p>
      <div>
        <button
          type="button"
          className="nav__icon"
          onClick={() => ref.current?.close()}
        >
          {request.cancelLabel}
        </button>
        <button
          type="button"
          className="nav__cta"
          onClick={() => {
            ref.current?.close();
            request.onConfirm();
          }}
        >
          {request.confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

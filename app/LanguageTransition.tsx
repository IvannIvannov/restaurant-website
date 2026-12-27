"use client";

import { useEffect, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

import styles from "./language-transition.module.css";

function getLocale(pathname: string) {
  return pathname.match(/^\/(bg|en)(?=\/|$)/)?.[1];
}

function getPage(pathname: string) {
  return pathname.replace(/^\/(bg|en)(?=\/|$)/, "").replace(/\/$/, "") || "/";
}

export default function LanguageTransition() {
  const router = useRouter();

  const pathname = usePathname();

  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      const link = event.target.closest<HTMLAnchorElement>("a[href]");

      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) {
        return;
      }

      const current = new URL(window.location.href);

      const destination = new URL(link.href, current);

      if (destination.origin !== current.origin || destination.hash) {
        return;
      }

      const currentLocale = getLocale(current.pathname);

      const nextLocale = getLocale(destination.pathname);

      if (
        !currentLocale ||
        !nextLocale ||
        currentLocale === nextLocale ||
        getPage(current.pathname) !== getPage(destination.pathname)
      ) {
        return;
      }

      event.preventDefault();

      startTransition(() => {
        router.push(`${destination.pathname}${destination.search}`, {
          scroll: false,
        });
      });
    }

    document.addEventListener("click", handleClick, true);

    return () => {
      document.removeEventListener("click", handleClick, true);
    };
  }, [router, startTransition]);

  const loadingLabel =
    getLocale(pathname ?? "") === "en"
      ? "Changing language…"
      : "Смяна на езика…";

  return (
    <>
      <div
        className={styles.progress}
        data-pending={isPending}
        aria-hidden="true"
      >
        <span className={styles.bar} />
      </div>

      <span className={styles.srOnly} role="status">
        {isPending ? loadingLabel : ""}
      </span>
    </>
  );
}

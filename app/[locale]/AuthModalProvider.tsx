"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import dynamic from "next/dynamic";

import { useRouter, useSearchParams } from "next/navigation";

import {
  getReservationPath,
  readReservationSelection,
  type ReservationSelection,
} from "../../lib/events";

const AuthModal = dynamic(() => import("./AuthModal"), {
  ssr: false,
  loading: () => null,
});

const AccountModal = dynamic(() => import("./AccountModal"), {
  ssr: false,
  loading: () => null,
});

const MenuModal = dynamic(() => import("./MenuModal"), {
  ssr: false,
  loading: () => null,
});

const ReservationModal = dynamic(() => import("./ReservationModal"), {
  ssr: false,
  loading: () => null,
});

type Locale = "bg" | "en";
type AuthMode = "login" | "register";

type AuthModalContextValue = {
  openLogin: (returnTo?: string) => void;
  openRegister: (returnTo?: string) => void;
  openAccount: () => void;
  openMenu: () => void;
  openReservation: (selection?: ReservationSelection | null) => void;
  closeAuth: () => void;
  closeAccount: () => void;
  closeMenu: () => void;
  closeReservation: () => void;
};

type AuthState = {
  isOpen: boolean;
  mode: AuthMode;
  returnTo: string | null;
  emailVerified: boolean;
};

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

type AuthModalProviderProps = {
  children: ReactNode;
  locale: Locale;
  isLoggedIn: boolean;
};

export default function AuthModalProvider({
  children,
  locale,
  isLoggedIn,
}: AuthModalProviderProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const handledQuery = useRef<string | null>(null);

  const [authState, setAuthState] = useState<AuthState>({
    isOpen: false,
    mode: "login",
    returnTo: null,
    emailVerified: false,
  });

  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isReservationOpen, setIsReservationOpen] = useState(false);

  const [reservationSelection, setReservationSelection] =
    useState<ReservationSelection | null>(null);

  const [hasLoadedAuthModal, setHasLoadedAuthModal] = useState(false);
  const [hasLoadedAccountModal, setHasLoadedAccountModal] = useState(false);
  const [hasLoadedMenuModal, setHasLoadedMenuModal] = useState(false);
  const [hasLoadedReservationModal, setHasLoadedReservationModal] =
    useState(false);

  const closeEverything = useCallback(() => {
    setIsAccountOpen(false);
    setIsMenuOpen(false);
    setIsReservationOpen(false);

    setAuthState((current) => ({
      ...current,
      isOpen: false,
      returnTo: null,
      emailVerified: false,
    }));
  }, []);

  const openLogin = useCallback((returnTo?: string) => {
    setHasLoadedAuthModal(true);
    setIsAccountOpen(false);
    setIsMenuOpen(false);
    setIsReservationOpen(false);

    setAuthState({
      isOpen: true,
      mode: "login",
      returnTo: returnTo ?? null,
      emailVerified: false,
    });
  }, []);

  const openRegister = useCallback((returnTo?: string) => {
    setHasLoadedAuthModal(true);
    setIsAccountOpen(false);
    setIsMenuOpen(false);
    setIsReservationOpen(false);

    setAuthState({
      isOpen: true,
      mode: "register",
      returnTo: returnTo ?? null,
      emailVerified: false,
    });
  }, []);

  const openAccount = useCallback(() => {
    closeEverything();
    setHasLoadedAccountModal(true);
    setIsAccountOpen(true);
  }, [closeEverything]);

  const openMenu = useCallback(() => {
    closeEverything();
    setHasLoadedMenuModal(true);
    setIsMenuOpen(true);
  }, [closeEverything]);

  const openReservation = useCallback(
    (selection?: ReservationSelection | null) => {
      closeEverything();
      setReservationSelection(selection ?? null);
      setHasLoadedReservationModal(true);
      setIsReservationOpen(true);
    },
    [closeEverything],
  );

  const closeAuth = useCallback(() => {
    setAuthState((current) => ({
      ...current,
      isOpen: false,
      returnTo: null,
      emailVerified: false,
    }));
  }, []);

  const closeAccount = useCallback(() => {
    setIsAccountOpen(false);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
  }, []);

  const closeReservation = useCallback(() => {
    setIsReservationOpen(false);
  }, []);

  const handleAuthenticated = useCallback(() => {
    const destination = authState.returnTo;

    closeAuth();

    if (destination) {
      let url: URL | null = null;

      try {
        url = new URL(destination, window.location.origin);
      } catch {
        // Ignore invalid destinations.
      }

      if (url && url.origin === window.location.origin) {
        const path = url.pathname.replace(/\/+$/, "");

        if (path === `/${locale}/account`) {
          openAccount();
        } else if (path === `/${locale}/reservations`) {
          openReservation(readReservationSelection(url.searchParams));
        } else {
          router.push(`${url.pathname}${url.search}${url.hash}`);
        }
      }
    }

    router.refresh();
  }, [
    authState.returnTo,
    closeAuth,
    locale,
    openAccount,
    openReservation,
    router,
  ]);

  const handleLoggedOut = useCallback(() => {
    setIsAccountOpen(false);
    setIsReservationOpen(false);
    router.refresh();
  }, [router]);

  useEffect(() => {
    const auth = searchParams.get("auth");

    if (auth !== "login") {
      handledQuery.current = null;
      return;
    }

    const query = searchParams.toString();

    if (handledQuery.current === query) {
      return;
    }

    handledQuery.current = query;

    const verified = searchParams.get("verified") === "1";
    const selection = readReservationSelection(searchParams);

    const returnTo =
      searchParams.get("booking") === "1" || selection
        ? getReservationPath(locale, selection)
        : null;

    const cleanParams = new URLSearchParams(query);

    cleanParams.delete("auth");
    cleanParams.delete("verified");
    cleanParams.delete("booking");
    cleanParams.delete("date");
    cleanParams.delete("event");

    const handleAuthQuery = async () => {
      if (verified) {
        try {
          const { createClient } = await import("../../lib/supabase/client");

          const supabase = createClient();

          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (session) {
            await supabase.auth.signOut();
          }
        } catch {
          // Still allow the customer to sign in.
        }
      }
    };

    void handleAuthQuery().then(() => {
      setIsAccountOpen(false);
      setIsMenuOpen(false);
      setIsReservationOpen(false);
      setHasLoadedAuthModal(true);

      setAuthState({
        isOpen: true,
        mode: "login",
        returnTo,
        emailVerified: verified,
      });

      const cleanQuery = cleanParams.toString();

      router.replace(cleanQuery ? `/${locale}?${cleanQuery}` : `/${locale}`, {
        scroll: false,
      });

      if (verified) {
        router.refresh();
      }
    });
  }, [locale, router, searchParams]);

  useEffect(() => {
    const menuPath = `/${locale}/menu`;
    const loginPath = `/${locale}/login`;
    const registerPath = `/${locale}/register`;
    const accountPath = `/${locale}/account`;
    const reservationPath = `/${locale}/reservations`;
    const adminPath = `/${locale}/admin`;

    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;

      if (!(target instanceof Node)) {
        return;
      }

      const element = target instanceof Element ? target : target.parentElement;

      if (!element) {
        return;
      }

      const anchor = element.closest("a[href]");

      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      if (
        (anchor.target && anchor.target !== "_self") ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      const href = anchor.getAttribute("href");

      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      let url: URL;

      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) {
        return;
      }

      const normalizedPath = url.pathname.replace(/\/+$/, "");

      if (normalizedPath === menuPath) {
        event.preventDefault();
        openMenu();
        return;
      }

      if (normalizedPath === loginPath) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openLogin();
        return;
      }

      if (normalizedPath === registerPath) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openRegister();
        return;
      }

      if (normalizedPath === accountPath) {
        event.preventDefault();
        event.stopImmediatePropagation();

        if (isLoggedIn) {
          openAccount();
        } else {
          openLogin(accountPath);
        }

        return;
      }

      if (normalizedPath === reservationPath) {
        event.preventDefault();

        const selection = readReservationSelection(url.searchParams);

        if (isLoggedIn) {
          openReservation(selection);
        } else {
          openLogin(getReservationPath(locale, selection));
        }

        return;
      }

      if (
        !isLoggedIn &&
        (normalizedPath === adminPath ||
          normalizedPath.startsWith(`${adminPath}/`))
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();

        openLogin(`${url.pathname}${url.search}${url.hash}`);
      }
    };

    window.addEventListener("click", handleClick, true);

    return () => {
      window.removeEventListener("click", handleClick, true);
    };
  }, [
    isLoggedIn,
    locale,
    openAccount,
    openLogin,
    openMenu,
    openRegister,
    openReservation,
  ]);

  const value = useMemo(
    () => ({
      openLogin,
      openRegister,
      openAccount,
      openMenu,
      openReservation,
      closeAuth,
      closeAccount,
      closeMenu,
      closeReservation,
    }),
    [
      openLogin,
      openRegister,
      openAccount,
      openMenu,
      openReservation,
      closeAuth,
      closeAccount,
      closeMenu,
      closeReservation,
    ],
  );

  return (
    <AuthModalContext.Provider value={value}>
      {children}

      {hasLoadedAuthModal && (
        <AuthModal
          key={`${locale}-${authState.mode}-${authState.emailVerified ? "verified" : "normal"}`}
          locale={locale}
          isOpen={authState.isOpen}
          initialMode={authState.mode}
          emailVerified={authState.emailVerified}
          onClose={closeAuth}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {hasLoadedAccountModal && (
        <AccountModal
          locale={locale}
          isOpen={isAccountOpen}
          onClose={closeAccount}
          onLoggedOut={handleLoggedOut}
        />
      )}

      {hasLoadedMenuModal && (
        <MenuModal locale={locale} isOpen={isMenuOpen} onClose={closeMenu} />
      )}

      {hasLoadedReservationModal && (
        <ReservationModal
          locale={locale}
          isOpen={isReservationOpen}
          selection={reservationSelection}
          onClose={closeReservation}
        />
      )}
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const context = useContext(AuthModalContext);

  if (!context) {
    throw new Error("useAuthModal must be used inside AuthModalProvider.");
  }

  return context;
}

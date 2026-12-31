"use client";

import AnimatedDialog from "./AnimatedDialog";
import AuthForm from "./AuthForm";

import styles from "./auth-modal.module.css";

type Locale = "bg" | "en";
type AuthMode = "login" | "register";

type AuthModalProps = {
  locale: Locale;
  isOpen: boolean;
  initialMode?: AuthMode;
  emailVerified?: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
};

export default function AuthModal({
  locale,
  isOpen,
  initialMode = "login",
  emailVerified = false,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  return (
    <AnimatedDialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        locale === "bg" ? "Вход и регистрация" : "Sign in and registration"
      }
      closeLabel={locale === "bg" ? "Затвори" : "Close"}
      overlayClassName={styles.backdrop}
      modalClassName={styles.modal}
      closeButtonClassName={styles.closeButton}
    >
      <AuthForm
        locale={locale}
        initialMode={initialMode}
        emailVerified={emailVerified}
        onAuthenticated={onAuthenticated}
      />
    </AnimatedDialog>
  );
}

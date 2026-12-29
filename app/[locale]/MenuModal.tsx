"use client";

import AnimatedDialog from "./AnimatedDialog";

import MenuClient from "./menu/MenuClient";

import styles from "./menu-modal.module.css";

type Locale = "bg" | "en";

type MenuModalProps = {
  locale: Locale;
  isOpen: boolean;
  onClose: () => void;
};

export default function MenuModal({ locale, isOpen, onClose }: MenuModalProps) {
  return (
    <AnimatedDialog
      isOpen={isOpen}
      onClose={onClose}
      title={locale === "bg" ? "Меню на ресторанта" : "Restaurant menu"}
      closeLabel={locale === "bg" ? "Затвори менюто" : "Close menu"}
      overlayClassName={styles.overlay}
      modalClassName={styles.modal}
      closeButtonClassName={styles.closeButton}
    >
      <div className={styles.content}>
        <MenuClient locale={locale} embedded />
      </div>
    </AnimatedDialog>
  );
}

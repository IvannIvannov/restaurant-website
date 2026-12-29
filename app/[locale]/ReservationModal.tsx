"use client";

import AnimatedDialog from "./AnimatedDialog";
import ReservationClient from "./reservations/ReservationClient";

import type { ReservationSelection } from "../../lib/events";

import styles from "./reservation-modal.module.css";

type Locale = "bg" | "en";

type ReservationModalProps = {
  locale: Locale;
  isOpen: boolean;
  selection?: ReservationSelection | null;
  onClose: () => void;
};

export default function ReservationModal({
  locale,
  isOpen,
  selection,
  onClose,
}: ReservationModalProps) {
  return (
    <AnimatedDialog
      isOpen={isOpen}
      onClose={onClose}
      title={locale === "bg" ? "Запази маса" : "Reserve a table"}
      closeLabel={
        locale === "bg" ? "Затвори резервацията" : "Close reservation"
      }
      overlayClassName={styles.overlay}
      modalClassName={styles.modal}
      closeButtonClassName={styles.closeButton}
    >
      <ReservationClient
        key={selection ? `${selection.event}-${selection.date}` : "standard"}
        embedded
        selection={selection}
      />
    </AnimatedDialog>
  );
}

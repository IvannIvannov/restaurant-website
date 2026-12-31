"use client";

import { type DragEvent, useRef, useState } from "react";

import { createClient } from "../../../../lib/supabase/client";

import { EVENT_IMAGE_BUCKET, isEventImageUrl } from "../../../../lib/events";

import styles from "./event-photo-upload.module.css";

type Locale = "bg" | "en";

type Props = {
  locale: Locale;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onUploadingChange: (uploading: boolean) => void;
};

const MAX_INPUT_SIZE = 20 * 1024 * 1024;
const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const MAX_DIMENSION = 1800;

const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/heic",
  "image/heif",
];

const copy = {
  bg: {
    title: "Снимка на събитието",
    choose: "Избери снимка",
    replace: "Смени снимката",
    remove: "Премахни",
    drop: "Плъзни снимка тук или избери файл",
    description: "JPG, PNG, WebP, AVIF или HEIC · до 20 MB",
    help: "Снимката се оптимизира автоматично преди качване.",
    optimizing: "Оптимизиране на снимката…",
    uploading: "Качване на снимката…",
    success: "Снимката е качена успешно.",
    selected: "Добавена снимка",
    sizeError: "Избраната снимка е прекалено голяма.",
    formatError: "Неподдържан формат на снимката.",
    decodeError: "Снимката не може да бъде обработена. Опитай с JPG или PNG.",
    uploadError: "Качването не беше успешно. Опитай отново.",
  },

  en: {
    title: "Event photo",
    choose: "Choose photo",
    replace: "Replace photo",
    remove: "Remove",
    drop: "Drag and drop an image or choose a file",
    description: "JPG, PNG, WebP, AVIF or HEIC · up to 20 MB",
    help: "Your photo is automatically optimized before uploading.",
    optimizing: "Optimizing image…",
    uploading: "Uploading image…",
    success: "Photo uploaded successfully.",
    selected: "Photo added",
    sizeError: "The selected photo is too large.",
    formatError: "Unsupported image format.",
    decodeError: "The image could not be processed. Try a JPG or PNG.",
    uploadError: "The upload failed. Please try again.",
  },
};

type Phase = "idle" | "optimizing" | "uploading";

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, mimeType, quality);
  });
}

async function optimizeImage(file: File): Promise<Blob> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const image = new window.Image();

    image.src = objectUrl;

    await image.decode();

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("Invalid image dimensions");
    }

    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight),
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));

    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas unavailable");
    }

    context.fillStyle = "#ffffff";

    context.fillRect(0, 0, canvas.width, canvas.height);

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.84, 0.72, 0.6]) {
      let blob = await encodeCanvas(canvas, "image/webp", quality);

      if (!blob || blob.type !== "image/webp") {
        blob = await encodeCanvas(canvas, "image/jpeg", quality);
      }

      if (
        blob &&
        (blob.type === "image/webp" || blob.type === "image/jpeg") &&
        blob.size <= MAX_UPLOAD_SIZE
      ) {
        return blob;
      }
    }

    throw new Error("Optimized image is too large");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function EventPhotoUpload({
  locale,
  value,
  disabled = false,
  onChange,
  onUploadingChange,
}: Props) {
  const t = copy[locale];

  const inputRef = useRef<HTMLInputElement>(null);

  const lockRef = useRef(false);

  const [phase, setPhase] = useState<Phase>("idle");

  const [dragging, setDragging] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState(false);

  const busy = phase !== "idle";

  const hasImage = isEventImageUrl(value);

  async function upload(file?: File) {
    if (!file || disabled || lockRef.current) {
      return;
    }

    setError("");
    setSuccess(false);

    if (file.size > MAX_INPUT_SIZE || file.size === 0) {
      setError(t.sizeError);
      return;
    }

    const accepted =
      ACCEPTED_TYPES.includes(file.type) ||
      (!file.type && /\.(jpe?g|png|webp|avif|heic|heif)$/i.test(file.name));

    if (!accepted) {
      setError(t.formatError);
      return;
    }

    lockRef.current = true;

    onUploadingChange(true);

    setPhase("optimizing");

    try {
      let optimized: Blob;

      try {
        optimized = await optimizeImage(file);
      } catch {
        setError(t.decodeError);
        return;
      }

      setPhase("uploading");

      const extension = optimized.type === "image/webp" ? "webp" : "jpg";

      const fileName = `${crypto.randomUUID()}.${extension}`;

      const supabase = createClient();

      const storage = supabase.storage.from(EVENT_IMAGE_BUCKET);

      const { error: uploadError } = await storage.upload(fileName, optimized, {
        contentType: optimized.type,
        cacheControl: "31536000",
        upsert: false,
      });

      if (uploadError) {
        console.error("Event image upload:", uploadError.message);

        setError(t.uploadError);
        return;
      }

      const { data } = storage.getPublicUrl(fileName);

      if (!isEventImageUrl(data.publicUrl)) {
        setError(t.uploadError);
        return;
      }

      onChange(data.publicUrl);

      setSuccess(true);
    } catch (uploadError) {
      console.error("Event photo upload error:", uploadError);

      setError(t.uploadError);
    } finally {
      lockRef.current = false;

      setPhase("idle");

      onUploadingChange(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();

    setDragging(false);

    if (!disabled && !busy) {
      void upload(event.dataTransfer.files[0]);
    }
  }

  return (
    <div className={styles.uploader}>
      <span className={styles.label}>{t.title}</span>

      <input
        ref={inputRef}
        type="file"
        accept={`${ACCEPTED_TYPES.join(",")},.heic,.heif`}
        disabled={disabled || busy}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];

          event.target.value = "";

          void upload(file);
        }}
      />

      <div
        className={`${styles.dropzone} ${
          dragging ? styles.dragging : ""
        } ${hasImage ? styles.compact : ""}`}
        onDragOver={(event) => {
          event.preventDefault();

          if (!busy && !disabled) {
            setDragging(true);
          }
        }}
        onDragLeave={(event) => {
          if (
            !event.currentTarget.contains(event.relatedTarget as Node | null)
          ) {
            setDragging(false);
          }
        }}
        onDrop={handleDrop}
      >
        <div className={styles.icon} aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {hasImage ? (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="m8 12 3 3 5-6" />
              </>
            ) : (
              <>
                <rect x="3" y="3" width="18" height="18" rx="3" />

                <circle cx="8.5" cy="8.5" r="1.5" />

                <path d="m21 16-5-5L5 21" />
              </>
            )}
          </svg>
        </div>

        <div className={styles.info}>
          <strong>{hasImage ? t.selected : t.drop}</strong>

          <small>{t.description}</small>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primary}
            disabled={busy || disabled}
            onClick={() => inputRef.current?.click()}
          >
            {hasImage ? t.replace : t.choose}
          </button>

          {hasImage && (
            <button
              type="button"
              className={styles.remove}
              disabled={busy || disabled}
              onClick={() => {
                onChange("");

                setSuccess(false);
                setError("");
              }}
            >
              {t.remove}
            </button>
          )}
        </div>
      </div>

      {busy && (
        <div className={styles.progress} role="status">
          <span>{phase === "optimizing" ? t.optimizing : t.uploading}</span>

          <div className={styles.progressTrack} aria-hidden="true">
            <span />
          </div>
        </div>
      )}

      {success && !busy && (
        <p className={styles.success} role="status">
          {t.success}
        </p>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <p className={styles.help}>{t.help}</p>
    </div>
  );
}

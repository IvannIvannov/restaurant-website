"use client";

import Image from "next/image";
import Link from "next/link";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { useParams, useRouter } from "next/navigation";

import { createClient } from "../../lib/supabase/client";

import styles from "./auth-modal.module.css";

type Locale = "bg" | "en";
type AuthMode = "login" | "register";
type Mode = AuthMode | "forgot";
type Step = 1 | 2;

type AuthFormProps = {
  locale: Locale;
  initialMode?: AuthMode;
  emailVerified?: boolean;
  onAuthenticated: () => void;
  onModeChange?: (mode: Mode) => void;
  standalone?: boolean;
};

const LOGO_URL =
  "https://res.cloudinary.com/dznyfk4z6/image/upload/c_limit,w_320/q_auto:good/f_auto/v1795081820/MAZU_Bar_Restaurant_Logo_eiqi6g.png";

const copy = {
  bg: {
    login: "Вход",
    register: "Регистрация",

    loginTitle: "Добре дошли",
    registerTitle: "Създай профил",
    passwordTitle: "Избери парола",
    forgotTitle: "Забравена парола",

    loginDescription: "Влез в профила си.",
    registerDescription: "Въведи своите лични данни.",
    passwordDescription: "Защити достъпа до профила си.",
    forgotDescription: "Въведи имейла си, за да възстановиш достъпа.",

    personalDetails: "Лични данни",
    security: "Парола",
    of: "от",

    name: "Име и фамилия",
    namePlaceholder: "Твоето име",
    email: "Имейл",
    phone: "Телефон",
    optional: "незадължително",

    password: "Парола",
    confirmPassword: "Повтори паролата",
    passwordHelp: "Минимум 8 символа.",

    showPassword: "Покажи паролата",
    hidePassword: "Скрий паролата",

    forgot: "Забравена парола?",
    continue: "Продължи",
    back: "Назад",
    submitLogin: "Влез",
    submitRegister: "Създай профил",
    submitForgot: "Изпрати линк",

    loggingIn: "Влизане...",
    registering: "Създаване...",
    sending: "Изпращане...",

    noAccount: "Нямаш профил?",
    haveAccount: "Вече имаш профил?",
    createAccount: "Регистрирай се",
    backToLogin: "Обратно към вход",

    requiredName: "Моля, въведи името си.",
    requiredEmail: "Моля, въведи имейл адрес.",
    requiredPassword: "Моля, въведи парола.",
    shortPassword: "Паролата трябва да съдържа поне 8 символа.",
    passwordMismatch: "Паролите не съвпадат.",

    invalidLogin: "Невалиден имейл или парола.",
    unconfirmedEmail: "Потвърди имейл адреса си, преди да влезеш.",
    emailExists: "Вече има профил с този имейл.",

    loginError: "Възникна проблем при входа. Опитай отново.",
    registerError: "Регистрацията не беше успешна. Опитай отново.",
    resetError: "Не успяхме да изпратим линка. Опитай отново.",

    registered:
      "Ако регистрацията е успешна, ще получиш имейл за потвърждение.",
    registeredWithoutConfirmation:
      "Профилът е създаден успешно. Вече можеш да влезеш.",
    verified: "Имейлът ти е потвърден успешно. Вече можеш да влезеш.",
    resetSent:
      "Ако имейлът е свързан с профил, ще получиш линк за възстановяване.",

    home: "Начало",
    language: "Избор на език",
    modeSelection: "Избор на форма",
  },

  en: {
    login: "Sign in",
    register: "Register",

    loginTitle: "Welcome back",
    registerTitle: "Create an account",
    passwordTitle: "Choose a password",
    forgotTitle: "Forgot password",

    loginDescription: "Sign in to your account.",
    registerDescription: "Enter your personal details.",
    passwordDescription: "Keep your account secure.",
    forgotDescription: "Enter your email address to recover access.",

    personalDetails: "Personal details",
    security: "Password",
    of: "of",

    name: "Full name",
    namePlaceholder: "Your name",
    email: "Email",
    phone: "Phone",
    optional: "optional",

    password: "Password",
    confirmPassword: "Confirm password",
    passwordHelp: "At least 8 characters.",

    showPassword: "Show password",
    hidePassword: "Hide password",

    forgot: "Forgot password?",
    continue: "Continue",
    back: "Back",
    submitLogin: "Sign in",
    submitRegister: "Create account",
    submitForgot: "Send reset link",

    loggingIn: "Signing in...",
    registering: "Creating account...",
    sending: "Sending...",

    noAccount: "Don't have an account?",
    haveAccount: "Already have an account?",
    createAccount: "Register",
    backToLogin: "Back to sign in",

    requiredName: "Please enter your name.",
    requiredEmail: "Please enter your email address.",
    requiredPassword: "Please enter your password.",
    shortPassword: "Your password must contain at least 8 characters.",
    passwordMismatch: "Passwords do not match.",

    invalidLogin: "Invalid email or password.",
    unconfirmedEmail: "Please verify your email address before signing in.",
    emailExists: "An account with this email already exists.",

    loginError: "Something went wrong while signing in. Try again.",
    registerError: "Registration was unsuccessful. Try again.",
    resetError: "We couldn't send the reset link. Try again.",

    registered:
      "If registration is successful, you will receive a confirmation email.",
    registeredWithoutConfirmation:
      "Your account has been created. You can now sign in.",
    verified: "Your email has been verified. You can now sign in.",
    resetSent:
      "If the email is associated with an account, you will receive a reset link.",

    home: "Home",
    language: "Language selection",
    modeSelection: "Authentication mode",
  },
};

type PasswordFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  showLabel: string;
  hideLabel: string;
  help?: string;
};

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  showLabel,
  hideLabel,
  help,
}: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>

      <div className={styles.passwordWrap}>
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder="••••••••"
          required
          aria-describedby={help ? `${id}-help` : undefined}
        />

        <button
          type="button"
          className={styles.passwordToggle}
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {visible ? (
              <>
                <path d="M3 3l18 18" />
                <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
                <path d="M9.8 5.2A10.7 10.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.8" />
                <path d="M6.3 6.3C3.6 8.1 2 12 2 12s4 7 10 7a10 10 0 0 0 4-.8" />
              </>
            ) : (
              <>
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>

      {help && (
        <small id={`${id}-help`} className={styles.helper}>
          {help}
        </small>
      )}
    </div>
  );
}

export default function AuthForm({
  locale,
  initialMode = "login",
  emailVerified = false,
  onAuthenticated,
  onModeChange,
  standalone = false,
}: AuthFormProps) {
  const t = copy[locale];
  const id = useId();

  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState<Step>(1);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(emailVerified ? t.verified : "");

  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousHeightRef = useRef<number | null>(null);
  const mountedRef = useRef(false);

  const isRegister = mode === "register";
  const isFirstStep = isRegister && step === 1;
  const isSecondStep = isRegister && step === 2;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const previousHeight = previousHeightRef.current;

    previousHeightRef.current = null;

    if (!stage || previousHeight === null) {
      return;
    }

    headingRef.current?.focus({
      preventScroll: true,
    });

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (reducedMotion.matches || typeof stage.animate !== "function") {
      return;
    }

    const finalHeight = stage.getBoundingClientRect().height;

    if (Math.abs(finalHeight - previousHeight) < 1) {
      return;
    }

    stage.style.overflow = "hidden";

    const animation = stage.animate(
      [{ height: `${previousHeight}px` }, { height: `${finalHeight}px` }],
      {
        duration: 320,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    );

    animation.onfinish = () => {
      stage.style.removeProperty("overflow");
    };

    return () => {
      animation.cancel();
      stage.style.removeProperty("overflow");
    };
  }, [mode, step, registrationComplete]);

  const captureHeight = () => {
    previousHeightRef.current =
      stageRef.current?.getBoundingClientRect().height ?? null;
  };

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const changeMode = (nextMode: Mode) => {
    if (loading || nextMode === mode) {
      return;
    }

    captureHeight();

    setMode(nextMode);
    setStep(1);
    setPassword("");
    setConfirmPassword("");
    setRegistrationComplete(false);

    resetMessages();

    onModeChange?.(nextMode);
  };

  const goBack = () => {
    if (loading) {
      return;
    }

    captureHeight();

    setStep(1);

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading || registrationComplete) {
      return;
    }

    resetMessages();

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError(t.requiredEmail);
      return;
    }

    if (isRegister && !fullName.trim()) {
      setError(t.requiredName);
      return;
    }

    if (isFirstStep) {
      captureHeight();

      setStep(2);

      return;
    }

    if (mode !== "forgot" && !password) {
      setError(t.requiredPassword);
      return;
    }

    if (isSecondStep) {
      if (password.length < 8) {
        setError(t.shortPassword);
        return;
      }

      if (password !== confirmPassword) {
        setError(t.passwordMismatch);
        return;
      }
    }

    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (signInError) {
          throw signInError;
        }

        if (mountedRef.current) {
          onAuthenticated();
        }

        return;
      }

      if (mode === "register") {
        const confirmationRedirect =
          `${window.location.origin}/${locale}` + "?auth=login&verified=1";

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: confirmationRedirect,
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        });

        if (signUpError) {
          throw signUpError;
        }

        if (data.session) {
          const { error: signOutError } = await supabase.auth.signOut();

          if (signOutError) {
            throw signOutError;
          }
        }

        if (mountedRef.current) {
          captureHeight();

          setPassword("");
          setConfirmPassword("");

          setSuccess(
            data.session ? t.registeredWithoutConfirmation : t.registered,
          );

          setRegistrationComplete(true);
        }

        return;
      }

      const redirectTo = standalone
        ? `${window.location.origin}/auth/callback?next=/${locale}/reset-password`
        : `${window.location.origin}/${locale}/reset-password`;

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        {
          redirectTo,
        },
      );

      if (resetError) {
        throw resetError;
      }

      if (mountedRef.current) {
        setSuccess(t.resetSent);
      }
    } catch (caughtError) {
      if (!mountedRef.current) {
        return;
      }

      const message =
        caughtError instanceof Error ? caughtError.message.toLowerCase() : "";

      if (mode === "login") {
        if (message.includes("email not confirmed")) {
          setError(t.unconfirmedEmail);
        } else if (message.includes("invalid login credentials")) {
          setError(t.invalidLogin);
        } else {
          setError(t.loginError);
        }
      } else if (mode === "register") {
        setError(
          message.includes("already registered")
            ? t.emailExists
            : t.registerError,
        );
      } else {
        setError(t.resetError);
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  const title =
    mode === "login"
      ? t.loginTitle
      : mode === "forgot"
        ? t.forgotTitle
        : registrationComplete
          ? locale === "bg"
            ? "Готово!"
            : "You're all set!"
          : step === 1
            ? t.registerTitle
            : t.passwordTitle;

  const description =
    mode === "login"
      ? t.loginDescription
      : mode === "forgot"
        ? t.forgotDescription
        : step === 1
          ? t.registerDescription
          : t.passwordDescription;

  const submitLabel =
    mode === "login"
      ? t.submitLogin
      : mode === "forgot"
        ? t.submitForgot
        : step === 1
          ? t.continue
          : t.submitRegister;

  const loadingLabel =
    mode === "login"
      ? t.loggingIn
      : mode === "register"
        ? t.registering
        : t.sending;

  const Heading = standalone ? "h1" : "h2";

  return (
    <div className={styles.authLayout}>
      <div className={styles.brandPanel}>
        <Image
          src={LOGO_URL}
          alt="MAZU Bar & Restaurant"
          width={320}
          height={320}
          unoptimized
          className={styles.brandLogo}
        />
      </div>

      <div className={styles.content}>
        <div
          className={styles.modeSwitch}
          role="group"
          aria-label={t.modeSelection}
        >
          <span
            aria-hidden="true"
            className={`${styles.modeIndicator} ${
              isRegister ? styles.registerIndicator : ""
            }`}
          />

          <button
            type="button"
            aria-pressed={!isRegister}
            className={!isRegister ? styles.activeMode : ""}
            onClick={() => changeMode("login")}
            disabled={loading}
          >
            {t.login}
          </button>

          <button
            type="button"
            aria-pressed={isRegister}
            className={isRegister ? styles.activeMode : ""}
            onClick={() => changeMode("register")}
            disabled={loading}
          >
            {t.register}
          </button>
        </div>

        <div ref={stageRef} className={styles.stage}>
          <div
            key={`${mode}-${step}-${registrationComplete}`}
            className={styles.stageContent}
          >
            <div className={styles.heading}>
              <Heading ref={headingRef} tabIndex={-1}>
                {title}
              </Heading>

              {!registrationComplete && <p>{description}</p>}
            </div>

            {isRegister && !registrationComplete && (
              <div className={styles.progress}>
                <div className={styles.progressHeader}>
                  <span>{step === 1 ? t.personalDetails : t.security}</span>

                  <span>
                    {step} {t.of} 2
                  </span>
                </div>

                <div
                  className={styles.progressTrack}
                  role="progressbar"
                  aria-label={
                    locale === "bg"
                      ? "Прогрес на регистрацията"
                      : "Registration progress"
                  }
                  aria-valuemin={0}
                  aria-valuemax={2}
                  aria-valuenow={step}
                >
                  <span className={styles.progressFilled} />

                  <span className={step === 2 ? styles.progressFilled : ""} />
                </div>
              </div>
            )}

            {registrationComplete ? (
              <div className={styles.completed}>
                <div className={styles.completedIcon}>
                  <svg
                    viewBox="0 0 24 24"
                    width="30"
                    height="30"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                </div>

                <p role="status">{success}</p>

                <button
                  type="button"
                  className={styles.submitButton}
                  onClick={() => changeMode("login")}
                >
                  {t.backToLogin}

                  <span className={styles.submitArrow} aria-hidden="true">
                    →
                  </span>
                </button>
              </div>
            ) : (
              <form
                className={styles.form}
                onSubmit={handleSubmit}
                aria-busy={loading}
              >
                <fieldset className={styles.fields} disabled={loading}>
                  {isFirstStep && (
                    <div className={styles.field}>
                      <label htmlFor={`${id}-name`}>{t.name}</label>

                      <input
                        id={`${id}-name`}
                        type="text"
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder={t.namePlaceholder}
                        autoComplete="name"
                        required
                      />
                    </div>
                  )}

                  {!isSecondStep && (
                    <div className={styles.field}>
                      <label htmlFor={`${id}-email`}>{t.email}</label>

                      <input
                        id={`${id}-email`}
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="name@example.com"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                      />
                    </div>
                  )}

                  {isFirstStep && (
                    <div className={styles.field}>
                      <label htmlFor={`${id}-phone`}>
                        {t.phone}{" "}
                        <small className={styles.optional}>
                          ({t.optional})
                        </small>
                      </label>

                      <input
                        id={`${id}-phone`}
                        type="tel"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="+359..."
                        autoComplete="tel"
                      />
                    </div>
                  )}

                  {mode === "login" && (
                    <>
                      <PasswordField
                        label={t.password}
                        value={password}
                        onChange={setPassword}
                        autoComplete="current-password"
                        showLabel={t.showPassword}
                        hideLabel={t.hidePassword}
                      />

                      <div className={styles.formMeta}>
                        <button
                          type="button"
                          className={styles.textButton}
                          onClick={() => changeMode("forgot")}
                        >
                          {t.forgot}
                        </button>
                      </div>
                    </>
                  )}

                  {isSecondStep && (
                    <>
                      <PasswordField
                        label={t.password}
                        value={password}
                        onChange={setPassword}
                        autoComplete="new-password"
                        showLabel={t.showPassword}
                        hideLabel={t.hidePassword}
                        help={t.passwordHelp}
                      />

                      <PasswordField
                        label={t.confirmPassword}
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                        autoComplete="new-password"
                        showLabel={t.showPassword}
                        hideLabel={t.hidePassword}
                      />
                    </>
                  )}
                </fieldset>

                {error && (
                  <div className={styles.error} role="alert">
                    {error}
                  </div>
                )}

                {success && (
                  <div className={styles.success} role="status">
                    {success}
                  </div>
                )}

                <div
                  className={`${styles.actions} ${
                    isSecondStep ? styles.actionsWithBack : ""
                  }`}
                >
                  {isSecondStep && (
                    <button
                      type="button"
                      className={styles.backButton}
                      onClick={goBack}
                      disabled={loading}
                    >
                      <span aria-hidden="true">←</span>

                      {t.back}
                    </button>
                  )}

                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={loading}
                  >
                    <span>{loading ? loadingLabel : submitLabel}</span>

                    {loading ? (
                      <span className={styles.spinner} aria-hidden="true" />
                    ) : (
                      <span className={styles.submitArrow} aria-hidden="true">
                        →
                      </span>
                    )}
                  </button>
                </div>
              </form>
            )}

            {!registrationComplete && (
              <div className={styles.bottom}>
                {mode === "login" && (
                  <p>
                    {t.noAccount}{" "}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => changeMode("register")}
                      className={styles.textButton}
                    >
                      {t.createAccount}
                    </button>
                  </p>
                )}

                {mode === "register" && (
                  <p>
                    {t.haveAccount}{" "}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => changeMode("login")}
                      className={styles.textButton}
                    >
                      {t.login}
                    </button>
                  </p>
                )}

                {mode === "forgot" && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => changeMode("login")}
                    className={styles.textButton}
                  >
                    ← {t.backToLogin}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthPage({ initialMode }: { initialMode: AuthMode }) {
  const params = useParams();
  const router = useRouter();

  const locale: Locale = params.locale === "en" ? "en" : "bg";

  const t = copy[locale];

  const [mode, setMode] = useState<Mode>(initialMode);

  const languagePath = mode === "register" ? "register" : "login";

  const handleAuthenticated = () => {
    router.push(`/${locale}/account`);

    router.refresh();
  };

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <Link href={`/${locale}`} className={styles.homeLink}>
          ← {t.home}
        </Link>

        <nav className={styles.languages} aria-label={t.language}>
          {locale === "bg" ? (
            <span aria-current="page">BG</span>
          ) : (
            <Link href={`/bg/${languagePath}`} hrefLang="bg">
              BG
            </Link>
          )}

          <span className={styles.languageDivider}>/</span>

          {locale === "en" ? (
            <span aria-current="page">EN</span>
          ) : (
            <Link href={`/en/${languagePath}`} hrefLang="en">
              EN
            </Link>
          )}
        </nav>
      </header>

      <section className={styles.pageCard}>
        <AuthForm
          key={`${locale}-${initialMode}`}
          locale={locale}
          initialMode={initialMode}
          onAuthenticated={handleAuthenticated}
          onModeChange={setMode}
          standalone
        />
      </section>
    </main>
  );
}

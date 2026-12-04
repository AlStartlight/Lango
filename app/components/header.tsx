"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { LocaleSwitcher } from "@/components/settings/locale-switcher";

const navLinks = [
  { key: "nav.about", href: "/aboutus" },
  { key: "nav.how", href: "/how-its-works" },
  { key: "nav.languages", href: "/languages" },
  { key: "nav.reviews", href: "/reviews" },
  { key: "nav.pricing", href: "/pricing" },
];

function getLocalizedPath(path: string, locale: string): string {
  if (path === "/") {
    return `/${locale}`;
  }
  return `/${locale}${path}`;
}

export default function Header() {
  const params = useParams();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { t } = useTranslation();

  const locale = (params.lang as string) || "en";

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMobileMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="sticky top-0 z-50 w-full border-b border-gray-800/10 backdrop-blur-md supports-backdrop-filter:bg-lime-300/80"
    >
      <nav className="w-full px-4 py-2 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex h-14 items-center justify-between gap-3">
            <Link
              href={`/${locale}`}
              className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-900"
            >
              <Image src="/Logo.png" alt={t("common.logoAlt")} width={82} height={32} />
            </Link>

            <div className="hidden items-center gap-6 lg:flex xl:gap-8">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={getLocalizedPath(link.href, locale)}
                  className="group relative whitespace-nowrap text-sm font-medium text-gray-700 transition-colors duration-200 hover:text-gray-900"
                >
                  {t(link.key)}
                  <span className="absolute -bottom-1 left-0 h-0.5 w-0 bg-gray-900 transition-all duration-300 group-hover:w-full" />
                </Link>
              ))}
            </div>

            <div className="hidden items-center gap-3 lg:flex">
              <LocaleSwitcher currentLocale={locale} />
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  href={`/${locale}/sign-in`}
                  className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-green-500 px-5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-green-600"
                >
                  {t("cta.signup")}
                </Link>
              </motion.div>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-gray-800 transition-colors hover:bg-black/5 hover:text-gray-600 lg:hidden"
              aria-label="Toggle menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-site-menu"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isMobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>

          <AnimatePresence>
            {isMobileMenuOpen && (
              <motion.div
                id="mobile-site-menu"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden lg:hidden"
              >
                <div className="flex max-h-[calc(100dvh-4.5rem)] flex-col items-stretch gap-1 overflow-y-auto overscroll-contain py-3">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={getLocalizedPath(link.href, locale)}
                      className="flex min-h-11 items-center rounded-xl px-3 text-base font-medium text-gray-700 transition-colors hover:bg-black/5 hover:text-gray-900"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {t(link.key)}
                    </Link>
                  ))}
                  <div className="mt-2 border-t border-black/10 pt-3">
                    <LocaleSwitcher
                      currentLocale={locale}
                      variant="inline"
                      onLocaleChanged={() => setIsMobileMenuOpen(false)}
                    />
                  </div>
                  <Link
                    href={`/${locale}/sign-in`}
                    className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-green-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-green-600"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {t("cta.signup")}
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </motion.header>
  );
}

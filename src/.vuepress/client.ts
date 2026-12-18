import { defineClientConfig } from "vuepress/client";

const LOCALE_STORAGE_KEY = "hscant-locale";

type LocaleCode = "zh" | "en";

const detectBrowserLocale = (): LocaleCode => {
  if (typeof navigator === "undefined") {
    return "zh";
  }
  const languages = navigator.languages?.length
    ? navigator.languages
    : [navigator.language || ""];
  return languages.some((lang) => /^zh(?:[-_]|$)/i.test(lang)) ? "zh" : "en";
};

const isEnglishPath = (path: string): boolean =>
  path === "/en" || path.startsWith("/en/");

const withEnglishPrefix = (path: string): string =>
  path === "/" ? "/en/" : `/en${path}`;

const stripEnglishPrefix = (path: string): string => {
  const stripped = path.replace(/^\/en(?=\/|$)/, "");
  return stripped || "/";
};

const getStoredLocale = (): LocaleCode | null => {
  const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  return stored === "en" || stored === "zh" ? stored : null;
};

export default defineClientConfig({
  enhance({ router }) {
    if (typeof window === "undefined") {
      return;
    }

    document.addEventListener(
      "click",
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) {
          return;
        }
        const link = target.closest(
          ".vp-navbar .vp-dropdown-wrapper .vp-dropdown a[href]",
        );
        if (!link) {
          return;
        }
        const href = link.getAttribute("href") || "";
        window.localStorage.setItem(
          LOCALE_STORAGE_KEY,
          isEnglishPath(href) ? "en" : "zh",
        );
      },
      true,
    );

    const redirectToPreferredLocale = (path: string): string | null => {
      const preferred = getStoredLocale() ?? detectBrowserLocale();
      const english = isEnglishPath(path);
      if (preferred === "en" && !english) {
        return withEnglishPrefix(path);
      }
      if (preferred === "zh" && english) {
        return stripEnglishPrefix(path);
      }
      return null;
    };

    let initialLocaleChecked = false;

    router.isReady().then(() => {
      if (initialLocaleChecked) {
        return;
      }
      initialLocaleChecked = true;
      const current = router.currentRoute.value;
      const targetPath = redirectToPreferredLocale(current.path);
      if (!targetPath) {
        return;
      }
      void router.replace({
        path: targetPath,
        query: current.query,
        hash: current.hash,
      });
    });
  },
});

export type TelegramUser = {
  id?: number;
  username?: string;
  first_name?: string;
  last_name?: string;
};

type WebAppLike = {
  ready?: () => void;
  expand?: () => void;
  initDataUnsafe?: {
    user?: TelegramUser;
    start_param?: string;
  };
  openTelegramLink?: (url: string) => void;
};

declare global {
  interface Window {
    Telegram?: {
      WebApp?: WebAppLike;
    };
  }
}

export const getTelegramWebApp = (): WebAppLike | null =>
  window.Telegram?.WebApp ?? null;

export const initTelegramWebApp = (): TelegramUser | null => {
  const webApp = getTelegramWebApp();
  if (!webApp) return null;

  webApp.ready?.();
  webApp.expand?.();
  return webApp.initDataUnsafe?.user ?? null;
};

export const getStartParamToken = (): string | null => {
  const params = new URLSearchParams(window.location.search);
  const fromPair = params.get("pair");
  if (fromPair) return fromPair;

  const startApp = params.get("startapp");
  if (startApp?.startsWith("pair_")) {
    return startApp.replace("pair_", "");
  }

  const startParam = getTelegramWebApp()?.initDataUnsafe?.start_param;
  if (startParam?.startsWith("pair_")) {
    return startParam.replace("pair_", "");
  }

  return null;
};

export const openInviteLink = (url: string) => {
  const webApp = getTelegramWebApp();
  if (webApp?.openTelegramLink) {
    webApp.openTelegramLink(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
};

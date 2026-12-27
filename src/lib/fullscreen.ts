function fullscreenDocument() {
  return document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
  };
}

export function isFullscreen(): boolean {
  if (typeof document === "undefined") return false;
  const doc = fullscreenDocument();
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function requestFullscreen(): Promise<void> {
  if (typeof document === "undefined") return;
  const element = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };

  if (element.requestFullscreen) {
    await element.requestFullscreen();
    return;
  }

  if (element.webkitRequestFullscreen) {
    await Promise.resolve(element.webkitRequestFullscreen());
  }
}

export async function exitFullscreen(): Promise<void> {
  if (typeof document === "undefined") return;
  const doc = fullscreenDocument();

  if (doc.fullscreenElement && doc.exitFullscreen) {
    await doc.exitFullscreen();
    return;
  }

  if (doc.webkitExitFullscreen) {
    await Promise.resolve(doc.webkitExitFullscreen());
  }
}

export function subscribeFullscreenChange(listener: () => void) {
  if (typeof document === "undefined") {
    return () => undefined;
  }

  document.addEventListener("fullscreenchange", listener);
  document.addEventListener("webkitfullscreenchange", listener);

  return () => {
    document.removeEventListener("fullscreenchange", listener);
    document.removeEventListener("webkitfullscreenchange", listener);
  };
}

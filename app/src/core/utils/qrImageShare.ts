const PNG_TYPE = "image/png";

function dataUrlToFile(dataUrl: string, fileName: string): File {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new File([bytes], fileName, { type: PNG_TYPE });
}

function download(dataUrl: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/**
 * Hands a rendered QR code to the player as an image they can open in another app — the share
 * sheet where the browser can share files, a download otherwise. A player on a phone cannot scan
 * their own screen, so the image has to reach their gallery for a banking app to read it.
 *
 * Must run inside the click that asked for it: the share sheet only opens on a user gesture.
 */
export async function shareQrImage(dataUrl: string, fileName: string): Promise<void> {
  const file = dataUrlToFile(dataUrl, fileName);

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      // A dismissed share sheet is the player's choice, not a failure to fall back from.
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
    }
  }

  download(dataUrl, fileName);
}

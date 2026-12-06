import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

export type SaveFileResult = {
  /** Web browser download vs native share sheet */
  method: "download" | "share";
};

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file data"));
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.readAsDataURL(blob);
  });
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Save a generated file. On iOS/Android the WebView cannot write to Files.app
 * via `<a download>`, so we write to cache and open the native share sheet
 * (Save to Files / Drive / etc.).
 */
export async function saveExportedFile(
  blob: Blob,
  filename: string
): Promise<SaveFileResult> {
  const safeName = filename.replace(/[^\w.\-() ]+/g, "_");

  if (!Capacitor.isNativePlatform()) {
    triggerBrowserDownload(blob, safeName);
    return { method: "download" };
  }

  const base64 = await blobToBase64(blob);
  const path = `exports/${Date.now()}-${safeName}`;

  const written = await Filesystem.writeFile({
    path,
    data: base64,
    directory: Directory.Cache,
    recursive: true,
  });

  // Prefer the URI returned by writeFile; fall back to getUri.
  let fileUrl = written.uri;
  if (!fileUrl) {
    const uriResult = await Filesystem.getUri({
      path,
      directory: Directory.Cache,
    });
    fileUrl = uriResult.uri;
  }

  await Share.share({
    title: safeName,
    text: safeName,
    url: fileUrl,
    dialogTitle: "Save or share export",
  });

  return { method: "share" };
}

export function exportSuccessMessage(result: SaveFileResult, kind: string) {
  return result.method === "share"
    ? `${kind} ready — choose Save to Files (or another app)`
    : `${kind} downloaded`;
}

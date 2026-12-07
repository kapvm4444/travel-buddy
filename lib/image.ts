"use client";
/** Shrinks a photo on the phone before upload. square = centre crop (avatars). */
export async function shrinkImage(file: File, max: number, square = false): Promise<Blob> {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const sw = square ? side : img.width;
  const sh = square ? side : img.height;
  const scale = Math.min(1, max / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  canvas.getContext("2d")!.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  // JPEG: iOS Safari cannot encode WebP from canvas
  return new Promise((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error("encode failed"))), "image/jpeg", 0.82));
}

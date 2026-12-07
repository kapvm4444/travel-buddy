/* eslint-disable @next/next/no-img-element -- animated SVG must stay a plain img */
type Props = { seed: string; path?: string | null; size?: number; name?: string };

export function avatarUrl(seed: string, path?: string | null) {
  if (path) return `/api/sb/storage/v1/object/public/avatars/${path}`;
  return `https://api.dicebear.com/11.x/thumbs/svg?seed=${encodeURIComponent(seed)}&animation=true`; // seed also picks face, thumb colour and background colour
}

export function Avatar({ seed, path, size = 36, name = "" }: Props) {
  return (
    <img
      src={avatarUrl(seed, path)}
      width={size}
      height={size}
      alt={name}
      loading="lazy"
      className="shrink-0 rounded-full bg-sub object-cover"
      style={{ width: size, height: size }}
    />
  );
}

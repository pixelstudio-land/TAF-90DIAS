import { getAvatarFallback } from '../../utils/score';

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  ringColor?: string;
}

export function Avatar({ src, name, size = 'md', ringColor = 'border-blue-500' }: AvatarProps) {
  const sizeClass =
    size === 'sm' ? 'w-10 h-10 text-xs' : size === 'lg' ? 'w-24 h-24 text-2xl' : 'w-12 h-12 text-sm';

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border-2 ${ringColor} shrink-0 bg-slate-800`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full border-2 ${ringColor} shrink-0 bg-gradient-to-br from-blue-600 to-cyan-600 text-white font-heading font-bold flex items-center justify-center select-none`}
    >
      {getAvatarFallback(name)}
    </div>
  );
}

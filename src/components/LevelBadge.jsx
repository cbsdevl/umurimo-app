import { getLevelInfo } from '../utils/earnings';

export default function LevelBadge({ level, size = 'md' }) {
  const info = getLevelInfo(level);
  return (
    <span className={`level-badge level-badge--${size}`}>
      <span className="level-badge__dot" />
      {info.label}
    </span>
  );
}

// 여러 화면이 함께 쓰는 선 그림. 색은 글자색(currentColor)을 따른다.
import type { CSSProperties } from 'react';

type P = { size?: number; width?: number; style?: CSSProperties };

const line = (d: React.ReactNode, defaults: { size: number; width: number }) =>
  function Icon({ size = defaults.size, width = defaults.width, style }: P) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={width} aria-hidden="true" style={{ flexShrink: 0, ...style }}>
        {d}
      </svg>
    );
  };

export const BackIcon = line(<path d="M15 5l-7 7 7 7" />, { size: 18, width: 2 });
export const ChevronIcon = line(<path d="M9 5l7 7-7 7" />, { size: 18, width: 2 });
export const CloseIcon = line(<path d="M6 6l12 12M18 6L6 18" />, { size: 20, width: 2 });
export const PlusIcon = line(<path d="M12 5v14M5 12h14" />, { size: 24, width: 2 });
export const CheckIcon = line(<path d="M5 12.5l4.5 4.5L19 7.5" />, { size: 18, width: 3 });
export const SearchIcon = line(
  <>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M15 15l5 5" />
  </>,
  { size: 20, width: 2 },
);
export const LockIcon = line(
  <>
    <rect x="5" y="11" width="14" height="9" rx="1.5" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
  { size: 18, width: 1.8 },
);
export const PenIcon = line(<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" strokeLinejoin="round" />, { size: 18, width: 1.8 });
export const WarnIcon = line(<path d="M12 3l10 18H2zM12 10v5M12 18v.5" />, { size: 20, width: 2 });
export const ClockIcon = line(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </>,
  { size: 16, width: 2 },
);
export const PeopleIcon = line(
  <g strokeLinejoin="round">
    <circle cx="9" cy="9" r="3.2" />
    <path d="M3 19c0-3.2 2.6-5.4 6-5.4s6 2.2 6 5.4" />
    <circle cx="17" cy="8" r="2.4" />
    <path d="M16.5 13.2c2.7.2 4.5 2 4.5 4.8" />
  </g>,
  { size: 24, width: 1.8 },
);
export const EnvelopeIcon = line(
  <g strokeLinejoin="round">
    <rect x="3" y="6" width="18" height="13" rx="1.5" />
    <path d="M3.5 7l8.500 7 8.500-7" />
  </g>,
  { size: 22, width: 2 },
);

const solid = (d: string, base: number) =>
  function Icon({ size = base, style }: P) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" style={{ flexShrink: 0, ...style }}>
        <path d={d} />
      </svg>
    );
  };

export const PlayIcon = solid('M8 5v14l11-7z', 22);
export const PauseIcon = solid('M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', 22);
export const PrevIcon = solid('M5 5h2.5v14H5zM19 5v14L8.5 12z', 24);
export const NextIcon = solid('M16.5 5H19v14h-2.5zM5 5v14l10.5-7z', 24);
export const GridIcon = solid('M5 4h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM14 4h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM5 13h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM14 13h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1z', 22);

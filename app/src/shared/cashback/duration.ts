const MS_PER_MINUTE = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export interface DurationParts {
  days?: number;
  hours?: number;
  minutes?: number;
}

export function getDurationParts(msRemaining: number): DurationParts {
  const ms = Math.max(0, msRemaining);
  if (ms >= MS_PER_DAY) {
    return { days: Math.floor(ms / MS_PER_DAY) };
  }
  const hours = Math.floor(ms / MS_PER_HOUR);
  const minutes = Math.floor((ms - hours * MS_PER_HOUR) / MS_PER_MINUTE);
  return { hours, minutes };
}

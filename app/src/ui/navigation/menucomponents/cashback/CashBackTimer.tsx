import { useCallback, useEffect, useRef, useState } from "react";
import { t } from "../../../../i18n";

interface CashBackTimerProps {
  scheduled: string | number;
  refetchCashback: () => void;
}

const initialStateTimer = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
};

/**
 * Safely creates a Date object from various input formats
 * Handles Unix timestamps, date strings, and invalid formats gracefully.
 */
const createDateFromScheduled = (scheduled: string | number): Date => {
  if (typeof scheduled === "number") {
    // Handle Unix timestamp (assume milliseconds)
    return new Date(scheduled);
  }

  // Safely handle string input
  if (typeof scheduled === "string") {
    // If numeric string (timestamp)
    const numericValue = Number(scheduled);

    if (!isNaN(numericValue)) {
      return new Date(numericValue);
    }

    // Parse as date string
    const parsedDate = new Date(scheduled);
    if (isNaN(parsedDate.getTime())) {
      // NS-1717: Log invalid date format via logger service (console.warn not permitted by lint)
      return new Date(); // Return current time as fallback
    }
    return parsedDate;
  }

  // NS-1717: Log unexpected scheduled format via logger service (console.warn not permitted by lint)
  return new Date();
};

/**
 * Calculate time difference and return formatted time units
 */
const calculateTimeLeft = (endDate: Date) => {
  const now = new Date();
  const remainingTimeMs = endDate.getTime() - now.getTime();

  if (remainingTimeMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  const days = Math.floor(remainingTimeMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remainingTimeMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((remainingTimeMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((remainingTimeMs % (1000 * 60)) / 1000);

  return { days, hours, minutes, seconds, expired: false };
};

/**
 * Cashback timer component (handles refetch of cashback information when frequency turns zero)
 */
export function CashBackTimer({ scheduled, refetchCashback }: CashBackTimerProps) {
  const [timeLeft, setTimeLeft] = useState<typeof initialStateTimer>(initialStateTimer);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const updateTimer = useCallback(() => {
    const endDate = createDateFromScheduled(scheduled);
    const timeData = calculateTimeLeft(endDate);

    if (timeData.expired) {
      // Clear any existing interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      // Trigger refetch after a short delay
      timeoutRef.current = setTimeout(() => {
        refetchCashback();
      }, 100);
      return;
    }

    setTimeLeft({
      days: timeData.days,
      hours: timeData.hours,
      minutes: timeData.minutes,
      seconds: timeData.seconds,
    });
  }, [scheduled, refetchCashback]);

  useEffect(() => {
    updateTimer();

    intervalRef.current = setInterval(updateTimer, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [updateTimer]);

  return (
    <>
      <CounterSection
        time={timeLeft.days}
        text={t("cashback.cashbackCounter.days")}
      />
      <CounterSeparator />
      <CounterSection
        time={timeLeft.hours}
        text={t("cashback.cashbackCounter.hrs")}
      />
      <CounterSeparator />
      <CounterSection
        time={timeLeft.minutes}
        text={t("cashback.cashbackCounter.min")}
      />
      <CounterSeparator />
      <CounterSection
        time={timeLeft.seconds}
        text={t("cashback.cashbackCounter.sec")}
      />
    </>
  );
}

/**
 * Dots between the counter sections
 * @returns SVG
 */
const CounterSeparator = () => {
  return (
    <span className="timer-dots">
      <svg
        width="3"
        height="9"
        viewBox="0 0 3 9"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g opacity="0.7">
          <path
            d="M1.5 3C2.32843 3 3 2.32843 3 1.5C3 0.671573 2.32843 0 1.5 0C0.671573 0 0 0.671573 0 1.5C0 2.32843 0.671573 3 1.5 3Z"
            fill="#23E78B"
          />
          <path
            d="M1.5 9C2.32843 9 3 8.32843 3 7.5C3 6.67157 2.32843 6 1.5 6C0.671573 6 0 6.67157 0 7.5C0 8.32843 0.671573 9 1.5 9Z"
            fill="#23E78B"
          />
        </g>
      </svg>
    </span>
  );
};

/**
 * Each block in ( days, hours, minutes, seconds )
 * @returns Counter section
 */
const CounterSection = ({ time, text }: { time: number; text: string }) => {
  return (
    <div className="cashback-timer-item">
      <div className="cachback-timer-item-count">
        <h3>{time}</h3>
      </div>
      <div className="cachback-timer-item-text">
        <span>{text}</span>
      </div>
    </div>
  );
};

import { useState, useEffect, useRef } from 'react';

export const useGameTimer = (initialTime: number, onTimeUp?: () => void) => {
  const [timeLeft, setTimeLeft] = useState(initialTime);
  const [isActive, setIsActive] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            setIsActive(false);
            onTimeUp?.();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isActive, timeLeft, onTimeUp]);

  const start = () => {
    setIsActive(true);
    startTimeRef.current = Date.now();
  };

  const stop = () => {
    setIsActive(false);
  };

  const reset = (newTime?: number) => {
    setIsActive(false);
    setTimeLeft(newTime || initialTime);
    startTimeRef.current = 0;
  };

  const getElapsedTime = () => {
    if (startTimeRef.current === 0) return 0;
    return Date.now() - startTimeRef.current;
  };

  return {
    timeLeft,
    isActive,
    start,
    stop,
    reset,
    getElapsedTime
  };
};
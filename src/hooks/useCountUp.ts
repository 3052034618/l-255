import { useState, useEffect, useRef } from 'react';

interface UseCountUpOptions {
  duration?: number;
  startOnMount?: boolean;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: boolean;
}

export function useCountUp(
  end: number,
  {
    duration = 1500,
    startOnMount = true,
    decimals = 0,
    prefix = '',
    suffix = '',
    separator = true,
  }: UseCountUpOptions = {}
) {
  const [count, setCount] = useState(startOnMount ? 0 : end);
  const [isAnimating, setIsAnimating] = useState(false);
  const prevEndRef = useRef(end);
  const animationFrameRef = useRef<number | null>(null);

  const formatNumber = (num: number): string => {
    const fixed = num.toFixed(decimals);
    if (!separator) return `${prefix}${fixed}${suffix}`;
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${prefix}${parts.join('.')}${suffix}`;
  };

  useEffect(() => {
    if (prevEndRef.current === end) return;
    const startValue = prevEndRef.current;
    const endValue = end;
    const startTime = performance.now();
    setIsAnimating(true);

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const current = startValue + (endValue - startValue) * easeOutQuart;
      setCount(current);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        setCount(endValue);
        setIsAnimating(false);
        prevEndRef.current = endValue;
      }
    };

    if (!startOnMount) {
      setCount(endValue);
      prevEndRef.current = endValue;
      return;
    }

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [end, duration, startOnMount]);

  const start = () => {
    if (isAnimating) return;
    const startValue = 0;
    const endValue = end;
    const startTime = performance.now();
    setIsAnimating(true);

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      const current = startValue + (endValue - startValue) * easeOutQuart;
      setCount(current);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        setCount(endValue);
        setIsAnimating(false);
        prevEndRef.current = endValue;
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);
  };

  return {
    value: count,
    formatted: formatNumber(count),
    isAnimating,
    start,
  };
}

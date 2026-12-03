import { useEffect, useState } from 'react';

export function useCodeTyping(code: string, triggerKey: string) {
  const [typedLength, setTypedLength] = useState<number>(code.length);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !code) {
      setTypedLength(code.length);
      setIsTyping(false);
      return;
    }

    setTypedLength(0);
    setIsTyping(true);
    const total = code.length;
    const step = Math.max(3, Math.ceil(total / 28));

    const timer = window.setInterval(() => {
      setTypedLength((prev) => {
        const next = Math.min(total, prev + step);
        if (next >= total) {
          window.clearInterval(timer);
          setIsTyping(false);
        }
        return next;
      });
    }, 16);

    return () => {
      window.clearInterval(timer);
    };
  }, [triggerKey, code]);

  return {
    visibleCode: code.slice(0, typedLength),
    isTyping,
  };
}

// Enterprise hydration optimization to prevent white screens

/**
 * Progressive hydration - hydrate components as they become visible
 */
export function useProgressiveHydration(ref: React.RefObject<HTMLElement>) {
  const [isHydrated, setIsHydrated] = React.useState(false);

  React.useEffect(() => {
    if (!ref.current || typeof window === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && !isHydrated) {
            setIsHydrated(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin: '50px' }
    );

    observer.observe(ref.current);

    return () => observer.disconnect();
  }, [ref, isHydrated]);

  return isHydrated;
}

/**
 * Selective hydration - only hydrate interactive components
 */
export function useSelectiveHydration(isInteractive: boolean = true) {
  const [shouldHydrate, setShouldHydrate] = React.useState(false);

  React.useEffect(() => {
    if (isInteractive && typeof window !== 'undefined') {
      // Delay hydration until after critical rendering
      requestIdleCallback(() => {
        setShouldHydrate(true);
      }, { timeout: 500 });
    }
  }, [isInteractive]);

  return shouldHydrate;
}

/**
 * Prevent hydration mismatches by ensuring client-server parity
 */
export function useSafeHydration<T>(
  serverValue: T,
  clientValue: T
): T {
  const [value, setValue] = React.useState(serverValue);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setValue(clientValue);
  }, [clientValue]);

  return mounted ? value : serverValue;
}

// React import
import React from 'react';
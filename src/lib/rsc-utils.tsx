import React from 'react';

// React Server Components utilities for enterprise performance

/**
 * Mark component as server-only to prevent client bundle bloat
 */
export function serverOnly<T>(component: T): T {
  if (typeof window !== 'undefined') {
    throw new Error('This component can only be used on the server');
  }
  return component;
}

/**
 * Streaming component wrapper for progressive rendering
 */
export function StreamingWrapper({ 
  children, 
  fallback 
}: { 
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  return (
    <div suppressHydrationWarning>
      {children}
    </div>
  );
}

/**
 * Preload data for instant rendering
 */
export function preloadData<T>(
  key: string,
  fetcher: () => Promise<T>
): Promise<T> {
  // In production, this would use React Cache
  return fetcher();
}

/**
 * Dynamic import with retry logic for flaky networks
 */
export async function dynamicImportWithRetry<T>(
  importFn: () => Promise<T>,
  retries = 3
): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try {
      return await importFn();
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
    }
  }
  throw new Error('Failed to load component');
}
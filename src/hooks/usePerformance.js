import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { InteractionManager, AppState } from 'react-native';

// Performance monitoring hook
export function usePerformance() {
  const [isReady, setIsReady] = useState(false);
  const [renderTime, setRenderTime] = useState(0);
  const startTime = useRef(Date.now());

  useEffect(() => {
    InteractionManager.runAfterInteractions(() => {
      setIsReady(true);
      setRenderTime(Date.now() - startTime.current);
    });
  }, []);

  return { isReady, renderTime };
}

// Memory management hook
export function useMemoryManagement() {
  const [memoryUsage, setMemoryUsage] = useState(0);
  const [isLowMemory, setIsLowMemory] = useState(false);

  useEffect(() => {
    const checkMemory = () => {
      // React Native doesn't provide direct memory access
      // This is a placeholder for memory monitoring
      const usage = Math.random() * 100; // Simulated memory usage
      setMemoryUsage(usage);
      setIsLowMemory(usage > 80);
    };

    const interval = setInterval(checkMemory, 5000);
    return () => clearInterval(interval);
  }, []);

  const clearCache = useCallback(() => {
    // Clear any cached data
    setMemoryUsage(0);
    setIsLowMemory(false);
  }, []);

  return { memoryUsage, isLowMemory, clearCache };
}

// App state management hook
export function useAppState() {
  const [appState, setAppState] = useState(AppState.currentState);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    const handleAppStateChange = (nextAppState) => {
      setAppState(nextAppState);
      setIsActive(nextAppState === 'active');
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, []);

  return { appState, isActive };
}

// Debounced hook for performance
export function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Throttled hook for performance
export function useThrottle(value, limit) {
  const [throttledValue, setThrottledValue] = useState(value);
  const lastRan = useRef(Date.now());

  useEffect(() => {
    const handler = setTimeout(() => {
      if (Date.now() - lastRan.current >= limit) {
        setThrottledValue(value);
        lastRan.current = Date.now();
      }
    }, limit - (Date.now() - lastRan.current));

    return () => {
      clearTimeout(handler);
    };
  }, [value, limit]);

  return throttledValue;
}

// Optimized callback hook
export function useOptimizedCallback(callback, deps) {
  return useCallback(callback, deps);
}

// Optimized memo hook
export function useOptimizedMemo(factory, deps) {
  return useMemo(factory, deps);
}

// Lazy loading hook
export function useLazyLoading(loadFunction, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (loaded) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const result = await loadFunction();
      setData(result);
      setLoaded(true);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [loadFunction, loaded]);

  useEffect(() => {
    load();
  }, dependencies);

  const reload = useCallback(() => {
    setLoaded(false);
    setData(null);
    load();
  }, [load]);

  return { data, loading, error, reload };
}

// Intersection observer hook (for lazy loading)
export function useIntersectionObserver(options = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
        if (entry.isIntersecting && !hasIntersected) {
          setHasIntersected(true);
        }
      },
      options
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [options, hasIntersected]);

  return { elementRef, isIntersecting, hasIntersected };
}

// Performance metrics hook
export function usePerformanceMetrics() {
  const [metrics, setMetrics] = useState({
    renderCount: 0,
    lastRenderTime: 0,
    averageRenderTime: 0,
  });

  const renderStartTime = useRef(Date.now());

  useEffect(() => {
    const renderTime = Date.now() - renderStartTime.current;
    setMetrics(prev => ({
      renderCount: prev.renderCount + 1,
      lastRenderTime: renderTime,
      averageRenderTime: (prev.averageRenderTime + renderTime) / 2,
    }));
    renderStartTime.current = Date.now();
  });

  return metrics;
}

// Bundle size optimization hook
export function useBundleOptimization() {
  const [isOptimized, setIsOptimized] = useState(false);

  useEffect(() => {
    // Check if we're in development mode
    const isDev = __DEV__;
    
    if (!isDev) {
      // In production, enable optimizations
      setIsOptimized(true);
    }
  }, []);

  return { isOptimized };
}

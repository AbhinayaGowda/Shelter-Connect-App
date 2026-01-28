"use client";

import { useState, useEffect } from 'react';

// This custom hook is now hydration-safe.
// It initializes state with `initialValue` on both server and client,
// then loads the value from localStorage on the client in a `useEffect`.
function useLocalStorage<T>(key: string, initialValue: T): [T, (value: React.SetStateAction<T>) => void] {
  
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  useEffect(() => {
    // This effect runs only on the client, after the initial render,
    // so 'window' is guaranteed to be available.
    try {
      const item = window.localStorage.getItem(key);
      // If a value exists in localStorage, update the state.
      if (item) {
        setStoredValue(JSON.parse(item));
      }
    } catch (error) {
      console.error(`Error reading localStorage key “${key}”:`, error);
    }
  }, [key]);

  const setValue = (value: React.SetStateAction<T>) => {
    try {
      // Allow value to be a function so we have the same API as useState
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error(`Error setting localStorage key “${key}”:`, error);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') {
        return;
    }
    const handleStorageChange = (e: StorageEvent) => {
        if (e.key === key && e.newValue) {
            try {
                setStoredValue(JSON.parse(e.newValue));
            } catch (error) {
                console.error(error);
            }
        }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
        window.removeEventListener('storage', handleStorageChange);
    };
  }, [key]);

  return [storedValue, setValue];
}

export default useLocalStorage;

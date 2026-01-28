"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import type { Shelter, OTCToken, AppMode, Language, UserFilters, AuthState } from '@/lib/types';
import useLocalStorage from '@/hooks/useLocalStorage';
import shelterData from '@/data/shelters.json';
import { useToast } from "@/hooks/use-toast";
import { LatLngExpression } from 'leaflet';

interface AppContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  language: Language;
  setLanguage: (language: Language) => void;
  isEmergencyMode: boolean;
  toggleEmergencyMode: (force?: boolean) => void;
  isOnline: boolean;
  shelters: Shelter[];
  updateShelterOccupancy: (shelterId: string, newOccupancy: number) => void;
  addShelter: (data: { name: string; totalCapacity: number; area: string; landmark: string }) => void;
  otcTokens: OTCToken[];
  generateOTC: (shelter: Shelter, personType: OTCToken['personType'], specialNeeds: OTCToken['specialNeeds']) => OTCToken;
  updateTokenStatus: (tokenId: string, status: OTCToken['status']) => void;
  getShelterById: (id: string) => Shelter | undefined;
  translations: (key: string) => string;
  userFilters: UserFilters;
  setUserFilters: React.Dispatch<React.SetStateAction<UserFilters>>;
  pendingArrivals: OTCToken[];
  isAuthenticated: AuthState;
  login: (mode: AppMode, pass: string) => boolean;
  logout: () => void;
  sharingShelter: Shelter | null;
  setSharingShelter: React.Dispatch<React.SetStateAction<Shelter | null>>;
  userLocation: [number, number] | null;
  fetchUserLocation: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const translationsDb: { [key: string]: { [lang in Language]: string } } = {
    'shelter_name': { en: 'Shelter Name', hi: 'आश्रय का नाम', mr: 'निवारा नाव' },
};

const passwords = {
  Agent: 'agent123',
  Shelter: 'shelter123'
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [mode, setModeState] = useLocalStorage<AppMode>('appMode', 'User');
  const [language, setLanguage] = useLocalStorage<Language>('language', 'hi');
  const [isEmergencyMode, setEmergencyMode] = useLocalStorage<boolean>('isEmergencyMode', false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  
  const [shelters, setShelters] = useLocalStorage<Shelter[]>('shelters', shelterData.shelters);
  const [otcTokens, setOtcTokens] = useLocalStorage<OTCToken[]>('otcTokens', []);
  const [userFilters, setUserFilters] = useState<UserFilters>({ gender: 'any', ageGroup: 'any', pets: false, accessibility: [] });
  
  const [isAuthenticated, setIsAuthenticated] = useLocalStorage<AuthState>('isAuthenticated', { Agent: false, Shelter: false });
  const [sharingShelter, setSharingShelter] = useState<Shelter | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>([19.07, 72.88]);

  const { toast } = useToast();

  const toggleEmergencyMode = useCallback((force?: boolean) => {
    setEmergencyMode(prev => force !== undefined ? force : !prev);
  }, [setEmergencyMode]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
        setIsOnline(false);
        if (!isEmergencyMode) {
            toggleEmergencyMode(true);
            toast({
                title: "Connectivity Lost",
                description: "Emergency Mode activated automatically.",
                variant: "destructive",
            });
        }
    };

    if (typeof window !== 'undefined') {
        setIsOnline(window.navigator.onLine);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
    }

    return () => {
        if (typeof window !== 'undefined') {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        }
    };
  }, [isEmergencyMode, toggleEmergencyMode, toast]);
  
  const setMode = (newMode: AppMode) => {
    if (newMode !== 'User' && !isAuthenticated[newMode]) {
      // Defer mode change until successful login
      return; 
    }
    setModeState(newMode);
  }

  const login = (loginMode: AppMode, pass: string): boolean => {
    if (loginMode !== 'User' && passwords[loginMode] === pass) {
      setIsAuthenticated(prev => ({ ...prev, [loginMode]: true }));
      setModeState(loginMode);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(prev => ({...prev, [mode]: false}));
    setModeState('User');
  }

  const fetchUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => {
          console.error("Geolocation error:", error);
          toast({ variant: 'destructive', title: "Location Error", description: "Could not fetch your location." });
        }
      );
    }
  };

  const updateShelterOccupancy = (shelterId: string, newOccupancy: number) => {
    setShelters(prevShelters =>
      prevShelters.map(s =>
        s.id === shelterId ? { ...s, capacity: { ...s.capacity, occupied: newOccupancy } } : s
      )
    );
  };

  const addShelter = useCallback((data: { name: string; totalCapacity: number; area: string; landmark: string }) => {
    const newShelter: Shelter = {
      id: `shelter${Date.now()}`,
      name: data.name,
      location: {
        lat: 19.1 + (Math.random() - 0.5) * 0.1, // Random lat in Mumbai area
        lng: 72.85 + (Math.random() - 0.5) * 0.1,
        area: data.area,
        landmark: data.landmark,
      },
      capacity: {
        total: data.totalCapacity,
        occupied: 0,
      },
      eligibility: {
        gender: ['any'],
        ageGroup: ['any'],
        pets: false,
        accessibility: [],
      },
      amenities: ['food', 'blankets'],
      languages: ['hi', 'mr'],
      contact: { phone: '9999999999' },
      operatingHours: '24 Hours',
      rules: [],
      isEmergencyShelter: false,
      lastUpdated: new Date().toISOString(),
    };

    setShelters(prev => [...prev, newShelter]);
    toast({
      title: 'Shelter Added',
      description: `${data.name} is now part of the network.`,
    });
  }, [setShelters, toast]);
  
  const generateOTC = useCallback((shelter: Shelter, personType: OTCToken['personType'], specialNeeds: OTCToken['specialNeeds']): OTCToken => {
    const newOTC: OTCToken = {
      id: Math.floor(1000 + Math.random() * 9000).toString(),
      shelterId: shelter.id,
      shelterName: shelter.name,
      shelterAddress: `${shelter.location.landmark}, ${shelter.location.area}`,
      personType,
      specialNeeds,
      createdAt: Date.now(),
      expiresAt: Date.now() + (isEmergencyMode ? 4 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000),
      status: 'pending',
      priority: isEmergencyMode,
    };

    setOtcTokens(prev => [...prev, newOTC]);

    if (!isOnline) {
      toast({ title: "Offline: OTC Queued", description: "Your request is queued for Bluetooth relay." });
    } else {
        toast({ title: "OTC Generated", description: `Your code is ${newOTC.id}.`});
    }

    return newOTC;
  }, [isEmergencyMode, isOnline, setOtcTokens, toast]);

  const updateTokenStatus = useCallback((tokenId: string, status: OTCToken['status']) => {
    setOtcTokens(prevTokens => {
      const tokenToUpdate = prevTokens.find(t => t.id === tokenId);
      if (tokenToUpdate && tokenToUpdate.status === 'pending' && status === 'arrived') {
          const shelter = shelters.find(s => s.id === tokenToUpdate.shelterId);
          if (shelter) {
              updateShelterOccupancy(shelter.id, shelter.capacity.occupied + 1);
          }
      }
      return prevTokens.map(t => (t.id === tokenId ? { ...t, status } : t));
    });
  }, [setOtcTokens, shelters, updateShelterOccupancy]);

  // Token expiration
  useEffect(() => {
    const interval = setInterval(() => {
        const now = Date.now();
        setOtcTokens(prev => prev.map(t => t.status === 'pending' && t.expiresAt < now ? { ...t, status: 'expired' } : t));
    }, 60 * 1000); // check every minute
    return () => clearInterval(interval);
  }, [setOtcTokens]);

  const getShelterById = useCallback((id: string) => shelters.find(s => s.id === id), [shelters]);
  
  const translations = (key: string): string => {
    return translationsDb[key]?.[language] || key;
  };

  const pendingArrivals = otcTokens.filter(t => t.status === 'pending').sort((a,b) => (b.priority ? 1 : -1) - (a.priority ? 1 : -1) || b.createdAt - a.createdAt);

  const value = {
    mode,
    setMode,
    language,
    setLanguage,
    isEmergencyMode,
    toggleEmergencyMode,
    isOnline,
    shelters,
    updateShelterOccupancy,
    addShelter,
    otcTokens,
    generateOTC,
    updateTokenStatus,
    getShelterById,
    translations,
    userFilters,
    setUserFilters,
    pendingArrivals,
    isAuthenticated,
    login,
    logout,
    sharingShelter,
    setSharingShelter,
    userLocation,
    fetchUserLocation,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

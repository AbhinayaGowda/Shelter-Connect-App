"use client";

import { useAppContext } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";
import { LogOut, TriangleAlert, Zap } from 'lucide-react';
import dynamic from 'next/dynamic';

import ModeSwitcher from './ModeSwitcher';
import UserView from './user/UserView';
import AgentView from './agent/AgentView';
import ShelterView from './shelter/ShelterView';
import { Button } from "./ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import type { AppMode, Language } from "@/lib/types";
import { useState } from "react";
import LoginDialog from "./auth/LoginDialog";
import DataUsageMonitor from "./DataUsageMonitor";

const MeshNetworkVis = dynamic(() => import('./emergency/MeshNetworkVis'), { ssr: false, loading: () => <div className="h-full w-full bg-black flex items-center justify-center text-white">Loading Simulation...</div> });

export default function AppShell() {
  const { mode, setMode, isAuthenticated, logout, isEmergencyMode, toggleEmergencyMode, language, setLanguage } = useAppContext();
  const [loginDialogForMode, setLoginDialogForMode] = useState<AppMode | null>(null);

  const handleModeChange = (newMode: AppMode) => {
    if (newMode !== 'User' && !isAuthenticated[newMode]) {
      setLoginDialogForMode(newMode);
    } else {
      setMode(newMode);
    }
  };
  
  const onLoginSuccess = () => {
    setLoginDialogForMode(null);
  };

  const renderView = () => {
    if (isEmergencyMode) {
      // In emergency mode, the visualization takes the main content area
      return <MeshNetworkVis />;
    }

    if (loginDialogForMode) {
      return <LoginDialog mode={loginDialogForMode} onClose={() => setLoginDialogForMode(null)} onSuccess={onLoginSuccess} />;
    }

    switch (mode) {
      case 'User':
        return <UserView />;
      case 'Agent':
        if (isAuthenticated.Agent) return <AgentView />;
        break;
      case 'Shelter':
        if (isAuthenticated.Shelter) return <ShelterView />;
        break;
      default:
        return <UserView />;
    }
  };

  return (
    <div className={cn("min-h-screen w-full", isEmergencyMode ? 'emergency-mode bg-black' : '')}>
      <div className="flex flex-col min-h-screen bg-background text-foreground">
        
        <header className="sticky top-0 z-40 w-full border-b bg-card">
          <div className="container flex h-16 items-center space-x-4 px-4 sm:justify-between sm:space-x-0">
            <div className="flex gap-6 md:gap-10">
              <h1 className="font-headline text-lg font-bold flex items-center gap-2">
                <Zap className="h-6 w-6 text-primary" />
                ShelterConnect
              </h1>
            </div>

            <div className="flex flex-1 items-center justify-end space-x-4">
              <nav className="flex items-center space-x-2">
                <DataUsageMonitor />
                {!isEmergencyMode && <ModeSwitcher onModeChange={handleModeChange} />}
                 {mode !== 'User' && !isEmergencyMode && (
                  <Button variant="ghost" size="icon" className="h-9 w-9" onClick={logout}>
                    <LogOut className="h-5 w-5 text-muted-foreground" />
                    <span className="sr-only">Logout</span>
                  </Button>
                )}
                {!isEmergencyMode && (
                  <Select value={language} onValueChange={(value) => setLanguage(value as Language)}>
                    <SelectTrigger className="w-[80px] h-9 text-xs">
                      <SelectValue placeholder="Lang" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">EN</SelectItem>
                      <SelectItem value="hi">HI</SelectItem>
                      <SelectItem value="mr">MR</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => toggleEmergencyMode()}>
                  <TriangleAlert className={cn("h-5 w-5", isEmergencyMode ? "text-accent animate-pulse" : "text-muted-foreground")} />
                  <span className="sr-only">Toggle Emergency Mode</span>
                </Button>
              </nav>
            </div>
          </div>
        </header>
        
        <main className={cn("flex-1", isEmergencyMode ? "" : "container px-4 py-6")}>
          {renderView()}
        </main>
        
        {!isEmergencyMode && (
            <footer className="py-6 md:px-8 md:py-0 border-t bg-card">
                <div className="container flex flex-col items-center justify-between gap-4 md:h-16 md:flex-row">
                    <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
                        Built for India. Works offline.
                    </p>
                </div>
            </footer>
        )}
      </div>
    </div>
  );
}

"use client";

import { useAppContext } from "@/contexts/AppContext";
import { AppMode } from "@/lib/types";
import { Users, Shield, Building } from 'lucide-react';

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const modeConfig = {
    User: { icon: Users, label: 'User' },
    Agent: { icon: Shield, label: 'Agent' },
    Shelter: { icon: Building, label: 'Shelter' },
};

interface ModeSwitcherProps {
    onModeChange: (mode: AppMode) => void;
}

export default function ModeSwitcher({ onModeChange }: ModeSwitcherProps) {
  const { mode } = useAppContext();

  return (
    <Tabs value={mode} onValueChange={(value) => onModeChange(value as AppMode)} className="hidden md:block">
      <TabsList>
        {(Object.keys(modeConfig) as AppMode[]).map((m) => {
            const Icon = modeConfig[m].icon;
            return (
                <TabsTrigger key={m} value={m} className="flex gap-2 items-center">
                    <Icon className="h-4 w-4" />
                    {modeConfig[m].label}
                </TabsTrigger>
            )
        })}
      </TabsList>
    </Tabs>
  );
}

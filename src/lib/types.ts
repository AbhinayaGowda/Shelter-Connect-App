export type Shelter = {
  id: string;
  name: string;
  location: {
    lat: number;
    lng: number;
    area: string;
    landmark: string;
  };
  capacity: {
    total: number;
    occupied: number;
  };
  eligibility: {
    gender: ('male' | 'female' | 'family' | 'any')[];
    ageGroup: ('any' | 'adult' | 'senior' | 'youth' | 'child')[];
    pets: boolean;
    accessibility: ('wheelchair' | 'visual' | 'hearing')[];
  };
  amenities: ('food' | 'shower' | 'blankets' | 'charging' | 'medical')[];
  languages: ('en' | 'hi' | 'mr')[];
  contact: { phone: string; };
  operatingHours: string;
  rules: string[];
  isEmergencyShelter: boolean;
  lastUpdated: string;
};

export type OTCToken = {
  id: string; // 4-digit code
  shelterId: string;
  shelterName: string;
  shelterAddress: string;
  personType: 'man' | 'woman' | 'family' | 'other';
  specialNeeds: ('wheelchair' | 'children' | 'pets' | 'medical')[];
  createdAt: number; // timestamp
  expiresAt: number; // timestamp
  status: 'pending' | 'arrived' | 'expired' | 'cancelled';
  priority: boolean; // true if emergency
};

export type BluetoothNode = {
  id: string;
  area: string;
  lat: number;
  lng: number;
};

export type BluetoothConnection = {
  from: string;
  to: string;
  distance: number;
};

export type BluetoothPacket = {
  packetId: string;
  token: OTCToken;
  hopCount: number;
  maxHops: number;
  route: string[];
  currentNodeIndex: number;
  status: 'queued' | 'hopping' | 'delivered' | 'failed';
};

export type AppMode = 'User' | 'Agent' | 'Shelter';

export type Language = 'en' | 'hi' | 'mr';

export type AppTranslations = {
  [key: string]: {
    [lang in Language]: string;
  };
};

export type UserFilters = {
    gender: string;
    ageGroup: string;
    pets: boolean;
    accessibility: string[];
};

export type AuthState = {
  Agent: boolean;
  Shelter: boolean;
};

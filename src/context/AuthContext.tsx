import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocalUserProfile {
  id: string;
  displayName: string;
  photoURL: string;
  updatedAt: number;
}

interface AuthContextType {
  user: LocalUserProfile;
  loading: boolean;
  refreshUser: () => Promise<void>;
  updateProfile: (displayName: string, photoURL: string) => Promise<void>;
}

const DEFAULT_USER: LocalUserProfile = {
  id: 'local-viewer',
  displayName: 'Ava Guest',
  photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&q=80',
  updatedAt: 0,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<LocalUserProfile>(DEFAULT_USER);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const [localName, localAvatar] = await Promise.all([
        AsyncStorage.getItem('ava_user_name'),
        AsyncStorage.getItem('ava_user_avatar'),
      ]);

      setUser({
        id: 'local-viewer',
        displayName: localName || DEFAULT_USER.displayName,
        photoURL: localAvatar || DEFAULT_USER.photoURL,
        updatedAt: Date.now(),
      });
    } catch (error) {
      console.log('Error loading local profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (displayName: string, photoURL: string) => {
    try {
      await AsyncStorage.setItem('ava_user_name', displayName);
      await AsyncStorage.setItem('ava_user_avatar', photoURL);

      setUser({
        id: 'local-viewer',
        displayName: displayName || DEFAULT_USER.displayName,
        photoURL: photoURL || DEFAULT_USER.photoURL,
        updatedAt: Date.now(),
      });
    } catch (error) {
      console.error('Error updating local profile:', error);
      throw error;
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

import React, { createContext, useContext, useEffect, useState } from 'react';
import { insforge } from '../services/insforge';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthContextType {
  session: any | null;
  user: any | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (displayName: string, photoURL: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const response = await insforge.auth.getCurrentUser();
      const apiUser = response?.data?.user;
      
      // Load local overrides
      const localName = await AsyncStorage.getItem('ava_user_name');
      const localAvatar = await AsyncStorage.getItem('ava_user_avatar');
      
       const mergedUser = apiUser ? {
         ...apiUser,
         displayName: localName || (apiUser.profile && apiUser.profile.name) || '',
         photoURL: localAvatar || (apiUser.profile && apiUser.profile.avatar_url) || ''
       } : (localName || localAvatar ? {
         displayName: localName || 'Alex Mitchell',
         photoURL: localAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&q=80'
       } : null);

      setUser(mergedUser);
    } catch (error) {
      console.log('Error refreshing user:', error);
      // Even if API fails, try to load local profile
       const localName = await AsyncStorage.getItem('ava_user_name');
       const localAvatar = await AsyncStorage.getItem('ava_user_avatar');
       if (localName || localAvatar) {
         setUser({
           id: 'local-user',
           createdAt: new Date().toISOString(),
           updatedAt: new Date().toISOString(),
           email: '',
           emailVerified: false,
           metadata: {},
           profile: {
             name: localName || 'Alex Mitchell',
             avatar_url: localAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&q=80'
           },
           displayName: localName || 'Alex Mitchell',
           photoURL: localAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&q=80'
         });
       } else {
         setUser(null);
       }
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (displayName: string, photoURL: string) => {
    try {
      await AsyncStorage.setItem('ava_user_name', displayName);
      await AsyncStorage.setItem('ava_user_avatar', photoURL);
      
      setUser((prev: any) => ({
        ...prev,
        displayName,
        photoURL,
        updatedAt: Date.now()
      }));
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const signOut = async () => {
    await insforge.auth.signOut();
    await AsyncStorage.removeItem('ava_user_name');
    await AsyncStorage.removeItem('ava_user_avatar');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ session: null, user, loading, signOut, refreshUser, updateProfile }}>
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

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator,  } from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { fetchGenres } from '../services/tmdb';

const GenreScreen = () => {
  const navigation = useNavigation<any>();
  const [genres, setGenres] = useState<any[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetchGenres();
        // Just take the first 9 genres for the 3x3 grid
        setGenres(res.genres.slice(0, 9));
      } catch (error) {
        console.error('Failed to load genres:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const toggleSelect = (id: number) => {
    if (selected.includes(id)) {
      setSelected(selected.filter((i) => i !== id));
    } else {
      setSelected([...selected, id]);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ChevronLeft color="#FFF" size={24} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Titles */}
        <ThemeText style={styles.title}>Select Your Favourite Genre</ThemeText>
        <ThemeText style={styles.subtitle}>
          Select your favourite genres of movies, tv shows{'\n'}and animes to set your feed recommendation
        </ThemeText>

        {/* Grid */}
        {loading ? (
          <ActivityIndicator size="large" color="#8A2BE2" style={{ marginTop: 50 }} />
        ) : (
          <View style={styles.grid}>
            {genres.map((genre) => {
              const isSelected = selected.includes(genre.id);
              return (
                <TouchableOpacity
                  key={genre.id}
                  style={[
                    styles.gridItem,
                    isSelected && styles.gridItemSelected
                  ]}
                  onPress={() => toggleSelect(genre.id)}
                  activeOpacity={0.7}
                >
                  <ThemeText style={[styles.genreText, isSelected && { color: '#FFF' }]}>{genre.name}</ThemeText>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bottom Buttons */}
      <View style={styles.bottomButtons}>
        <TouchableOpacity style={styles.continueBtn} onPress={() => navigation.navigate('MainTabs')}>
          <ThemeText style={styles.continueText}>Continue</ThemeText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skipBtn} onPress={() => navigation.navigate('MainTabs')}>
          <ThemeText style={styles.skipText}>Skip</ThemeText>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    backgroundColor: '#000000',
  },
  backBtn: {
    padding: 4,
  },
  title: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  subtitle: {
    color: '#828282',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 40,
    marginBottom: 30,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
    justifyContent: 'center',
  },
  gridItem: {
    width: '30%',
    aspectRatio: 0.85,
    backgroundColor: '#161618',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 8,
  },
  gridItemSelected: {
    borderColor: '#8A2BE2',
    backgroundColor: '#351259',
  },
  genreText: {
    color: '#828282',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomButtons: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    gap: 12,
  },
  continueBtn: {
    backgroundColor: '#8A2BE2',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  continueText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  skipBtn: {
    backgroundColor: 'transparent',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  skipText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});

export default GenreScreen;


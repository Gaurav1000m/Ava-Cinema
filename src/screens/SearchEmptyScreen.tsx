import React from 'react';
import { View, StyleSheet, TextInput, TouchableOpacity,  } from 'react-native';
import ThemeText from '../components/ThemeText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search as SearchIcon } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

const SearchEmptyScreen = () => {
  const navigation = useNavigation<any>();

  return (
    <SafeAreaView style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchInputWrapper}>
          <SearchIcon color="#828282" size={18} style={styles.searchIcon} />
          <TextInput
            placeholder="Search movies, series, actors..."
            placeholderTextColor="#828282"
            style={styles.searchInput}
          />
        </View>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ThemeText style={styles.cancelText}>Cancel</ThemeText>
        </TouchableOpacity>
      </View>

      {/* Empty State */}
      <View style={styles.emptyContainer}>
        {/* Magnifier Illustration */}
        <View style={styles.illustrationWrapper}>
          <ThemeText style={styles.magnifierEmoji}>🔍</ThemeText>
          <View style={styles.bubbleDot}>
            <ThemeText style={styles.bubbleText}>···</ThemeText>
          </View>
        </View>

        <ThemeText style={styles.emptyTitle}>We Are Sorry, We Can{'\n'}Not Find The Movie :(</ThemeText>
        <ThemeText style={styles.emptySubtitle}>
          Find your movie by Type title,{'\n'}categories, years, etc.
        </ThemeText>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111111', paddingHorizontal: 16 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 20,
    gap: 10,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E2127',
    borderRadius: 25,
    paddingHorizontal: 14,
    height: 46,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, color: '#FFF', fontSize: 14 },
  cancelText: { color: '#FFF', fontSize: 14 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  illustrationWrapper: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    position: 'relative',
  },
  magnifierEmoji: {
    fontSize: 80,
  },
  bubbleDot: {
    position: 'absolute',
    top: 10,
    right: 0,
    backgroundColor: '#0095FF',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  bubbleText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  emptyTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 12,
  },
  emptySubtitle: {
    color: '#666',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default SearchEmptyScreen;

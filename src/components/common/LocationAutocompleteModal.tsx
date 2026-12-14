import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  TextInput,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  FontFamily,
  ms,
  mvs,
  rf,
  SearchIcon,
  RedCrossIcon,
  PinIcon,
} from '../../helpers';
import { fetchPlacePredictions, GooglePlacePrediction } from '../../services/googlePlacesService';

export interface LocationSelectedResult {
  address: string;
  cityName: string;
  placeId?: string;
  cityId?: string;
}

interface LocationAutocompleteModalProps {
  visible: boolean;
  title: string;
  initialQuery?: string;
  placeholder?: string;
  popularCities?: Array<{ id: string; label: string; sublabel?: string }>;
  onSelect: (result: LocationSelectedResult) => void;
  onClose: () => void;
}

export const LocationAutocompleteModal: React.FC<LocationAutocompleteModalProps> = ({
  visible,
  title,
  initialQuery = '',
  placeholder = 'Search city, town, or address...',
  popularCities = [],
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [predictions, setPredictions] = useState<GooglePlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync initial query when opened
  useEffect(() => {
    if (visible) {
      setQuery(initialQuery);
      setPredictions([]);
      if (initialQuery.trim().length >= 1) {
        searchPlaces(initialQuery.trim());
      }
    } else {
      setQuery('');
      setPredictions([]);
      setIsLoading(false);
    }
  }, [visible, initialQuery]);

  const searchPlaces = useCallback(async (inputText: string) => {
    if (!inputText || inputText.trim().length < 1) {
      setPredictions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      console.log('[LocationAutocompleteModal] Triggering fetchPlacePredictions for:', inputText);
      const results = await fetchPlacePredictions(inputText);
      setPredictions(results);
    } catch (err) {
      console.error('[LocationAutocompleteModal] Error searching places:', err);
      setPredictions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleQueryChange = (text: string) => {
    setQuery(text);
    console.log('[LocationAutocompleteModal] Search input changed:', text);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!text || text.trim().length < 1) {
      setPredictions([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      searchPlaces(text);
    }, 200);
  };

  const handleSelectPrediction = (item: GooglePlacePrediction) => {
    const address = item.description;
    const cityName = item.structured_formatting.main_text;
    const placeId = item.place_id;

    // Attempt to match with known city ID in popularCities
    const matchedCity = popularCities.find(
      (c) =>
        c.label.toLowerCase() === cityName.toLowerCase() ||
        address.toLowerCase().includes(c.label.toLowerCase())
    );

    onSelect({
      address,
      cityName,
      placeId,
      cityId: matchedCity?.id,
    });
    handleClose();
  };

  const handleSelectPopularCity = (city: { id: string; label: string; sublabel?: string }) => {
    const address = city.sublabel ? `${city.label}, ${city.sublabel}, India` : `${city.label}, India`;
    onSelect({
      address,
      cityName: city.label,
      cityId: city.id,
    });
    handleClose();
  };

  const handleClose = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setQuery('');
    setPredictions([]);
    setIsLoading(false);
    onClose();
  };

  if (!visible) return null;

  const showPopularCities = query.trim().length < 2;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={styles.container}
            >
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.titleRow}>
                  <PinIcon width={ms(18)} height={mvs(18)} color="#DC2626" />
                  <Text style={styles.title}>{title}</Text>
                </View>
                <TouchableOpacity
                  onPress={handleClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Close location search"
                >
                  <RedCrossIcon width={ms(14)} height={mvs(14)} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Google Places Search Bar */}
              <View style={styles.searchBar}>
                <SearchIcon width={ms(16)} height={mvs(16)} color="#94A3B8" />
                <TextInput
                  style={styles.searchInput}
                  placeholder={placeholder}
                  placeholderTextColor="#94A3B8"
                  value={query}
                  onChangeText={handleQueryChange}
                  autoFocus={true}
                  autoCapitalize="words"
                  autoCorrect={false}
                  clearButtonMode="while-editing"
                />
                {isLoading && (
                  <ActivityIndicator size="small" color="#DC2626" style={styles.spinner} />
                )}
                {!isLoading && query.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setQuery('');
                      setPredictions([]);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <RedCrossIcon width={ms(14)} height={mvs(14)} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Results or Popular Cities List */}
              {showPopularCities ? (
                <View style={styles.listWrapper}>
                  <Text style={styles.sectionHeader}>Major Cities & Transport Hubs</Text>
                  <FlatList
                    data={popularCities.slice(0, 30)}
                    keyExtractor={(item) => item.id}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={styles.itemRow}
                        onPress={() => handleSelectPopularCity(item)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.pinCircle}>
                          <PinIcon width={ms(15)} height={mvs(15)} color="#475569" />
                        </View>
                        <View style={styles.itemTextCol}>
                          <Text style={styles.itemTitle}>{item.label}</Text>
                          {Boolean(item.sublabel) && (
                            <Text style={styles.itemSubtitle}>{item.sublabel}</Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    )}
                  />
                </View>
              ) : (
                <View style={styles.listWrapper}>
                  {predictions.length > 0 ? (
                    <FlatList
                      data={predictions}
                      keyExtractor={(item) => item.place_id}
                      keyboardShouldPersistTaps="handled"
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={styles.itemRow}
                          onPress={() => handleSelectPrediction(item)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.pinCircle}>
                            <PinIcon width={ms(15)} height={mvs(15)} color="#DC2626" />
                          </View>
                          <View style={styles.itemTextCol}>
                            <Text style={styles.itemTitle} numberOfLines={1}>
                              {item.structured_formatting.main_text}
                            </Text>
                            {Boolean(item.structured_formatting.secondary_text) && (
                              <Text style={styles.itemSubtitle} numberOfLines={1}>
                                {item.structured_formatting.secondary_text}
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      )}
                      ListFooterComponent={
                        <View style={styles.googleAttribution}>
                          <Text style={styles.googleAttributionText}>powered by Google</Text>
                        </View>
                      }
                    />
                  ) : !isLoading ? (
                    <View style={styles.emptyContainer}>
                      <Text style={styles.emptyText}>No locations found for &quot;{query}&quot;</Text>
                      <Text style={styles.emptySubtext}>
                        Try searching with city name or landmark
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default LocationAutocompleteModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: ms(20),
    borderTopRightRadius: ms(20),
    maxHeight: '88%',
    minHeight: '60%',
    paddingBottom: mvs(24),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ms(20),
    paddingTop: mvs(18),
    paddingBottom: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  closeBtn: {
    padding: ms(4),
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(12),
    height: mvs(44),
    marginHorizontal: ms(16),
    marginTop: mvs(12),
    marginBottom: mvs(8),
    gap: ms(8),
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
    paddingVertical: 0,
    height: '100%',
  },
  spinner: {
    marginRight: ms(4),
  },
  listWrapper: {
    flex: 1,
    paddingHorizontal: ms(8),
  },
  sectionHeader: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12),
    color: '#64748B',
    paddingHorizontal: ms(12),
    paddingVertical: mvs(8),
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: mvs(12),
    paddingHorizontal: ms(12),
    borderRadius: ms(8),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pinCircle: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: ms(12),
  },
  itemTextCol: {
    flex: 1,
  },
  itemTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#0F172A',
    marginBottom: mvs(2),
  },
  itemSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#64748B',
  },
  googleAttribution: {
    alignItems: 'center',
    paddingVertical: mvs(16),
  },
  googleAttributionText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11),
    color: '#94A3B8',
  },
  emptyContainer: {
    paddingVertical: mvs(36),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#475569',
    textAlign: 'center',
    marginBottom: mvs(4),
  },
  emptySubtext: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#94A3B8',
    textAlign: 'center',
  },
});

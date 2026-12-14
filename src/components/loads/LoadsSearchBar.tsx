import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SearchIcon, ClearCircleIcon, FontFamily, ms, mvs, rf } from '../../helpers';

interface LoadsSearchBarProps {
  value: string;
  onChangeDebounced: (text: string) => void;
  placeholder?: string;
  isSearching?: boolean;
}

export const LoadsSearchBar: React.FC<LoadsSearchBarProps> = ({
  value,
  onChangeDebounced,
  placeholder = 'Search loads, companies, routes...',
  isSearching = false,
}) => {
  const [inputText, setInputText] = useState(value);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync internal state if external value changes (e.g. on reset)
  useEffect(() => {
    setInputText(value);
  }, [value]);

  const handleTextChange = (text: string) => {
    setInputText(text);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onChangeDebounced(text);
    }, 350);
  };

  const handleClear = () => {
    setInputText('');
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    onChangeDebounced('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <SearchIcon width={ms(18)} height={mvs(18)} color="#94A3B8" />
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          value={inputText}
          onChangeText={handleTextChange}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {isSearching ? (
          <ActivityIndicator size="small" color="#DC2626" style={styles.spinner} />
        ) : inputText.length > 0 ? (
          <TouchableOpacity
            onPress={handleClear}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.clearBtn}
          >
            <ClearCircleIcon width={ms(18)} height={mvs(18)} color="#94A3B8" />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

export default LoadsSearchBar;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: ms(16),
    marginTop: mvs(14),
    marginBottom: mvs(10),
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: ms(12),
    height: mvs(46),
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#0F172A',
    marginLeft: ms(10),
    paddingVertical: 0,
  },
  clearBtn: {
    padding: ms(2),
  },
  spinner: {
    marginLeft: ms(4),
  },
});

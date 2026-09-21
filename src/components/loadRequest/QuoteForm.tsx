import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { FontFamily, RightArrowIcon, ms, mvs, rf, Radius } from '../../helpers';

interface QuoteFormProps {
  onSendQuote?: (remark: string, price: string) => void;
}

export const QuoteForm: React.FC<QuoteFormProps> = ({ onSendQuote }) => {
  const [remark, setRemark] = useState('');
  const [price, setPrice] = useState('');

  const handleSendQuote = () => {
    if (onSendQuote) {
      onSendQuote(remark, price);
    } else {
      Alert.alert(
        'Quote Sent',
        `Quote details submitted successfully.\nRemark: ${remark || 'N/A'}\nPrice: ₹${price || '0'}`
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Side-by-Side Inputs */}
      <View style={styles.inputsRow}>
        {/* Remark Input */}
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.textInput}
            placeholder="Enter Remark"
            placeholderTextColor="#B8B8B8"
            value={remark}
            onChangeText={setRemark}
          />
        </View>

        {/* Price Input */}
        <View style={styles.inputWrapper}>
          <Text style={styles.rupeeSymbol}>₹</Text>
          <TextInput
            style={[styles.textInput, styles.priceInputText]}
            placeholder="Enter Price"
            placeholderTextColor="#B8B8B8"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
          />
        </View>
      </View>

      {/* Send Quote Full-Width Red Button */}
      <TouchableOpacity
        style={styles.sendButton}
        onPress={handleSendQuote}
        activeOpacity={0.85}
      >
        <Text style={styles.sendButtonText}>Send Quote</Text>
        <RightArrowIcon width={ms(16)} height={mvs(16)} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

export default QuoteForm;

const styles = StyleSheet.create({
  container: {
    marginTop: mvs(14),
    gap: mvs(10),
  },
  inputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  inputWrapper: {
    flex: 1,
    height: mvs(42),
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2E5E9',
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(12),
  },
  rupeeSymbol: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#888999',
    marginRight: ms(4),
  },
  textInput: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#2C3137',
    flex: 1,
    height: '100%',
    paddingVertical: 0,
  },
  priceInputText: {
    paddingLeft: 0,
  },
  sendButton: {
    height: mvs(42),
    backgroundColor: '#CA1C24',
    borderRadius: Radius.md,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: ms(8),
  },
  sendButtonText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
});

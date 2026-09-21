import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors, ms, mvs, Radius } from '../../helpers';
import { BeforeAuthNavigationProp } from '../../navigation/types';
import { OnboardingHeader } from '../../components/onboarding/OnboardingHeader';
import { OnboardingSlide, OnboardingSlideData } from '../../components/onboarding/OnboardingSlide';
import { OnboardingFooter } from '../../components/onboarding/OnboardingFooter';

const SLIDES: OnboardingSlideData[] = [
  {
    id: 'network',
    eyebrow: 'Get new experience of',
    title: 'Extensive Network',
    description:
      'Access a massive network of verified Transporters and Shippers across the nation and get your huge consignment delivered at your desire location',
    image: require('../../assets/images/onboarding/slide1.png'),
  
  },
  {
    id: 'booking',
    title: 'Load Booking',
    description:
      'Transporter can add multiple high capacity fleets and Shipper can book them by putting Load Requests',
    image: require('../../assets/images/onboarding/slide2.png'),
  },
  {
    id: 'tracking',
    title: 'Track Shipments',
    description:
      'Pickup, Track, Deliver your huge shipments through Fleetronix',
    image: require('../../assets/images/onboarding/slide3.png'),
  },
];

export const OnboardingScreen: React.FC = () => {
  const navigation = useNavigation<BeforeAuthNavigationProp>();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const { width: windowWidth } = useWindowDimensions();
  const slideWidth = windowWidth - ms(16);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / slideWidth);
    if (index >= 0 && index < SLIDES.length) {
      setCurrentIndex(index);
    }
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    } else {
      handleComplete();
    }
  };

  const handleSelectIndex = (index: number) => {
    flatListRef.current?.scrollToIndex({
      index,
      animated: true,
    });
  };

  const handleComplete = () => {
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.cardContainer}>
        {/* Header with Fleetronix Logo & Skip Button */}
        <OnboardingHeader onSkip={handleComplete} showSkip={currentIndex < SLIDES.length - 1} />

        {/* Horizontal Carousel */}
        <FlatList
          ref={flatListRef}
          data={SLIDES}
          renderItem={({ item }) => <OnboardingSlide item={item} slideWidth={slideWidth} />}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          snapToInterval={slideWidth}
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          style={styles.flatList}
          getItemLayout={(_, index) => ({
            length: slideWidth,
            offset: slideWidth * index,
            index,
          })}
        />

        {/* Bottom Footer Controls */}
        <OnboardingFooter
          total={SLIDES.length}
          currentIndex={currentIndex}
          onNext={handleNext}
          onSelectIndex={handleSelectIndex}
        />
      </View>
    </SafeAreaView>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.primary[100],
  },
  cardContainer: {
    flex: 1,
    marginHorizontal: ms(8),
    marginTop: mvs(6),
    marginBottom: mvs(10),
    borderRadius: Radius.lg,
    // backgroundColor: Colors.primary[50], // Very light pink #FEF6F6
    overflow: 'hidden',
  },
  flatList: {
    flex: 1,
  },
});

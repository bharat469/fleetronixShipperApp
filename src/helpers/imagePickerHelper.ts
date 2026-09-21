import {
  launchCamera,
  launchImageLibrary,
  CameraOptions,
  ImageLibraryOptions,
  ImagePickerResponse,
} from 'react-native-image-picker';
import { Alert, Platform } from 'react-native';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  openSettings,
  Permission,
} from 'react-native-permissions';
import { pick, types } from '@react-native-documents/picker';

const DEFAULT_IMAGE_PICKER_OPTIONS: CameraOptions & ImageLibraryOptions = {
  mediaType: 'photo',
  quality: 0.8,
  maxWidth: 1280,
  maxHeight: 1280,
  includeBase64: false,
  saveToPhotos: false,
};

export interface ImagePickerResult {
  success: boolean;
  uri?: string;
  name?: string;
  type?: string;
  size?: number;
  isCancelled?: boolean;
  error?: string;
}

/**
 * Handle Permission checking and requesting across iOS and Android via react-native-permissions
 */
export const requestDevicePermission = async (type: 'camera' | 'gallery'): Promise<boolean> => {
  try {
    let targetPermission: Permission | null = null;

    if (type === 'camera') {
      targetPermission = Platform.select({
        android: PERMISSIONS.ANDROID.CAMERA,
        ios: PERMISSIONS.IOS.CAMERA,
        default: null,
      });
    } else {
      if (Platform.OS === 'android') {
        // Android 13+ (API 33+) uses Android System Photo Picker which requires no storage permission
        if (Platform.Version >= 33) {
          return true;
        }
        targetPermission = PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;
      } else if (Platform.OS === 'ios') {
        targetPermission = PERMISSIONS.IOS.PHOTO_LIBRARY;
      }
    }

    if (!targetPermission) {
      return true;
    }

    // Step 1: Check existing status
    let checkStatus = await check(targetPermission);

    if (checkStatus === RESULTS.GRANTED || checkStatus === RESULTS.LIMITED) {
      return true;
    }

    // Step 2: Request permission if DENIED
    if (checkStatus === RESULTS.DENIED) {
      const requestStatus = await request(targetPermission);
      if (requestStatus === RESULTS.GRANTED || requestStatus === RESULTS.LIMITED) {
        return true;
      }
      checkStatus = requestStatus;
    }

    // Step 3: Handle BLOCKED permission (User selected "Don't ask again" or disabled in Settings)
    if (checkStatus === RESULTS.BLOCKED) {
      Alert.alert(
        'Permission Required',
        `${type === 'camera' ? 'Camera' : 'Photo Library'} access is turned off in Settings. Would you like to open Settings to enable it?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => openSettings() },
        ]
      );
      return false;
    }

    return false;
  } catch (err) {
    console.warn('Permission Error:', err);
    return false;
  }
};

/**
 * Process ImagePicker API Response safely across iOS & Android
 */
const processPickerResponse = (response: ImagePickerResponse): ImagePickerResult => {
  if (response.didCancel) {
    return { success: false, isCancelled: true };
  }

  if (response.errorCode) {
    let errorMessage = response.errorMessage || 'Failed to open image picker.';

    if (response.errorCode === 'camera_unavailable') {
      errorMessage = 'Camera is not available on this device or emulator.';
    } else if (response.errorCode === 'permission') {
      errorMessage = 'Camera or Photo permission was denied. Please enable permission in device App Settings.';
    }

    Alert.alert('Image Picker Error', errorMessage);
    return { success: false, error: errorMessage };
  }

  const asset = response.assets?.[0];
  if (asset && asset.uri) {
    return {
      success: true,
      uri: asset.uri,
      name: asset.fileName || 'image.jpg',
      type: asset.type || 'image/jpeg',
      size: asset.fileSize,
    };
  }

  return { success: false, error: 'No image selected' };
};

/**
 * Launch Device Camera safely with react-native-permissions
 */
export const openCamera = async (): Promise<ImagePickerResult> => {
  try {
    const hasPermission = await requestDevicePermission('camera');
    if (!hasPermission) {
      return { success: false, error: 'Camera permission denied' };
    }

    const response = await launchCamera({
      ...DEFAULT_IMAGE_PICKER_OPTIONS,
      cameraType: 'back',
    });
    return processPickerResponse(response);
  } catch (error: any) {
    console.error('Camera Launch Error:', error);
    Alert.alert('Camera Error', 'Could not open device camera.');
    return { success: false, error: error?.message || 'Camera Error' };
  }
};

/**
 * Launch Device Photo Gallery safely with react-native-permissions
 */
export const openGallery = async (): Promise<ImagePickerResult> => {
  try {
    const hasPermission = await requestDevicePermission('gallery');
    if (!hasPermission) {
      return { success: false, error: 'Gallery permission denied' };
    }

    const response = await launchImageLibrary({
      ...DEFAULT_IMAGE_PICKER_OPTIONS,
      selectionLimit: 1,
    });
    return processPickerResponse(response);
  } catch (error: any) {
    console.error('Gallery Launch Error:', error);
    Alert.alert('Gallery Error', 'Could not open photo gallery.');
    return { success: false, error: error?.message || 'Gallery Error' };
  }
};

/**
 * Launch Device Document Picker using @react-native-documents/picker
 * Falls back to device file/gallery picker if native TurboModule is not compiled in current binary.
 */
export const openDocumentPicker = async (): Promise<ImagePickerResult> => {
  try {
    const [res] = await pick({
      type: [types.pdf, types.images, types.allFiles],
    });
    if (res && res.uri) {
      return {
        success: true,
        uri: res.uri,
        name: res.name || 'document.pdf',
        type: res.type || 'application/pdf',
        size: res.size || 0,
      };
    }
    return { success: false, error: 'No document selected' };
  } catch (err: any) {
    if (
      err?.code === 'DOCUMENT_PICKER_CANCELED' ||
      err?.message?.toLowerCase().includes('cancel') ||
      err?.message?.toLowerCase().includes('user cancelled')
    ) {
      return { success: false, isCancelled: true };
    }

    console.warn('Native RNDocumentPicker TurboModule unavailable in binary, falling back to gallery:', err);

    // Fallback: If native RNDocumentPicker TurboModule is not present in binary, use gallery/photo picker
    return openGallery();
  }
};




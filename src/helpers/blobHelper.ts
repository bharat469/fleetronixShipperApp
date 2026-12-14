import { Platform } from 'react-native';

export interface PickedFileInfo {
  uri: string;
  name?: string;
  type?: string;
  size?: number;
}

/**
 * Converts a picked file URI into a format compatible with React Native FormData or Web FormData.
 * In React Native (iOS/Android), FormData expects { uri, name, type }.
 * In Web environments, converts to a real Blob / File.
 */
export const fileToBlob = async (
  file: PickedFileInfo,
  fallbackName = 'attachment'
): Promise<any> => {
  if (!file || !file.uri) {
    throw new Error('Invalid file: URI is required.');
  }

  let fileName = file.name || fallbackName;
  const isPdf = fileName.toLowerCase().endsWith('.pdf') || Boolean(file.type?.toLowerCase().includes('pdf'));
  const isPng = fileName.toLowerCase().endsWith('.png') || Boolean(file.type?.toLowerCase().includes('png'));
  const isWebp = fileName.toLowerCase().endsWith('.webp') || Boolean(file.type?.toLowerCase().includes('webp'));

  let mimeType = file.type;
  if (!mimeType) {
    if (isPdf) mimeType = 'application/pdf';
    else if (isPng) mimeType = 'image/png';
    else if (isWebp) mimeType = 'image/webp';
    else mimeType = 'image/jpeg';
  }

  // Ensure file extension matches mimeType if missing
  if (!fileName.includes('.')) {
    if (mimeType.includes('pdf')) fileName += '.pdf';
    else if (mimeType.includes('png')) fileName += '.png';
    else if (mimeType.includes('webp')) fileName += '.webp';
    else fileName += '.jpg';
  }

  // In Web environment, convert to Blob/File if available
  if (Platform.OS === 'web' && typeof globalThis !== 'undefined' && typeof fetch === 'function') {
    try {
      const res = await fetch(file.uri);
      const blob = await res.blob();
      if (blob) {
        if (typeof File !== 'undefined') {
          return new File([blob], fileName, { type: mimeType });
        }
        (blob as any).name = fileName;
        return blob;
      }
    } catch {
      // Fallback to RN object format
    }
  }

  // In React Native (Android / iOS), native network bridge requires { uri, name, type }
  return {
    uri: file.uri,
    name: fileName,
    type: mimeType,
  };
};

export const createFormDataFile = fileToBlob;

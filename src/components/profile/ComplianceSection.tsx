import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Modal,
  TouchableWithoutFeedback,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import { FontFamily, EyeIcon, GreenCheckIcon, FolderUploadIcon, DocumentIcon, RedCrossIcon, ms, mvs, rf, Radius } from '../../helpers';
import { UserProfile } from '../../api/types/user';
import { ENV } from '../../config/env';

export type ComplianceDocType = 'gst' | 'business_license' | 'aadhar';

export interface PickedFileInfo {
  uri: string;
  name: string;
  type: string;
}

interface ComplianceSectionProps {
  profile?: UserProfile;
  isEditing?: boolean;
  onUploadPress?: (docType: ComplianceDocType) => void;
  uploadingDocType?: ComplianceDocType | null;
  localPendingStatus?: Record<ComplianceDocType, boolean>;
  pickedDocs?: Record<ComplianceDocType, PickedFileInfo | null>;
}

interface SingleDocItemProps {
  title: string;
  docType: ComplianceDocType;
  apiStatus?: string | null;
  docUrl?: string | null;
  isEditing?: boolean;
  isUploading?: boolean;
  isLocalPending?: boolean;
  pickedFile?: PickedFileInfo | null;
  onUploadPress?: (docType: ComplianceDocType) => void;
  onPreviewPress?: (file: PickedFileInfo) => void;
}

const resolveFileUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const host = ENV.API_HOST || 'http://163.128.208.107:8009';
  return `${host.replace(/\/$/, '')}/${url.replace(/^\//, '')}`;
};

const getFileNameFromUrl = (url?: string | null, fallback = ''): string => {
  if (!url) return fallback;
  const parts = url.split('/');
  return parts[parts.length - 1] || fallback;
};

export const openPdfDocument = async (uri?: string, fileName?: string): Promise<boolean> => {
  if (!uri) return false;
  try {
    // 1. If it's a local content/file URI
    if (uri.startsWith('file://') || uri.startsWith('content://')) {
      try {
        const BlobUtil = require('react-native-blob-util').default;
        if (Platform.OS === 'android' && BlobUtil?.android?.actionViewIntent) {
          await BlobUtil.android.actionViewIntent(uri, 'application/pdf');
          return true;
        }
      } catch (e) {
        // fallback
      }
      await Linking.openURL(uri);
      return true;
    }

    // 2. Remote HTTP/HTTPS URL: try Linking.openURL directly
    const canOpen = await Linking.canOpenURL(uri).catch(() => true);
    if (canOpen) {
      try {
        await Linking.openURL(uri);
        return true;
      } catch (e) {
        console.warn('Direct openURL failed, attempting download/fallback', e);
      }
    }

    // 3. Fallback: Download via react-native-blob-util and view
    try {
      const BlobUtil = require('react-native-blob-util').default;
      if (BlobUtil?.fs) {
        const { dirs } = BlobUtil.fs;
        const cleanName = (fileName || 'document.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
        const targetPath = `${dirs.CacheDir}/${cleanName}`;
        const res = await BlobUtil.config({ path: targetPath, fileCache: true }).fetch('GET', uri);
        const downloadedPath = res.path();
        if (Platform.OS === 'android' && BlobUtil.android?.actionViewIntent) {
          await BlobUtil.android.actionViewIntent(downloadedPath, 'application/pdf');
          return true;
        } else if (Platform.OS === 'ios' && BlobUtil.ios?.openDocument) {
          await BlobUtil.ios.openDocument(downloadedPath);
          return true;
        }
      }
    } catch (e) {
      // ignore
    }

    // 4. Last resort: Google Docs viewer URL for web/devices
    const googleViewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(uri)}`;
    await Linking.openURL(googleViewerUrl);
    return true;
  } catch (err: any) {
    Alert.alert(
      'Open PDF',
      'Could not open PDF viewer. Would you like to try opening in browser?',
      [
        {
          text: 'Open Browser',
          onPress: () => Linking.openURL(uri).catch(() => {}),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
    return false;
  }
};

const SingleDocItem: React.FC<SingleDocItemProps> = ({
  title,
  docType,
  apiStatus,
  docUrl,
  isEditing = false,
  isUploading = false,
  isLocalPending = false,
  pickedFile,
  onUploadPress,
  onPreviewPress,
}) => {
  const statusStr = (isLocalPending ? 'pending' : apiStatus?.trim().toLowerCase()) || (pickedFile ? 'pending' : '');
  const isApproved = statusStr === 'approved';
  const isPending = statusStr === 'pending';
  const isRejected = statusStr === 'rejected';

  const fullDocUrl = docUrl ? resolveFileUrl(docUrl) : '';
  const docName = docUrl ? getFileNameFromUrl(docUrl, title) : (pickedFile?.name || title);
  const isPdf = Boolean(
    (docUrl && docUrl.toLowerCase().endsWith('.pdf')) ||
    pickedFile?.type?.includes('pdf') ||
    pickedFile?.name?.toLowerCase().endsWith('.pdf')
  );
  const isImage = Boolean(
    !isPdf &&
    ((docUrl && (docUrl.toLowerCase().endsWith('.png') || docUrl.toLowerCase().endsWith('.jpg') || docUrl.toLowerCase().endsWith('.jpeg'))) ||
      pickedFile?.type?.includes('image') ||
      pickedFile?.uri?.endsWith('.jpg') ||
      pickedFile?.uri?.endsWith('.png') ||
      pickedFile?.uri?.endsWith('.jpeg'))
  );

  const activePreviewPayload: PickedFileInfo | null = pickedFile
    ? pickedFile
    : fullDocUrl
    ? {
        uri: fullDocUrl,
        name: docName,
        type: isPdf ? 'application/pdf' : 'image/png',
      }
    : null;

  return (
    <View style={styles.docItem}>
      <View style={styles.docHeader}>
        <Text style={styles.docLabel}>{title}</Text>
        {statusStr ? (
          <View
            style={[
              styles.badgeContainer,
              isApproved && styles.badgeApproved,
              isPending && styles.badgePending,
              isRejected && styles.badgeRejected,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                isApproved && styles.badgeTextApproved,
                isPending && styles.badgeTextPending,
                isRejected && styles.badgeTextRejected,
              ]}
            >
              {isLocalPending ? 'pending' : statusStr}
            </Text>
          </View>
        ) : null}
      </View>

      {!isEditing ? (
        /* View Mode */
        activePreviewPayload ? (
          <TouchableOpacity
            style={[
              styles.approvedBox,
              isApproved && styles.boxApproved,
              isPending && styles.boxPending,
              isRejected && styles.boxRejected,
            ]}
            onPress={() => {
              onPreviewPress?.(activePreviewPayload);
              if (isPdf) {
                openPdfDocument(activePreviewPayload.uri, activePreviewPayload.name);
              }
            }}
            activeOpacity={0.85}
          >
            <View style={styles.docIconTitleRow}>
              {isImage ? (
                <Image source={{ uri: activePreviewPayload.uri }} style={styles.thumbImage} />
              ) : (
                <DocumentIcon width={ms(18)} height={mvs(18)} color="#CA1C24" />
              )}
              <View style={styles.fileMetaContainer}>
                <Text style={styles.docTitle} numberOfLines={1}>{activePreviewPayload.name || title}</Text>
                <Text style={styles.tapToViewText}>
                  {isPdf ? 'Tap to view PDF document' : 'Tap to preview file'}
                </Text>
              </View>
            </View>
            <EyeIcon width={ms(16)} height={mvs(16)} color="#2457D6" />
          </TouchableOpacity>
        ) : statusStr ? (
          <View
            style={[
              styles.approvedBox,
              isApproved && styles.boxApproved,
              isPending && styles.boxPending,
              isRejected && styles.boxRejected,
            ]}
          >
            <View style={styles.docIconTitleRow}>
              <EyeIcon width={ms(14)} height={mvs(14)} color={isApproved ? '#16A34A' : isPending ? '#D97706' : '#CA1C24'} />
              <Text style={styles.docTitle}>{title}</Text>
            </View>
            {isApproved && <GreenCheckIcon width={ms(14)} height={mvs(14)} color="#16A34A" />}
          </View>
        ) : (
          <View style={styles.emptyDocBox}>
            <Text style={styles.emptyDocText}>No document uploaded</Text>
          </View>
        )
      ) : (
        /* Edit Mode Upload Control */
        <View style={styles.editModeWrapper}>
          {activePreviewPayload && (
            <TouchableOpacity
              style={styles.pickedPreviewCard}
              onPress={() => {
                onPreviewPress?.(activePreviewPayload);
                if (isPdf) {
                  openPdfDocument(activePreviewPayload.uri, activePreviewPayload.name);
                }
              }}
              activeOpacity={0.85}
            >
              {isImage ? (
                <Image source={{ uri: activePreviewPayload.uri }} style={styles.thumbImageLarge} />
              ) : (
                <View style={styles.docBadgeCircle}>
                  <DocumentIcon width={ms(20)} height={mvs(20)} color="#CA1C24" />
                </View>
              )}
              <View style={styles.fileMetaContainer}>
                <Text style={styles.docTitle} numberOfLines={1}>{activePreviewPayload.name}</Text>
                <Text style={styles.tapToViewText}>
                  {isPdf ? 'Tap to view PDF' : 'Tap to view preview'}
                </Text>
              </View>
              <EyeIcon width={ms(16)} height={mvs(16)} color="#2457D6" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.uploadDashedBox}
            onPress={() => onUploadPress?.(docType)}
            disabled={isUploading}
            activeOpacity={0.8}
          >
            {isUploading ? (
              <View style={styles.uploadRow}>
                <ActivityIndicator size="small" color="#CA1C24" />
                <Text style={styles.uploadText}>Processing...</Text>
              </View>
            ) : (
              <>
                <View style={styles.uploadRow}>
                  <Text style={styles.uploadText}>
                    {activePreviewPayload || statusStr ? `Change / Re-select ${title}` : 'Upload document'}
                  </Text>
                  <FolderUploadIcon width={ms(16)} height={mvs(16)} color="#697386" />
                </View>
                <Text style={styles.uploadHint}>(Camera, Gallery or Document PDF)</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export const ComplianceSection: React.FC<ComplianceSectionProps> = ({
  profile,
  isEditing = false,
  onUploadPress,
  uploadingDocType,
  localPendingStatus,
  pickedDocs,
}) => {
  const [previewFile, setPreviewFile] = useState<PickedFileInfo | null>(null);
  const [isOpeningPdf, setIsOpeningPdf] = useState(false);

  const gstStatus = profile?.gst?.status || profile?.gst_document_status;
  // Transporters upload the GST slot as carrier_liability_insurance (see TransporterProfile save),
  // so that is where the latest file is; shippers use gst_document
  const gstDocUrl =
    profile?.compliance?.gst_document ||
    profile?.gst_document_url ||
    profile?.compliance?.carrier_liability_insurance;

  const permitStatus = profile?.permit?.status || profile?.business_license_status;
  const permitDocUrl = profile?.compliance?.business_license || profile?.business_license_url;

  const aadharStatus = profile?.aadhaar?.status || profile?.aadhar_status;
  const aadharDocUrl = profile?.compliance?.aadhar_address_proof || profile?.aadhar_url;

  return (
    <View style={[styles.card, isEditing && styles.editingCardBg]}>
      <Text style={styles.sectionTitle}>Compliance</Text>

      <View style={styles.docsList}>
        {/* 1. GST Document Upload */}
        <SingleDocItem
          title="GST Document Upload"
          docType="gst"
          apiStatus={gstStatus}
          docUrl={gstDocUrl}
          isEditing={isEditing}
          isUploading={uploadingDocType === 'gst'}
          isLocalPending={Boolean(localPendingStatus?.gst)}
          pickedFile={pickedDocs?.gst}
          onUploadPress={onUploadPress}
          onPreviewPress={setPreviewFile}
        />

        {/* 2. Business License/Permit Upload */}
        <SingleDocItem
          title="Business License/Permit Upload"
          docType="business_license"
          apiStatus={permitStatus}
          docUrl={permitDocUrl}
          isEditing={isEditing}
          isUploading={uploadingDocType === 'business_license'}
          isLocalPending={Boolean(localPendingStatus?.business_license)}
          pickedFile={pickedDocs?.business_license}
          onUploadPress={onUploadPress}
          onPreviewPress={setPreviewFile}
        />

        {/* 3. Aadhar / Address Proof */}
        <SingleDocItem
          title="Aadhar / Address Proof"
          docType="aadhar"
          apiStatus={aadharStatus}
          docUrl={aadharDocUrl}
          isEditing={isEditing}
          isUploading={uploadingDocType === 'aadhar'}
          isLocalPending={Boolean(localPendingStatus?.aadhar)}
          pickedFile={pickedDocs?.aadhar}
          onUploadPress={onUploadPress}
          onPreviewPress={setPreviewFile}
        />
      </View>

      {/* Document Preview Fullscreen Modal */}
      <Modal
        visible={Boolean(previewFile)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewFile(null)}
      >
        <TouchableWithoutFeedback onPress={() => setPreviewFile(null)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.previewContainer}>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle} numberOfLines={1}>
                    {previewFile?.name || 'Document Preview'}
                  </Text>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => setPreviewFile(null)}
                    activeOpacity={0.7}
                  >
                    <RedCrossIcon width={ms(18)} height={mvs(18)} color="#151B2B" />
                  </TouchableOpacity>
                </View>

                {/* Preview Content Body */}
                <View style={styles.previewBody}>
                  {previewFile?.type?.includes('image') || previewFile?.uri?.endsWith('.jpg') || previewFile?.uri?.endsWith('.png') || previewFile?.uri?.endsWith('.jpeg') ? (
                    <Image source={{ uri: previewFile?.uri }} style={styles.fullPreviewImage} resizeMode="contain" />
                  ) : (
                    <View style={styles.docFileViewBox}>
                      <View style={styles.pdfIconCircle}>
                        <DocumentIcon width={ms(38)} height={mvs(38)} color="#CA1C24" />
                      </View>
                      <Text style={styles.previewDocName} numberOfLines={2}>{previewFile?.name}</Text>
                      <View style={styles.pdfBadge}>
                        <Text style={styles.pdfBadgeText}>PDF Document</Text>
                      </View>

                      <View style={styles.pdfActionsContainer}>
                        <TouchableOpacity
                          style={styles.openPdfBtn}
                          onPress={async () => {
                            if (!previewFile?.uri) return;
                            setIsOpeningPdf(true);
                            await openPdfDocument(previewFile.uri, previewFile.name);
                            setIsOpeningPdf(false);
                          }}
                          disabled={isOpeningPdf}
                          activeOpacity={0.85}
                        >
                          {isOpeningPdf ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <>
                              <EyeIcon width={ms(16)} height={mvs(16)} color="#FFFFFF" />
                              <Text style={styles.openPdfBtnText}>Open / View PDF</Text>
                            </>
                          )}
                        </TouchableOpacity>

                        {Boolean(previewFile?.uri && (previewFile.uri.startsWith('http://') || previewFile.uri.startsWith('https://'))) && (
                          <TouchableOpacity
                            style={styles.secondaryPdfBtn}
                            onPress={() => {
                              if (previewFile?.uri) {
                                Linking.openURL(previewFile.uri).catch(() => {});
                              }
                            }}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.secondaryPdfBtnText}>Open in Web Browser</Text>
                          </TouchableOpacity>
                        )}

                        <Text style={styles.pdfHintText}>
                          Opens directly with your system's PDF viewer, Chrome, or Google Drive.
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

export default ComplianceSection;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#EFEFEF',
    gap: mvs(10),
  },
  editingCardBg: {
    backgroundColor: '#FFF8F8',
    borderColor: '#F8D7D9',
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#151B2B',
    marginBottom: mvs(4),
  },
  docsList: {
    gap: mvs(14),
  },
  docItem: {
    gap: mvs(6),
  },
  docHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  docLabel: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#2C3137',
  },
  badgeContainer: {
    paddingHorizontal: ms(8),
    paddingVertical: mvs(2),
    borderRadius: ms(6),
    borderWidth: 1,
  },
  badgeApproved: {
    backgroundColor: '#E9FFF1',
    borderColor: '#C0F2CE',
  },
  badgePending: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  badgeRejected: {
    backgroundColor: '#FDE8E9',
    borderColor: '#F8BCC0',
  },
  badgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
  },
  badgeTextApproved: {
    color: '#16A34A',
  },
  badgeTextPending: {
    color: '#D97706',
  },
  badgeTextRejected: {
    color: '#CA1C24',
  },
  approvedBox: {
    height: mvs(48),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: ms(12),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  boxApproved: {
    borderColor: '#C0F2CE',
  },
  boxPending: {
    borderColor: '#FDE68A',
  },
  boxRejected: {
    borderColor: '#F8BCC0',
  },
  emptyDocBox: {
    height: mvs(38),
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E8ECF0',
    borderRadius: Radius.md,
    paddingHorizontal: ms(12),
    justifyContent: 'center',
  },
  emptyDocText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#888999',
  },
  docIconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    flex: 1,
  },
  thumbImage: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(6),
    backgroundColor: '#F0F0F0',
  },
  thumbImageLarge: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(8),
    backgroundColor: '#F0F0F0',
  },
  fileMetaContainer: {
    flex: 1,
  },
  docTitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#2C3137',
  },
  tapToViewText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10),
    color: '#2457D6',
    marginTop: mvs(1),
  },
  editModeWrapper: {
    gap: mvs(8),
  },
  pickedPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F7FF',
    borderWidth: 1,
    borderColor: '#BCD0FC',
    borderRadius: Radius.md,
    padding: ms(10),
    gap: ms(10),
  },
  docBadgeCircle: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    backgroundColor: '#FDE8E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadDashedBox: {
    paddingVertical: mvs(10),
    paddingHorizontal: ms(14),
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#C0C5CE',
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: mvs(2),
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  uploadText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(11.5),
    color: '#697386',
  },
  uploadHint: {
    fontFamily: FontFamily.regular,
    fontSize: rf(9.5),
    color: '#A2A1AB',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ms(20),
  },
  previewContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: ms(16),
    padding: ms(16),
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: mvs(14),
  },
  modalTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#151B2B',
    flex: 1,
  },
  closeBtn: {
    padding: ms(4),
  },
  previewBody: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: mvs(10),
  },
  fullPreviewImage: {
    width: '100%',
    height: mvs(280),
    borderRadius: ms(8),
  },
  docFileViewBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(20),
    width: '100%',
  },
  pdfIconCircle: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(32),
    backgroundColor: '#FDE8E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(10),
  },
  previewDocName: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#151B2B',
    textAlign: 'center',
    marginBottom: mvs(6),
  },
  pdfBadge: {
    backgroundColor: '#FFF0F0',
    paddingHorizontal: ms(10),
    paddingVertical: mvs(3),
    borderRadius: ms(6),
    borderWidth: 1,
    borderColor: '#F8BCC0',
    marginBottom: mvs(14),
  },
  pdfBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#CA1C24',
  },
  pdfActionsContainer: {
    width: '100%',
    gap: mvs(8),
  },
  openPdfBtn: {
    height: mvs(42),
    backgroundColor: '#CA1C24',
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
  },
  openPdfBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#FFFFFF',
  },
  secondaryPdfBtn: {
    height: mvs(38),
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E2E5E9',
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPdfBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#2C3137',
  },
  pdfHintText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(10.5),
    color: '#888999',
    textAlign: 'center',
    marginTop: mvs(2),
  },
});

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { FontFamily, RightArrowIcon, ms, mvs, rf } from '../../helpers';
import ProfileBreadcrumb from './ProfileBreadcrumb';
import CompanyFleetStepper from './CompanyFleetStepper';
import PrimaryDetailsCard from './PrimaryDetailsCard';
import CompanyInfoSection from './CompanyInfoSection';
import LegalFinancialSection from './LegalFinancialSection';
import ComplianceSection, { ComplianceDocType, PickedFileInfo } from './ComplianceSection';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useUpdateUserProfileMutation } from '../../hooks/user/useUpdateUserProfileMutation';
import { useIndustryTypes, useBusinessTypes, useStates } from '../../hooks/master/useCompanyMasters';
import SelectionPickerModal from '../common/SelectionPickerModal';
import { UserProfile } from '../../api/types/user';
import { ErrorBottomSheet } from '../ErrorBottomSheet';
import ImagePickerBottomSheet from '../ImagePickerBottomSheet';
import { openCamera, openGallery, openDocumentPicker } from '../../helpers/imagePickerHelper';

// React Native FormData only sends file parts shaped { uri, name, type }; a Blob part is
// rejected on Android ("Unrecognized FormData part") and surfaces as axios "Network Error".
const createBlobFile = (file: PickedFileInfo, fallbackName: string) => {
  const fileName = file.name || fallbackName;
  const isPdf = fileName.toLowerCase().endsWith('.pdf') || file.type?.includes('pdf');
  const mimeType = file.type || (isPdf ? 'application/pdf' : 'image/jpeg');

  return {
    uri: Platform.OS === 'android' ? file.uri : file.uri.replace('file://', ''),
    name: fileName,
    type: mimeType,
  };
};

/** Saved master IDs for Industry Type, Business Type and Operating States */
const getSavedMasterIds = (profile?: UserProfile) => {
  const company: any = profile?.company_info || {};
  const states = company.operating_states || profile?.operating_states;
  const stateIdsFromObjects = Array.isArray(states)
    ? states.map((st: any) => (typeof st === 'object' ? st?.id : undefined)).filter(Boolean)
    : [];
  return {
    industryTypeId: String(company.industry_type_id || (profile as any)?.industry_type_id || ''),
    businessTypeId: String(company.business_type_id || (profile as any)?.business_type_id || ''),
    stateIds: (company.operating_state_ids || (profile as any)?.operating_state_ids || stateIdsFromObjects) as string[],
  };
};

export const ShipperProfile: React.FC = () => {
  const { data: profile, isLoading, isFetching, isError, error, refetch } = useUserProfileQuery();
  const updateMutation = useUpdateUserProfileMutation();

  const [isEditing, setIsEditing] = useState(false);

  // Form Field States
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [pan, setPan] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [estdYear, setEstdYear] = useState('');
  const [industryType, setIndustryType] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [operatingStates, setOperatingStates] = useState('');
  const [shippingVolume, setShippingVolume] = useState('');
  const [primaryGoods, setPrimaryGoods] = useState('');

  // Master-data selections (the API saves IDs, not names)
  const [industryTypeId, setIndustryTypeId] = useState('');
  const [businessTypeId, setBusinessTypeId] = useState('');
  const [stateIds, setStateIds] = useState<string[]>([]);
  const [openPicker, setOpenPicker] = useState<'industry' | 'business' | 'states' | null>(null);

  const { data: industryTypes = [], isLoading: isIndustryLoading } = useIndustryTypes();
  const { data: businessTypes = [], isLoading: isBusinessLoading } = useBusinessTypes();
  const { data: masterStates = [], isLoading: isStatesLoading } = useStates();

  const resetMasterIds = (source?: UserProfile) => {
    const ids = getSavedMasterIds(source);
    setIndustryTypeId(ids.industryTypeId);
    setBusinessTypeId(ids.businessTypeId);
    setStateIds(ids.stateIds);
  };

  // Names shown in Company Info come from the masters; fall back to names on the profile
  const industryTypeLabel =
    industryTypes.find((t) => t.id === industryTypeId)?.name || industryType;
  const businessTypeLabel =
    businessTypes.find((t) => t.id === businessTypeId)?.name || businessType;
  const operatingStatesLabel = useMemo(() => {
    const names = stateIds
      .map((id) => masterStates.find((st) => st.id === id)?.name)
      .filter(Boolean);
    return names.length > 0 ? names.join(', ') : operatingStates;
  }, [stateIds, masterStates, operatingStates]);

  const [gstTaxId, setGstTaxId] = useState('');
  const [cinNumber, setCinNumber] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [paymentPref, setPaymentPref] = useState('');

  // Document picker state
  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState<ComplianceDocType | null>(null);
  const [uploadingDocType, setUploadingDocType] = useState<ComplianceDocType | null>(null);
  const [pickedDocs, setPickedDocs] = useState<Record<ComplianceDocType, PickedFileInfo | null>>({
    gst: null,
    business_license: null,
    aadhar: null,
  });

  const [isErrorSheetVisible, setIsErrorSheetVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || '');
      setLastName(profile.last_name || '');
      setPan(profile.pan || '');
      setMobile(profile.mobile || '');
      setEmail(profile.email || '');

      const company = profile.company_info || {};
      setCompanyName(company.company_legal_name || profile.company_legal_name || profile.company_name || '');
      setBrandName(company.brand_name || profile.brand_name || '');
      setEstdYear(
        company.estd_year != null
          ? String(company.estd_year)
          : profile.estimated_year != null
          ? String(profile.estimated_year)
          : profile.estd_year != null
          ? String(profile.estd_year)
          : ''
      );
      setIndustryType(
        (company as any).industry_type ||
          profile.industry_type ||
          (company.industry_type_id ? 'Automobiles' : '')
      );
      setBusinessType(
        (company as any).business_type ||
          profile.business_type ||
          (company.business_type_id ? 'Corporate' : '')
      );

      const states = company.operating_states || profile.operating_states;
      if (Array.isArray(states)) {
        const stateNames = states.map((s: any) =>
          typeof s === 'object' && s?.name ? s.name : String(s)
        );
        setOperatingStates(stateNames.join(', '));
      } else {
        setOperatingStates('');
      }

      setShippingVolume(
        company.annual_shipping_volume != null
          ? String(company.annual_shipping_volume)
          : profile.annual_shipping_volume != null
          ? String(profile.annual_shipping_volume)
          : ''
      );
      setPrimaryGoods(company.primary_goods_type || profile.primary_goods_type || '');

      const legal = profile.legal_info || {};
      setGstTaxId(legal.gst_tax_id || profile.gst_tax_id || '');
      setCinNumber(legal.cin_number || profile.cin_number || '');
      setBankAcc(legal.bank_account_number || profile.bank_account_number || '');
      setIfscCode(legal.ifsc_code || profile.ifsc_code || '');
      setPaymentPref(legal.payment_preference || profile.payment_preference || '');
      resetMasterIds(profile);
    }
  }, [profile]);

  useEffect(() => {
    if (isError && error) {
      setErrorMessage(error.message || 'Unable to load profile. Please try again.');
      setIsErrorSheetVisible(true);
    }
  }, [isError, error]);

  const handleEditToggle = () => {
    if (isEditing) {
      if (profile) {
        setFirstName(profile.first_name || '');
        setLastName(profile.last_name || '');
        setPan(profile.pan || '');
        setMobile(profile.mobile || '');
        setEmail(profile.email || '');

        const company = profile.company_info || {};
        setCompanyName(company.company_legal_name || profile.company_legal_name || profile.company_name || '');
        setBrandName(company.brand_name || profile.brand_name || '');
        setEstdYear(
          company.estd_year != null
            ? String(company.estd_year)
            : profile.estimated_year != null
            ? String(profile.estimated_year)
            : profile.estd_year != null
            ? String(profile.estd_year)
            : ''
        );
        setIndustryType(
          (company as any).industry_type ||
            profile.industry_type ||
            (company.industry_type_id ? 'Automobiles' : '')
        );
        setBusinessType(
          (company as any).business_type ||
            profile.business_type ||
            (company.business_type_id ? 'Corporate' : '')
        );

        const states = company.operating_states || profile.operating_states;
        if (Array.isArray(states)) {
          const stateNames = states.map((s: any) =>
            typeof s === 'object' && s?.name ? s.name : String(s)
          );
          setOperatingStates(stateNames.join(', '));
        } else {
          setOperatingStates('');
        }

        setShippingVolume(
          company.annual_shipping_volume != null
            ? String(company.annual_shipping_volume)
            : profile.annual_shipping_volume != null
            ? String(profile.annual_shipping_volume)
            : ''
        );
        setPrimaryGoods(company.primary_goods_type || profile.primary_goods_type || '');

        const legal = profile.legal_info || {};
        setGstTaxId(legal.gst_tax_id || profile.gst_tax_id || '');
        setCinNumber(legal.cin_number || profile.cin_number || '');
        setBankAcc(legal.bank_account_number || profile.bank_account_number || '');
        setIfscCode(legal.ifsc_code || profile.ifsc_code || '');
        setPaymentPref(legal.payment_preference || profile.payment_preference || '');
        resetMasterIds(profile);
      }
      setIsEditing(false);
    } else {
      setIsEditing(true);
    }
  };

  const handleSaveProfile = async () => {
    const origCompany = profile?.company_info || {};
    const origLegalName = (origCompany.company_legal_name || profile?.company_legal_name || profile?.company_name || '').trim();
    const origBrandName = (origCompany.brand_name || profile?.brand_name || '').trim();
    const origEstdYear = String(
      origCompany.estd_year != null
        ? origCompany.estd_year
        : profile?.estimated_year != null
        ? profile.estimated_year
        : profile?.estd_year != null
        ? profile.estd_year
        : ''
    ).trim();
    const origShippingVolume = String(
      origCompany.annual_shipping_volume != null
        ? origCompany.annual_shipping_volume
        : profile?.annual_shipping_volume != null
        ? profile.annual_shipping_volume
        : ''
    ).trim();
    const origPrimaryGoods = (origCompany.primary_goods_type || profile?.primary_goods_type || '').trim();

    // Partial changes delta for PATCH /shipper/company-details
    const changes: Record<string, any> = {};

    if (companyName.trim() !== origLegalName) {
      if (!companyName.trim()) {
        Alert.alert('Validation Error', 'Company legal name cannot be empty.');
        return;
      }
      changes.company_legal_name = companyName.trim();
    }

    if (brandName.trim() !== origBrandName) {
      changes.brand_name = brandName.trim();
    }

    if (estdYear.trim() !== origEstdYear) {
      const parsedYear = Number(estdYear.trim());
      changes.estd_year = !isNaN(parsedYear) && estdYear.trim() !== '' ? parsedYear : estdYear.trim();
    }

    // PATCH /shipper/company-details takes master IDs for these three fields
    const savedIds = getSavedMasterIds(profile);
    if (industryTypeId !== savedIds.industryTypeId) {
      changes.industry_type_id = industryTypeId;
    }

    if (businessTypeId !== savedIds.businessTypeId) {
      changes.business_type_id = businessTypeId;
    }

    if ([...stateIds].sort().join(',') !== [...savedIds.stateIds].sort().join(',')) {
      if (stateIds.length === 0) {
        Alert.alert('Validation Error', 'Please select at least one operating state.');
        return;
      }
      changes.operating_state_ids = stateIds;
    }

    if (shippingVolume.trim() !== origShippingVolume) {
      changes.annual_shipping_volume = shippingVolume.trim();
    }

    if (primaryGoods.trim() !== origPrimaryGoods) {
      changes.primary_goods_type = primaryGoods.trim();
    }

    const hasDocChanges = Boolean(pickedDocs.gst || pickedDocs.business_license || pickedDocs.aadhar);

    if (Object.keys(changes).length === 0 && !hasDocChanges) {
      Alert.alert('No Changes', 'No company details or documents were modified.');
      setIsEditing(false);
      return;
    }

    // Build FormData payload to send text changes and document blobs
    const formData = new FormData();

    for (const [key, value] of Object.entries(changes)) {
      if (Array.isArray(value)) {
        // Repeated field per item, e.g. operating_state_ids=<id1>&operating_state_ids=<id2>
        value.forEach((v) => formData.append(key, String(v)));
      } else {
        formData.append(key, String(value));
      }
    }

    // Append document blobs
    if (pickedDocs.gst) {
      const gstBlob = createBlobFile(pickedDocs.gst, 'gst_document.pdf');
      formData.append('gst_document', gstBlob as any);
    }

    if (pickedDocs.business_license) {
      const licenseBlob = createBlobFile(pickedDocs.business_license, 'business_license.pdf');
      formData.append('business_license', licenseBlob as any);
    }

    if (pickedDocs.aadhar) {
      const aadharBlob = createBlobFile(pickedDocs.aadhar, 'aadhar_address_proof.png');
      formData.append('aadhar_address_proof', aadharBlob as any);
    }

    updateMutation.mutate(formData, {
      onSuccess: () => {
        setIsEditing(false);
        setPickedDocs({
          gst: null,
          business_license: null,
          aadhar: null,
        });
        Alert.alert('Success', 'Company details updated successfully.');
      },
      onError: (err) => {
        const msg =
          err?.message ||
          (err as any)?.response?.data?.message ||
          'Failed to update company details. Please check details and try again.';
        setErrorMessage(msg);
        setIsErrorSheetVisible(true);
      },
    });
  };

  const handleOpenUploadPicker = (docType: ComplianceDocType) => {
    setSelectedDocType(docType);
    setIsPickerVisible(true);
  };

  const handleProcessPickedFile = (fileInfo: PickedFileInfo) => {
    if (!selectedDocType) return;
    const currentType = selectedDocType;

    setUploadingDocType(currentType);
    setTimeout(() => {
      setPickedDocs((prev) => ({
        ...prev,
        [currentType]: fileInfo,
      }));
      setUploadingDocType(null);
    }, 300);
  };

  const handleSelectCamera = async () => {
    const result = await openCamera();
    if (result.success && result.uri) {
      handleProcessPickedFile({
        uri: result.uri,
        name: result.name || `${selectedDocType}_photo.jpg`,
        type: result.type || 'image/jpeg',
      });
    }
  };

  const handleSelectGallery = async () => {
    const result = await openGallery();
    if (result.success && result.uri) {
      handleProcessPickedFile({
        uri: result.uri,
        name: result.name || `${selectedDocType}_image.jpg`,
        type: result.type || 'image/jpeg',
      });
    }
  };

  const handleSelectDocument = async () => {
    const result = await openDocumentPicker();
    if (result.success && result.uri) {
      handleProcessPickedFile({
        uri: result.uri,
        name: result.name || `${selectedDocType}_document.pdf`,
        type: result.type || 'application/pdf',
      });
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#CA1C24" />
        <Text style={styles.loadingText}>Loading Shipper Profile...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={() => {
              refetch();
            }}
            colors={['#CA1C24']}
            tintColor="#CA1C24"
          />
        }
      >
        {/* Breadcrumb Bar */}
        <ProfileBreadcrumb
          currentPath="Profile / Company Details"
          kycStatus={profile?.kyc_approval?.status || profile?.kyc_status}
        />

        {/* Stepper — Show Company Details only for Shipper */}
        <CompanyFleetStepper activeStep="company" showFleet={false} />

        {/* Primary Details Card */}
        <PrimaryDetailsCard
          profile={profile}
          isEditing={isEditing}
          firstName={firstName}
          lastName={lastName}
          pan={pan}
          mobile={mobile}
          email={email}
          onFirstNameChange={setFirstName}
          onLastNameChange={setLastName}
          onPanChange={setPan}
          onMobileChange={setMobile}
          onEmailChange={setEmail}
          onEditPress={handleEditToggle}
          readOnly
        />

        {/* Company Info Section */}
        <CompanyInfoSection
          profile={profile}
          isEditing={isEditing}
          companyName={companyName}
          brandName={brandName}
          estdYear={estdYear}
          industryType={industryTypeLabel}
          businessType={businessTypeLabel}
          operatingStates={operatingStatesLabel}
          shippingVolume={shippingVolume}
          primaryGoods={primaryGoods}
          onCompanyNameChange={setCompanyName}
          onBrandNameChange={setBrandName}
          onEstdYearChange={setEstdYear}
          onIndustryTypeChange={setIndustryType}
          onBusinessTypeChange={setBusinessType}
          onOperatingStatesChange={setOperatingStates}
          onShippingVolumeChange={setShippingVolume}
          onPrimaryGoodsChange={setPrimaryGoods}
          onIndustryTypePress={() => setOpenPicker('industry')}
          onBusinessTypePress={() => setOpenPicker('business')}
          onOperatingStatesPress={() => setOpenPicker('states')}
        />

        <SelectionPickerModal
          visible={openPicker === 'industry'}
          title="Select Industry Type"
          items={industryTypes.map((t) => ({ id: t.id, label: t.name }))}
          selectedId={industryTypeId}
          isLoading={isIndustryLoading}
          onSelect={(item) => {
            setIndustryTypeId(item.id);
            setOpenPicker(null);
          }}
          onClose={() => setOpenPicker(null)}
        />
        <SelectionPickerModal
          visible={openPicker === 'business'}
          title="Select Business Type"
          items={businessTypes.map((t) => ({ id: t.id, label: t.name }))}
          selectedId={businessTypeId}
          isLoading={isBusinessLoading}
          onSelect={(item) => {
            setBusinessTypeId(item.id);
            setOpenPicker(null);
          }}
          onClose={() => setOpenPicker(null)}
        />
        <SelectionPickerModal
          visible={openPicker === 'states'}
          title="Select Operating States"
          items={masterStates.map((st) => ({ id: st.id, label: st.name }))}
          selectedIds={stateIds}
          isLoading={isStatesLoading}
          searchPlaceholder="Search states..."
          onSelect={(item) =>
            setStateIds((prev) =>
              prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
            )
          }
          onClose={() => setOpenPicker(null)}
        />

        {/* Legal & Financial Section */}
        <LegalFinancialSection
          profile={profile}
          isEditing={isEditing}
          gstTaxId={gstTaxId}
          cinNumber={cinNumber}
          bankAcc={bankAcc}
          ifscCode={ifscCode}
          paymentPref={paymentPref}
          onGstTaxIdChange={setGstTaxId}
          onCinNumberChange={setCinNumber}
          onBankAccChange={setBankAcc}
          onIfscCodeChange={setIfscCode}
          onPaymentPrefChange={setPaymentPref}
        />

        {/* Compliance Documents Section */}
        <ComplianceSection
          profile={profile}
          isEditing={isEditing}
          onUploadPress={handleOpenUploadPicker}
          uploadingDocType={uploadingDocType}
          pickedDocs={pickedDocs}
        />

        {/* Bottom Save Action Button in Edit Mode */}
        {isEditing && (
          <View style={styles.saveActionWrapper}>
            <TouchableOpacity
              style={[styles.saveBtn, updateMutation.isPending && styles.btnDisabled]}
              onPress={handleSaveProfile}
              disabled={updateMutation.isPending}
              activeOpacity={0.85}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.saveBtnText}>Save Profile</Text>
                  <View style={styles.arrowCircle}>
                    <RightArrowIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
                  </View>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Reusable Document Upload Bottom Sheet */}
      <ImagePickerBottomSheet
        visible={isPickerVisible}
        onClose={() => setIsPickerVisible(false)}
        onSelectCamera={handleSelectCamera}
        onSelectGallery={handleSelectGallery}
        onSelectDocument={handleSelectDocument}
      />

      {/* Error Bottom Sheet */}
      <ErrorBottomSheet
        visible={isErrorSheetVisible}
        onClose={() => setIsErrorSheetVisible(false)}
        title="Profile Error"
        errorMessage={errorMessage}
      />
    </View>
  );
};

export default ShipperProfile;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: mvs(12),
  },
  loadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(13.5),
    color: '#697386',
  },
  scrollContent: {
    paddingBottom: mvs(30),
  },
  saveActionWrapper: {
    alignItems: 'flex-end',
    paddingHorizontal: ms(16),
    marginTop: mvs(12),
  },
  saveBtn: {
    height: mvs(38),
    backgroundColor: '#CA1C24',
    borderRadius: ms(20),
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: ms(16),
    paddingRight: ms(4),
    gap: ms(8),
  },
  btnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#FFFFFF',
  },
  arrowCircle: {
    width: ms(28),
    height: ms(28),
    borderRadius: ms(14),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});



import React, { useState, useEffect } from 'react';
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
import {
  FontFamily,
  TruckIcon,
  RightArrowIcon,
  ms,
  mvs,
  rf,
  Radius,
} from '../../helpers';
import ProfileBreadcrumb from './ProfileBreadcrumb';
import CompanyFleetStepper from './CompanyFleetStepper';
import PrimaryDetailsCard from './PrimaryDetailsCard';
import {
  TransporterCompanyInfoSection,
  TransporterLegalFinancialSection,
  DetentionChargesSection,
  DETENTION_CHARGE_UNITS,
} from './TransporterCompanySections';
import SelectionPickerModal from '../common/SelectionPickerModal';
import {
  useIndustryTypes,
  useBusinessTypes,
  useStates,
  useFleetSizes,
} from '../../hooks/master/useCompanyMasters';
import ComplianceSection, { ComplianceDocType, PickedFileInfo } from './ComplianceSection';
import AddFleetModal from './AddFleetModal';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { useUpdateUserProfileMutation } from '../../hooks/user/useUpdateUserProfileMutation';
import { useTransporterFleet } from '../../hooks/fleet/useTransporterFleet';
import { TransporterFleetItem } from '../../types/fleet';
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

export const TransporterProfile: React.FC = () => {
  // Stepper / Tab State: 'company' or 'fleet'
  const [activeTab, setActiveTab] = useState<'company' | 'fleet'>('company');

  // Add Fleet Modal State
  const [isAddFleetModalVisible, setIsAddFleetModalVisible] = useState(false);

  // Queries
  const {
    data: profile,
    isLoading: isProfileLoading,
    isFetching: isProfileFetching,
    isError: isProfileError,
    error: profileError,
    refetch: refetchProfile,
  } = useUserProfileQuery();

  const {
    data: fleetList = [],
    isLoading: isFleetLoading,
    isFetching: isFleetFetching,
    refetch: refetchFleet,
  } = useTransporterFleet();

  const updateMutation = useUpdateUserProfileMutation();

  // Company Details Form States
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [pan, setPan] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');

  const [companyName, setCompanyName] = useState('');
  const [estdYear, setEstdYear] = useState('');
  const [cinNumber, setCinNumber] = useState('');

  // Master-data selections (the API saves IDs; *_name fields come back for display)
  const [industryTypeId, setIndustryTypeId] = useState('');
  const [businessTypeId, setBusinessTypeId] = useState('');
  const [fleetSizeId, setFleetSizeId] = useState('');
  const [stateIds, setStateIds] = useState<string[]>([]);
  const [openPicker, setOpenPicker] = useState<
    'industry' | 'business' | 'fleetSize' | 'states' | 'detentionUnit' | null
  >(null);

  const [gstTaxId, setGstTaxId] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [upiId, setUpiId] = useState('');

  const [detentionAmount, setDetentionAmount] = useState('');
  const [detentionUnit, setDetentionUnit] = useState('');

  const { data: industryTypes = [], isLoading: isIndustryLoading } = useIndustryTypes();
  const { data: businessTypes = [], isLoading: isBusinessLoading } = useBusinessTypes();
  const { data: fleetSizes = [], isLoading: isFleetSizesLoading } = useFleetSizes();
  const { data: masterStates = [], isLoading: isStatesLoading } = useStates();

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

  // Display names: master list by ID, else the *_name the profile API returns
  const savedCompany = profile?.company_info || {};
  const industryTypeLabel =
    industryTypes.find((t) => t.id === industryTypeId)?.name ||
    (industryTypeId === savedCompany.industry_type_id ? savedCompany.industry_type_name : '') ||
    '';
  const businessTypeLabel =
    businessTypes.find((t) => t.id === businessTypeId)?.name ||
    (businessTypeId === savedCompany.business_type_id ? savedCompany.business_type_name : '') ||
    '';
  const fleetSizeLabel =
    fleetSizes.find((f) => f.id === fleetSizeId)?.label ||
    (fleetSizeId === savedCompany.fleet_size_id ? savedCompany.fleet_size_name : '') ||
    '';
  const savedStateNames = new Map(
    (Array.isArray(savedCompany.operating_states) ? savedCompany.operating_states : [])
      .filter((st: any) => typeof st === 'object' && st?.id)
      .map((st: any) => [st.id as string, st.name as string])
  );
  const operatingStateNames = stateIds
    .map((id) => masterStates.find((st) => st.id === id)?.name || savedStateNames.get(id))
    .filter(Boolean) as string[];

  // Populate Company Details from Profile Data
  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name || '');
      setLastName(profile.last_name || '');
      setPan(profile.pan || '');
      setMobile(profile.mobile || '');
      setEmail(profile.email || '');

      const company = profile.company_info || {};
      setCompanyName(
        company.company_legal_name ||
          profile.company_legal_name ||
          profile.company_name ||
          ''
      );
      setEstdYear(
        company.established_year != null
          ? String(company.established_year)
          : company.estd_year != null
          ? String(company.estd_year)
          : ''
      );
      setCinNumber(company.cin_number || profile.legal_info?.cin_number || '');

      setIndustryTypeId(company.industry_type_id || '');
      setBusinessTypeId(company.business_type_id || '');
      setFleetSizeId(company.fleet_size_id || '');
      const states = company.operating_states;
      setStateIds(
        company.operating_state_ids && company.operating_state_ids.length > 0
          ? company.operating_state_ids
          : Array.isArray(states)
          ? (states.map((st: any) => (typeof st === 'object' ? st?.id : undefined)).filter(Boolean) as string[])
          : []
      );

      const legal = profile.legal_info || {};
      setGstTaxId(legal.gst_tax_id || '');
      setBankAcc(legal.bank_account_number || '');
      setIfscCode(legal.ifsc_code || '');
      setUpiId(legal.upi_id || '');

      setDetentionAmount(
        profile.detention_charge_amount != null ? String(profile.detention_charge_amount) : ''
      );
      setDetentionUnit(profile.detention_charge_unit || '');
    }
  }, [profile]);

  useEffect(() => {
    if (isProfileError && profileError) {
      setErrorMessage(profileError.message || 'Failed to load transporter profile');
      setIsErrorSheetVisible(true);
    }
  }, [isProfileError, profileError]);

  const handleRefresh = async () => {
    if (activeTab === 'company') {
      await refetchProfile();
    } else {
      await Promise.all([refetchProfile(), refetchFleet()]);
    }
  };

  const handleEditPress = () => {
    setIsEditing(!isEditing);
  };

  const handleOpenPicker = (docType: ComplianceDocType) => {
    setSelectedDocType(docType);
    setIsPickerVisible(true);
  };

  const handleCameraPick = async () => {
    setIsPickerVisible(false);
    if (!selectedDocType) return;
    try {
      const file = await openCamera();
      if (file) {
        setPickedDocs((prev) => ({ ...prev, [selectedDocType]: file }));
      }
    } catch {
      // ignore
    }
  };

  const handleGalleryPick = async () => {
    setIsPickerVisible(false);
    if (!selectedDocType) return;
    try {
      const file = await openGallery();
      if (file) {
        setPickedDocs((prev) => ({ ...prev, [selectedDocType]: file }));
      }
    } catch {
      // ignore
    }
  };

  const handleDocumentPick = async () => {
    setIsPickerVisible(false);
    if (!selectedDocType) return;
    try {
      const file = await openDocumentPicker();
      if (file) {
        setPickedDocs((prev) => ({ ...prev, [selectedDocType]: file }));
      }
    } catch {
      // ignore
    }
  };

  const handleSaveChanges = async () => {
    const formData = new FormData();

    // Fields per PATCH /transporter/company-details
    if (companyName.trim()) formData.append('company_legal_name', companyName.trim());
    if (estdYear.trim()) formData.append('established_year', estdYear.trim());
    if (cinNumber.trim()) formData.append('cin_number', cinNumber.trim());
    if (industryTypeId) formData.append('industry_type_id', industryTypeId);
    if (businessTypeId) formData.append('business_type_id', businessTypeId);
    if (fleetSizeId) formData.append('fleet_size_id', fleetSizeId);
    stateIds.forEach((id) => formData.append('operating_state_ids', id));
    if (gstTaxId.trim()) formData.append('gst_tax_id', gstTaxId.trim());
    if (bankAcc.trim()) formData.append('bank_account_number', bankAcc.trim());
    if (ifscCode.trim()) formData.append('ifsc_code', ifscCode.trim());
    if (upiId.trim()) formData.append('upi_id', upiId.trim());
    if (detentionAmount.trim()) formData.append('detention_charge_amount', detentionAmount.trim());
    if (detentionUnit) formData.append('detention_charge_unit', detentionUnit);

    if (pickedDocs.gst) {
      const file = createBlobFile(pickedDocs.gst, 'carrier_insurance.pdf');
      formData.append('carrier_liability_insurance', file as any);
    }
    if (pickedDocs.business_license) {
      const file = createBlobFile(pickedDocs.business_license, 'business_license.pdf');
      formData.append('business_license', file as any);
    }
    if (pickedDocs.aadhar) {
      const file = createBlobFile(pickedDocs.aadhar, 'aadhar_proof.pdf');
      formData.append('aadhar_address_proof', file as any);
    }

    try {
      await updateMutation.mutateAsync(formData);
      setIsEditing(false);
      // Drop the local picks so the cards show the refreshed server files (viewable)
      setPickedDocs({ gst: null, business_license: null, aadhar: null });
      Alert.alert('Profile Saved', 'Transporter company details updated successfully.');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to update company details.';
      setErrorMessage(msg);
      setIsErrorSheetVisible(true);
    }
  };

  // Loading state
  if (isProfileLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#CA1C24" />
        <Text style={styles.loadingText}>Loading Transporter Profile...</Text>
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
            refreshing={isProfileFetching || isFleetFetching}
            onRefresh={handleRefresh}
            colors={['#CA1C24']}
            tintColor="#CA1C24"
          />
        }
      >
        {/* Breadcrumb Bar */}
        <ProfileBreadcrumb
          currentPath={
            activeTab === 'company'
              ? 'Profile / Company Details'
              : 'Profile / Fleet Details'
          }
          kycStatus={profile?.kyc_approval?.status || profile?.kyc_status}
        />

        {/* Stepper with Step Switcher */}
        <CompanyFleetStepper
          activeStep={activeTab}
          showFleet={true}
          onStepPress={(step) => setActiveTab(step)}
        />

        {/* ============================================================== */}
        {/* TAB 1: COMPANY DETAILS                                         */}
        {/* ============================================================== */}
        {activeTab === 'company' && (
          <View style={styles.tabContentContainer}>
            {/* 1. Primary Details Card */}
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
              onEditPress={handleEditPress}
            />

            {/* 2. Company Info Section */}
            <TransporterCompanyInfoSection
              isEditing={isEditing}
              companyName={companyName}
              estdYear={estdYear}
              cinNumber={cinNumber}
              industryTypeLabel={industryTypeLabel}
              businessTypeLabel={businessTypeLabel}
              fleetSizeLabel={fleetSizeLabel}
              operatingStateNames={operatingStateNames}
              onCompanyNameChange={setCompanyName}
              onEstdYearChange={setEstdYear}
              onCinNumberChange={setCinNumber}
              onIndustryTypePress={() => setOpenPicker('industry')}
              onBusinessTypePress={() => setOpenPicker('business')}
              onFleetSizePress={() => setOpenPicker('fleetSize')}
              onOperatingStatesPress={() => setOpenPicker('states')}
            />

            {/* 3. Legal & Financial Section */}
            <TransporterLegalFinancialSection
              isEditing={isEditing}
              gstTaxId={gstTaxId}
              bankAcc={bankAcc}
              ifscCode={ifscCode}
              upiId={upiId}
              onGstTaxIdChange={setGstTaxId}
              onBankAccChange={setBankAcc}
              onIfscCodeChange={setIfscCode}
              onUpiIdChange={setUpiId}
            />

            {/* 3b. Post Detention Charges Section */}
            <DetentionChargesSection
              isEditing={isEditing}
              amount={detentionAmount}
              unit={detentionUnit}
              onAmountChange={setDetentionAmount}
              onUnitPress={() => setOpenPicker('detentionUnit')}
            />

            {/* Master-data pickers for the dropdown fields */}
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
              visible={openPicker === 'fleetSize'}
              title="Select Fleet Size"
              items={fleetSizes.map((f) => ({ id: f.id, label: f.label || '' }))}
              selectedId={fleetSizeId}
              isLoading={isFleetSizesLoading}
              onSelect={(item) => {
                setFleetSizeId(item.id);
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
            <SelectionPickerModal
              visible={openPicker === 'detentionUnit'}
              title="Select Charge Unit"
              items={DETENTION_CHARGE_UNITS}
              selectedId={detentionUnit}
              onSelect={(item) => {
                setDetentionUnit(item.id);
                setOpenPicker(null);
              }}
              onClose={() => setOpenPicker(null)}
            />

            {/* 4. Compliance Section */}
            <ComplianceSection
              profile={profile}
              isEditing={isEditing}
              onUploadPress={handleOpenPicker}
              uploadingDocType={uploadingDocType}
              pickedDocs={pickedDocs}
            />

            {/* 5. Bottom Navigation / Save Button */}
            <View style={styles.bottomBtnWrapper}>
              {isEditing ? (
                <View style={styles.editActionRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={() => setIsEditing(false)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.saveBtn,
                      updateMutation.isPending && styles.saveBtnDisabled,
                    ]}
                    onPress={handleSaveChanges}
                    disabled={updateMutation.isPending}
                    activeOpacity={0.85}
                  >
                    {updateMutation.isPending ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.saveBtnText}>Save Changes</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.continueBtn}
                  onPress={() => setActiveTab('fleet')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.continueBtnText}>Continue to Fleet Details</Text>
                  <View style={styles.arrowCircle}>
                    <RightArrowIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* ============================================================== */}
        {/* TAB 2: FLEET DETAILS                                           */}
        {/* ============================================================== */}
        {activeTab === 'fleet' && (
          <View style={styles.tabContentContainer}>
            {/* Info Note Banner */}
            <View style={styles.noteBanner}>
              <Text style={styles.noteTitle}>Note: </Text>
              <Text style={styles.noteText}>
                This page is to just add only numbers of fleets as per fleet type, just to make
                search engine work and you can get matches. To add each vehicle please visit Fleet
                master {'>'} Add Vehicle.
              </Text>
            </View>

            {/* Fleet List / Skeleton */}
            {isFleetLoading ? (
              <View style={styles.fleetLoadingContainer}>
                <ActivityIndicator size="small" color="#CA1C24" />
                <Text style={styles.fleetLoadingText}>Loading Fleet records...</Text>
              </View>
            ) : fleetList.length > 0 ? (
              fleetList.map((item: TransporterFleetItem, index: number) => {
                const typeName =
                  item.vehicle_type_name ||
                  item.vehicle_type ||
                  item.name ||
                  'Truck';
                const count = item.fleet_count || item.vehicle_count || 0;
                const isGpsActive = Boolean(
                  item.has_fleetronix_gps || item.has_gps || item.is_gps_installed
                );
                const l = item.vehicle_breakdown_l ?? item.length ?? '--';
                const b = item.vehicle_breakdown_b ?? item.breadth ?? '--';
                const h = item.vehicle_breakdown_h ?? item.height ?? '--';
                const dimensions = `${l} × ${b} × ${h} ft`;

                const radius =
                  item.service_radius_label ||
                  (item.radius_km != null
                    ? `${item.radius_km} kms`
                    : item.service_radius != null
                    ? `${item.service_radius} kms`
                    : '--');

                return (
                  <View
                    key={`${item.id || item._id || item.fleet_id || 'fleet'}-${index}`}
                    style={styles.fleetCard}
                  >
                    <View style={styles.fleetCardHeader}>
                      <Text style={styles.fleetTitle}>{typeName}</Text>
                      {isGpsActive ? (
                        <View style={styles.gpsActiveBadge}>
                          <Text style={styles.gpsActiveText}>● GPS Active</Text>
                        </View>
                      ) : (
                        <View style={styles.noGpsBadge}>
                          <Text style={styles.noGpsText}>● No GPS</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.truckCountRow}>
                      <TruckIcon width={ms(14)} height={mvs(14)} color="#CA1C24" />
                      <Text style={styles.truckCountText}>
                        {count} {count === 1 ? 'truck' : 'trucks'}
                      </Text>
                    </View>

                    <View style={styles.fleetDivider} />

                    <View style={styles.specRow}>
                      <View style={styles.specCol}>
                        <Text style={styles.specLabel}>DIMENSIONS</Text>
                        <Text style={styles.specValue}>{dimensions}</Text>
                      </View>
                      <View style={styles.specCol}>
                        <Text style={styles.specLabel}>RADIUS</Text>
                        <Text style={styles.specValue}>{radius}</Text>
                      </View>
                    </View>
                  </View>
                );
              })
            ) : (
              /* Empty Fleet State */
              <View style={styles.emptyFleetCard}>
                <View style={styles.emptyIconCircle}>
                  <TruckIcon width={ms(24)} height={mvs(24)} color="#CA1C24" />
                </View>
                <Text style={styles.emptyTitle}>No fleets added yet</Text>
                <Text style={styles.emptySubtitle}>
                  Add your vehicle types and radius specifications to start receiving matching load requests.
                </Text>
              </View>
            )}

            {/* Add New Vehicle Card / Button */}
            <TouchableOpacity
              style={styles.addVehicleCard}
              onPress={() => setIsAddFleetModalVisible(true)}
              activeOpacity={0.8}
            >
              <View style={styles.plusCircle}>
                <Text style={styles.plusIcon}>+</Text>
              </View>
              <Text style={styles.addVehicleTitle}>Add New Vehicle</Text>
              <Text style={styles.addVehicleSubtitle}>Expand your fleet</Text>
            </TouchableOpacity>

            {/* Bottom Finish Button */}
            <View style={styles.finishBtnWrapper}>
              <TouchableOpacity
                style={styles.finishBtn}
                onPress={() =>
                  Alert.alert('Profile Complete', 'Transporter profile and fleet details are ready.')
                }
                activeOpacity={0.85}
              >
                <Text style={styles.finishBtnText}>Finish</Text>
                <View style={styles.arrowCircle}>
                  <RightArrowIcon width={ms(14)} height={mvs(14)} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Add Fleet Modal */}
      <AddFleetModal
        visible={isAddFleetModalVisible}
        onClose={() => setIsAddFleetModalVisible(false)}
        onSuccess={() => {
          refetchFleet();
        }}
      />

      {/* Document Picker Bottom Sheet */}
      <ImagePickerBottomSheet
        visible={isPickerVisible}
        onClose={() => setIsPickerVisible(false)}
        onSelectCamera={handleCameraPick}
        onSelectGallery={handleGalleryPick}
        onSelectDocument={handleDocumentPick}
      />

      {/* Error Bottom Sheet */}
      <ErrorBottomSheet
        visible={isErrorSheetVisible}
        onClose={() => setIsErrorSheetVisible(false)}
        title="Action Failed"
        errorMessage={errorMessage}
      />
    </View>
  );
};

export default TransporterProfile;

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
    paddingBottom: mvs(36),
  },
  tabContentContainer: {
    paddingTop: mvs(4),
  },
  noteBanner: {
    backgroundColor: '#FDF4EB',
    borderWidth: 1,
    borderColor: '#F9D2D2',
    borderRadius: Radius.md,
    padding: ms(12),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  noteTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(11.5),
    color: '#CA1C24',
  },
  noteText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11),
    lineHeight: mvs(15),
    color: '#5F6365',
    flex: 1,
  },
  fleetLoadingContainer: {
    paddingVertical: mvs(30),
    alignItems: 'center',
    gap: mvs(8),
  },
  fleetLoadingText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12.5),
    color: '#64748B',
  },
  fleetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: ms(16),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#EFEFEF',
    gap: mvs(8),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  fleetCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fleetTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#151B2B',
  },
  gpsActiveBadge: {
    backgroundColor: '#E9FFF1',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  gpsActiveText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#16A34A',
  },
  noGpsBadge: {
    backgroundColor: '#FFF2F3',
    paddingHorizontal: ms(8),
    paddingVertical: mvs(3),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  noGpsText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10.5),
    color: '#CA1C24',
  },
  truckCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
  truckCountText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#CA1C24',
  },
  fleetDivider: {
    height: 1,
    backgroundColor: '#F0F1F4',
    marginVertical: mvs(4),
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  specCol: {
    flex: 1,
    gap: mvs(2),
  },
  specLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rf(10),
    color: '#888999',
    letterSpacing: 0.5,
  },
  specValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(12.5),
    color: '#151B2B',
  },
  emptyFleetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: ms(24),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    borderWidth: 1,
    borderColor: '#EFEFEF',
    alignItems: 'center',
    gap: mvs(8),
  },
  emptyIconCircle: {
    width: ms(48),
    height: ms(48),
    borderRadius: ms(24),
    backgroundColor: '#FDE8E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14.5),
    color: '#151B2B',
  },
  emptySubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12),
    color: '#64748B',
    textAlign: 'center',
    lineHeight: mvs(16),
  },
  addVehicleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: '#F9D2D2',
    borderStyle: 'dashed',
    padding: ms(20),
    marginHorizontal: ms(16),
    marginVertical: mvs(8),
    alignItems: 'center',
    justifyContent: 'center',
    gap: mvs(4),
  },
  plusCircle: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: '#FDE8E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: mvs(4),
  },
  plusIcon: {
    fontFamily: FontFamily.bold,
    fontSize: rf(20),
    color: '#CA1C24',
    lineHeight: mvs(22),
  },
  addVehicleTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#151B2B',
  },
  addVehicleSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: rf(11.5),
    color: '#888999',
  },
  finishBtnWrapper: {
    marginHorizontal: ms(16),
    marginTop: mvs(16),
    marginBottom: mvs(16),
  },
  finishBtn: {
    backgroundColor: '#CA1C24',
    borderRadius: ms(12),
    height: mvs(48),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  finishBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  bottomBtnWrapper: {
    marginHorizontal: ms(16),
    marginTop: mvs(16),
    marginBottom: mvs(16),
  },
  continueBtn: {
    backgroundColor: '#CA1C24',
    borderRadius: ms(12),
    height: mvs(48),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  continueBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
  arrowCircle: {
    width: ms(20),
    height: ms(20),
    borderRadius: ms(10),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editActionRow: {
    flexDirection: 'row',
    gap: ms(12),
  },
  cancelBtn: {
    flex: 1,
    height: mvs(46),
    borderRadius: ms(12),
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#475569',
  },
  saveBtn: {
    flex: 2,
    height: mvs(46),
    borderRadius: ms(12),
    backgroundColor: '#CA1C24',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#CA1C24',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  saveBtnDisabled: {
    opacity: 0.7,
  },
  saveBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13.5),
    color: '#FFFFFF',
  },
});

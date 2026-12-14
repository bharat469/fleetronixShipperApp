import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { ms, mvs, rf } from '../../helpers/dimensions';
import { FontFamily } from '../../helpers/fonts';
import { getDeviceLocalDate } from '../../helpers/dateUtils';
import { useLoadDetails } from '../../hooks/loads/useTripAssignment';
import { useUserProfileQuery } from '../../hooks/user/useUserProfileQuery';
import { AfterAuthParamList } from '../../navigation/types';

type FreightAgreementRouteProp = RouteProp<AfterAuthParamList, 'FreightAgreement'>;

// Standard terms used when the load/quote does not carry its own values
const DEFAULT_FREE_HOURS = 4;
const DEFAULT_DETENTION_PER_DAY = 5000;
const DEFAULT_ADVANCE_PERCENT = 30;

const firstDefined = (...values: any[]) =>
  values.find((v) => v !== undefined && v !== null && String(v).trim() !== '');

/** 'YYYY-MM-DD…' → 'DD/MM/YYYY' (uses the date part as sent, no timezone shift) */
const formatAgreementDate = (dateStr: string) => {
  const [y, m, d] = dateStr.split('T')[0].split('-');
  return y && m && d ? `${d}/${m}/${y}` : dateStr;
};

const formatRupees = (value: number) =>
  `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const BackArrow: React.FC = () => (
  <Svg width={ms(22)} height={ms(22)} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 12H5M11 18l-6-6 6-6"
      stroke="#0F172A"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const Chevron: React.FC<{ open: boolean }> = ({ open }) => (
  <Svg width={ms(16)} height={ms(16)} viewBox="0 0 24 24" fill="none">
    <Path
      d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}
      stroke="#64748B"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CheckMark: React.FC = () => (
  <Svg width={ms(12)} height={ms(12)} viewBox="0 0 24 24" fill="none">
    <Path d="M5 13l4 4L19 7" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/** "Label: text" bullet; `level` 2 renders the hollow sub-bullet from the design */
const Bullet: React.FC<{ label?: string; text: string; level?: 1 | 2 }> = ({
  label,
  text,
  level = 1,
}) => (
  <View style={[styles.bulletRow, level === 2 && styles.bulletRowNested]}>
    <Text style={styles.bulletDot}>{level === 1 ? '•' : '◦'}</Text>
    <Text style={styles.bulletText}>
      {label ? <Text style={styles.bulletLabel}>{label}: </Text> : null}
      {text}
    </Text>
  </View>
);

const Section: React.FC<{
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, open, onToggle, children }) => (
  <View style={styles.section}>
    <TouchableOpacity activeOpacity={0.7} onPress={onToggle} style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Chevron open={open} />
    </TouchableOpacity>
    {open ? <View style={styles.sectionBody}>{children}</View> : null}
  </View>
);

export const FreightAgreementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<FreightAgreementRouteProp>();
  const { loadId, load: initialLoad } = route.params;

  const { data: loadDetails, isLoading } = useLoadDetails(loadId);
  const { data: profile } = useUserProfileQuery();

  const [agreed, setAgreed] = useState(false);
  // Matches the design: first three sections expanded, cancellation collapsed
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    detention: true,
    cargo: true,
    payment: true,
    cancellation: false,
  });
  const toggle = (key: string) => setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const terms = useMemo(() => {
    // GET /loads/{id} may wrap the load in `data`; fall back to the card's raw load
    const details = loadDetails?.data ?? loadDetails ?? {};
    const load = { ...(initialLoad || {}), ...details };
    const quote = load.latest_quote || load.quote || {};

    const loadNumber = firstDefined(load.load_number, load.reference_number, loadId);
    const shipperName = firstDefined(
      load.shipper_name,
      [profile?.first_name, profile?.last_name].filter(Boolean).join(' '),
      load.shipper_company_name
    );
    const transporterName = firstDefined(
      load.transporter_name,
      quote.transporter_name,
      load.transporter_company_name
    );
    const origin = firstDefined(load.source_city, load.source, load.origin, 'Origin');
    const destination = firstDefined(
      load.destination_city,
      load.destination,
      'Destination'
    );

    return {
      loadNumber: String(loadNumber),
      date: formatAgreementDate(
        firstDefined(load.accepted_at, quote.accepted_at, load.updated_at) || getDeviceLocalDate()
      ),
      shipperName,
      transporterName,
      origin,
      destination,
      freeHours: Number(firstDefined(load.free_time_hours, quote.free_time_hours, DEFAULT_FREE_HOURS)),
      detentionPerDay: Number(
        firstDefined(
          load.detention_charge_per_day,
          quote.detention_charge_per_day,
          load.detention_charge,
          DEFAULT_DETENTION_PER_DAY
        )
      ),
      advancePercent: Number(
        firstDefined(load.advance_percentage, quote.advance_percentage, DEFAULT_ADVANCE_PERCENT)
      ),
      balanceDays: firstDefined(load.balance_payment_days, quote.balance_payment_days),
    };
  }, [loadDetails, initialLoad, loadId, profile]);

  const handleAgree = () => {
    // Agreement accepted → continue into the payment flow for this load
    navigation.replace('AddPayment', { loadId, loadNumber: terms.loadNumber });
  };

  const handleReject = () => {
    Alert.alert(
      'Reject Agreement?',
      'You will not be able to pay for this load until you agree to the contract.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reject', style: 'destructive', onPress: () => navigation.goBack() },
      ]
    );
  };

  const parties = [
    terms.shipperName ? `${terms.shipperName} (Shipper)` : null,
    terms.transporterName ? `${terms.transporterName} (Transporter)` : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.backBtn}
          testID="agreement-back"
        >
          <BackArrow />
        </TouchableOpacity>
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle}>Shipper & Transporter Contract</Text>
          <Text style={styles.headerSubtitle}>Digital Freight Agreement</Text>
        </View>
      </View>

      {isLoading && !initialLoad ? (
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color="#DC2626" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Agreement meta (stacked on mobile) */}
          <View style={styles.metaCard}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Agreement ID</Text>
              <Text style={styles.metaValue}>#{terms.loadNumber}</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Date</Text>
              <Text style={styles.metaValue}>{terms.date}</Text>
            </View>
            {parties ? (
              <>
                <View style={styles.metaDivider} />
                <View style={styles.metaColumn}>
                  <Text style={styles.metaLabel}>Parties Involved</Text>
                  <Text style={styles.metaValue}>{parties}</Text>
                </View>
              </>
            ) : null}
          </View>

          {/* Scope of Service */}
          <Text style={styles.scopeTitle}>Scope of Service</Text>
          <Text style={styles.scopeText}>
            The Transporter agrees to move the goods listed in Load ID #{terms.loadNumber} from{' '}
            {terms.origin} to {terms.destination} strictly adhering to the timeline provided.
          </Text>

          <Section
            title="Detention Charges (Waiting Time)"
            open={openSections.detention}
            onToggle={() => toggle('detention')}
          >
            <Bullet
              label="Free Time"
              text={`The Transporter is granted ${terms.freeHours} hours of free loading/unloading time at both origin and destination.`}
            />
            <Bullet
              label="Penalty"
              text={`If the Shipper delays the vehicle beyond this free time, a detention charge of ${formatRupees(
                terms.detentionPerDay
              )} per day (or currency equivalent) will be paid to the Transporter.`}
            />
            <Bullet
              label="Proof"
              text="Detention claims must be verified via the platform's GPS timestamp logs."
            />
          </Section>

          <Section
            title="Cargo Safety & Damage Penalties"
            open={openSections.cargo}
            onToggle={() => toggle('cargo')}
          >
            <Bullet
              label="Responsibility"
              text="The Transporter assumes full liability for the safety of the cargo from the moment of pickup until Proof of Delivery (POD) is signed."
            />
            <Bullet label="Damages" text="In the event of lost, damaged, or pilfered goods during transit." />
            <Bullet
              level={2}
              text="The value of the damaged goods will be assessed based on the commercial invoice."
            />
            <Bullet
              level={2}
              label="Recovery"
              text="The Shipper reserves the right to deduct 100% of the damage value directly from the final freight payment. Major damages exceeding freight value may result in legal claims."
            />
          </Section>

          <Section
            title="Payment Terms"
            open={openSections.payment}
            onToggle={() => toggle('payment')}
          >
            <Bullet
              label="Advance"
              text={`${terms.advancePercent}% of the total freight will be released upon successful pickup confirmation.`}
            />
            <Bullet
              label="Balance"
              text={
                terms.balanceDays
                  ? `The remaining balance will be released within ${terms.balanceDays} days of uploading a clean, signed Proof of Delivery (POD).`
                  : 'The remaining balance will be released after uploading a clean, signed Proof of Delivery (POD).'
              }
            />
          </Section>

          <Section
            title="Cancellation Policy"
            open={openSections.cancellation}
            onToggle={() => toggle('cancellation')}
          >
            <Bullet
              label="By Shipper"
              text="Cancellation after the vehicle has been dispatched may attract charges for the distance already covered."
            />
            <Bullet
              label="By Transporter"
              text="If the Transporter cancels after accepting, any advance received must be refunded in full."
            />
          </Section>
        </ScrollView>
      )}

      {/* Sticky consent + actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setAgreed((prev) => !prev)}
          style={styles.consentRow}
          testID="agreement-consent"
        >
          <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
            {agreed ? <CheckMark /> : null}
          </View>
          <Text style={styles.consentText}>
            I have read the contract and agree to terms and conditions.
          </Text>
        </TouchableOpacity>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleReject}
            style={styles.rejectBtn}
            testID="agreement-reject"
          >
            <Text style={styles.rejectBtnText}>Reject</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={!agreed}
            onPress={handleAgree}
            style={[styles.agreeBtn, !agreed && styles.agreeBtnDisabled]}
            testID="agreement-agree"
          >
            <Text style={styles.agreeBtnText}>Agree & Pay</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default FreightAgreementScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ms(16),
    paddingVertical: mvs(12),
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: ms(10),
  },
  backBtn: {
    padding: ms(2),
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(16),
    color: '#0F172A',
  },
  headerSubtitle: {
    fontFamily: FontFamily.medium,
    fontSize: rf(12),
    color: '#64748B',
    marginTop: mvs(1),
  },
  loadingState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: ms(16),
    paddingBottom: mvs(24),
  },
  metaCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: ms(10),
    paddingHorizontal: ms(14),
    paddingVertical: mvs(4),
    marginBottom: mvs(18),
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: mvs(10),
    gap: ms(12),
  },
  metaColumn: {
    paddingVertical: mvs(10),
    gap: mvs(4),
  },
  metaDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  metaLabel: {
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#475569',
  },
  metaValue: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    flexShrink: 1,
  },
  scopeTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rf(15),
    color: '#0F172A',
    marginBottom: mvs(4),
  },
  scopeText: {
    fontFamily: FontFamily.regular,
    fontSize: rf(13),
    color: '#334155',
    lineHeight: mvs(19),
    marginBottom: mvs(14),
  },
  section: {
    backgroundColor: '#F8F9FA',
    borderRadius: ms(10),
    marginBottom: mvs(12),
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: ms(14),
    paddingVertical: mvs(14),
  },
  sectionTitle: {
    flex: 1,
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#0F172A',
    marginRight: ms(8),
  },
  sectionBody: {
    paddingHorizontal: ms(14),
    paddingBottom: mvs(14),
    gap: mvs(8),
  },
  bulletRow: {
    flexDirection: 'row',
    gap: ms(8),
  },
  bulletRowNested: {
    paddingLeft: ms(18),
  },
  bulletDot: {
    fontFamily: FontFamily.bold,
    fontSize: rf(13),
    color: '#0F172A',
    lineHeight: mvs(19),
  },
  bulletText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#334155',
    lineHeight: mvs(19),
  },
  bulletLabel: {
    fontFamily: FontFamily.bold,
    color: '#0F172A',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: ms(16),
    paddingTop: mvs(12),
    paddingBottom: mvs(12),
    backgroundColor: '#FFFFFF',
    gap: mvs(12),
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  checkbox: {
    width: ms(20),
    height: ms(20),
    borderRadius: ms(4),
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  consentText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: rf(12.5),
    color: '#334155',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: ms(12),
  },
  rejectBtn: {
    flex: 1,
    height: mvs(44),
    borderRadius: ms(8),
    borderWidth: 1,
    borderColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontFamily: FontFamily.medium,
    fontSize: rf(14),
    color: '#0F172A',
  },
  agreeBtn: {
    flex: 1,
    height: mvs(44),
    borderRadius: ms(8),
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  agreeBtnDisabled: {
    backgroundColor: '#E5A4A4',
  },
  agreeBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rf(14),
    color: '#FFFFFF',
  },
});

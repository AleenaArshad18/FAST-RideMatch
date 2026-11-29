
import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { apiRequest } from '@/services/api';
import { BrandColors } from '@/constants/theme';
import { useRouter } from 'expo-router';

const COLORS = {
  background: BrandColors.cream,
  white: BrandColors.card,
  yellow: '#F3E6B6',
  sage: '#DCE5D3',
  blue: '#DCE4F5',
  pink: '#F1DAD2',
  text: '#2B2925',
  muted: BrandColors.muted,
  border: BrandColors.border,
};

type SectionKey = 'before' | 'during' | 'after';

type SafetySection = {
  title: string;
  description: string;
  tips: string[];
};

type EmergencyContact = {
  name: string;
  number: string;
  description: string;
};

type SafetyGuidance = Record<SectionKey, SafetySection>;

// Built-in copy keeps essential safety guidance available if the API is offline.
const FALLBACK_GUIDANCE: SafetyGuidance = {
  before: { title: 'Before Your Trip', description: 'Prepare yourself and your vehicle before starting your journey.', tips: ['Share your trip details and estimated arrival time with someone you trust.', 'Verify the driver’s name, vehicle number, and registration details.', 'Check that the vehicle is in good condition.', 'Keep your phone charged and carry emergency contact information.', 'Confirm your pickup and drop-off locations before departure.'] },
  during: { title: 'During Your Trip', description: 'Stay alert and take precautions throughout your journey.', tips: ['Wear your seatbelt throughout the journey.', 'Follow your route using a trusted map application.', 'Avoid sharing unnecessary personal information.', 'Keep your phone accessible in case of an emergency.', 'If you feel unsafe, ask the driver to stop at a safe, public location.', 'Share your live location with someone you trust.'] },
  after: { title: 'After Your Trip', description: 'Make sure you have reached your destination safely.', tips: ['Confirm your safe arrival with someone you trust.', 'Check that you have all your belongings.', 'Report any suspicious or unsafe behaviour.', 'Provide feedback about your ride experience.'] },
};

const FALLBACK_EMERGENCY_CONTACTS: EmergencyContact[] = [
  { name: 'Police Emergency', number: '15', description: 'For immediate police assistance.' },
  { name: 'Rescue Service', number: '1122', description: 'For medical emergencies, accidents, and rescue assistance.' },
  { name: 'Motorway Police', number: '130', description: 'For emergencies on national motorways and highways.' },
];

const safetySections = [
  {
    number: '01',
    emoji: '🌼',
    title: 'Before your ride',
    description: 'A few things to check before getting on the road.',
    color: COLORS.yellow,
    key: 'before' as const,
  },
  {
    number: '02',
    emoji: '🚗',
    title: 'During your ride',
    description: 'Simple precautions to help keep your journey safe.',
    color: COLORS.sage,
    key: 'during' as const,
  },
  {
    number: '03',
    emoji: '🌸',
    title: 'After your ride',
    description: 'What to do once you have reached your destination.',
    color: COLORS.pink,
    key: 'after' as const,
  },
];

type SelectedSection = SectionKey | 'emergency' | null;

export default function HomeScreen() {
  const router = useRouter();
  const [selectedSection, setSelectedSection] =
    useState<SelectedSection>(null);

  const [guidance, setGuidance] =
    useState<SafetyGuidance | null>(null);

  const [emergencyContacts, setEmergencyContacts] =
    useState<EmergencyContact[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSafetyData = async () => {
    try {
      setLoading(true);
      setError('');

      const [guidanceData, contactsData] = await Promise.all([
        apiRequest<SafetyGuidance>('/api/safety/guidance'),
        apiRequest<EmergencyContact[]>('/api/safety/emergency-contacts'),
      ]);

      setGuidance(guidanceData);
      setEmergencyContacts(contactsData);
    } catch (err) {
      setGuidance(FALLBACK_GUIDANCE);
      setEmergencyContacts(FALLBACK_EMERGENCY_CONTACTS);
      setError('Live safety service is unavailable. Showing the built-in safety guide.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSafetyData();
  }, []);

  const selectedContent =
    selectedSection && selectedSection !== 'emergency' && guidance
      ? guidance[selectedSection]
      : null;

  const callEmergencyNumber = (number: string) => {
    Linking.openURL(`tel:${number}`).catch(() => {
      Alert.alert(
        'Unable to open phone',
        `Please dial ${number} manually from your phone.`
      );
    });
  };

  const getContactStyle = (index: number) => {
    const styles = [
      { emoji: '👮', color: COLORS.blue },
      { emoji: '🚑', color: COLORS.pink },
      { emoji: '🚦', color: COLORS.yellow },
    ];

    return styles[index % styles.length];
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        {selectedSection === 'emergency' ? (
          <View>
            <Pressable
              onPress={() => setSelectedSection(null)}
              style={styles.backButton}
            >
              <Text style={styles.backText}>
                ‹  Back to safety guide
              </Text>
            </Pressable>

            <Text style={styles.detailTitle}>
              Emergency help 🆘
            </Text>

            <Text style={styles.detailSubtitle}>
              Important emergency contacts for Islamabad.
              Keep these numbers accessible.
            </Text>

            <View style={styles.warningCard}>
              <Text style={styles.warningTitle}>
                In immediate danger?
              </Text>
              <Text style={styles.warningText}>
                Move to a safe public place if possible and contact
                the appropriate emergency service immediately.
              </Text>
            </View>

            <Text style={styles.contactHeading}>
              Emergency contacts
            </Text>

            {error && guidance ? <Text style={styles.offlineNotice}>{error}</Text> : null}

            {loading ? (
              <ActivityIndicator size="large" color={BrandColors.copper} />
            ) : error && !guidance ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : (
              emergencyContacts.map((contact, index) => {
                const contactStyle = getContactStyle(index);

                return (
                  <View key={contact.number} style={styles.contactCard}>
                    <View
                      style={[
                        styles.contactIcon,
                        { backgroundColor: contactStyle.color },
                      ]}
                    >
                      <Text style={styles.contactEmoji}>
                        {contactStyle.emoji}
                      </Text>
                    </View>

                    <View style={styles.contactContent}>
                      <Text style={styles.contactName}>
                        {contact.name}
                      </Text>
                      <Text style={styles.contactDescription}>
                        {contact.description}
                      </Text>
                      <Text style={styles.contactNumber}>
                        {contact.number}
                      </Text>
                    </View>

                    <Pressable
                      style={styles.callButton}
                      onPress={() =>
                        callEmergencyNumber(contact.number)
                      }
                    >
                      <Text style={styles.callButtonText}>
                        Call
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            )}

            <View style={styles.reminderCard}>
              <Text style={styles.reminderEmoji}>💛</Text>
              <Text style={styles.reminderText}>
                These buttons open your device's phone app.
                They do not automatically contact emergency services.
              </Text>
            </View>
          </View>
        ) : selectedContent ? (
          <View>
            <Pressable
              onPress={() => setSelectedSection(null)}
              style={styles.backButton}
            >
              <Text style={styles.backText}>
                ‹  Back to safety guide
              </Text>
            </Pressable>

            <Text style={styles.detailTitle}>
              {selectedContent.title}
            </Text>

            <Text style={styles.detailSubtitle}>
              {selectedContent.description}
            </Text>

            {selectedContent.tips.map((tip, index) => (
              <View key={index} style={styles.tipCard}>
                <View style={styles.tipNumber}>
                  <Text style={styles.tipNumberText}>
                    {index + 1}
                  </Text>
                </View>

                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}

            <View style={styles.reminderCard}>
              <Text style={styles.reminderEmoji}>💛</Text>
              <Text style={styles.reminderText}>
                Your safety comes first. Never ignore a situation
                that makes you feel uncomfortable.
              </Text>
            </View>
          </View>
        ) : (
          <>
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.brand}>FAST RIDEMATCH</Text>
                <Text style={styles.greeting}>
                  Your safety matters 💛
                </Text>
              </View>

              <View style={styles.headerIcon}>
                <Text style={styles.headerEmoji}>🛡️</Text>
              </View>
            </View>

            {/* Hero */}
            <View style={styles.hero}>
              <View style={styles.heroText}>
                <Text style={styles.heroTag}>
                  TRAVEL SMART. STAY SAFE.
                </Text>

                <Text style={styles.heroTitle}>
                  A safer ride{'\n'}starts with you.
                </Text>

                <Text style={styles.heroDescription}>
                  Helpful guidance for every step of your journey.
                </Text>
              </View>

              <Text style={styles.heroEmoji}>🚘</Text>
            </View>

            <Pressable style={styles.expensesLink} onPress={() => router.push('/expenses-safety-reports')}>
              <View><Text style={styles.expensesLinkTitle}>Expenses & Safety Reports</Text><Text style={styles.expensesLinkSub}>Monthly spending and your report history</Text></View>
              <Text style={styles.expensesLinkArrow}>›</Text>
            </Pressable>

            {/* Safety sections */}
            {error && guidance ? <Text style={styles.offlineNotice}>{error}</Text> : null}

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>
                Your safety guide
              </Text>

              <Text style={styles.sectionSubtitle}>
                Three simple steps for a safer journey
              </Text>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={BrandColors.copper} />
                <Text style={styles.loadingText}>
                  Loading safety guidance...
                </Text>
              </View>
            ) : error && emergencyContacts.length === 0 ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable
                  style={styles.retryButton}
                  onPress={loadSafetyData}
                >
                  <Text style={styles.retryButtonText}>
                    Try again
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {safetySections.map((section) => (
                  <Pressable
                    key={section.number}
                    style={({ pressed }) => [
                      styles.safetyCard,
                      pressed && styles.cardPressed,
                    ]}
                    onPress={() => setSelectedSection(section.key)}
                  >
                    <View
                      style={[
                        styles.cardIcon,
                        { backgroundColor: section.color },
                      ]}
                    >
                      <Text style={styles.cardEmoji}>
                        {section.emoji}
                      </Text>
                    </View>

                    <View style={styles.cardContent}>
                      <Text style={styles.cardNumber}>
                        STEP {section.number}
                      </Text>

                      <Text style={styles.cardTitle}>
                        {section.title}
                      </Text>

                      <Text style={styles.cardDescription}>
                        {section.description}
                      </Text>
                    </View>

                    <Text style={styles.cardArrow}>›</Text>
                  </Pressable>
                ))}

                {/* Emergency information */}
                <Pressable
                  style={({ pressed }) => [
                    styles.emergencyCard,
                    pressed && styles.cardPressed,
                  ]}
                  onPress={() => setSelectedSection('emergency')}
                >
                  <View style={styles.emergencyTop}>
                    <Text style={styles.emergencyEmoji}>🆘</Text>
                    <Text style={styles.emergencyLabel}>
                      IMPORTANT
                    </Text>
                  </View>

                  <Text style={styles.emergencyTitle}>
                    Need help in an emergency?
                  </Text>

                  <Text style={styles.emergencyDescription}>
                    Find important emergency contacts and get help when
                    you need it.
                  </Text>

                  <Text style={styles.emergencyLink}>
                    View emergency contacts  →
                  </Text>
                </Pressable>
              </>
            )}

            <Text style={styles.footer}>
              Ride together. Ride responsibly. 💚
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 35,
    maxWidth: 650,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    color: COLORS.muted,
  },
  greeting: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 5,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: BrandColors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerEmoji: {
    fontSize: 23,
  },
  hero: {
    backgroundColor: BrandColors.copper,
    borderRadius: 25,
    padding: 23,
    minHeight: 195,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  heroText: {
    flex: 1,
  },
  heroTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    color: '#FFF6E8',
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: '#FFF0E4',
    marginTop: 10,
    maxWidth: 230,
  },
  heroEmoji: {
    fontSize: 55,
    marginLeft: 5,
  },
  expensesLink: { backgroundColor: '#E4E9F6', borderRadius: 16, padding: 15, marginTop: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  expensesLinkTitle: { color: BrandColors.blue, fontSize: 14, fontWeight: '800' },
  expensesLinkSub: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  expensesLinkArrow: { color: BrandColors.blue, fontSize: 25, fontWeight: '800' },
  sectionHeading: {
    marginTop: 30,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },
  safetyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardPressed: {
    opacity: 0.75,
  },
  cardIcon: {
    width: 55,
    height: 55,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardEmoji: {
    fontSize: 25,
  },
  cardContent: {
    flex: 1,
    marginLeft: 14,
  },
  cardNumber: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: COLORS.muted,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  cardDescription: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.muted,
    marginTop: 4,
  },
  cardArrow: {
    fontSize: 28,
    color: BrandColors.copper,
    marginLeft: 8,
  },
  emergencyCard: {
    backgroundColor: '#FBE7E0',
    borderRadius: 21,
    padding: 20,
    marginTop: 17,
  },
  emergencyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  emergencyEmoji: {
    fontSize: 22,
    marginRight: 9,
  },
  emergencyLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: BrandColors.emergency,
  },
  emergencyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: BrandColors.emergency,
  },
  emergencyDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: '#744B43',
    marginTop: 8,
  },
  emergencyLink: {
    color: BrandColors.emergency,
    fontWeight: '800',
    fontSize: 13,
    marginTop: 15,
  },
  footer: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 25,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 4,
    marginBottom: 20,
  },
  backText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.copper,
  },
  detailTitle: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  detailSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.muted,
    marginBottom: 25,
  },
  tipCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tipNumber: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: BrandColors.copper,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },
  tipNumberText: {
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.text,
  },
  reminderCard: {
    backgroundColor: '#F1E7C9',
    borderRadius: 18,
    padding: 18,
    marginTop: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  reminderEmoji: {
    fontSize: 23,
    marginRight: 12,
  },
  reminderText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: '#5B4A27',
  },
  warningCard: {
    backgroundColor: '#FBE7E0',
    borderRadius: 18,
    padding: 18,
    marginBottom: 25,
  },
  warningTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: BrandColors.emergency,
    marginBottom: 7,
  },
  warningText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#7C3A32',
  },
  contactHeading: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 14,
  },
  contactCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactEmoji: {
    fontSize: 23,
  },
  contactContent: {
    flex: 1,
    marginLeft: 12,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  contactDescription: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.muted,
    marginTop: 3,
  },
  contactNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: BrandColors.blue,
    marginTop: 5,
  },
  callButton: {
    backgroundColor: BrandColors.emergency,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    marginLeft: 8,
  },
  callButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  loadingContainer: {
    padding: 30,
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 12,
  },
  offlineNotice: { backgroundColor: '#E8EDF8', color: BrandColors.blue, borderRadius: 12, padding: 12, fontSize: 12, lineHeight: 18, marginBottom: 12 },
  errorCard: {
    backgroundColor: '#FBE7E0',
    borderRadius: 18,
    padding: 18,
    marginBottom: 15,
  },
  errorText: {
    color: BrandColors.emergency,
    fontSize: 13,
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: BrandColors.copper,
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});

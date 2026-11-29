
import { useRouter } from 'expo-router';

import {
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';

import {
  BrandColors,
  Colors,
  Spacing,
  MaxContentWidth,
} from '@/constants/theme';

const theme = Colors.light;

export default function DriverDashboard() {
  const router = useRouter();

  return (
    <RequireVerifiedStudent>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Dashboard header */}
          <View style={styles.header}>
            <Text style={styles.eyebrow}>
              TRAVEL TOGETHER. RIDE SMART.
            </Text>

            <Text style={styles.title}>
              Driver Dashboard
            </Text>

            <Text style={styles.subtitle}>
              Manage your rides, passenger requests
              and recorded ride activity in one place.
            </Text>
          </View>

          {/* Driver tools heading */}
          <Text style={styles.sectionEyebrow}>
            DRIVER TOOLS
          </Text>

          <Text style={styles.sectionTitle}>
            Manage Your Rides
          </Text>

          {/* S01 — Offer Ride */}
          <Pressable
            style={({ pressed }) => [
              styles.card,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/offer-ride')}
            accessibilityRole="button"
          >
            <View style={styles.cardContent}>
              <View style={styles.copperIcon}>
                <Text style={styles.iconText}>01</Text>
              </View>

              <View style={styles.textGroup}>
                <Text style={styles.cardTitle}>
                  Offer a Ride
                </Text>

                <Text style={styles.description}>
                  Create and publish a new ride listing.
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </View>
          </Pressable>

          {/* S04 — Driver Requests */}
          <Pressable
            style={({ pressed }) => [
              styles.card,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/driver-requests')}
            accessibilityRole="button"
          >
            <View style={styles.cardContent}>
              <View style={styles.blueIcon}>
                <Text style={styles.iconText}>02</Text>
              </View>

              <View style={styles.textGroup}>
                <Text style={styles.cardTitle}>
                  Passenger Requests
                </Text>

                <Text style={styles.description}>
                  View, accept or reject passenger
                  requests for your rides.
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </View>
          </Pressable>

          {/* S07 — Ride Lifecycle */}
          <Pressable
            style={({ pressed }) => [
              styles.card,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/ride-lifecycle')}
            accessibilityRole="button"
          >
            <View style={styles.cardContent}>
              <View style={styles.copperIcon}>
                <Text style={styles.iconText}>03</Text>
              </View>

              <View style={styles.textGroup}>
                <Text style={styles.cardTitle}>
                  Manage Ride Lifecycle
                </Text>

                <Text style={styles.description}>
                  Cancel or complete rides and
                  view ride history.
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </View>
          </Pressable>

          {/* S10 — Driver Reliability */}
          <Pressable
            style={({ pressed }) => [
              styles.card,
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/driver-reliability')}
            accessibilityRole="button"
          >
            <View style={styles.cardContent}>
              <View style={styles.blueIcon}>
                <Text style={styles.iconText}>04</Text>
              </View>

              <View style={styles.textGroup}>
                <Text style={styles.cardTitle}>
                  Driver Reliability
                </Text>

                <Text style={styles.description}>
                  View completed rides and
                  available rating information.
                </Text>
              </View>

              <Text style={styles.arrow}>›</Text>
            </View>
          </Pressable>

          {/* Account information */}
          <View style={styles.informationCard}>
            <Text style={styles.sectionEyebrow}>
              STUDENT ACCESS
            </Text>

            <Text style={styles.informationTitle}>
              Verified Student Access
            </Text>

            <Text style={styles.informationText}>
              Driver tools are available to verified
              FAST students. Ride management actions
              are restricted to their respective owners.
            </Text>
          </View>

          <Text style={styles.footer}>
            FAST RideMatch — Travel Together. Ride Smart.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </RequireVerifiedStudent>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BrandColors.cream,
  },

  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    paddingTop: 90,
    paddingBottom: Spacing.six,
  },

  header: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.five,
  },

  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: BrandColors.copper,
    marginBottom: Spacing.two,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.text,
    lineHeight: 36,
  },

  subtitle: {
    fontSize: 15,
    color: BrandColors.muted,
    lineHeight: 23,
    marginTop: Spacing.two,
  },

  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: BrandColors.muted,
    marginBottom: Spacing.two,
  },

  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.text,
    marginBottom: Spacing.three,
  },

  card: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.three,
  },

  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  copperIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: BrandColors.copper,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.three,
  },

  blueIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: BrandColors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.three,
  },

  iconText: {
    fontSize: 18,
    fontWeight: '700',
    color: BrandColors.card,
  },

  textGroup: {
    flex: 1,
  },

  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.text,
    marginBottom: Spacing.one,
  },

  description: {
    fontSize: 14,
    color: BrandColors.muted,
    lineHeight: 21,
  },

  arrow: {
    fontSize: 30,
    fontWeight: '500',
    color: BrandColors.copper,
    marginLeft: Spacing.two,
  },

  pressed: {
    opacity: 0.75,
    backgroundColor: theme.backgroundSelected,
  },

  informationCard: {
    backgroundColor: theme.backgroundSelected,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: Spacing.four,
    marginTop: Spacing.three,
  },

  informationTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.text,
    marginBottom: Spacing.two,
  },

  informationText: {
    fontSize: 14,
    color: BrandColors.muted,
    lineHeight: 22,
  },

  footer: {
    fontSize: 13,
    color: BrandColors.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: Spacing.four,
  },
});

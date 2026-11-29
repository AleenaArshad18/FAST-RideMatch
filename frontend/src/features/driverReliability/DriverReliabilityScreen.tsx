
import { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import { useAuth } from '@/contexts/AuthContext';
import { requireVerifiedStudentToken } from '@/services/authToken';

import {
  BrandColors,
  Colors,
  Spacing,
  MaxContentWidth,
} from '@/constants/theme';

import {
  getDriverReliability,
} from './driverReliabilityApi';

import type {
  DriverReliabilityResponse,
} from './driverReliabilityApi';

const theme = Colors.light;

export default function DriverReliabilityScreen() {
  const auth = useAuth();

  const canViewReliability =
    auth.isConfigured &&
    !auth.isLoading &&
    !!auth.user &&
    auth.isEmailVerified;

  const [driverId, setDriverId] = useState('');

  const [reliability, setReliability] =
    useState<DriverReliabilityResponse | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');

  const actionsDisabled =
    isLoading || !canViewReliability;

  // Retrieve reliability information.
  const loadReliability = async () => {
    if (actionsDisabled) {
      return;
    }

    setErrorMessage('');
    setReliability(null);

    const id = Number(driverId);

    if (
      !/^\d+$/.test(driverId.trim()) ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      setErrorMessage(
        'Please enter a valid driver ID.'
      );

      return;
    }

    setIsLoading(true);

    try {
      const authToken =
        await requireVerifiedStudentToken(auth);

      const result = await getDriverReliability(
        id,
        authToken
      );

      setReliability(result);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Clear previous results when the driver ID changes.
  const handleDriverIdChange = (value: string) => {
    setDriverId(value);
    setReliability(null);
    setErrorMessage('');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Screen header */}
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          TRAVEL TOGETHER. RIDE SMART.
        </Text>

        <Text style={styles.heading}>
          Driver Reliability
        </Text>

        <Text style={styles.subtitle}>
          Make informed ride decisions by viewing
          available driver reliability information.
        </Text>
      </View>

      {/* Authentication notice */}
      {!canViewReliability && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            {auth.isLoading
              ? 'Checking your student account...'
              : !auth.isConfigured
                ? 'Sign-in is unavailable on this app right now.'
                : !auth.user
                  ? 'Sign in with your student account to view driver reliability information.'
                  : 'Verify your student email to view driver reliability information.'}
          </Text>
        </View>
      )}

      {/* Driver search */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <View style={styles.blueIcon}>
            <Text style={styles.iconText}>
              01
            </Text>
          </View>

          <View style={styles.headingGroup}>
            <Text style={styles.sectionEyebrow}>
              DRIVER LOOKUP
            </Text>

            <Text style={styles.cardTitle}>
              Find a Driver
            </Text>
          </View>
        </View>

        <Text style={styles.label}>
          Driver ID
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Enter driver ID"
          placeholderTextColor={BrandColors.muted}
          keyboardType="number-pad"
          value={driverId}
          editable={!isLoading}
          onChangeText={handleDriverIdChange}
          accessibilityLabel="Driver ID"
        />

        <Text style={styles.helperText}>
          Enter the driver's ID to retrieve
          their recorded reliability information.
        </Text>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            actionsDisabled && styles.disabled,
          ]}
          disabled={actionsDisabled}
          activeOpacity={0.8}
          onPress={loadReliability}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            {isLoading
              ? 'Loading...'
              : 'View Reliability'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Loading feedback */}
      {isLoading && (
        <View style={styles.loadingCard}>
          <ActivityIndicator
            size="small"
            color={BrandColors.copper}
          />

          <Text style={styles.loadingText}>
            Retrieving driver information...
          </Text>
        </View>
      )}

      {/* Error feedback */}
      {errorMessage !== '' && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>
        </View>
      )}

      {/* Initial empty state */}
      {canViewReliability &&
        !reliability &&
        !isLoading &&
        !errorMessage && (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>
                i
              </Text>
            </View>

            <Text style={styles.emptyTitle}>
              No driver selected
            </Text>

            <Text style={styles.emptyText}>
              Search for a driver to view their
              completed rides and available ratings.
            </Text>
          </View>
        )}

      {/* Reliability results */}
      {canViewReliability && reliability && (
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.copperIcon}>
              <Text style={styles.iconText}>
                02
              </Text>
            </View>

            <View style={styles.headingGroup}>
              <Text style={styles.sectionEyebrow}>
                RELIABILITY OVERVIEW
              </Text>

              <Text style={styles.cardTitle}>
                Driver #{reliability.driver_id}
              </Text>
            </View>
          </View>

          <Text style={styles.description}>
            Available information from recorded
            ride activity.
          </Text>

          {/* Completed rides */}
          <View style={styles.indicator}>
            <Text style={styles.indicatorEyebrow}>
              RIDE EXPERIENCE
            </Text>

            <Text
              style={[
                styles.indicatorValue,
                { color: BrandColors.copper },
              ]}
            >
              {reliability.completed_ride_count}
            </Text>

            <Text style={styles.indicatorLabel}>
              Completed Rides
            </Text>

            <Text style={styles.indicatorDescription}>
              {reliability.completed_ride_count === 0
                ? 'No completed rides recorded yet.'
                : 'Rides officially marked as completed.'}
            </Text>
          </View>

          {/* Average rating */}
          <View style={styles.indicator}>
            <Text style={styles.indicatorEyebrow}>
              PASSENGER FEEDBACK
            </Text>

            <Text
              style={[
                styles.indicatorValue,
                { color: BrandColors.blue },
                reliability.average_rating === null &&
                  styles.unavailableValue,
              ]}
            >
              {reliability.average_rating === null
                ? 'Not available'
                : reliability.average_rating.toFixed(1)}
            </Text>

            <Text style={styles.indicatorLabel}>
              Average Rating
            </Text>

            <Text style={styles.indicatorDescription}>
              {reliability.average_rating === null
                ? 'No rating information is currently available.'
                : 'Average of available recorded ratings.'}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.secondaryButton,
              actionsDisabled && styles.disabled,
            ]}
            disabled={actionsDisabled}
            activeOpacity={0.8}
            onPress={loadReliability}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>
              Refresh Information
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Explanation of reliability indicators */}
      <View style={styles.informationCard}>
        <Text style={styles.sectionEyebrow}>
          UNDERSTANDING RELIABILITY
        </Text>

        <Text style={styles.cardTitle}>
          About These Indicators
        </Text>

        <View style={styles.informationRow}>
          <View
            style={[
              styles.informationDot,
              {
                backgroundColor: BrandColors.copper,
              },
            ]}
          />

          <View style={styles.informationContent}>
            <Text style={styles.informationTitle}>
              Completed Rides
            </Text>

            <Text style={styles.informationText}>
              Includes only completed rides.
              Active and cancelled rides are excluded.
            </Text>
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.informationRow}>
          <View
            style={[
              styles.informationDot,
              {
                backgroundColor: BrandColors.blue,
              },
            ]}
          />

          <View style={styles.informationContent}>
            <Text style={styles.informationTitle}>
              Average Rating
            </Text>

            <Text style={styles.informationText}>
              Displays rating information when
              available. Missing ratings are not
              treated as zero.
            </Text>
          </View>
        </View>
      </View>

      {/* Reliability disclaimer */}
      <View style={styles.noticeBox}>
        <Text style={styles.disclaimerTitle}>
          Important Information
        </Text>

        <Text style={styles.noticeText}>
          Reliability information is based on
          available recorded ride data.
          It does not guarantee future ride safety.
        </Text>
      </View>

      <Text style={styles.footerText}>
        FAST RideMatch — Travel Together. Ride Smart.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BrandColors.cream,
  },

  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },

  header: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
    marginTop: Spacing.three,
    marginBottom: Spacing.four,
  },

  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: BrandColors.copper,
    marginBottom: Spacing.two,
  },

  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.text,
    lineHeight: 36,
  },

  subtitle: {
    fontSize: 15,
    color: BrandColors.muted,
    marginTop: Spacing.two,
    lineHeight: 23,
  },

  card: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.three,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.four,
  },

  headingGroup: {
    flex: 1,
  },

  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: BrandColors.muted,
    marginBottom: Spacing.one,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.text,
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

  copperIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: BrandColors.copper,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.three,
  },

  iconText: {
    fontSize: 18,
    fontWeight: '700',
    color: BrandColors.card,
  },

  label: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.text,
    marginBottom: Spacing.two,
  },

  input: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: theme.text,
    marginBottom: Spacing.two,
  },

  helperText: {
    fontSize: 13,
    color: BrandColors.muted,
    lineHeight: 20,
    marginBottom: Spacing.four,
  },

  primaryButton: {
    backgroundColor: BrandColors.copper,
    minHeight: 48,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.card,
  },

  secondaryButton: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.blue,
    borderRadius: 12,
    minHeight: 46,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },

  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: BrandColors.blue,
  },

  disabled: {
    opacity: 0.5,
  },

  description: {
    fontSize: 14,
    color: BrandColors.muted,
    lineHeight: 22,
    marginBottom: Spacing.three,
  },

  indicator: {
    backgroundColor: BrandColors.cream,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: Spacing.four,
    alignItems: 'center',
    marginBottom: Spacing.three,
  },

  indicatorEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: BrandColors.muted,
    marginBottom: Spacing.three,
  },

  indicatorValue: {
    fontSize: 36,
    fontWeight: '700',
    marginBottom: Spacing.two,
  },

  unavailableValue: {
    fontSize: 24,
  },

  indicatorLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.text,
    marginBottom: Spacing.two,
  },

  indicatorDescription: {
    fontSize: 13,
    color: BrandColors.muted,
    lineHeight: 20,
    textAlign: 'center',
  },

  informationCard: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.three,
  },

  informationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },

  informationDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },

  informationContent: {
    flex: 1,
  },

  informationTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.text,
    marginBottom: Spacing.one,
  },

  informationText: {
    fontSize: 14,
    color: BrandColors.muted,
    lineHeight: 21,
  },

  separator: {
    height: 1,
    backgroundColor: BrandColors.border,
  },

  noticeBox: {
    backgroundColor: theme.backgroundSelected,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },

  noticeText: {
    fontSize: 14,
    color: theme.text,
    lineHeight: 21,
  },

  disclaimerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.text,
    marginBottom: Spacing.two,
  },

  errorBox: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.emergency,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },

  errorText: {
    fontSize: 14,
    color: BrandColors.emergency,
    lineHeight: 21,
  },

  loadingCard: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  loadingText: {
    fontSize: 14,
    color: BrandColors.muted,
  },

  emptyCard: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.five,
    alignItems: 'center',
    marginBottom: Spacing.three,
  },

  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: theme.backgroundSelected,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.three,
  },

  emptyIconText: {
    fontSize: 26,
    fontWeight: '700',
    color: BrandColors.blue,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.text,
    textAlign: 'center',
    marginBottom: Spacing.two,
  },

  emptyText: {
    fontSize: 14,
    color: BrandColors.muted,
    lineHeight: 21,
    textAlign: 'center',
  },

  footerText: {
    fontSize: 13,
    color: BrandColors.muted,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: Spacing.three,
  },
});

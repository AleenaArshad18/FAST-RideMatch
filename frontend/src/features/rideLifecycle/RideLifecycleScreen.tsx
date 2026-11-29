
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
  cancelRide,
  completeRide,
  getRideLifecycleHistory,
} from './rideLifecycleApi';

import type {
  RideStatus,
  RideLifecycleHistory,
  RideLifecycleResponse,
} from './rideLifecycleApi';

type RideAction = 'cancel' | 'complete';

const theme = Colors.light;

const statusColors: Record<RideStatus, string> = {
  active: BrandColors.copper,
  completed: BrandColors.blue,
  cancelled: BrandColors.emergency,
};

const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

const getErrorMessage = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : 'An unexpected error occurred.';

export default function RideLifecycleScreen() {
  const auth = useAuth();

  const canManageRides =
    auth.isConfigured &&
    !auth.isLoading &&
    !!auth.user &&
    auth.isEmailVerified;

  const [listingId, setListingId] = useState('');

  const [history, setHistory] =
    useState<RideLifecycleHistory[]>([]);

  const [rideResult, setRideResult] =
    useState<RideLifecycleResponse | null>(null);

  const [pendingAction, setPendingAction] =
    useState<RideAction | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  const [historyLoaded, setHistoryLoaded] =
    useState(false);

  const [errorMessage, setErrorMessage] = useState('');

  const [successMessage, setSuccessMessage] =
    useState('');

  const currentStatus =
    rideResult?.status ??
    (historyLoaded && history.length > 0
      ? history[0].new_status
      : null);

  const isInactive =
    currentStatus !== null &&
    currentStatus !== 'active';

  const actionsDisabled =
    isLoading ||
    pendingAction !== null ||
    isInactive ||
    !canManageRides;

  const historyDisabled =
    isLoading ||
    pendingAction !== null ||
    !canManageRides;

  // Validate the ride listing ID.
  const validateInput = (): number | null => {
    setErrorMessage('');
    setSuccessMessage('');

    const id = Number(listingId);

    if (
      !/^\d+$/.test(listingId.trim()) ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      setErrorMessage(
        'Please enter a valid ride ID.'
      );

      return null;
    }

    return id;
  };

  // Retrieve lifecycle history.
  const loadHistory = async () => {
    if (historyDisabled) {
      return;
    }

    const id = validateInput();

    if (id === null) {
      return;
    }

    setIsLoading(true);
    setHistoryLoaded(false);
    setHistory([]);

    try {
      const authToken =
        await requireVerifiedStudentToken(auth);

      const result = await getRideLifecycleHistory(
        id,
        authToken
      );

      setHistory(result);
      setHistoryLoaded(true);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  // Request confirmation before changing status.
  const requestAction = (action: RideAction) => {
    if (actionsDisabled) {
      return;
    }

    const id = validateInput();

    if (id !== null) {
      setPendingAction(action);
    }
  };

  // Execute the confirmed lifecycle action.
  const confirmAction = async () => {
    if (
      !pendingAction ||
      isLoading ||
      !canManageRides ||
      isInactive
    ) {
      return;
    }

    const id = validateInput();

    if (id === null) {
      return;
    }

    const action = pendingAction;

    setPendingAction(null);
    setIsLoading(true);

    try {
      const authToken =
        await requireVerifiedStudentToken(auth);

      const result =
        action === 'cancel'
          ? await cancelRide(id, authToken)
          : await completeRide(id, authToken);

      setRideResult(result);

      setSuccessMessage(
        `Ride #${id} ${result.status} successfully.`
      );

      setHistory([]);
      setHistoryLoaded(false);

      // Refresh lifecycle history after the update.
      try {
        const updatedHistory =
          await getRideLifecycleHistory(
            id,
            authToken
          );

        setHistory(updatedHistory);
        setHistoryLoaded(true);
      } catch {
        setErrorMessage(
          'Ride updated, but history could not be refreshed.'
        );
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  // Reset previous results when the ride ID changes.
  const handleListingIdChange = (value: string) => {
    setListingId(value);
    setRideResult(null);
    setHistory([]);
    setHistoryLoaded(false);
    setPendingAction(null);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const formatDate = (value: string): string => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return 'Not available';
    }

    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const renderStatus = (status: RideStatus) => (
    <View
      style={[
        styles.statusBadge,
        { borderColor: statusColors[status] },
      ]}
    >
      <View
        style={[
          styles.statusDot,
          { backgroundColor: statusColors[status] },
        ]}
      />

      <Text
        style={[
          styles.statusText,
          { color: statusColors[status] },
        ]}
      >
        {capitalize(status)}
      </Text>
    </View>
  );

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
          Manage Ride
        </Text>

        <Text style={styles.subtitle}>
          Manage your ride status and keep track
          of its lifecycle history.
        </Text>
      </View>

      {/* Authentication notice */}
      {!canManageRides && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            {auth.isLoading
              ? 'Checking your student account...'
              : !auth.isConfigured
                ? 'Sign-in is unavailable on this app right now.'
                : !auth.user
                  ? 'Sign in with your student account to manage rides.'
                  : 'Verify your student email to manage rides.'}
          </Text>
        </View>
      )}

      {/* Ride selection */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <View style={styles.blueIcon}>
            <Text style={styles.iconText}>01</Text>
          </View>

          <View style={styles.headingGroup}>
            <Text style={styles.sectionEyebrow}>
              STEP 01
            </Text>

            <Text style={styles.cardTitle}>
              Select Your Ride
            </Text>
          </View>
        </View>

        <Text style={styles.label}>
          Ride Listing ID
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Enter ride ID"
          placeholderTextColor={BrandColors.muted}
          keyboardType="number-pad"
          value={listingId}
          editable={
            !isLoading && pendingAction === null
          }
          onChangeText={handleListingIdChange}
        />

        <Text style={styles.helperText}>
          Enter the listing ID of a ride you published.
        </Text>
      </View>

      {/* Error feedback */}
      {errorMessage !== '' && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>
        </View>
      )}

      {/* Success feedback */}
      {successMessage !== '' && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            {successMessage}
          </Text>
        </View>
      )}

      {/* Current ride status */}
      {canManageRides && rideResult && (
        <View style={styles.card}>
          <View style={styles.resultHeader}>
            <View style={styles.headingGroup}>
              <Text style={styles.sectionEyebrow}>
                RIDE STATUS
              </Text>

              <Text style={styles.cardTitle}>
                Ride #{rideResult.listing_id}
              </Text>
            </View>

            {renderStatus(rideResult.status)}
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              Driver ID
            </Text>

            <Text style={styles.detailValue}>
              #{rideResult.driver_id}
            </Text>
          </View>
        </View>
      )}

      {/* Lifecycle actions */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <View style={styles.copperIcon}>
            <Text style={styles.iconText}>02</Text>
          </View>

          <View style={styles.headingGroup}>
            <Text style={styles.sectionEyebrow}>
              STEP 02
            </Text>

            <Text style={styles.cardTitle}>
              Ride Actions
            </Text>
          </View>
        </View>

        <Text style={styles.description}>
          Choose an action to update your ride
          or review its previous status changes.
        </Text>

        {canManageRides && isInactive && (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>
              This ride is {currentStatus} and
              cannot be modified further.
              You can still view its lifecycle history.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.button,
            styles.completeButton,
            actionsDisabled && styles.disabled,
          ]}
          disabled={actionsDisabled}
          activeOpacity={0.8}
          onPress={() => requestAction('complete')}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            Mark as Completed
          </Text>
        </TouchableOpacity>

        <Text style={styles.actionDescription}>
          Complete your ride after its scheduled
          departure and after resolving pending requests.
        </Text>

        <TouchableOpacity
          style={[
            styles.button,
            styles.cancelButton,
            actionsDisabled && styles.disabled,
          ]}
          disabled={actionsDisabled}
          activeOpacity={0.8}
          onPress={() => requestAction('cancel')}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>
            Cancel Ride
          </Text>
        </TouchableOpacity>

        <Text style={styles.actionDescription}>
          Cancellation is subject to existing
          passenger request restrictions.
        </Text>

        <View style={styles.separator} />

        <TouchableOpacity
          style={[
            styles.button,
            styles.historyButton,
            historyDisabled && styles.disabled,
          ]}
          disabled={historyDisabled}
          activeOpacity={0.8}
          onPress={loadHistory}
          accessibilityRole="button"
        >
          <Text style={styles.historyButtonText}>
            View Lifecycle History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Action confirmation */}
      {pendingAction && (
        <View
          style={[
            styles.card,
            {
              borderColor:
                pendingAction === 'cancel'
                  ? BrandColors.emergency
                  : BrandColors.blue,
            },
          ]}
        >
          <Text style={styles.sectionEyebrow}>
            CONFIRM YOUR DECISION
          </Text>

          <Text style={styles.cardTitle}>
            {pendingAction === 'cancel'
              ? 'Cancel this ride?'
              : 'Complete this ride?'}
          </Text>

          <Text style={styles.description}>
            Are you sure you want to{' '}
            {pendingAction === 'cancel'
              ? 'cancel'
              : 'complete'}{' '}
            ride #{listingId}?
          </Text>

          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>
              This action cannot be reversed.
              Please confirm your decision carefully.
            </Text>
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.neutralButton,
              ]}
              onPress={() => setPendingAction(null)}
              accessibilityRole="button"
            >
              <Text style={styles.neutralButtonText}>
                Go Back
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionButton,
                pendingAction === 'cancel'
                  ? styles.cancelButton
                  : styles.completeButton,
                (!canManageRides || isLoading) &&
                  styles.disabled,
              ]}
              disabled={!canManageRides || isLoading}
              onPress={confirmAction}
              accessibilityRole="button"
            >
              <Text style={styles.buttonText}>
                Confirm
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Loading state */}
      {isLoading && (
        <View style={styles.loadingCard}>
          <ActivityIndicator
            size="small"
            color={BrandColors.copper}
          />

          <Text style={styles.loadingText}>
            Processing your request...
          </Text>
        </View>
      )}

      {/* Lifecycle history */}
      {canManageRides && historyLoaded && (
        <>
          <Text style={styles.sectionTitle}>
            Lifecycle History
          </Text>

          <Text style={styles.historySubtitle}>
            Recorded status changes for ride #{listingId}.
          </Text>

          {history.length === 0 && (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyIconText}>
                  0
                </Text>
              </View>

              <Text style={styles.emptyTitle}>
                No lifecycle changes yet
              </Text>

              <Text style={styles.emptyText}>
                Recorded status changes will
                appear here.
              </Text>
            </View>
          )}

          {history.map((record, index) => (
            <View
              key={record.id}
              style={styles.timelineRow}
            >
              <View style={styles.timelineTrack}>
                <View
                  style={[
                    styles.timelineDot,
                    {
                      backgroundColor:
                        statusColors[record.new_status],
                    },
                  ]}
                />

                {index < history.length - 1 && (
                  <View style={styles.timelineLine} />
                )}
              </View>

              <View style={styles.historyCard}>
                <Text style={styles.sectionEyebrow}>
                  STATUS CHANGE
                </Text>

                <Text style={styles.cardTitle}>
                  Ride {capitalize(record.new_status)}
                </Text>

                <View style={styles.statusTransition}>
                  {renderStatus(record.previous_status)}

                  <Text style={styles.arrowText}>
                    →
                  </Text>

                  {renderStatus(record.new_status)}
                </View>

                <View style={styles.separator} />

                <Text style={styles.dateLabel}>
                  Changed on
                </Text>

                <Text style={styles.dateValue}>
                  {formatDate(record.changed_at)}
                </Text>
              </View>
            </View>
          ))}
        </>
      )}

      <Text style={styles.footerText}>
        Keep your ride status up to date so that
        passengers receive accurate information.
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
  },

  description: {
    fontSize: 14,
    color: BrandColors.muted,
    lineHeight: 22,
    marginVertical: Spacing.three,
  },

  actionDescription: {
    fontSize: 13,
    color: BrandColors.muted,
    lineHeight: 20,
    marginBottom: Spacing.three,
  },

  button: {
    minHeight: 48,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },

  completeButton: {
    backgroundColor: BrandColors.blue,
  },

  cancelButton: {
    backgroundColor: BrandColors.emergency,
  },

  historyButton: {
    borderWidth: 1,
    borderColor: BrandColors.copper,
    backgroundColor: BrandColors.card,
    marginTop: Spacing.three,
  },

  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.card,
  },

  historyButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.copper,
  },

  neutralButton: {
    backgroundColor: theme.backgroundSelected,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },

  neutralButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.text,
  },

  disabled: {
    opacity: 0.5,
  },

  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },

  actionButton: {
    flex: 1,
    minHeight: 48,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: BrandColors.cream,
    borderRadius: 12,
    padding: Spacing.three,
  },

  detailLabel: {
    fontSize: 14,
    color: BrandColors.muted,
  },

  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.text,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },

  statusTransition: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginVertical: Spacing.three,
  },

  arrowText: {
    fontSize: 20,
    color: BrandColors.muted,
  },

  separator: {
    height: 1,
    backgroundColor: BrandColors.border,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.text,
    marginTop: Spacing.three,
    marginBottom: Spacing.two,
  },

  historySubtitle: {
    fontSize: 14,
    color: BrandColors.muted,
    marginBottom: Spacing.four,
  },

  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.three,
  },

  timelineTrack: {
    width: 18,
    alignItems: 'center',
    paddingTop: Spacing.three,
  },

  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },

  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: BrandColors.border,
  },

  historyCard: {
    flex: 1,
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },

  dateLabel: {
    fontSize: 12,
    color: BrandColors.muted,
    marginTop: Spacing.three,
    marginBottom: Spacing.one,
  },

  dateValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.text,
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

  successBox: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.blue,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },

  successText: {
    fontSize: 14,
    fontWeight: '600',
    color: BrandColors.blue,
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
    fontSize: 24,
    fontWeight: '700',
    color: BrandColors.copper,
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

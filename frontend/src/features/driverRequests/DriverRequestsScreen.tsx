
import { useCallback, useEffect, useState } from 'react';

import {
  View,
  Text,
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
  getDriverRequests,
  getDriverRequest,
  acceptDriverRequest,
  rejectDriverRequest,
} from './driverRequestsApi';

import type {
  DriverRequest,
  RequestStatus,
} from './driverRequestsApi';

type RequestFilter = 'all' | RequestStatus;

const theme = Colors.light;

const filters: RequestFilter[] = [
  'all',
  'pending',
  'accepted',
  'rejected',
];

const statusColors: Record<RequestStatus, string> = {
  pending: BrandColors.copper,
  accepted: BrandColors.blue,
  rejected: BrandColors.emergency,
};

const capitalize = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1);

const getErrorMessage = (error: unknown): string =>
  error instanceof Error
    ? error.message
    : 'An unexpected error occurred.';

export default function DriverRequestsScreen() {
  const auth = useAuth();

  const canManageRequests =
    auth.isConfigured &&
    !auth.isLoading &&
    !!auth.user &&
    auth.isEmailVerified;

  const [requests, setRequests] =
    useState<DriverRequest[]>([]);

  const [selectedRequest, setSelectedRequest] =
    useState<DriverRequest | null>(null);

  const [filter, setFilter] =
    useState<RequestFilter>('all');

  const [isLoading, setIsLoading] = useState(false);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [errorMessage, setErrorMessage] = useState('');

  const [successMessage, setSuccessMessage] =
    useState('');

  const actionsDisabled =
    isLoading ||
    isProcessing ||
    !canManageRequests;

  // Load all incoming and previous requests.
  const loadRequests = useCallback(async () => {
    setErrorMessage('');

    if (!canManageRequests) {
      setRequests([]);
      setSelectedRequest(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const authToken =
        await requireVerifiedStudentToken(auth);

      const result = await getDriverRequests(authToken);

      setRequests(result);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [auth, canManageRequests]);

  useEffect(() => {
    setSelectedRequest(null);
    setRequests([]);
    setSuccessMessage('');

    loadRequests();
  }, [loadRequests]);

  // Retrieve details of a selected request.
  const viewRequest = async (requestId: number) => {
    if (actionsDisabled) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const authToken =
        await requireVerifiedStudentToken(auth);

      const result = await getDriverRequest(
        requestId,
        authToken
      );

      setSelectedRequest(result);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsProcessing(false);
    }
  };

  // Accept or reject a pending passenger request.
  const handleDecision = async (
    requestId: number,
    decision: 'accept' | 'reject'
  ) => {
    if (actionsDisabled) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const authToken =
        await requireVerifiedStudentToken(auth);

      const result =
        decision === 'accept'
          ? await acceptDriverRequest(
              requestId,
              authToken
            )
          : await rejectDriverRequest(
              requestId,
              authToken
            );

      setRequests((previous) =>
        previous.map((request) =>
          request.id === result.id
            ? result
            : request
        )
      );

      setSelectedRequest((previous) =>
        previous?.id === result.id
          ? result
          : previous
      );

      setSuccessMessage(
        `Request ${result.status} successfully.`
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsProcessing(false);
    }
  };

  // Filter requests by their current status.
  const filteredRequests = requests.filter(
    (request) =>
      filter === 'all' ||
      request.status === filter
  );

  const getRequestCount = (
    requestFilter: RequestFilter
  ): number =>
    requestFilter === 'all'
      ? requests.length
      : requests.filter(
          (request) =>
            request.status === requestFilter
        ).length;

  const formatRequestDate = (
    value: string
  ): string => {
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

  const renderRequest = (
    request: DriverRequest,
    showDetailsButton: boolean
  ) => (
    <View style={styles.card} key={request.id}>
      {/* Request heading and status */}
      <View style={styles.cardHeader}>
        <View style={styles.cardHeadingGroup}>
          <Text style={styles.cardEyebrow}>
            PASSENGER REQUEST
          </Text>

          <Text style={styles.cardTitle}>
            Request #{request.id}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              borderColor:
                statusColors[request.status],
            },
          ]}
        >
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor:
                  statusColors[request.status],
              },
            ]}
          />

          <Text
            style={[
              styles.statusText,
              {
                color:
                  statusColors[request.status],
              },
            ]}
          >
            {capitalize(request.status)}
          </Text>
        </View>
      </View>

      {/* Request information */}
      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>
            Ride ID
          </Text>

          <Text style={styles.detailValue}>
            #{request.listing_id}
          </Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>
            Passenger ID
          </Text>

          <Text style={styles.detailValue}>
            #{request.passenger_id}
          </Text>
        </View>

        <View style={styles.separator} />

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>
            Requested on
          </Text>

          <Text style={styles.detailValue}>
            {formatRequestDate(request.created_at)}
          </Text>
        </View>
      </View>

      {/* View request details */}
      {showDetailsButton && (
        <TouchableOpacity
          style={[
            styles.secondaryButton,
            actionsDisabled && styles.disabled,
          ]}
          activeOpacity={0.8}
          disabled={actionsDisabled}
          onPress={() => viewRequest(request.id)}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryButtonText}>
            View Details
          </Text>
        </TouchableOpacity>
      )}

      {/* Pending request actions */}
      {request.status === 'pending' && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.acceptButton,
              actionsDisabled && styles.disabled,
            ]}
            activeOpacity={0.8}
            disabled={actionsDisabled}
            onPress={() =>
              handleDecision(request.id, 'accept')
            }
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>
              Accept
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              styles.rejectButton,
              actionsDisabled && styles.disabled,
            ]}
            activeOpacity={0.8}
            disabled={actionsDisabled}
            onPress={() =>
              handleDecision(request.id, 'reject')
            }
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>
              Reject
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {request.status !== 'pending' && (
        <Text style={styles.processedText}>
          This request has already been processed.
        </Text>
      )}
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
          Driver Requests
        </Text>

        <Text style={styles.subtitle}>
          Manage incoming passenger requests and
          view your request history.
        </Text>
      </View>

      {/* Authentication notice */}
      {!canManageRequests && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>
            {auth.isLoading
              ? 'Checking your student account...'
              : !auth.isConfigured
                ? 'Sign-in is unavailable on this app right now.'
                : !auth.user
                  ? 'Sign in with your student account to manage requests.'
                  : 'Verify your student email to manage requests.'}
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

      {/* Success feedback */}
      {successMessage !== '' && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            {successMessage}
          </Text>
        </View>
      )}

      {/* Loading feedback */}
      {(isLoading || isProcessing) && (
        <View style={styles.loadingCard}>
          <ActivityIndicator
            size="small"
            color={BrandColors.copper}
          />

          <Text style={styles.loadingText}>
            {isLoading
              ? 'Loading your requests...'
              : 'Processing request...'}
          </Text>
        </View>
      )}

      {canManageRequests && (
        <>
          {selectedRequest ? (
            <>
              {/* Return to request list */}
              <TouchableOpacity
                style={[
                  styles.secondaryButton,
                  isProcessing && styles.disabled,
                ]}
                disabled={isProcessing}
                activeOpacity={0.8}
                onPress={() => {
                  setSelectedRequest(null);
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryButtonText}>
                  Back to Requests
                </Text>
              </TouchableOpacity>

              <Text style={styles.sectionTitle}>
                Request Details
              </Text>

              {renderRequest(selectedRequest, false)}
            </>
          ) : (
            <>
              {/* Request overview */}
              <View style={styles.overviewCard}>
                <Text style={styles.sectionEyebrow}>
                  YOUR ACTIVITY
                </Text>

                <Text style={styles.sectionTitle}>
                  Request Overview
                </Text>

                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text
                      style={[
                        styles.statValue,
                        { color: BrandColors.copper },
                      ]}
                    >
                      {getRequestCount('pending')}
                    </Text>

                    <Text style={styles.statLabel}>
                      Pending
                    </Text>
                  </View>

                  <View style={styles.statItem}>
                    <Text
                      style={[
                        styles.statValue,
                        { color: BrandColors.blue },
                      ]}
                    >
                      {getRequestCount('accepted')}
                    </Text>

                    <Text style={styles.statLabel}>
                      Accepted
                    </Text>
                  </View>

                  <View style={styles.statItem}>
                    <Text
                      style={[
                        styles.statValue,
                        {
                          color: BrandColors.emergency,
                        },
                      ]}
                    >
                      {getRequestCount('rejected')}
                    </Text>

                    <Text style={styles.statLabel}>
                      Rejected
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    actionsDisabled && styles.disabled,
                  ]}
                  activeOpacity={0.8}
                  disabled={actionsDisabled}
                  onPress={() => {
                    setSuccessMessage('');
                    loadRequests();
                  }}
                  accessibilityRole="button"
                >
                  <Text style={styles.buttonText}>
                    Refresh Requests
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Request filters */}
              <Text style={styles.sectionTitle}>
                Passenger Requests
              </Text>

              <View style={styles.filterRow}>
                {filters.map((item) => {
                  const isActive = filter === item;

                  return (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.filterButton,
                        isActive && styles.activeFilter,
                      ]}
                      activeOpacity={0.8}
                      onPress={() => setFilter(item)}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: isActive,
                      }}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          isActive &&
                            styles.activeFilterText,
                        ]}
                      >
                        {capitalize(item)} (
                        {getRequestCount(item)})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Empty state */}
              {!isLoading &&
                !errorMessage &&
                filteredRequests.length === 0 && (
                  <View style={styles.emptyCard}>
                    <View style={styles.emptyIcon}>
                      <Text style={styles.emptyIconText}>
                        0
                      </Text>
                    </View>

                    <Text style={styles.emptyTitle}>
                      No{' '}
                      {filter === 'all'
                        ? ''
                        : filter + ' '}
                      requests yet
                    </Text>

                    <Text style={styles.emptyText}>
                      {filter === 'all'
                        ? 'Passenger requests will appear here when students request your rides.'
                        : `You currently have no ${filter} requests.`}
                    </Text>
                  </View>
                )}

              {/* Request list */}
              {filteredRequests.map((request) =>
                renderRequest(request, true)
              )}
            </>
          )}
        </>
      )}

      <Text style={styles.footerText}>
        Review passenger requests carefully before
        accepting or rejecting them.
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

  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: BrandColors.muted,
    marginBottom: Spacing.one,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.text,
    marginBottom: Spacing.three,
  },

  overviewCard: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.four,
  },

  statsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },

  statItem: {
    flex: 1,
    backgroundColor: BrandColors.cream,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.one,
    alignItems: 'center',
  },

  statValue: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: Spacing.one,
  },

  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandColors.muted,
    textAlign: 'center',
  },

  card: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.three,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },

  cardHeadingGroup: {
    flex: 1,
    minWidth: 120,
  },

  cardEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: BrandColors.muted,
    marginBottom: Spacing.one,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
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

  detailsContainer: {
    backgroundColor: BrandColors.cream,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },

  detailLabel: {
    flex: 1,
    fontSize: 14,
    color: BrandColors.muted,
  },

  detailValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.text,
    textAlign: 'right',
  },

  separator: {
    height: 1,
    backgroundColor: BrandColors.border,
  },

  primaryButton: {
    backgroundColor: BrandColors.copper,
    borderRadius: 12,
    minHeight: 48,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: BrandColors.blue,
    borderRadius: 12,
    minHeight: 46,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.three,
  },

  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: BrandColors.blue,
  },

  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: BrandColors.card,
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

  acceptButton: {
    backgroundColor: BrandColors.blue,
  },

  rejectButton: {
    backgroundColor: BrandColors.emergency,
  },

  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.four,
  },

  filterButton: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },

  activeFilter: {
    backgroundColor: BrandColors.blue,
    borderColor: BrandColors.blue,
  },

  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.text,
  },

  activeFilterText: {
    color: BrandColors.card,
  },

  disabled: {
    opacity: 0.5,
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
    lineHeight: 21,
    color: theme.text,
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
    lineHeight: 21,
    color: BrandColors.emergency,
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
    lineHeight: 21,
    color: BrandColors.blue,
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

  processedText: {
    fontSize: 13,
    color: BrandColors.muted,
    lineHeight: 20,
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

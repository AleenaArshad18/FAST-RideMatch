import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BrandColors } from '@/constants/theme';
import { API_BASE_URL } from '@/services/api';

import { useAuth } from '@/contexts/AuthContext';
import {
  addPassengerFavorite,
  getPassengerFavorites,
  removePassengerFavorite,
} from '@/features/favorites/favoritesApi';
import type { FavoriteRide } from '@/features/favorites/favoritesApi';
import {
  selectComparisonRides,
  toggleComparisonSelection,
} from '@/features/favorites/compareRides';
import { submitPassengerRideRequest } from '@/features/passengerRequests/passengerRequestsApi';
import { requireVerifiedStudentToken } from '@/services/authToken';

const API_URL = API_BASE_URL;

const COLORS = {
  background: BrandColors.cream,
  white: BrandColors.card,
  yellow: '#FBE7E0',
  sage: '#E4E9F6',
  blue: BrandColors.blue,
  pink: '#F8E4E0',
  text: '#2B2925',
  muted: BrandColors.muted,
  border: BrandColors.border,
  red: BrandColors.emergency,
};

type Ride = {
  id: number;
  driver_id: number;
  start_area: string;
  destination_area: string;
  departure_time: string;
  available_seats: number;
  vehicle_details: string;
  fare: number;
};

export default function ExploreScreen() {
  const router = useRouter();
  const auth = useAuth();

  const [rides, setRides] = useState<Ride[]>([]);
  const [startArea, setStartArea] = useState('');
  const [destinationArea, setDestinationArea] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [minFare, setMinFare] = useState('');
  const [maxFare, setMaxFare] = useState('');
  const [minSeats, setMinSeats] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchMessage, setSearchMessage] = useState('');
  const [requestingRideId, setRequestingRideId] = useState<number | null>(null);
  const [requestedRideIds, setRequestedRideIds] = useState<number[]>([]);
  const [requestFeedback, setRequestFeedback] = useState<
    Record<number, { type: 'success' | 'error'; message: string }>
  >({});
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [favoriteError, setFavoriteError] = useState('');
  const [favoriteActionId, setFavoriteActionId] = useState<number | null>(null);
  const [favoriteFeedback, setFavoriteFeedback] = useState<
    Record<number, { type: 'success' | 'error'; message: string }>
  >({});
  const [comparisonIds, setComparisonIds] = useState<number[]>([]);
  const [accountError, setAccountError] = useState('');

  useEffect(() => {
    setFavoriteIds([]);
    setRequestedRideIds([]);
    setFavoriteFeedback({});
    setRequestFeedback({});
  }, [auth.user?.uid]);

  const handleAccountAction = async () => {
    setAccountError('');
    if (!auth.user) {
      router.push('/login');
      return;
    }
    if (!auth.isEmailVerified) {
      router.push('/verify-email');
      return;
    }

    try {
      await auth.signOut();
    } catch (signOutError) {
      setAccountError(
        signOutError instanceof Error
          ? signOutError.message
          : 'Unable to sign out.'
      );
    }
  };

  const fetchRides = async (useFilters = false) => {
    try {
      setLoading(true);
      setError('');
      setSearchMessage('');

      const params = new URLSearchParams();

      if (useFilters) {
        if (startArea.trim()) {
          params.append('start_area', startArea.trim());
        }

        if (destinationArea.trim()) {
          params.append('destination_area', destinationArea.trim());
        }

        if (departureDate.trim()) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(departureDate.trim())) {
            throw new Error('Enter the date in YYYY-MM-DD format.');
          }

          params.append('departure_date', departureDate.trim());
        }

        if (minFare.trim()) {
          const value = Number(minFare);
          if (!Number.isFinite(value) || value < 0) {
            throw new Error('Minimum fare must be a valid non-negative number.');
          }
          params.append('min_fare', minFare.trim());
        }

        if (maxFare.trim()) {
          const value = Number(maxFare);
          if (!Number.isFinite(value) || value < 0) {
            throw new Error('Maximum fare must be a valid non-negative number.');
          }
          params.append('max_fare', maxFare.trim());
        }

        if (minSeats.trim()) {
          const value = Number(minSeats);
          if (!Number.isInteger(value) || value < 1) {
            throw new Error('Minimum seats must be a whole number of at least 1.');
          }
          params.append('min_seats', minSeats.trim());
        }

        if (
          minFare.trim() &&
          maxFare.trim() &&
          Number(minFare) > Number(maxFare)
        ) {
          throw new Error('Minimum fare cannot exceed maximum fare.');
        }
      }

      const query = params.toString();
      const url = `${API_URL}/ride-listings${query ? `?${query}` : ''}`;

      const response = await fetch(url);

      if (!response.ok) {
        const responseData = await response.json().catch(() => null);
        throw new Error(
          responseData?.detail || 'Unable to retrieve available rides.'
        );
      }

      const data: Ride[] = await response.json();
      setRides(data);
      setComparisonIds((current) =>
        current.filter((listingId) =>
          data.some((ride) => ride.id === listingId)
        )
      );
      setSearchMessage(
        data.length === 1
          ? '1 ride found'
          : `${data.length} rides found`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not connect to the RideMatch server.'
      );
      setRides([]);
    } finally {
      setLoading(false);
    }
  };

  const loadFavorites = useCallback(async () => {
    try {
      const authToken = await requireVerifiedStudentToken(auth);
      const favorites: FavoriteRide[] =
        await getPassengerFavorites(authToken);
      setFavoriteIds(favorites.map((favorite) => favorite.id));
      setFavoriteError('');
    } catch (err) {
      setFavoriteIds([]);
      setFavoriteError(
        err instanceof Error
          ? err.message
          : 'Unable to sync saved rides.'
      );
    }
  }, [auth]);

  useEffect(() => {
    void fetchRides();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites();
    }, [loadFavorites])
  );

  const resetFilters = () => {
    setStartArea('');
    setDestinationArea('');
    setDepartureDate('');
    setMinFare('');
    setMaxFare('');
    setMinSeats('');
    void fetchRides();
  };

  const formatDeparture = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString('en-PK', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const requestRide = async (rideId: number) => {
    setRequestingRideId(rideId);
    setRequestFeedback((current) => {
      const next = { ...current };
      delete next[rideId];
      return next;
    });

    try {
      const authToken = await requireVerifiedStudentToken(auth);
      await submitPassengerRideRequest(rideId, authToken);

      setRequestedRideIds((current) =>
        current.includes(rideId) ? current : [...current, rideId]
      );
      setRequestFeedback((current) => ({
        ...current,
        [rideId]: {
          type: 'success',
          message: 'Request submitted. The driver can now review it.',
        },
      }));
    } catch (err) {
      setRequestFeedback((current) => ({
        ...current,
        [rideId]: {
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Could not connect to the RideMatch server.',
        },
      }));
    } finally {
      setRequestingRideId(null);
    }
  };

  const toggleFavorite = async (rideId: number) => {
    const isFavorite = favoriteIds.includes(rideId);
    setFavoriteActionId(rideId);
    setFavoriteFeedback((current) => {
      const next = { ...current };
      delete next[rideId];
      return next;
    });

    try {
      const authToken = await requireVerifiedStudentToken(auth);
      if (isFavorite) {
        await removePassengerFavorite(rideId, authToken);
        setFavoriteIds((current) =>
          current.filter((favoriteId) => favoriteId !== rideId)
        );
      } else {
        await addPassengerFavorite(rideId, authToken);
        setFavoriteIds((current) =>
          current.includes(rideId) ? current : [...current, rideId]
        );
      }

      setFavoriteFeedback((current) => ({
        ...current,
        [rideId]: {
          type: 'success',
          message: isFavorite
            ? 'Removed from your favorites.'
            : 'Saved to your favorites.',
        },
      }));
      setFavoriteError('');
    } catch (err) {
      setFavoriteFeedback((current) => ({
        ...current,
        [rideId]: {
          type: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Unable to update your favorites.',
        },
      }));
    } finally {
      setFavoriteActionId(null);
    }
  };

  const comparisonRides = selectComparisonRides(rides, comparisonIds);
  const comparisonRows = [
    {
      label: 'ROUTE',
      value: (ride: Ride) =>
        `${ride.start_area} → ${ride.destination_area}`,
    },
    {
      label: 'DEPARTURE',
      value: (ride: Ride) => formatDeparture(ride.departure_time),
    },
    {
      label: 'AVAILABLE SEATS',
      value: (ride: Ride) => `${ride.available_seats}`,
    },
    {
      label: 'VEHICLE',
      value: (ride: Ride) => ride.vehicle_details,
    },
    {
      label: 'FARE PER PASSENGER',
      value: (ride: Ride) =>
        `Rs. ${Number(ride.fare).toLocaleString('en-PK')}`,
    },
  ];

  const renderRideCard = (ride: Ride) => (
    <View key={ride.id} style={styles.rideCard}>
      <View style={styles.rideTopRow}>
        <View style={styles.availableBadge}>
          <Text style={styles.availableBadgeText}>AVAILABLE</Text>
        </View>
        <Text style={styles.rideId}>RIDE #{ride.id}</Text>
      </View>

      <View style={styles.routeContainer}>
        <View style={styles.routePoints}>
          <View style={styles.startDot} />
          <View style={styles.routeLine} />
          <View style={styles.destinationDot} />
        </View>

        <View style={styles.routeLabels}>
          <Text style={styles.routeLabel}>FROM</Text>
          <Text style={styles.routePlace}>{ride.start_area}</Text>

          <View style={styles.routeGap} />

          <Text style={styles.routeLabel}>TO</Text>
          <Text style={styles.routePlace}>{ride.destination_area}</Text>
        </View>
      </View>

      <View style={styles.rideDivider} />

      <View style={styles.infoRow}>
        <View style={styles.infoItem}>
          <Text style={styles.infoIcon}>◷</Text>
          <View style={styles.infoTextContainer}>
            <Text style={styles.infoLabel}>DEPARTURE</Text>
            <Text style={styles.infoValue}>
              {formatDeparture(ride.departure_time)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.detailsRow}>
        <View style={styles.detailChip}>
          <Text style={styles.detailEmoji}>👥</Text>
          <Text style={styles.detailText}>
            {ride.available_seats}{' '}
            {ride.available_seats === 1 ? 'seat' : 'seats'}
          </Text>
        </View>

        <View style={styles.detailChip}>
          <Text style={styles.detailEmoji}>🚗</Text>
          <Text style={styles.detailText}>{ride.vehicle_details}</Text>
        </View>
      </View>

      <View style={styles.fareRow}>
        <View>
          <Text style={styles.fareLabel}>FARE PER PASSENGER</Text>
          <Text style={styles.fareValue}>
            Rs. {Number(ride.fare).toLocaleString('en-PK')}
          </Text>
        </View>
        <View style={styles.fareIcon}>
          <Text style={styles.fareIconText}>PKR</Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.favoriteButton,
          favoriteIds.includes(ride.id) && styles.favoriteButtonSelected,
          pressed && styles.pressed,
        ]}
        onPress={() => void toggleFavorite(ride.id)}
        disabled={favoriteActionId !== null}
      >
        {favoriteActionId === ride.id ? (
          <View style={styles.requestLoading}>
            <ActivityIndicator size="small" color="#2B2925" />
            <Text style={styles.favoriteButtonText}>Updating...</Text>
          </View>
        ) : (
          <Text style={styles.favoriteButtonText}>
            {favoriteIds.includes(ride.id)
              ? '♥ Remove from favorites'
              : '♡ Add to favorites'}
          </Text>
        )}
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.compareButton,
          comparisonIds.includes(ride.id) && styles.compareButtonSelected,
          pressed && styles.pressed,
        ]}
        onPress={() =>
          setComparisonIds((current) =>
            toggleComparisonSelection(current, ride.id)
          )
        }
        disabled={
          !comparisonIds.includes(ride.id) &&
          comparisonIds.length >= 2
        }
      >
        <Text style={styles.compareButtonText}>
          {comparisonIds.includes(ride.id)
            ? 'Remove from comparison'
            : 'Compare this ride'}
        </Text>
      </Pressable>

      {favoriteFeedback[ride.id] ? (
        <Text
          style={[
            styles.requestFeedback,
            favoriteFeedback[ride.id].type === 'success'
              ? styles.requestSuccess
              : styles.requestError,
          ]}
        >
          {favoriteFeedback[ride.id].message}
        </Text>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.requestButton,
          requestedRideIds.includes(ride.id) && styles.requestButtonSuccess,
          pressed && styles.pressed,
        ]}
        onPress={() => void requestRide(ride.id)}
        disabled={
          requestingRideId !== null ||
          requestedRideIds.includes(ride.id)
        }
      >
        {requestingRideId === ride.id ? (
          <View style={styles.requestLoading}>
            <ActivityIndicator size="small" color="#2B2925" />
            <Text style={styles.requestButtonText}>Submitting...</Text>
          </View>
        ) : (
          <Text style={styles.requestButtonText}>
            {requestedRideIds.includes(ride.id)
              ? 'Request Submitted'
              : 'Request Ride'}
          </Text>
        )}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.tripSharingButton,
          pressed && styles.pressed,
        ]}
        onPress={() =>
          router.push({
            pathname: '../trip-sharing',
            params: { listingId: String(ride.id) },
          })
        }
      >
        <Text style={styles.tripSharingButtonText}>
          Share trip details
        </Text>
      </Pressable>

      {requestFeedback[ride.id] ? (
        <Text
          style={[
            styles.requestFeedback,
            requestFeedback[ride.id].type === 'success'
              ? styles.requestSuccess
              : styles.requestError,
          ]}
        >
          {requestFeedback[ride.id].message}
        </Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>FAST RIDEMATCH</Text>
            <Text style={styles.greeting}>Find your next ride.</Text>
            <Text style={styles.subtitle}>
              Your journey, shared with others.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              disabled={auth.isLoading}
              onPress={() => void handleAccountAction()}
              style={({ pressed }) => [
                styles.accountButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.accountButtonText}>
                {auth.isLoading
                  ? 'Loading'
                  : !auth.user
                    ? 'Sign in'
                    : auth.isEmailVerified
                      ? 'Sign out'
                      : 'Verify email'}
              </Text>
            </Pressable>
            <View style={styles.headerIcon}>
              <Text style={styles.headerEmoji}>⌕</Text>
            </View>
          </View>
        </View>

        {accountError ? (
          <View style={styles.favoriteNotice}>
            <Text style={styles.favoriteNoticeText}>{accountError}</Text>
          </View>
        ) : null}

        {/* Passenger payment history shortcut */}
        <Pressable
          style={({ pressed }) => [
            styles.paymentsLink,
            pressed && styles.pressed,
          ]}
          onPress={() => router.push('/passenger-payments')}
        >
          <View>
            <Text style={styles.paymentsLinkTitle}>My Payments</Text>
            <Text style={styles.paymentsLinkSubtitle}>
              View your fare records and payment status
            </Text>
          </View>
          <Text style={styles.paymentsLinkArrow}>→</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.tripSharingLink,
            pressed && styles.pressed,
          ]}
          onPress={() => router.push('../trip-sharing')}
        >
          <View>
            <Text style={styles.paymentsLinkTitle}>Share a trip</Text>
            <Text style={styles.paymentsLinkSubtitle}>
              View and share details for an accepted ride
            </Text>
          </View>
          <Text style={styles.paymentsLinkArrow}>→</Text>
        </Pressable>

        <View style={styles.hero}>
          <View style={styles.heroContent}>
            <Text style={styles.heroTag}>LET'S GET MOVING</Text>
            <Text style={styles.heroTitle}>
              A seat for you,{'\n'}a lighter journey.
            </Text>
            <Text style={styles.heroDescription}>
              Discover rides shared by fellow FAST students.
            </Text>
          </View>
          <Text style={styles.heroEmoji}>🚙</Text>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Find a ride</Text>
          <Text style={styles.sectionSubtitle}>
            Tell us where you're headed.
          </Text>
        </View>

        <View style={styles.filterCard}>
          <Text style={styles.inputLabel}>PICKUP AREA</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. F-10, G-11, FAST Islamabad"
            placeholderTextColor="#9A9185"
            value={startArea}
            onChangeText={setStartArea}
            autoCapitalize="words"
          />

          <Text style={styles.inputLabel}>DESTINATION</Text>
          <TextInput
            style={styles.input}
            placeholder="Where do you want to go?"
            placeholderTextColor="#9A9185"
            value={destinationArea}
            onChangeText={setDestinationArea}
            autoCapitalize="words"
          />

          <Text style={styles.inputLabel}>DEPARTURE DATE</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD (optional)"
            placeholderTextColor="#9A9185"
            value={departureDate}
            onChangeText={setDepartureDate}
            autoCapitalize="none"
          />

          <View style={styles.twoColumnRow}>
            <View style={styles.halfInput}>
              <Text style={styles.inputLabel}>MIN FARE (PKR)</Text>
              <TextInput
                style={styles.input}
                placeholder="No minimum"
                placeholderTextColor="#9A9185"
                value={minFare}
                onChangeText={setMinFare}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.halfInput}>
              <Text style={styles.inputLabel}>MAX FARE (PKR)</Text>
              <TextInput
                style={styles.input}
                placeholder="No maximum"
                placeholderTextColor="#9A9185"
                value={maxFare}
                onChangeText={setMaxFare}
                keyboardType="numeric"
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>MINIMUM AVAILABLE SEATS</Text>
          <TextInput
            style={styles.input}
            placeholder="Any number of seats"
            placeholderTextColor="#9A9185"
            value={minSeats}
            onChangeText={setMinSeats}
            keyboardType="numeric"
          />

          <Pressable
            style={({ pressed }) => [
              styles.searchButton,
              pressed && styles.pressed,
            ]}
            onPress={() => void fetchRides(true)}
            disabled={loading}
          >
            <Text style={styles.searchButtonText}>
              {loading ? 'Searching...' : 'Search available rides  →'}
            </Text>
          </Pressable>

          <Pressable onPress={resetFilters} style={styles.resetButton}>
            <Text style={styles.resetButtonText}>Reset filters</Text>
          </Pressable>
        </View>

        <View style={styles.resultsHeading}>
          <View>
            <Text style={styles.sectionTitle}>Available rides</Text>
            <Text style={styles.sectionSubtitle}>
              {searchMessage || 'Upcoming rides with available seats'}
            </Text>
          </View>

          <View style={styles.resultsIcon}>
            <Text style={styles.resultsIconText}>↗</Text>
          </View>
        </View>

        {favoriteError ? (
          <View style={styles.favoriteNotice}>
            <Text style={styles.favoriteNoticeText}>
              Favorites could not be synced: {favoriteError}
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color="#BA3801" />
            <Text style={styles.stateTitle}>Finding rides...</Text>
            <Text style={styles.stateDescription}>
              Looking for available journeys.
            </Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.stateEmoji}>⚠️</Text>
            <Text style={styles.stateTitle}>Couldn't load rides</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => void fetchRides()}
            >
              <Text style={styles.retryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : rides.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateEmoji}>🚘</Text>
            <Text style={styles.stateTitle}>No rides found</Text>
            <Text style={styles.stateDescription}>
              Try changing your search filters or check again later.
            </Text>
            <Pressable onPress={resetFilters} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Clear filters</Text>
            </Pressable>
          </View>
        ) : (
          rides.map(renderRideCard)
        )}

        {comparisonRides.length > 0 ? (
          <View style={styles.comparisonSection}>
            <View style={styles.comparisonHeading}>
              <View>
                <Text style={styles.sectionTitle}>Compare rides</Text>
                <Text style={styles.sectionSubtitle}>
                  Side-by-side details for selected available rides.
                </Text>
              </View>
              <Pressable
                onPress={() => setComparisonIds([])}
                style={styles.clearComparisonButton}
              >
                <Text style={styles.clearComparisonText}>Clear</Text>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.comparisonColumns}
            >
              {comparisonRides.map((ride) => (
                <View key={ride.id} style={styles.comparisonColumn}>
                  <Text style={styles.comparisonRideTitle}>
                    Ride #{ride.id}
                  </Text>
                  {comparisonRows.map((row) => (
                    <View key={row.label} style={styles.comparisonRow}>
                      <Text style={styles.comparisonLabel}>{row.label}</Text>
                      <Text style={styles.comparisonValue}>
                        {row.value(ride)}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <Text style={styles.footer}>
          Share the road. Make the journey better. 💚
        </Text>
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
    marginBottom: 15,
  },
  headerActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  accountButton: {
    backgroundColor: '#F1E7C9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  accountButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    color: COLORS.muted,
  },
  greeting: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 7,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#F1E7C9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerEmoji: {
    fontSize: 30,
    color: COLORS.text,
  },
  paymentsLink: {
    backgroundColor: '#FBE7E0',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1E7C9',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentsLinkTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  paymentsLinkSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  paymentsLinkArrow: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 10,
  },
  tripSharingLink: {
    backgroundColor: '#E4E9F6',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D8DEEF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hero: {
    backgroundColor: COLORS.blue,
    borderRadius: 25,
    padding: 22,
    minHeight: 180,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  heroContent: {
    flex: 1,
  },
  heroTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    color: '#4A69B3',
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    color: COLORS.text,
  },
  heroDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: '#4A69B3',
    marginTop: 9,
    maxWidth: 230,
  },
  heroEmoji: {
    fontSize: 45,
    marginLeft: 5,
  },
  sectionHeading: {
    marginTop: 28,
    marginBottom: 14,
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
  filterCard: {
    backgroundColor: COLORS.white,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.muted,
    marginTop: 12,
    marginBottom: 7,
  },
  input: {
    minHeight: 47,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    color: COLORS.text,
    backgroundColor: '#FFFDF3',
    fontSize: 13,
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  halfInput: {
    flex: 1,
  },
  searchButton: {
    backgroundColor: COLORS.sage,
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  searchButtonText: {
    color: '#2B2925',
    fontSize: 14,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
  resetButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  resetButtonText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  resultsHeading: {
    marginTop: 30,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultsIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: '#F1E7C9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsIconText: {
    fontSize: 21,
    color: COLORS.text,
  },
  rideCard: {
    backgroundColor: COLORS.white,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 14,
  },
  rideTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  availableBadge: {
    backgroundColor: '#E4E9F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  availableBadgeText: {
    color: '#BA3801',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  rideId: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  routeContainer: {
    flexDirection: 'row',
    marginTop: 19,
  },
  routePoints: {
    alignItems: 'center',
    width: 18,
    paddingTop: 4,
  },
  startDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.sage,
  },
  routeLine: {
    width: 2,
    height: 34,
    backgroundColor: '#E8DDBE',
  },
  destinationDot: {
    width: 11,
    height: 11,
    borderRadius: 3,
    backgroundColor: COLORS.pink,
  },
  routeLabels: {
    flex: 1,
    marginLeft: 11,
  },
  routeLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.muted,
  },
  routePlace: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 3,
  },
  routeGap: {
    height: 17,
  },
  rideDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  infoRow: {
    flexDirection: 'row',
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 22,
    color: COLORS.muted,
    marginRight: 10,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: COLORS.muted,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  detailChip: {
    backgroundColor: '#FFFAE2',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailEmoji: {
    fontSize: 13,
  },
  detailText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },
  fareRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 16,
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fareLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: COLORS.muted,
  },
  fareValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 4,
  },
  fareIcon: {
    backgroundColor: '#FBE7E0',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  fareIconText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#74400F',
  },
  favoriteButton: {
    backgroundColor: '#F8E4E0',
    borderRadius: 12,
    minHeight: 43,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 13,
  },
  favoriteButtonSelected: {
    backgroundColor: '#F8E4E0',
  },
  favoriteButtonText: {
    color: '#A12E2E',
    fontSize: 12,
    fontWeight: '800',
  },
  compareButton: {
    backgroundColor: '#FFFAE2',
    borderRadius: 12,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 9,
  },
  compareButtonSelected: {
    backgroundColor: '#E4E9F6',
  },
  compareButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  requestButton: {
    backgroundColor: COLORS.sage,
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  requestButtonSuccess: {
    backgroundColor: '#E4E9F6',
  },
  requestButtonText: {
    color: '#2B2925',
    fontSize: 14,
    fontWeight: '800',
  },
  tripSharingButton: {
    backgroundColor: '#F1E7C9',
    borderRadius: 12,
    minHeight: 43,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 9,
  },
  tripSharingButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  requestLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  requestFeedback: {
    fontSize: 12,
    lineHeight: 18,
    marginTop: 9,
  },
  requestSuccess: {
    color: '#BA3801',
  },
  requestError: {
    color: COLORS.red,
  },
  favoriteNotice: {
    backgroundColor: '#FBE7E0',
    borderRadius: 13,
    padding: 13,
    marginBottom: 13,
  },
  favoriteNoticeText: {
    color: '#74400F',
    fontSize: 12,
    lineHeight: 18,
  },
  comparisonSection: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 10,
  },
  comparisonHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  clearComparisonButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  clearComparisonText: {
    color: '#BA3801',
    fontSize: 12,
    fontWeight: '800',
  },
  comparisonColumns: {
    gap: 10,
  },
  comparisonColumn: {
    width: 205,
    backgroundColor: '#FFFDF3',
    borderRadius: 14,
    padding: 12,
  },
  comparisonRideTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },
  comparisonRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 9,
  },
  comparisonLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  comparisonValue: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    marginTop: 4,
  },
  stateCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stateEmoji: {
    fontSize: 34,
    marginBottom: 10,
  },
  stateTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 12,
    textAlign: 'center',
  },
  stateDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 7,
  },
  errorCard: {
    backgroundColor: '#F8E4E0',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  errorText: {
    color: COLORS.red,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: COLORS.sage,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 15,
  },
  retryButtonText: {
    color: '#2B2925',
    fontSize: 12,
    fontWeight: '800',
  },
  footer: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 25,
  },
});

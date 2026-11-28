import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from 'expo-router';

import { RequireVerifiedStudent } from '@/features/auth/RequireVerifiedStudent';
import { useAuth } from '@/contexts/AuthContext';
import {
  getPassengerFavorites,
  removePassengerFavorite,
} from '@/features/favorites/favoritesApi';
import type { FavoriteRide } from '@/features/favorites/favoritesApi';
import { requireVerifiedStudentToken } from '@/services/authToken';

const COLORS = {
  background: '#FAFAF7',
  white: '#FFFFFF',
  sage: '#A9BDA4',
  text: '#28332D',
  muted: '#778078',
  border: '#ECEEE8',
  red: '#873F3F',
};

export default function FavoritesScreen() {
  const auth = useAuth();
  const [favorites, setFavorites] = useState<FavoriteRide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState<number | null>(null);

  const loadFavorites = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const authToken = await requireVerifiedStudentToken(auth);
      setFavorites(await getPassengerFavorites(authToken));
    } catch (loadError) {
      setFavorites([]);
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Unable to load your saved rides.'
      );
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites();
    }, [loadFavorites])
  );

  const removeFavorite = async (listingId: number) => {
    try {
      setRemovingId(listingId);
      setError('');
      const authToken = await requireVerifiedStudentToken(auth);
      await removePassengerFavorite(listingId, authToken);
      setFavorites((current) =>
        current.filter((ride) => ride.id !== listingId)
      );
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : 'Unable to remove this saved ride.'
      );
    } finally {
      setRemovingId(null);
    }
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
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <RequireVerifiedStudent>
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.brand}>FAST RIDEMATCH</Text>
        <Text style={styles.title}>Saved rides</Text>
        <Text style={styles.subtitle}>
          Your favorite rides, all in one place.
        </Text>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color="#647D69" />
            <Text style={styles.stateText}>Loading saved rides...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.actionButton}
              onPress={() => void loadFavorites()}
            >
              <Text style={styles.actionButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : favorites.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.emptyIcon}>♡</Text>
            <Text style={styles.stateText}>No saved rides yet</Text>
            <Text style={styles.emptyDescription}>
              Save a ride from Explore to see it here.
            </Text>
          </View>
        ) : (
          favorites.map((ride) => (
            <View key={ride.id} style={styles.rideCard}>
              <View style={styles.routeRow}>
                <View style={styles.routeContent}>
                  <Text style={styles.routeLabel}>ROUTE</Text>
                  <Text style={styles.routeText}>
                    {ride.start_area} → {ride.destination_area}
                  </Text>
                </View>
                <Text style={styles.rideId}>#{ride.id}</Text>
              </View>

              <View style={styles.details}>
                <Text style={styles.detailText}>
                  {formatDeparture(ride.departure_time)}
                </Text>
                <Text style={styles.detailText}>
                  {ride.available_seats}{' '}
                  {ride.available_seats === 1 ? 'seat' : 'seats'} · Rs.{' '}
                  {Number(ride.fare).toLocaleString('en-PK')}
                </Text>
                <Text style={styles.detailText}>
                  {ride.vehicle_details} · {ride.status}
                </Text>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  pressed && styles.pressed,
                ]}
                disabled={removingId !== null}
                onPress={() => void removeFavorite(ride.id)}
              >
                <Text style={styles.actionButtonText}>
                  {removingId === ride.id
                    ? 'Removing...'
                    : 'Remove from favorites'}
                </Text>
              </Pressable>
            </View>
          ))
        )}

        <Text style={styles.footer}>
          Compare available rides from the Explore screen.
        </Text>
      </ScrollView>
    </SafeAreaView>
    </RequireVerifiedStudent>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 35,
    maxWidth: 650,
    width: '100%',
    alignSelf: 'center',
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    color: COLORS.muted,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 8,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
    marginBottom: 22,
  },
  stateCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    alignItems: 'center',
  },
  stateText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },
  emptyIcon: {
    color: '#647D69',
    fontSize: 36,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: '#FCE7E7',
    borderRadius: 18,
    padding: 18,
  },
  errorText: {
    color: COLORS.red,
    fontSize: 13,
    lineHeight: 19,
  },
  rideCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 13,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  routeContent: {
    flex: 1,
  },
  routeLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  routeText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 5,
  },
  rideId: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 8,
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 13,
    paddingTop: 12,
    gap: 6,
  },
  detailText: {
    color: COLORS.muted,
    fontSize: 12,
  },
  actionButton: {
    backgroundColor: COLORS.sage,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  actionButtonText: {
    color: '#263B2B',
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
  footer: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 14,
  },
});

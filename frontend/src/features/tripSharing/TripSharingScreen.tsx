import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAuth } from '@/contexts/AuthContext';
import { requireVerifiedStudentToken } from '@/services/authToken';
import {
  getTripSharingDetails,
  type TripSharingDetails,
} from './tripSharingApi';
import { shareTripDetails } from './tripSharing';

export default function TripSharingScreen({
  initialListingId,
}: {
  initialListingId?: string;
}) {
  const auth = useAuth();
  const [listingId, setListingId] = useState(initialListingId ?? '');
  const [trip, setTrip] = useState<TripSharingDetails | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [sharingMessage, setSharingMessage] = useState('');

  useEffect(() => {
    setListingId(initialListingId ?? '');
    setTrip(null);
    setErrorMessage('');
    setSharingMessage('');
  }, [initialListingId]);

  const loadTrip = async () => {
    const normalizedId = listingId.trim();
    const id = Number(normalizedId);
    if (
      !/^\d+$/.test(normalizedId) ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      setErrorMessage('Enter a valid ride listing ID.');
      setTrip(null);
      setSharingMessage('');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setSharingMessage('');
    setTrip(null);

    try {
      const authToken = await requireVerifiedStudentToken(auth);
      const details = await getTripSharingDetails(id, authToken);
      setTrip(details);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load trip details.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const shareTrip = async () => {
    if (!trip || isSharing) {
      return;
    }

    setIsSharing(true);
    setErrorMessage('');
    setSharingMessage('');
    try {
      await shareTripDetails(trip);
    } catch {
      setSharingMessage(
        'Sharing is unavailable on this device. The trip details above can be copied manually.'
      );
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Share a trip</Text>
      <Text style={styles.subtitle}>
        Share details for a ride you have an accepted passenger request on.
        Only the route, departure time, and current ride status are included.
      </Text>

      {(!auth.isConfigured ||
        !auth.user ||
        !auth.isEmailVerified) && (
        <Text style={styles.notice}>
          {!auth.isConfigured
            ? 'Sign-in is unavailable on this app right now.'
            : !auth.user
              ? 'Sign in with your student account to view trip details.'
              : 'Verify your student email to view trip details.'}
        </Text>
      )}

      <Text style={styles.label}>Ride Listing ID</Text>
      <TextInput
        style={styles.input}
        accessibilityLabel="Ride listing ID"
        placeholder="Enter a ride ID from Explore"
        keyboardType="numeric"
        value={listingId}
        editable={!isLoading && !isSharing}
        onChangeText={(value) => {
          setListingId(value);
          setTrip(null);
          setErrorMessage('');
          setSharingMessage('');
        }}
        onSubmitEditing={() => void loadTrip()}
      />

      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.button,
          (isLoading || isSharing) && styles.disabled,
          pressed && styles.pressed,
        ]}
        disabled={isLoading || isSharing}
        onPress={() => void loadTrip()}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Loading trip...' : 'View trip details'}
        </Text>
      </Pressable>

      {errorMessage ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errorMessage}
        </Text>
      ) : null}

      {isLoading ? (
        <ActivityIndicator
          size="large"
          color="#303B32"
          style={styles.loader}
        />
      ) : null}

      {trip ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Trip details</Text>
          <Text style={styles.detail}>From: {trip.start_area}</Text>
          <Text style={styles.detail}>To: {trip.destination_area}</Text>
          <Text style={styles.detail}>
            Departure: {new Date(trip.departure_time).toLocaleString()}
          </Text>
          <Text style={styles.detail}>
            Ride status: {trip.ride_status}
          </Text>
          <Text style={styles.detail}>
            Your request: {trip.booking_status}
          </Text>

          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.shareButton,
              (isLoading || isSharing) && styles.disabled,
              pressed && styles.pressed,
            ]}
            disabled={isLoading || isSharing}
            onPress={() => void shareTrip()}
          >
            <Text style={styles.buttonText}>
              {isSharing
                ? 'Opening sharing options...'
                : 'Share trip details'}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {sharingMessage ? (
        <Text style={styles.notice}>{sharingMessage}</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAF6',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    width: '100%',
    maxWidth: 780,
    alignSelf: 'center',
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#303B32',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#666666',
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#303B32',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
    marginBottom: 12,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#A7B9A2',
  },
  shareButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: '#F6DA72',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#303B32',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 12,
    padding: 18,
    marginTop: 12,
    marginBottom: 15,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#303B32',
    marginBottom: 10,
  },
  detail: {
    fontSize: 14,
    color: '#444444',
    marginBottom: 8,
  },
  error: {
    backgroundColor: '#FCE8E8',
    color: '#923C3C',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  notice: {
    backgroundColor: '#FFF4CE',
    color: '#66551F',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  loader: {
    marginVertical: 15,
  },
});

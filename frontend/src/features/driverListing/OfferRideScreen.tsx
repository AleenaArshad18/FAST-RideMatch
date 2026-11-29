
import React, { useEffect, useState } from 'react';

import {
  Platform,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import DateTimePicker from '@react-native-community/datetimepicker';

import {
  BrandColors,
  Colors,
  Spacing,
  MaxContentWidth,
} from '@/constants/theme';

import { useAuth } from '@/contexts/AuthContext';
import { requireVerifiedStudentToken } from '@/services/authToken';
import { ApiError } from '../../services/api';

import {
  getRideListing,
  createRideListing,
  updateRideListing,
} from './driverListingApi';

type OfferRideScreenProps = {
  driverId?: number;
  listingId?: number;
};

const theme = Colors.light;

export default function OfferRideScreen({
  listingId,
}: OfferRideScreenProps) {
  const auth = useAuth();

  const canManageRides =
    auth.isConfigured &&
    !auth.isLoading &&
    !!auth.user &&
    auth.isEmailVerified;

  const isEditMode =
    listingId !== undefined &&
    Number.isSafeInteger(listingId) &&
    listingId > 0;

  const [startArea, setStartArea] = useState('');
  const [destination, setDestination] = useState('');

  const [departureDate, setDepartureDate] =
    useState<Date | null>(null);

  const [departureTime, setDepartureTime] =
    useState<Date | null>(null);

  const [availableSeats, setAvailableSeats] = useState('');
  const [vehicleDetails, setVehicleDetails] = useState('');
  const [fare, setFare] = useState('');

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingListing, setIsLoadingListing] = useState(false);
  const [listingLoaded, setListingLoaded] = useState(false);

  const isSubmitDisabled =
    isSubmitting ||
    isLoadingListing ||
    !canManageRides;

  const clearFeedback = () => {
    setErrorMessage('');
    setSuccessMessage('');
  };

  const updateField = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    value: string
  ) => {
    setter(value);
    clearFeedback();
  };

  const clearForm = () => {
    setStartArea('');
    setDestination('');
    setDepartureDate(null);
    setDepartureTime(null);
    setAvailableSeats('');
    setVehicleDetails('');
    setFare('');
    setListingLoaded(false);
    clearFeedback();
  };

  // Load existing ride information when editing.
  useEffect(() => {
    if (!isEditMode || listingId === undefined) {
      clearForm();
      setIsLoadingListing(false);
      return;
    }

    let cancelled = false;

    const loadListing = async () => {
      setIsLoadingListing(true);
      setListingLoaded(false);
      setErrorMessage('');
      setSuccessMessage('');

      try {
        const listing = await getRideListing(listingId);

        if (cancelled) {
          return;
        }

        if (listing.status !== 'active') {
          setErrorMessage(
            `This ride is ${listing.status} and cannot be edited.`
          );
          return;
        }

        const departure = new Date(listing.departure_time);

        if (Number.isNaN(departure.getTime())) {
          setErrorMessage(
            'The saved departure date and time are invalid.'
          );
          return;
        }

        setStartArea(listing.start_area);
        setDestination(listing.destination_area);

        setDepartureDate(new Date(departure));
        setDepartureTime(new Date(departure));

        setAvailableSeats(String(listing.available_seats));
        setVehicleDetails(listing.vehicle_details);
        setFare(String(listing.fare));

        setListingLoaded(true);
      } catch (error) {
        console.error('Ride loading error:', error);

        if (!cancelled) {
          setErrorMessage(
            error instanceof ApiError
              ? error.message
              : 'Could not load the ride listing.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingListing(false);
        }
      }
    };

    loadListing();

    return () => {
      cancelled = true;
    };
  }, [isEditMode, listingId]);

  // Combine the selected date and time.
  const getDepartureDateTime = (): Date | null => {
    if (!departureDate || !departureTime) {
      return null;
    }

    const combined = new Date(
      departureDate.getFullYear(),
      departureDate.getMonth(),
      departureDate.getDate(),
      departureTime.getHours(),
      departureTime.getMinutes(),
      0,
      0
    );

    return Number.isNaN(combined.getTime())
      ? null
      : combined;
  };

  // Format for FastAPI with the device's timezone offset.
  const formatForBackend = (date: Date): string => {
    const pad = (value: number) =>
      String(value).padStart(2, '0');

    const offsetMinutes = -date.getTimezoneOffset();
    const sign = offsetMinutes >= 0 ? '+' : '-';

    const offsetHours = Math.floor(
      Math.abs(offsetMinutes) / 60
    );

    const offsetMins = Math.abs(offsetMinutes) % 60;

    return (
      `${date.getFullYear()}-` +
      `${pad(date.getMonth() + 1)}-` +
      `${pad(date.getDate())}` +
      `T${pad(date.getHours())}:` +
      `${pad(date.getMinutes())}:00` +
      `${sign}${pad(offsetHours)}:${pad(offsetMins)}`
    );
  };

  // Validate ride details before submitting.
  const validateRide = (): string | null => {
    const start = startArea.trim();
    const end = destination.trim();

    if (!start) {
      return 'Please enter your starting location.';
    }

    if (!end) {
      return 'Please enter your destination.';
    }

    if (start.toLowerCase() === end.toLowerCase()) {
      return (
        'Starting location and destination ' +
        'must be different.'
      );
    }

    if (!departureDate) {
      return 'Please select a departure date.';
    }

    if (!departureTime) {
      return 'Please select a departure time.';
    }

    const departure = getDepartureDateTime();

    if (!departure || departure.getTime() <= Date.now()) {
      return 'Departure date and time must be in the future.';
    }

    const seatsInput = availableSeats.trim();
    const seatsNumber = Number(seatsInput);

    if (
      !/^\d+$/.test(seatsInput) ||
      !Number.isSafeInteger(seatsNumber) ||
      seatsNumber <= 0
    ) {
      return 'Available seats must be a positive whole number.';
    }

    if (!vehicleDetails.trim()) {
      return 'Please enter your vehicle details.';
    }

    const fareInput = fare.trim();
    const fareNumber = Number(fareInput);

    if (
      !/^\d+(\.\d+)?$/.test(fareInput) ||
      !Number.isFinite(fareNumber)
    ) {
      return 'Fare must be a valid nonnegative number.';
    }

    return null;
  };

  // Publish a new ride or update an existing one.
  const handleSubmit = async () => {
    if (isSubmitDisabled) {
      return;
    }

    clearFeedback();

    if (isEditMode && !listingLoaded) {
      setErrorMessage(
        'The existing ride must be loaded before editing.'
      );
      return;
    }

    const validationError = validateRide();

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const departure = getDepartureDateTime();

    if (!departure) {
      setErrorMessage(
        'Please select your departure date and time.'
      );
      return;
    }

    const rideDetails = {
      start_area: startArea.trim(),
      destination_area: destination.trim(),
      departure_time: formatForBackend(departure),
      available_seats: Number(availableSeats),
      vehicle_details: vehicleDetails.trim(),
      fare: Number(fare),
    };

    setIsSubmitting(true);

    try {
      const authToken =
        await requireVerifiedStudentToken(auth);

      if (isEditMode && listingId !== undefined) {
        await updateRideListing(
          listingId,
          rideDetails,
          authToken
        );

        setSuccessMessage('Ride updated successfully!');
      } else {
        // The backend resolves the authenticated driver ID.
        const result = await createRideListing(
          rideDetails,
          authToken
        );

        setSuccessMessage(
          `Ride published successfully! Listing ID: ${result.id}`
        );
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date: Date): string =>
    date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const formatTime = (date: Date): string =>
    date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

  // Date and time inputs for the web browser.
  const renderWebDateTimeInputs = () => {
    if (Platform.OS !== 'web') {
      return null;
    }

    const dateValue = departureDate
      ? `${departureDate.getFullYear()}-${String(
          departureDate.getMonth() + 1
        ).padStart(2, '0')}-${String(
          departureDate.getDate()
        ).padStart(2, '0')}`
      : '';

    const timeValue = departureTime
      ? `${String(
          departureTime.getHours()
        ).padStart(2, '0')}:${String(
          departureTime.getMinutes()
        ).padStart(2, '0')}`
      : '';

    return (
      <View>
        <Text style={styles.label}>Departure Date</Text>

        <View style={styles.webInputWrapper}>
          {React.createElement('input', {
            type: 'date',
            value: dateValue,
            disabled: isSubmitting,
            'aria-label': 'Departure date',

            onChange: (
              event: React.ChangeEvent<HTMLInputElement>
            ) => {
              const value = event.target.value;

              if (!value) {
                setDepartureDate(null);
              } else {
                const [year, month, day] = value
                  .split('-')
                  .map(Number);

                setDepartureDate(
                  new Date(year, month - 1, day)
                );
              }

              clearFeedback();
            },

            style: {
              width: '100%',
              border: 'none',
              background: 'transparent',
              fontSize: 16,
              color: theme.text,
              fontFamily: 'inherit',
              colorScheme: 'light',
            },
          })}
        </View>

        <Text style={styles.label}>Departure Time</Text>

        <View style={styles.webInputWrapper}>
          {React.createElement('input', {
            type: 'time',
            value: timeValue,
            disabled: isSubmitting,
            'aria-label': 'Departure time',

            onChange: (
              event: React.ChangeEvent<HTMLInputElement>
            ) => {
              const value = event.target.value;

              if (!value) {
                setDepartureTime(null);
              } else {
                const [hours, minutes] = value
                  .split(':')
                  .map(Number);

                const selectedTime = new Date();

                selectedTime.setHours(
                  hours,
                  minutes,
                  0,
                  0
                );

                setDepartureTime(selectedTime);
              }

              clearFeedback();
            },

            style: {
              width: '100%',
              border: 'none',
              background: 'transparent',
              fontSize: 16,
              color: theme.text,
              fontFamily: 'inherit',
              colorScheme: 'light',
            },
          })}
        </View>
      </View>
    );
  };

  // Native pickers for Android and iOS.
  const renderNativeDateTimeInputs = () => {
    if (Platform.OS === 'web') {
      return null;
    }

    return (
      <View>
        <Text style={styles.label}>Departure Date</Text>

        <TouchableOpacity
          style={styles.input}
          disabled={isSubmitting}
          onPress={() => setShowDatePicker(true)}
        >
          <Text
            style={
              departureDate
                ? styles.valueText
                : styles.placeholderText
            }
          >
            {departureDate
              ? formatDate(departureDate)
              : 'Select a date'}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>Departure Time</Text>

        <TouchableOpacity
          style={styles.input}
          disabled={isSubmitting}
          onPress={() => setShowTimePicker(true)}
        >
          <Text
            style={
              departureTime
                ? styles.valueText
                : styles.placeholderText
            }
          >
            {departureTime
              ? formatTime(departureTime)
              : 'Select a time'}
          </Text>
        </TouchableOpacity>

        {showDatePicker && (
          <DateTimePicker
            value={departureDate ?? new Date()}
            mode="date"
            minimumDate={new Date()}
            onChange={(event, selectedDate) => {
              setShowDatePicker(false);

              if (
                event.type === 'set' &&
                selectedDate
              ) {
                setDepartureDate(selectedDate);
                clearFeedback();
              }
            }}
          />
        )}

        {showTimePicker && (
          <DateTimePicker
            value={departureTime ?? new Date()}
            mode="time"
            is24Hour={false}
            onChange={(event, selectedTime) => {
              setShowTimePicker(false);

              if (
                event.type === 'set' &&
                selectedTime
              ) {
                setDepartureTime(selectedTime);
                clearFeedback();
              }
            }}
          />
        )}
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          TRAVEL TOGETHER. RIDE SMART.
        </Text>

        <Text style={styles.heading}>
          {isEditMode
            ? 'Edit Your Ride'
            : 'Offer a Ride'}
        </Text>

        <Text style={styles.subtitle}>
          {isEditMode
            ? 'Update the details of your existing ride.'
            : 'Share your journey with fellow students.'}
        </Text>
      </View>

      {/* Authentication notice */}
      {!canManageRides && (
        <View style={styles.authNotice}>
          <Text style={styles.authNoticeText}>
            {auth.isLoading
              ? 'Checking your student account...'
              : !auth.isConfigured
                ? 'Sign-in is unavailable on this app right now.'
                : !auth.user
                  ? 'Sign in with your student account before managing rides.'
                  : 'Verify your student email before managing rides.'}
          </Text>
        </View>
      )}

      {/* Loading existing ride */}
      {isLoadingListing && (
        <View style={styles.loadingCard}>
          <ActivityIndicator
            size="small"
            color={BrandColors.copper}
          />

          <Text style={styles.loadingText}>
            Loading ride details...
          </Text>
        </View>
      )}

      {/* Route information */}
      {(!isEditMode || listingLoaded) && (
        <>
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.blueIcon}>
                <Text style={styles.iconText}>01</Text>
              </View>

              <View style={styles.sectionHeadingGroup}>
                <Text style={styles.sectionEyebrow}>
                  STEP 01
                </Text>

                <Text style={styles.sectionTitle}>
                  Your Route
                </Text>
              </View>
            </View>

            <Text style={styles.label}>
              Starting Location
            </Text>

            <TextInput
              style={styles.input}
              placeholder="e.g. FAST University"
              placeholderTextColor={BrandColors.muted}
              value={startArea}
              editable={!isSubmitting}
              onChangeText={(value) =>
                updateField(setStartArea, value)
              }
            />

            <Text style={styles.label}>
              Destination
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Where are you heading?"
              placeholderTextColor={BrandColors.muted}
              value={destination}
              editable={!isSubmitting}
              onChangeText={(value) =>
                updateField(setDestination, value)
              }
            />
          </View>

          {/* Ride information */}
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <View style={styles.copperIcon}>
                <Text style={styles.iconText}>02</Text>
              </View>

              <View style={styles.sectionHeadingGroup}>
                <Text style={styles.sectionEyebrow}>
                  STEP 02
                </Text>

                <Text style={styles.sectionTitle}>
                  Ride Details
                </Text>
              </View>
            </View>

            {renderWebDateTimeInputs()}
            {renderNativeDateTimeInputs()}

            <Text style={styles.label}>
              Available Seats
            </Text>

            <TextInput
              style={styles.input}
              placeholder="e.g. 3"
              placeholderTextColor={BrandColors.muted}
              keyboardType="number-pad"
              value={availableSeats}
              editable={!isSubmitting}
              onChangeText={(value) =>
                updateField(setAvailableSeats, value)
              }
            />

            <Text style={styles.label}>
              Vehicle Details
            </Text>

            <TextInput
              style={styles.input}
              placeholder="e.g. Honda Civic - White"
              placeholderTextColor={BrandColors.muted}
              value={vehicleDetails}
              editable={!isSubmitting}
              onChangeText={(value) =>
                updateField(setVehicleDetails, value)
              }
            />

            <Text style={styles.label}>
              Fare Per Seat (PKR)
            </Text>

            <TextInput
              style={styles.input}
              placeholder="e.g. 250"
              placeholderTextColor={BrandColors.muted}
              keyboardType="decimal-pad"
              value={fare}
              editable={!isSubmitting}
              onChangeText={(value) =>
                updateField(setFare, value)
              }
            />
          </View>
        </>
      )}

      {/* Error message */}
      {errorMessage !== '' && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {errorMessage}
          </Text>
        </View>
      )}

      {/* Success message */}
      {successMessage !== '' && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            {successMessage}
          </Text>
        </View>
      )}

      {/* Submit button */}
      {(!isEditMode || listingLoaded) && (
        <TouchableOpacity
          style={[
            styles.publishButton,
            isSubmitDisabled && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          onPress={handleSubmit}
          disabled={isSubmitDisabled}
          accessibilityRole="button"
        >
          {isSubmitting ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator
                color={BrandColors.card}
                size="small"
              />

              <Text style={styles.publishButtonText}>
                {isEditMode
                  ? 'Updating...'
                  : 'Publishing...'}
              </Text>
            </View>
          ) : (
            <Text style={styles.publishButtonText}>
              {isEditMode
                ? 'Update Ride'
                : 'Publish Ride'}
            </Text>
          )}
        </TouchableOpacity>
      )}

      <Text style={styles.footerText}>
        {isEditMode
          ? 'Review your changes before updating your ride.'
          : 'Make sure your ride details are correct before publishing.'}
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

  authNotice: {
    backgroundColor: theme.backgroundSelected,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },

  authNoticeText: {
    color: theme.text,
    fontSize: 14,
    lineHeight: 20,
  },

  card: {
    backgroundColor: BrandColors.card,
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.three,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.four,
  },

  sectionHeadingGroup: {
    flex: 1,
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
  },

  blueIcon: {
    width: 48,
    height: 48,
    backgroundColor: BrandColors.blue,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.three,
  },

  copperIcon: {
    width: 48,
    height: 48,
    backgroundColor: BrandColors.copper,
    borderRadius: 12,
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
    marginBottom: Spacing.three,
  },

  webInputWrapper: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: Spacing.three,
  },

  valueText: {
    fontSize: 16,
    color: theme.text,
  },

  placeholderText: {
    fontSize: 16,
    color: BrandColors.muted,
  },

  loadingCard: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: 16,
    padding: Spacing.four,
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

  errorBox: {
    backgroundColor: BrandColors.card,
    borderWidth: 1,
    borderColor: BrandColors.emergency,
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },

  errorText: {
    color: BrandColors.emergency,
    fontSize: 14,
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
    color: BrandColors.blue,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },

  publishButton: {
    backgroundColor: BrandColors.copper,
    borderRadius: 12,
    padding: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
    minHeight: 52,
  },

  disabledButton: {
    opacity: 0.5,
  },

  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  publishButtonText: {
    color: BrandColors.card,
    fontSize: 15,
    fontWeight: '700',
  },

  footerText: {
    color: BrandColors.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: Spacing.three,
    lineHeight: 20,
  },
});

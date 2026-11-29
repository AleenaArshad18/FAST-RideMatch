import { Share } from 'react-native';

import type { TripSharingDetails } from './tripSharingApi';

export function formatTripShareMessage(
  trip: TripSharingDetails
): string {
  return [
    'FAST RideMatch trip details',
    `From: ${trip.start_area}`,
    `To: ${trip.destination_area}`,
    `Departure: ${new Date(trip.departure_time).toLocaleString()}`,
    `Ride status: ${trip.ride_status}`,
  ].join('\n');
}

export function shareTripDetails(
  trip: TripSharingDetails
): Promise<unknown> {
  return Share.share({
    title: 'FAST RideMatch trip details',
    message: formatTripShareMessage(trip),
  });
}

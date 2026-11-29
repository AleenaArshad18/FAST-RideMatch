import { apiRequest } from '@/services/api';

export type TripSharingDetails = {
  listing_id: number;
  start_area: string;
  destination_area: string;
  departure_time: string;
  ride_status: 'active' | 'cancelled' | 'completed';
  booking_status: 'accepted';
};

export function getTripSharingDetails(
  listingId: number,
  authToken: string
): Promise<TripSharingDetails> {
  return apiRequest<TripSharingDetails>(
    `/passenger/trips/${listingId}/share`,
    {
      authToken,
      requiresAuth: true,
    }
  );
}

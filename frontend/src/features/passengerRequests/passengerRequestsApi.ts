import { apiRequest } from '@/services/api';

export function submitPassengerRideRequest(
  listingId: number,
  authToken: string
): Promise<unknown> {
  return apiRequest<unknown>('/passenger/requests', {
    method: 'POST',
    body: { listing_id: listingId },
    authToken,
    requiresAuth: true,
  });
}

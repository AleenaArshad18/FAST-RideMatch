import { apiRequest } from '@/services/api';

export type FavoriteRide = {
  id: number;
  driver_id: number;
  start_area: string;
  destination_area: string;
  departure_time: string;
  available_seats: number;
  vehicle_details: string;
  fare: number;
  status: 'active' | 'completed' | 'cancelled';
  favorited_at: string;
};

export function getPassengerFavorites(authToken?: string) {
  return apiRequest<FavoriteRide[]>('/passenger/favorites', {
    requiresAuth: true,
    authToken,
  });
}

export function addPassengerFavorite(
  listingId: number,
  authToken?: string
) {
  return apiRequest<FavoriteRide>(
    `/passenger/favorites/${listingId}`,
    {
      method: 'PUT',
      requiresAuth: true,
      authToken,
    }
  );
}

export function removePassengerFavorite(
  listingId: number,
  authToken?: string
) {
  return apiRequest<void>(
    `/passenger/favorites/${listingId}`,
    {
      method: 'DELETE',
      requiresAuth: true,
      authToken,
    }
  );
}

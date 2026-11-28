export type ComparableRide = {
  id: number;
};

export function toggleComparisonSelection(
  selectedIds: number[],
  listingId: number,
  limit?: number
): number[];

export function selectComparisonRides<T extends ComparableRide>(
  rides: T[],
  selectedIds: number[]
): T[];

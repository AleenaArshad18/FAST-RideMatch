function toggleComparisonSelection(selectedIds, listingId, limit = 2) {
  if (selectedIds.includes(listingId)) {
    return selectedIds.filter((selectedId) => selectedId !== listingId);
  }

  if (selectedIds.length >= limit) {
    return selectedIds;
  }

  return [...selectedIds, listingId];
}

function selectComparisonRides(rides, selectedIds) {
  const ridesById = new Map(rides.map((ride) => [ride.id, ride]));
  return selectedIds
    .map((listingId) => ridesById.get(listingId))
    .filter((ride) => ride !== undefined);
}

module.exports = {
  toggleComparisonSelection,
  selectComparisonRides,
};

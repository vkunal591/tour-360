import type {
  DestinationFormState,
  PackageFormState,
  PackageRow,
  SessionFormState,
} from '../destinations.model';

export function buildDestinationPayload(form: DestinationFormState) {
  return {
    name: form.name.trim(),
    countryId: form.countryId,
    stateId: form.stateId,
    cityId: form.cityId,
    timezone: form.timezone.trim(),
    categories: form.categories,
    summary: form.summary.trim(),
    latitude: form.latitude ? Number(form.latitude) : undefined,
    longitude: form.longitude ? Number(form.longitude) : undefined,
    historyTimeline: form.history
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [year, ...eventParts] = line.split('|');
        return { year: year.trim(), event: eventParts.join('|').trim() };
      })
      .filter((item) => item.year && item.event),
    attractions: form.attractions
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean),
  };
}

export function buildPackagePayload(form: PackageFormState, fallbackDestinationId?: string) {
  const regionalPrices = form.regionalPrices.trim()
    ? (JSON.parse(form.regionalPrices) as unknown)
    : [];
  if (!Array.isArray(regionalPrices)) {
    throw new Error('Regional price overrides must be a JSON array.');
  }
  return {
    destinationId: form.destinationId || fallbackDestinationId,
    title: form.title.trim(),
    experienceType: form.experienceType,
    deliveryMode: form.deliveryMode,
    bookingModes: form.bookingModes,
    durationMinutes: Number(form.duration),
    minParticipants: Number(form.minParticipants),
    maxParticipants: Number(form.maxParticipants),
    basePriceMinor: form.basePriceMinor,
    baseCurrency: form.baseCurrency,
    pricingModel: form.pricingModel,
    regionalPrices,
    supportedLanguages: form.languages
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean),
    inclusions: form.inclusions
      .split('\n')
      .map((i) => i.trim())
      .filter(Boolean),
    exclusions: form.exclusions
      .split('\n')
      .map((i) => i.trim())
      .filter(Boolean),
    cancellationPolicy:
      form.cancelNote.trim() || form.cancelHours
        ? {
            note: form.cancelNote.trim() || undefined,
            freeCancelHoursBefore: form.cancelHours ? Number(form.cancelHours) : undefined,
          }
        : undefined,
    publishImmediately: false,
  };
}

export function buildSessionPayload(
  form: SessionFormState,
  packages: PackageRow[],
  fallbackBranchId?: string,
) {
  const pkg = packages.find((p) => p.id === form.packageId) ?? packages[0];
  const start = new Date(form.startLocalIso);
  if (!form.startLocalIso || Number.isNaN(start.getTime())) {
    throw new Error('Please select a valid session start date and time.');
  }
  return {
    tourPackageId: pkg?.id,
    destinationId: pkg?.destinationId,
    branchId: form.branchId || fallbackBranchId,
    guideId: form.guideId || null,
    startAtUtc: start.toISOString(),
    endAtUtc: new Date(start.getTime() + (pkg?.durationMinutes ?? 60) * 60_000).toISOString(),
    capacityTotal: Number(form.capacity),
  };
}

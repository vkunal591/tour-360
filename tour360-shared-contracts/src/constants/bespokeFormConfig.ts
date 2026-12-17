import type { BespokeFormConfig } from '../types/api';

export const DEFAULT_BESPOKE_FORM_CONFIG: BespokeFormConfig = {
  sectionTitle: 'Plan Your Custom Virtual Journey',
  sectionSubtitle:
    'Orbit living landmarks in 3D, zoom down to 100m satellite walkways or 360° street views, and configure a private historian-led expedition.',
  ctaLabel: 'Continue to Booking',
  notesPlaceholder: 'Special scholarly focus, accessibility pacing, or camera angles...',
  couponPlaceholder: 'Promo code (e.g. NALANDA15)',
  maxGuests: 25,
  customFeeMinor: 0,
  allowTravelerNameEdit: true,
  sessionModes: [
    { id: 'private', label: 'Private', enabled: true },
    { id: 'family', label: 'Family', enabled: true },
    { id: 'group', label: 'Group', enabled: true },
    { id: 'custom', label: 'Custom', enabled: true },
  ],
  timeWindows: [
    { id: 'dawn', label: '06:30 Dawn', startTimeUtc: '06:30', enabled: true },
    { id: 'midday', label: '11:00 Mid', startTimeUtc: '11:00', enabled: true },
    { id: 'dusk', label: '17:30 Dusk', startTimeUtc: '17:30', enabled: true },
  ],
  pacingStyles: [
    { id: 'deep_heritage', label: 'Deep Heritage', enabled: true },
    { id: 'highlights_fast', label: 'Highlights Fast', enabled: true },
    { id: 'photo_angles', label: 'Photo & Angles', enabled: true },
  ],
  customActivityOptions: [
    { id: 'curated_qa', label: 'Extended Historian Q&A', extraMinor: 25000, enabled: true },
    { id: 'sunset_angle', label: 'Golden-Hour Courtyard Framing', extraMinor: 15000, enabled: true },
    { id: 'artisan_visit', label: 'Live Artisan Studio Drop-In', extraMinor: 35000, enabled: true },
    { id: 'bilingual_deck', label: 'Dual-Language Study Brief', extraMinor: 10000, enabled: true },
  ],
};

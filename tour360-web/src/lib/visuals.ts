export function getDestinationVisual(slugOrName?: string): string {
  const s = (slugOrName ?? '').toLowerCase();
  if (s.includes('taj') || s.includes('mehtab') || s.includes('agra')) {
    return '/images/dest-taj-mahal.jpg';
  }
  if (s.includes('kyoto') || s.includes('japan') || s.includes('temple')) {
    return '/images/dest-kyoto.jpg';
  }
  if (s.includes('jaipur') || s.includes('amber') || s.includes('hawa')) {
    return '/images/bento-vr-guide.jpg';
  }
  if (s.includes('colosseum') || s.includes('rome') || s.includes('italy')) {
    return '/images/hero-world-360.jpg';
  }
  return '/images/dest-taj-mahal.jpg';
}

export function getProductVisual(skuOrCategory?: string): string {
  const s = (skuOrCategory ?? '').toLowerCase();
  if (s.includes('vr') || s.includes('headset') || s.includes('optic')) {
    return '/images/bento-vr-guide.jpg';
  }
  if (s.includes('kyoto') || s.includes('matcha') || s.includes('tea')) {
    return '/images/dest-kyoto.jpg';
  }
  if (s.includes('rome') || s.includes('mosaic')) {
    return '/images/hero-world-360.jpg';
  }
  return '/images/craft-marble.jpg';
}

import { MediaAssetType, MediaOwnerType, PrismaClient } from '@prisma/client';

const BIHAR_DESTINATION_MEDIA: Array<{
  slug: string;
  storageKey: string;
  cdnUrl: string;
  caption: string;
}> = [
  {
    slug: 'nalanda-khandar-bihar',
    storageKey: 'destinations/nalanda-khandar/cover.jpg',
    cdnUrl: '/images/bihar/nalanda-khandar-ruins.jpg',
    caption: 'Nalanda Khandar Great Stupa of Sariputta and Gupta terracotta ruins',
  },
  {
    slug: 'nalanda-mahavihara-bihar',
    storageKey: 'destinations/nalanda-mahavihara/cover.jpg',
    cdnUrl: '/images/bihar/nalanda-mahavihara-quad.jpg',
    caption: 'Nalanda Mahavihara residential monastic quadrangle',
  },
  {
    slug: 'vishwa-shanti-stupa-rajgir',
    storageKey: 'destinations/rajgir-shanti-stupa/cover.jpg',
    cdnUrl: '/images/bihar/rajgir-shanti-stupa.jpg',
    caption: 'Vishwa Shanti Stupa atop Ratnagiri Hill, Rajgir',
  },
  {
    slug: 'rajgir-buddhist-heritage-circuit',
    storageKey: 'destinations/rajgir-buddhist-circuit/cover.jpg',
    cdnUrl: '/images/bihar/rajgir-shanti-stupa.jpg',
    caption: 'Rajgir Buddhist heritage hills and Magadha valley trail',
  },
  {
    slug: 'pavapuri-jal-mandir-bihar',
    storageKey: 'destinations/pavapuri-jal-mandir/cover.jpg',
    cdnUrl: '/images/bihar/pavapuri-jal-mandir.jpg',
    caption: 'Pavapuri Jal Mandir marble temple surrounded by lotus lake',
  },
];

const BIHAR_PACKAGE_MEDIA: Array<{
  slug: string;
  storageKey: string;
  cdnUrl: string;
  caption: string;
}> = [
  {
    slug: 'nalanda-khandar-360-sariputta-walk',
    storageKey: 'tours/nalanda-khandar/sariputta-walk-cover.jpg',
    cdnUrl: '/images/bihar/nalanda-khandar-ruins.jpg',
    caption: 'Nalanda Khandar live 360° walk across Monastery Rows & Great Stupa',
  },
  {
    slug: 'nalanda-khandar-monastery-chronicle-ar',
    storageKey: 'tours/nalanda-khandar/monastery-chronicle-cover.jpg',
    cdnUrl: '/images/bihar/nalanda-mahavihara-quad.jpg',
    caption: 'Nalanda Mahavihara historical 3D architectural reconstruction',
  },
  {
    slug: 'nalanda-khandar-rajgir-2d-circuit',
    storageKey: 'tours/nalanda-khandar/rajgir-circuit-cover.jpg',
    cdnUrl: '/images/bihar/rajgir-shanti-stupa.jpg',
    caption: 'Nalanda Khandar and Rajgir Shanti Stupa guided heritage circuit',
  },
];

export async function seedNalandaMediaAssets(prisma: PrismaClient) {
  for (const item of BIHAR_DESTINATION_MEDIA) {
    const dest = await prisma.destination.findUnique({ where: { slug: item.slug } });
    if (!dest) continue;
    await prisma.mediaAsset.upsert({
      where: { storageKey: item.storageKey },
      update: { ownerId: dest.id, cdnUrl: item.cdnUrl, metadata: { caption: item.caption, region: 'bihar-nalanda' } },
      create: {
        ownerType: MediaOwnerType.destination,
        ownerId: dest.id,
        assetType: MediaAssetType.image,
        storageKey: item.storageKey,
        cdnUrl: item.cdnUrl,
        metadata: { caption: item.caption, region: 'bihar-nalanda' },
        cameraConsentVerified: true,
      },
    });
  }

  for (const item of BIHAR_PACKAGE_MEDIA) {
    const pkg = await prisma.tourPackage.findUnique({ where: { slug: item.slug } });
    if (!pkg) continue;
    await prisma.mediaAsset.upsert({
      where: { storageKey: item.storageKey },
      update: { ownerId: pkg.id, cdnUrl: item.cdnUrl, metadata: { caption: item.caption, region: 'bihar-nalanda' } },
      create: {
        ownerType: MediaOwnerType.tour_package,
        ownerId: pkg.id,
        assetType: MediaAssetType.image,
        storageKey: item.storageKey,
        cdnUrl: item.cdnUrl,
        metadata: { caption: item.caption, region: 'bihar-nalanda' },
        cameraConsentVerified: true,
      },
    });
  }
}

import { PrismaClient, StreamStatus, TourSessionStatus } from '@prisma/client';
import { SeededBranches } from './branches.seed';
import { SeededDestinations } from './destinations.seed';
import { SeededGuides } from './guides.seed';
import { SeededPackages } from './tours.seed';

export async function seedSessionsAndMedia(
  prisma: PrismaClient,
  dests: SeededDestinations,
  branches: SeededBranches,
  guides: SeededGuides,
  pkgs: SeededPackages,
) {
  const existingHotspot = await prisma.hotspot.findFirst({ where: { tourPackageId: pkgs.tajPkg.id } });
  if (!existingHotspot) {
    await prisma.hotspot.createMany({
      data: [
        {
          tourPackageId: pkgs.tajPkg.id,
          pitch: 4.5,
          yaw: 120.2,
          timestampSec: 420,
          title: 'Pietra Dura Floral Archway',
          description: 'Closeup of jade and lapis lazuli floral motifs inlaid in white marble.',
          historicalFact: 'Over 28 varieties of precious and semi-precious stones were sourced.',
        },
        {
          tourPackageId: pkgs.tajPkg.id,
          pitch: -2.0,
          yaw: 215.0,
          timestampSec: 960,
          title: 'Reflecting Pool Symmetry',
          description: 'Classic central water channel framing all four minarets.',
          historicalFact: 'The minarets lean slightly outward as an earthquake safeguard.',
        },
        {
          tourPackageId: pkgs.colosseumPkg.id,
          pitch: -10.5,
          yaw: 45.0,
          timestampSec: 540,
          title: 'Hypogeum Gladiator Lifts',
          description: 'Subterranean counterweight pulley shafts under the wooden arena floor.',
          historicalFact: 'Constructed under Emperor Domitian to stage sudden arena entrances.',
        },
      ],
    });
  }

  await prisma.mediaAsset.upsert({
    where: { storageKey: 'tours/taj-mahal/master-8k-equirectangular.mp4' },
    update: {},
    create: {
      ownerType: 'tour_package',
      ownerId: pkgs.tajHistoryPkg.id,
      assetType: 'video_360',
      stereoLayout: 'mono',
      storageKey: 'tours/taj-mahal/master-8k-equirectangular.mp4',
      cdnUrl: 'https://cdn.tour360.example/tours/taj-mahal/master-8k.mp4',
      hlsManifestUrl: 'https://stream.tour360.example/vod/taj-mahal/master.m3u8',
      durationSec: 2400,
      cameraConsentVerified: true,
    },
  });

  await prisma.mediaAsset.deleteMany({
    where: {
      storageKey: {
        in: [
          'destinations/nalanda-mahavihara/cover.jpg',
          'destinations/rajgir-shanti-stupa/cover.jpg',
          'destinations/rajgir-buddhist-circuit/cover.jpg',
        ],
      },
    },
  });

  let scheduledTajSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: pkgs.tajPkg.id, branchId: branches.agraBranch.id, status: TourSessionStatus.scheduled },
  });
  if (!scheduledTajSession) {
    const start = new Date(Date.now() + 3 * 3600_000);
    scheduledTajSession = await prisma.tourSession.create({
      data: {
        tourPackageId: pkgs.tajPkg.id,
        destinationId: dests.tajDest.id,
        branchId: branches.agraBranch.id,
        guideId: guides.arjunGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 60 * 60_000),
        capacityTotal: 25,
        capacityBooked: 2,
        status: TourSessionStatus.scheduled,
      },
    });
  }

  let liveTajSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: pkgs.tajPkg.id, branchId: branches.agraBranch.id, status: TourSessionStatus.live },
  });
  if (!liveTajSession) {
    const start = new Date(Date.now() - 15 * 60_000);
    liveTajSession = await prisma.tourSession.create({
      data: {
        tourPackageId: pkgs.tajPkg.id,
        destinationId: dests.tajDest.id,
        branchId: branches.agraBranch.id,
        guideId: guides.arjunGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 60 * 60_000),
        capacityTotal: 25,
        capacityBooked: 6,
        status: TourSessionStatus.live,
      },
    });
    await prisma.streamSession.upsert({
      where: { tourSessionId: liveTajSession.id },
      update: {},
      create: {
        tourSessionId: liveTajSession.id,
        mediamtxStreamPath: `live/taj-mahal-${liveTajSession.id.slice(0, 8)}`,
        streamPublishKey: 'demo-stream-key-agra-01',
        hlsPlaybackUrl: 'http://localhost:8888/live/taj-mahal/index.m3u8',
        livekitRoomName: `tour-room-${liveTajSession.id.slice(0, 8)}`,
        startedAtUtc: start,
        status: StreamStatus.broadcasting,
      },
    });
  }

  let completedRomeSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: pkgs.colosseumPkg.id, branchId: branches.romeBranch.id, status: TourSessionStatus.completed },
  });
  if (!completedRomeSession) {
    const start = new Date(Date.now() - 26 * 3600_000);
    completedRomeSession = await prisma.tourSession.create({
      data: {
        tourPackageId: pkgs.colosseumPkg.id,
        destinationId: dests.romeDest.id,
        branchId: branches.romeBranch.id,
        guideId: guides.marcoGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 75 * 60_000),
        capacityTotal: 20,
        capacityBooked: 4,
        status: TourSessionStatus.completed,
      },
    });
  }

  const existingAmberSession = await prisma.tourSession.findFirst({
    where: { tourPackageId: pkgs.amberPkg.id, branchId: branches.jaipurFranchiseBranch.id },
  });
  if (!existingAmberSession) {
    const start = new Date(Date.now() + 24 * 3600_000);
    await prisma.tourSession.create({
      data: {
        tourPackageId: pkgs.amberPkg.id,
        destinationId: dests.jaipurDest.id,
        branchId: branches.jaipurFranchiseBranch.id,
        guideId: guides.meeraGuide.id,
        sessionType: 'live',
        language: 'en',
        startAtUtc: start,
        endAtUtc: new Date(start.getTime() + 50 * 60_000),
        capacityTotal: 25,
        capacityBooked: 1,
        status: TourSessionStatus.scheduled,
      },
    });
  }

  return { scheduledTajSession, liveTajSession, completedRomeSession };
}

export type SeededSessions = Awaited<ReturnType<typeof seedSessionsAndMedia>>;

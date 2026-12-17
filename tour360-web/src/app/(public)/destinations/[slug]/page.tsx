import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { DestinationDetailScreen } from '@/features/destinations/DestinationDetailScreen';

export default function DestinationDetailPage() {
  return (
    <SiteFeatureGate feature="destinationDiscovery">
      <DestinationDetailScreen />
    </SiteFeatureGate>
  );
}

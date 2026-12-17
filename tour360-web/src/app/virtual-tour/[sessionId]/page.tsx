import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { VirtualTourScreen } from '@/features/virtual-tour/VirtualTourScreen';

export default function VirtualTourPlayerPage() {
  return (
    <SiteFeatureGate feature="live360">
      <VirtualTourScreen />
    </SiteFeatureGate>
  );
}

import type { IntelligenceFeature, MapLayerOpacity } from "@/types/intelligence";
import type { MapCamera, MapViewport } from "@/utils/map-view";
import type { ImagerySelection } from "@/services/imagery";

export interface IntelligenceMapProps {
  imagerySelection?: ImagerySelection;
  timelineVisible?: boolean;
  features: IntelligenceFeature[];
  selectedFeatureId?: string;
  onSelectFeature: (feature: IntelligenceFeature) => void;
  compact?: boolean;
  showLabels?: boolean;
  initialCamera?: MapCamera;
  onCameraChange?: (camera: MapCamera) => void;
  onViewportChange?: (viewport: MapViewport) => void;
  focusFeature?: IntelligenceFeature;
  layerOpacity?: MapLayerOpacity;
}

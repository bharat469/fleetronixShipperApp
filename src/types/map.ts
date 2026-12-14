import { ActiveShipmentCardViewModel, ActiveShipmentViewModel, RawActiveShipmentItem } from '../api/types/shipments';

export type MapTrackingMode = 'preview' | 'live' | 'completed' | 'none';

export interface MapCoordinates {
  latitude: number;
  longitude: number;
}

export interface ShipmentExtractedCoordinates {
  srcLat: number | null;
  srcLng: number | null;
  destLat: number | null;
  destLng: number | null;
  curLat: number | null;
  curLng: number | null;
}

export interface RouteStats {
  distance?: string;
  duration?: string;
}

export interface MapViewportBounds {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface MobileMapViewProps {
  shipments: (ActiveShipmentCardViewModel | ActiveShipmentViewModel | RawActiveShipmentItem | any)[];
  initialSelectedShipmentId?: string;
  onReportBreakdown?: (shipment: any) => void;
  onPlanHandover?: (shipment: any) => void;
  onDocuments?: (shipment: any) => void;
  onSelectShipment?: (shipment: any) => void;
  style?: any;
}

export interface TripMapMarkerProps {
  coordinate: MapCoordinates;
  title?: string;
  description?: string;
  heading?: number;
  onPress?: () => void;
}

export interface TripTopCardProps {
  shipment: ActiveShipmentCardViewModel | ActiveShipmentViewModel | any | null;
  onCardPress?: () => void;
  style?: any;
}

export interface TripDetailsBottomSheetProps {
  shipments: (ActiveShipmentCardViewModel | ActiveShipmentViewModel | any)[];
  selectedShipmentId?: string;
  onSelectShipment: (shipment: any) => void;
  onReportBreakdown?: (shipment: any) => void;
  onPlanHandover?: (shipment: any) => void;
  onDocuments?: (shipment: any) => void;
}

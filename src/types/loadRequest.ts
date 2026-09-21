export type LoadRequestStatus = 'Pending' | 'Sent' | 'Accepted' | 'Rejected';

export interface RequestInfoTag {
  iconType: 'user' | 'truck' | 'weight' | 'material';
  label: string;
  isGray?: boolean;
}

export interface LoadRequest {
  id: string;
  shipperName: string;
  initials: string;
  status: LoadRequestStatus;
  origin: string;
  originDate: string;
  destination: string;
  destinationDate: string;
  distance: string;
  tags: RequestInfoTag[];
  approximateEstimate?: number;
  allowQuote?: boolean;
}

export const MOCK_LOAD_REQUESTS: LoadRequest[] = [
  {
    id: '#LR123456',
    shipperName: 'Shipper A',
    initials: 'SA',
    status: 'Pending',
    origin: 'New Delhi',
    originDate: '25 Dec, 8:00 AM',
    destination: 'Mumbai',
    destinationDate: '31 Dec, 10:00 PM',
    distance: '1000 kms',
    allowQuote: true,
    tags: [
      { iconType: 'user', label: 'John Doe' },
      { iconType: 'truck', label: 'Flatbed Truck' },
      { iconType: 'weight', label: '100 tons' },
    ],
  },
  {
    id: '#LR123457',
    shipperName: 'Shipper B',
    initials: 'SB',
    status: 'Sent',
    origin: 'Mumbai',
    originDate: '25 Dec, 8:00 AM',
    destination: 'Bangalore',
    destinationDate: '31 Dec, 10:00 PM',
    distance: '1000 kms',
    approximateEstimate: 80000,
    tags: [
      { iconType: 'user', label: 'Mathew Andres' },
      { iconType: 'weight', label: '200 tons' },
      { iconType: 'truck', label: 'Open Fleet' },
      { iconType: 'material', label: 'Plastic', isGray: true },
    ],
  },
];

import {
  mapActiveShipmentsResponse,
  mapActiveShipmentCards,
} from '../activeShipmentsMapper';

describe('activeShipmentsMapper', () => {
  it('maps a standard active shipment correctly matching the reference screenshot fields', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-103',
          load_number: 'LR-2025-103',
          type_of_material: 'Chemicals',
          status: 'In Transit',
          source_city: 'Mumbai',
          destination_city: 'Bangalore',
          source_dest: 'Delhi → Mumbai',
          current_location_address: 'Solapur, MH',
          picked_up_at: '2026-12-25T08:00:00Z',
          started_at: '2026-12-25T09:00:00Z',
          expected_delivery_date: '2026-12-31T21:30:00Z',
          eta: '31 Dec, 21:30',
          vehicle_number: 'HR26CZ9090',
          fleet_type: 'Open Fleet',
          additional_vehicles_count: 3,
          driver_name: 'Vikram Singh',
          driver_phone: '+91-8181889919',
          company_name: 'EY Industries',
          shipper_contact: 'Mathew Andrew',
          material: 'Steel Coils, Metal, Plastic',
          total_load: 150,
          weight_unit: 2, // Ton
          checkpoints: [
            {
              title: '12/23 Marg Road, Goa',
              timestamp: '2026-12-26T20:30:00Z',
            },
          ],
        },
      ],
    };

    const cards = mapActiveShipmentCards(rawResponse as any);
    expect(cards).toHaveLength(1);

    const card = cards[0];
    expect(card.lrNumber).toBe('LR-2025-103');
    expect(card.category).toBe('Chemicals');
    expect(card.status).toBe('In Transit');
    expect(card.isSos).toBe(false);
    expect(card.currentLocationText).toBe('Solapur, MH');
    expect(card.source).toBe('Mumbai');
    expect(card.destination).toBe('Bangalore');
    expect(card.vehicle.number).toBe('HR26CZ9090');
    expect(card.vehicle.fleetType).toBe('Open Fleet');
    expect(card.vehicle.additionalCount).toBe(3);
    expect(card.driver.name).toBe('Vikram Singh');
    expect(card.driver.phone).toBe('+91-8181889919');
    expect(card.shipper.company).toBe('EY Industries');
    expect(card.shipper.contactName).toBe('Mathew Andrew');
    expect(card.load.material).toBe('Steel Coils, Metal, Plastic');
    expect(card.load.totalLoad).toBe('150 Ton');
    expect(card.checkpoint?.title).toBe('12/23 Marg Road, Goa');
  });

  it('maps an SOS / breakdown shipment with warning panel data', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-104',
          load_number: 'LR-2025-103',
          type_of_material: 'Chemicals',
          status: 'SOS',
          is_sos: true,
          breakdown_message: 'Vehicle 4 breakdown reported by Driver. Repair in progress.',
          source_city: 'Mumbai',
          destination_city: 'Bangalore',
          current_location_address: 'Solapur, MH',
          vehicle_number: 'HR26CZ9090',
          fleet_type: 'Open Fleet',
          driver_name: 'Vikram Singh',
          driver_phone: '+91-8181889919',
          company_name: 'EY Industries',
          shipper_name: 'Mathew Andrew',
          material: 'Steel Coils, Metal, Plastic',
          total_load: 150,
          weight_unit: 'Ton',
        },
      ],
    };

    const cards = mapActiveShipmentCards(rawResponse as any);
    expect(cards).toHaveLength(1);

    const card = cards[0];
    expect(card.isSos).toBe(true);
    expect(card.status).toBe('SOS');
    expect(card.sosDetails?.message).toBe(
      'Vehicle 4 breakdown reported by Driver. Repair in progress.'
    );
  });

  it('maps attached documents and upload status for active shipments', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-105',
          load_number: 'LR-2025-105',
          pod_documents: [
            {
              id: 'doc-1',
              url: 'https://example.com/pod1.jpg',
              name: 'pod1.jpg',
            },
            {
              id: 'doc-2',
              url: 'https://example.com/pod2.pdf',
              name: 'pod2.pdf',
            },
          ],
          ebay_files: [
            {
              id: 'eway-1',
              url: 'https://example.com/eway.pdf',
              name: 'eway.pdf',
            },
          ],
        },
      ],
    };

    const cards = mapActiveShipmentCards(rawResponse as any);
    expect(cards).toHaveLength(1);
    expect(cards[0].hasPodUploaded).toBe(true);
    expect(cards[0].hasDocumentsUploaded).toBe(true);
    expect(cards[0].podDocuments).toHaveLength(2);
    expect(cards[0].podDocuments?.[0].isImage).toBe(true);
    expect(cards[0].podDocuments?.[1].isPdf).toBe(true);
    expect(cards[0].documents).toHaveLength(3);
  });

  it('maps ebay_files with nested dictionary structure { image: [...] } and extracts original_filename', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-106',
          load_number: 'LR-2025-106',
          source_city: 'Delhi',
          destination_city: 'Mumbai',
          ebay_files: {
            image: [
              {
                filename: 'a188ac38dad7436db5f81c14de9943e6.png',
                original_filename: 'Screenshot_2026-08-25_181800.png',
                path: '/uploads/trips/6abe26186a8fdd30a448faa5/ebay_files/image/a188ac38dad7436db5f81c14de9943e6.png',
              },
            ],
          },
        },
      ],
    };

    const cards = mapActiveShipmentCards(rawResponse as any);
    expect(cards).toHaveLength(1);
    expect(cards[0].hasDocumentsUploaded).toBe(true);
    expect(cards[0].ewayDocuments).toHaveLength(1);
    expect(cards[0].ewayDocuments?.[0].name).toBe('Screenshot_2026-08-25_181800.png');
    expect(cards[0].ewayDocuments?.[0].isImage).toBe(true);
    expect(cards[0].ewayDocuments?.[0].url).toContain(
      '/uploads/trips/6abe26186a8fdd30a448faa5/ebay_files/image/a188ac38dad7436db5f81c14de9943e6.png'
    );
    expect(cards[0].documents).toHaveLength(1);
  });

  it('displays human-readable location name instead of raw coordinate numbers', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-107',
          load_number: 'LR-2025-107',
          source_city: 'Pune',
          destination_city: 'Goa',
          current_location: {
            lat: 18.5204,
            lng: 73.8567,
          },
        },
      ],
    };

    const cards = mapActiveShipmentCards(rawResponse as any);
    expect(cards).toHaveLength(1);
    // Must NOT be raw coordinates like "18.5204, 73.8567"
    expect(cards[0].currentLocationText).not.toContain('18.5204');
    expect(cards[0].currentLocationText).toBe('En route (Pune → Goa)');
  });

  it('filters out raw coordinates when backend sends them inside current_location_address string', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-108',
          load_number: 'LR-2025-108',
          source_city: 'Mumbai',
          destination_city: 'Bangalore',
          current_location_address: '28.613939, 77.209021',
        },
      ],
    };

    const cards = mapActiveShipmentCards(rawResponse as any);
    expect(cards).toHaveLength(1);
    expect(cards[0].currentLocationText).toBe('En route (Mumbai → Bangalore)');
  });

  it('maps pickup_code and delivery_code verification codes when returned by backend', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-109',
          load_number: 'LR-2025-109',
          source_city: 'Delhi',
          destination_city: 'Mumbai',
          pickup_code: '458921',
          delivery_code: '892104',
        },
      ],
    };

    const cards = mapActiveShipmentCards(rawResponse as any);
    expect(cards).toHaveLength(1);
    expect(cards[0].pickupCode).toBe('458921');
    expect(cards[0].deliveryCode).toBe('892104');
  });

  it('handles empty or malformed response gracefully', () => {
    expect(mapActiveShipmentCards(null)).toEqual([]);
    expect(mapActiveShipmentCards({} as any)).toEqual([]);
    expect(mapActiveShipmentCards({ data: [] } as any)).toEqual([]);
  });
});


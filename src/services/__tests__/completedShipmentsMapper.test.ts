import { mapCompletedShipmentsResponse } from '../completedShipmentsMapper';

describe('completedShipmentsMapper', () => {
  it('maps a completed shipment with POD documents matching screenshot', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-c103',
          load_number: 'LR-2025-103',
          type_of_material: 'Steel Coils',
          status: 'Delayed',
          is_delayed: true,
          delay_reason: 'Delayed for 2 days at destination',
          source_city: 'Mumbai',
          destination_city: 'Bangalore',
          source_dest: 'Delhi → Mumbai',
          picked_up_at: '2026-12-25T08:00:00Z',
          delivered_at: '2026-12-31T18:30:00Z',
          vehicle_number: 'HR26CZ9090',
          fleet_type: 'Open Fleet',
          additional_vehicles_count: 3,
          driver_name: 'Vikram Singh',
          driver_phone: '+91-8181889919',
          company_name: 'EY Industries',
          shipper_contact: 'Mathew Andrew',
          material: 'Steel Coils',
          total_load: 150,
          weight_unit: 2, // Ton
          rating: 4.5,
          pod_documents: [
            {
              id: 'pod-1',
              url: 'https://example.com/pod1.jpg',
              name: 'POD_Page_1.jpg',
              mime_type: 'image/jpeg',
            },
            {
              id: 'pod-2',
              url: 'https://example.com/pod2.png',
              name: 'POD_Page_2.png',
              mime_type: 'image/png',
            },
            {
              id: 'pod-3',
              url: 'https://example.com/pod3.pdf',
              name: 'POD_Signed.pdf',
              mime_type: 'application/pdf',
            },
            {
              id: 'pod-4',
              url: '/uploads/pod4.jpg',
              name: 'POD_Stamp.jpg',
            },
          ],
        },
      ],
    };

    const shipments = mapCompletedShipmentsResponse(rawResponse as any);
    expect(shipments).toHaveLength(1);

    const s = shipments[0];
    expect(s.lrNumber).toBe('LR-2025-103');
    expect(s.category).toBe('Steel Coils');
    expect(s.status).toBe('Delayed');
    expect(s.isDelayed).toBe(true);
    expect(s.delayText).toBe('Delayed for 2 days at destination');
    expect(s.source).toBe('Mumbai');
    expect(s.destination).toBe('Bangalore');
    expect(s.routeSubtitle).toBe('Delhi → Mumbai');
    expect(s.vehicle.number).toBe('HR26CZ9090');
    expect(s.vehicle.fleetType).toBe('Open Fleet');
    expect(s.vehicle.additionalCount).toBe(3);
    expect(s.driver.name).toBe('Vikram Singh');
    expect(s.driver.phone).toBe('+91-8181889919');
    expect(s.shipper.company).toBe('EY Industries');
    expect(s.shipper.contactName).toBe('Mathew Andrew');
    expect(s.load.material).toBe('Steel Coils');
    expect(s.load.totalLoad).toBe('150 tons');
    expect(s.rating).toBe(4.5);

    // POD validations
    expect(s.hasPodUploaded).toBe(true);
    expect(s.podDocuments).toHaveLength(4);
    expect(s.podDocuments[0].isImage).toBe(true);
    expect(s.podDocuments[0].isPdf).toBe(false);
    expect(s.podDocuments[2].isImage).toBe(false);
    expect(s.podDocuments[2].isPdf).toBe(true);
    expect(s.podDocuments[3].url).toContain('/uploads/pod4.jpg');
  });

  it('handles empty POD list gracefully with pending state', () => {
    const rawResponse = {
      data: {
        items: [
          {
            id: 'shp-empty-pod',
            lr_number: 'LR-2025-104',
            material: 'Chemical',
            status: 'Delivered',
            source_city: 'Delhi',
            destination_city: 'Mumbai',
            pod_documents: [],
            total_load: 100,
            weight_unit: 2,
          },
        ],
      },
    };

    const shipments = mapCompletedShipmentsResponse(rawResponse as any);
    expect(shipments).toHaveLength(1);

    const s = shipments[0];
    expect(s.lrNumber).toBe('LR-2025-104');
    expect(s.hasPodUploaded).toBe(false);
    expect(s.podDocuments).toHaveLength(0);
    expect(s.load.totalLoad).toBe('100 tons');
  });

  it('handles fallback date formatting and missing driver/vehicle gracefully', () => {
    const rawResponse = [
      {
        id: 'shp-minimal',
        origin: 'Kolkata',
        destination: 'Chennai',
      },
    ];

    const shipments = mapCompletedShipmentsResponse(rawResponse as any);
    expect(shipments).toHaveLength(1);

    const s = shipments[0];
    expect(s.source).toBe('Kolkata');
    expect(s.destination).toBe('Chennai');
    expect(s.vehicle.number).toBe('Not assigned');
    expect(s.driver.name).toBe('Not assigned');
    expect(s.shipper.company).toBe('Not available');
    expect(s.hasPodUploaded).toBe(false);
  });

  it('maps POD specific fields (loadId, tripId, podStatus, podRemark, transporter)', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          _id: '6abca11a6a8fdd30a448ebd9',
          id: '6abca11a6a8fdd30a448ebd9',
          load_id: 'LD20260811001',
          trip_id: 'TRIP20260930111146',
          category: 'Cement',
          vehicle_number: 'HR05DJ1200',
          fleet_type: 'Container Truck',
          driver_name: 'Ajay Sharma',
          driver_phone: '9315151685',
          source_city: 'Hapur Chungi, Sector 11',
          destination_city: 'Salai, Hapur, Uttar Pradesh',
          approval_status: 'Pending',
          transporter_name: 'Vaishali Chandna',
          transporter_role: 'Local Aggregator',
          pod_documents: [
            {
              id: 'pod-doc-1',
              url: 'https://example.com/pod.jpg',
            },
          ],
        },
        {
          _id: '6abca11a6a8fdd30a448ebda',
          id: '6abca11a6a8fdd30a448ebda',
          load_id: 'LD20260907001',
          trip_id: 'TRIP20260907130843',
          category: 'Cement',
          vehicle_number: 'UP14AB1234',
          fleet_type: 'Bulker',
          driver_name: 'Madhu Kumari',
          driver_phone: '8950685406',
          approval_status: 'Approved',
          approval_remark: 'ok',
          pod_documents: [
            {
              id: 'pod-doc-2',
              url: 'https://example.com/pod2.jpg',
            },
          ],
        },
      ],
    };

    const shipments = mapCompletedShipmentsResponse(rawResponse as any);
    expect(shipments).toHaveLength(2);

    const first = shipments[0];
    expect(first.rawId).toBe('6abca11a6a8fdd30a448ebd9');
    expect(first.loadId).toBe('LD20260811001');
    expect(first.tripId).toBe('6abca11a6a8fdd30a448ebd9');
    expect(first.category).toBe('Cement');
    expect(first.podStatus).toBe('Pending');
    expect(first.vehicle.number).toBe('HR05DJ1200');
    expect(first.vehicle.fleetType).toBe('Container Truck');
    expect(first.driver.name).toBe('Ajay Sharma');
    expect(first.driver.phone).toBe('9315151685');
    expect(first.transporter?.name).toBe('Vaishali Chandna');
    expect(first.transporter?.role).toBe('Local Aggregator');

    const second = shipments[1];
    expect(second.rawId).toBe('6abca11a6a8fdd30a448ebda');
    expect(second.loadId).toBe('LD20260907001');
    expect(second.tripId).toBe('6abca11a6a8fdd30a448ebda');
    expect(second.podStatus).toBe('Approved');
    expect(second.podRemark).toBe('ok');
  });

  it('maps ebay_files to ewayDocuments correctly', () => {
    const rawResponse = {
      success: true,
      data: [
        {
          id: 'shp-ebay-1',
          load_number: 'LD20260811001',
          ebay_files: [
            {
              id: 'file-1',
              url: 'https://example.com/image_1.png',
              name: 'image_1.png',
              mime_type: 'image/png',
            },
            '/uploads/ebay_invoice.pdf',
          ],
        },
      ],
    };

    const shipments = mapCompletedShipmentsResponse(rawResponse as any);
    expect(shipments).toHaveLength(1);

    const s = shipments[0];
    expect(s.ewayDocuments).toBeDefined();
    expect(s.ewayDocuments).toHaveLength(2);
    expect(s.ewayDocuments?.[0].name).toBe('image_1.png');
    expect(s.ewayDocuments?.[0].isImage).toBe(true);
    expect(s.ewayDocuments?.[1].name).toBe('ebay_invoice.pdf');
    expect(s.ewayDocuments?.[1].isPdf).toBe(true);
  });
});



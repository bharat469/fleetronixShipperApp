import { mapActiveShipmentsResponse } from '../activeShipmentsMapper';
import { formatDateTimeDisplay } from '../../helpers/dateUtils';

// GET /shipments/active items (fields from the live API)
const notStarted = {
  _id: 's1',
  load_number: 'LD20261008002',
  status: 'assigned',
  source_city: 'Noida',
  destination_city: 'Agra',
  assigned_at: '2026-10-27T18:32:45.975000+05:30',
  created_at: '2026-10-27T18:32:45.975000+05:30',
  scheduled_pickup: '2026-10-16T17:15:30+05:30',
  estimated_delivery: '2026-10-18T05:41:28.170000+05:30',
  estimated_delivery_time: null,
  estimated_duration_hours: 36.43,
  started_at: null,
};
const started = {
  _id: 's2',
  load_number: 'LD20260730004',
  status: 'started',
  source_city: 'Noida',
  destination_city: 'Ghaziabad',
  assigned_at: '2026-09-29T16:23:41.116000+05:30',
  started_at: '2026-10-01T10:50:10.643000+05:30',
  trip_start_time: '2026-10-01T10:50:10.643000+05:30',
  estimated_delivery: '2026-07-30T11:13:48.983000+05:30',
  estimated_delivery_time: '2026-10-01T11:15:22.643000+05:30',
  estimated_duration_hours: 0.42,
};

describe('TRP-28: transporter Active Shipments use the driver start-trip event', () => {
  const [ns, st] = mapActiveShipmentsResponse({ data: [notStarted, started] } as any, { driverStartTimes: true });

  it('before the driver starts: "Not started", no start time, no ETA', () => {
    expect(ns.originDetail?.startedTime).toBe('Not started');
    expect(ns.originDetail?.dateTime).toBeUndefined();
    expect(ns.destinationDetail?.eta).toBeUndefined();
    expect(ns.destinationDetail?.dateTime).toBeUndefined();
  });

  it('after the start: start time from started_at, ETA from estimated_delivery_time (start + duration)', () => {
    expect(st.originDetail?.startedTime).toBe(`Started on ${formatDateTimeDisplay(started.started_at)}`);
    expect(st.destinationDetail?.eta).toBe(`ETA ${formatDateTimeDisplay(started.estimated_delivery_time)}`);
    // not the planned estimated_delivery from before the start
    expect(st.destinationDetail?.eta).not.toContain(formatDateTimeDisplay(started.estimated_delivery));
  });

  it('computes the ETA from start + estimated_duration_hours when estimated_delivery_time is missing', () => {
    const [x] = mapActiveShipmentsResponse(
      { data: [{ ...started, estimated_delivery_time: null }] } as any,
      { driverStartTimes: true }
    );
    const expected = new Date(new Date(started.started_at).getTime() + 0.42 * 3600 * 1000).toISOString();
    expect(x.destinationDetail?.eta).toBe(`ETA ${formatDateTimeDisplay(expected)}`);
  });

  it('without the option (shipper) the mapping is unchanged', () => {
    const [a] = mapActiveShipmentsResponse({ data: [notStarted] } as any);
    expect(a.originDetail?.startedTime).toBeUndefined();
    expect(a.originDetail?.dateTime).toBe(formatDateTimeDisplay(notStarted.assigned_at));
    expect(a.destinationDetail?.eta).toBe('ETA 36.43 hours');
  });
});

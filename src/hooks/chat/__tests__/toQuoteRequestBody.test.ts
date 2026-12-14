import { toQuoteRequestBody } from '../useLoadChat';

const formPayload: any = {
  action: 'quote',
  base_freight_rate: 900,
  toll_tax: 200,
  loading_charges: 0,
  unloading_charges: 0,
  driver_allowance: 50,
  other_charges: 0,
  gst_percentage: 18, // taxes amount entered in the form
  advance_percentage: 30,
  vehicle_registration_no: 'UP14AB1234',
  estimated_delivery_time_hours: 24,
  remark: 'ok',
};

describe('toQuoteRequestBody', () => {
  it('sends each entered amount once with a matching total (web field set)', () => {
    const body = toQuoteRequestBody(formPayload);
    expect(body).toMatchObject({
      action: 'quote',
      fleet_rent: 900,
      toll: 200,
      driver: 50,
      taxes: 18,
      total: 1168,
      advance_percentage: 30,
      vehicle_registration_no: 'UP14AB1234',
      estimated_delivery_time_hours: 24,
      remark: 'ok',
    });
    expect(body).not.toHaveProperty('base_freight_rate');
    expect(body).not.toHaveProperty('toll_tax');
    expect(body).not.toHaveProperty('driver_allowance');
    expect(body).not.toHaveProperty('gst_percentage');
  });

  it('leaves a decline untouched', () => {
    const decline: any = { action: 'decline', decline_reason: 'busy' };
    expect(toQuoteRequestBody(decline)).toBe(decline);
  });
});

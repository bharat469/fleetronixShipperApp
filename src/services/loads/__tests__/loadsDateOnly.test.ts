import { mapBrowseLoadItem } from '../browseLoadsMapper';
import { formatDateTimeDisplay } from '../../../helpers/dateUtils';

// GET /loads/quote-requests/received item (fields from the live API)
const item: any = {
  _id: 'qr-1',
  load_id: 'load-1',
  status: 'viewed',
  source_datetime: '2026-10-28T14:30:00+05:30',
  destination_datetime: '2026-10-31T03:01:19.110000+05:30',
};

describe('TRP-28: transporter Loads show only dates before the trip starts', () => {
  it('shows the date without a time', () => {
    const vm = mapBrowseLoadItem(item, 0, { dateOnly: true });
    expect(vm.originDate).toBe('28 Oct 2026');
    expect(vm.destinationDate).toBe('31 Oct 2026');
  });

  it('without the option (shipper) dates keep their time', () => {
    const vm = mapBrowseLoadItem(item);
    expect(vm.originDate).toBe(formatDateTimeDisplay(item.source_datetime));
  });
});

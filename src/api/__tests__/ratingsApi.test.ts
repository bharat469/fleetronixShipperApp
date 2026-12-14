import ratingsApi from '../ratingsApi';
import axiosClient from '../axiosClient';

jest.mock('../axiosClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('ratingsApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getTransporterFeedback', () => {
    it('calls GET /ratings/loads/{loadId}/transporter-feedback with encoded loadId', async () => {
      const mockResponseData = {
        success: true,
        data: {
          shipper_rating: 4,
          shipper_comment: 'Good service',
          drivers: [
            {
              driver_id: '6a5dc8a5569c4b6fa1fcc9fc',
              rating: 4,
              trip_id: '6abca11a6a8fdd30a448ebd9',
            },
          ],
        },
      };

      (axiosClient.get as jest.Mock).mockResolvedValueOnce({
        data: mockResponseData,
      });

      const result = await ratingsApi.getTransporterFeedback('load-123');

      expect(axiosClient.get).toHaveBeenCalledWith(
        '/ratings/loads/load-123/transporter-feedback'
      );
      expect(result).toEqual(mockResponseData);
    });

    it('throws error when loadId is empty', async () => {
      await expect(ratingsApi.getTransporterFeedback('')).rejects.toThrow(
        'Valid load ID is required to fetch feedback'
      );
    });
  });

  describe('submitTransporterFeedback', () => {
    it('calls POST /ratings/loads/{loadId}/transporter-feedback with correct payload', async () => {
      const mockResponseData = {
        success: true,
        message: 'Feedback submitted successfully',
      };

      (axiosClient.post as jest.Mock).mockResolvedValueOnce({
        data: mockResponseData,
      });

      const payload = {
        shipper_rating: 5,
        shipper_comment: 'Excellent coordination',
        drivers: [
          {
            driver_id: 'driver-abc',
            rating: 5,
            trip_id: 'trip-xyz',
          },
        ],
      };

      const result = await ratingsApi.submitTransporterFeedback('load-123', payload);

      expect(axiosClient.post).toHaveBeenCalledWith(
        '/ratings/loads/load-123/transporter-feedback',
        payload
      );
      expect(result).toEqual(mockResponseData);
    });

    it('throws error when loadId is empty', async () => {
      await expect(
        ratingsApi.submitTransporterFeedback('', {
          shipper_rating: 5,
          drivers: [],
        })
      ).rejects.toThrow('Valid load ID is required to submit feedback');
    });
  });
});

import { DestinationsService } from '../src/modules/destinations/destinations.service';

describe('Destination catalog creation', () => {
  it('persists location details and supported experience categories', async () => {
    const createDestination = jest.fn().mockImplementation(({ data }) => Promise.resolve(data));
    const service = new DestinationsService({ destination: { create: createDestination } } as any);

    await service.createHeadOfficeDestination('admin-1', {
      name: 'Historic City',
      countryId: 'country-1',
      stateId: 'state-1',
      cityId: 'city-1',
      timezone: 'Asia/Kolkata',
      categories: ['360', 'historical_interactive'],
      summary: 'A destination with immersive tours.',
      latitude: 25.1,
      longitude: 85.4,
      historyTimeline: [{ year: '5th century BCE', event: 'Founded' }],
      attractions: ['Ancient university'],
    });

    expect(createDestination).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        latitude: 25.1,
        longitude: 85.4,
        categories: ['360', 'historical_interactive'],
        historyTimeline: [{ year: '5th century BCE', event: 'Founded' }],
        attractions: ['Ancient university'],
      }),
    }));
  });
});
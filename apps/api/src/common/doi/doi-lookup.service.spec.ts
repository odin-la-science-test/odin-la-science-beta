import { type HttpService } from '@nestjs/axios';
import { BadRequestException } from '@nestjs/common';
import { type PinoLogger } from 'nestjs-pino';
import { of } from 'rxjs';

import { type CacheService } from '../cache/cache.service';
import { type CircuitBreakerService } from '../circuit-breaker/circuit-breaker.service';
import { DoiLookupService } from './doi-lookup.service';

describe('DoiLookupService', () => {
  let httpGet: jest.Mock;
  let service: DoiLookupService;

  beforeEach(() => {
    httpGet = jest.fn();
    const http = { get: httpGet } as unknown as HttpService;
    // Cache passes straight through to the loader (no Valkey in unit tests).
    const cache = {
      getOrSet: <T>(_k: string, loader: () => Promise<T>) => loader(),
    } as unknown as CacheService;
    // Breaker is a no-op wrapper (returns the wrapped fn as-is).
    const breaker = {
      wrap: <T extends unknown[], R>(_n: string, fn: (...a: T) => Promise<R>) => fn,
    } as unknown as CircuitBreakerService;
    const logger = { warn: jest.fn(), info: jest.fn() } as unknown as PinoLogger;
    service = new DoiLookupService(http, cache, breaker, logger);
  });

  it('rejects an invalid DOI format with 400', async () => {
    await expect(service.resolve('not-a-doi')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('resolves via Crossref (200) — parses title / authors / year / type', async () => {
    httpGet.mockReturnValueOnce(
      of({
        status: 200,
        data: {
          message: {
            title: ['CRISPR gene editing'],
            author: [{ given: 'Jennifer', family: 'Doudna' }],
            'container-title': ['Science'],
            published: { 'date-parts': [[2012]] },
            type: 'journal-article',
          },
        },
      }),
    );
    await expect(service.resolve('10.1126/science.1225829')).resolves.toMatchObject({
      doi: '10.1126/science.1225829',
      title: 'CRISPR gene editing',
      authors: ['Jennifer Doudna'],
      containerTitle: 'Science',
      published: 2012,
      type: 'journal-article',
      source: 'crossref',
    });
  });

  it('falls back to DataCite when Crossref 404s', async () => {
    httpGet.mockReturnValueOnce(of({ status: 404, data: {} })).mockReturnValueOnce(
      of({
        status: 200,
        data: {
          data: {
            attributes: {
              titles: [{ title: 'A research dataset' }],
              creators: [{ name: 'Lab X' }],
              publisher: 'Zenodo',
              publicationYear: 2021,
              types: { resourceTypeGeneral: 'Dataset' },
            },
          },
        },
      }),
    );
    await expect(service.resolve('10.5281/zenodo.123')).resolves.toMatchObject({
      title: 'A research dataset',
      authors: ['Lab X'],
      containerTitle: 'Zenodo',
      published: 2021,
      type: 'Dataset',
      source: 'datacite',
    });
  });

  it('returns null when neither Crossref nor DataCite knows the DOI', async () => {
    httpGet.mockReturnValue(of({ status: 404, data: {} }));
    await expect(service.resolve('10.9999/unknown')).resolves.toBeNull();
  });

  it('accepts a doi.org URL and normalises it to the bare DOI', async () => {
    httpGet.mockReturnValueOnce(of({ status: 200, data: { message: { title: ['T'] } } }));
    const r = await service.resolve('https://doi.org/10.1000/XyZ');
    expect(r?.doi).toBe('10.1000/xyz');
  });
});

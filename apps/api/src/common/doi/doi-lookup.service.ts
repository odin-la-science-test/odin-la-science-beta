import { HttpService } from '@nestjs/axios';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { firstValueFrom } from 'rxjs';

import { CacheService } from '../cache/cache.service';
import { CircuitBreakerService } from '../circuit-breaker/circuit-breaker.service';

// AgDR-LOCAL-0019 — DOI resolution moved OFF the browser (which called
// api.crossref.org directly, #286) and onto a backend adapter: Crossref REST
// (anonymous polite-pool) primary, DataCite fallback on 404, both behind the
// paved-road axios (AgDR-0052) + Opossum circuit-breaker (AgDR-0073) + a 24h
// Valkey cache (AgDR-0091 — DOI metadata is effectively immutable post-publish).

const DOI_REGEX = /^10\.\d{4,}\/\S+$/;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// Polite-pool identification (Crossref docs) — no auth, just better rate limits.
const POLITE_MAILTO = 'tech@ols.eu';
const HTTP_TIMEOUT_MS = 6000;

/** The CSL-JSON subset OLS surfaces to pre-fill a bibliographic reference. */
export interface ResolvedReference {
  doi: string;
  title: string | null;
  /** "Given Family" display names, in author order. */
  authors: string[];
  /** Journal (Crossref) or publisher (DataCite). */
  containerTitle: string | null;
  /** Publication year. */
  published: number | null;
  /** CSL/DataCite work type (e.g. journal-article, dataset). */
  type: string | null;
  source: 'crossref' | 'datacite';
}

type Loader = (doi: string) => Promise<ResolvedReference | null>;

@Injectable()
export class DoiLookupService {
  private readonly crossref: Loader;
  private readonly datacite: Loader;

  constructor(
    private readonly http: HttpService,
    private readonly cache: CacheService,
    breaker: CircuitBreakerService,
    @InjectPinoLogger(DoiLookupService.name)
    private readonly logger: PinoLogger,
  ) {
    // Wrap each upstream in its own named breaker so a Crossref outage opens
    // independently of DataCite.
    this.crossref = breaker.wrap('doi-crossref', (doi) => this.fetchCrossref(doi), {
      timeout: HTTP_TIMEOUT_MS,
    });
    this.datacite = breaker.wrap('doi-datacite', (doi) => this.fetchDataCite(doi), {
      timeout: HTTP_TIMEOUT_MS,
    });
  }

  /**
   * Resolve a DOI to a bibliographic-reference subset, or null if neither
   * Crossref nor DataCite knows it (the user then fills the form manually).
   * Accepts a bare DOI or a `https://doi.org/…` URL. Cached 24h.
   */
  async resolve(doi: string): Promise<ResolvedReference | null> {
    const clean = doi
      .trim()
      .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
      .toLowerCase();
    if (!DOI_REGEX.test(clean)) {
      throw new BadRequestException('Invalid DOI format');
    }
    return this.cache.getOrSet(`doi:${clean}`, () => this.lookup(clean), CACHE_TTL_MS);
  }

  /** Crossref first, DataCite on miss; a breaker-open/error on one falls through. */
  private async lookup(doi: string): Promise<ResolvedReference | null> {
    for (const [name, load] of [
      ['crossref', this.crossref],
      ['datacite', this.datacite],
    ] as const) {
      try {
        const hit = await load(doi);
        if (hit) return hit;
      } catch (err) {
        this.logger.warn(`DOI ${name} lookup failed for ${doi}: ${String(err)}`);
      }
    }
    return null;
  }

  private async fetchCrossref(doi: string): Promise<ResolvedReference | null> {
    const url = `https://api.crossref.org/works/${encodeURIComponent(doi)}?mailto=${POLITE_MAILTO}`;
    const resp = await firstValueFrom(
      this.http.get<{ message?: CrossrefWork }>(url, {
        validateStatus: (s) => s === 200 || s === 404,
      }),
    );
    const m = resp.status === 200 ? resp.data?.message : undefined;
    if (!m) return null;
    const year =
      m.published?.['date-parts']?.[0]?.[0] ??
      m['published-print']?.['date-parts']?.[0]?.[0] ??
      m['published-online']?.['date-parts']?.[0]?.[0] ??
      null;
    return {
      doi,
      title: firstOf(m.title),
      authors: (m.author ?? [])
        .map((a) => [a.given, a.family].filter(Boolean).join(' ').trim())
        .filter(Boolean),
      containerTitle: firstOf(m['container-title']),
      published: typeof year === 'number' ? year : null,
      type: m.type ?? null,
      source: 'crossref',
    };
  }

  private async fetchDataCite(doi: string): Promise<ResolvedReference | null> {
    const url = `https://api.datacite.org/dois/${encodeURIComponent(doi)}`;
    const resp = await firstValueFrom(
      this.http.get<{ data?: { attributes?: DataCiteAttributes } }>(url, {
        validateStatus: (s) => s === 200 || s === 404,
      }),
    );
    const a = resp.status === 200 ? resp.data?.data?.attributes : undefined;
    if (!a) return null;
    return {
      doi,
      title: a.titles?.[0]?.title ?? null,
      authors: (a.creators ?? [])
        .map((c) => c.name ?? [c.givenName, c.familyName].filter(Boolean).join(' ').trim())
        .filter((n): n is string => Boolean(n)),
      containerTitle: a.publisher ?? null,
      published: typeof a.publicationYear === 'number' ? a.publicationYear : null,
      type: a.types?.resourceTypeGeneral ?? null,
      source: 'datacite',
    };
  }
}

function firstOf(v: string[] | undefined): string | null {
  return v?.[0] ?? null;
}

interface CrossrefDate {
  'date-parts'?: number[][];
}
interface CrossrefWork {
  title?: string[];
  author?: { given?: string; family?: string }[];
  'container-title'?: string[];
  published?: CrossrefDate;
  'published-print'?: CrossrefDate;
  'published-online'?: CrossrefDate;
  type?: string;
}
interface DataCiteAttributes {
  titles?: { title?: string }[];
  creators?: { name?: string; givenName?: string; familyName?: string }[];
  publisher?: string;
  publicationYear?: number;
  types?: { resourceTypeGeneral?: string };
}

import { HttpService } from '@nestjs/axios';
import { Injectable, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { XMLParser } from 'fast-xml-parser';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { firstValueFrom } from 'rxjs';

export interface CasUserInfo {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
}

interface CasXmlResponse {
  serviceResponse?: {
    authenticationFailure?: unknown;
    authenticationSuccess?: {
      user?: string;
      attributes?: {
        uid?: string;
        mail?: string;
        givenName?: string;
        sn?: string;
      };
    };
  };
}

// fast-xml-parser returns `any`; narrow it to our all-optional shape via an
// object check (the deep field reads below are all optional-chained anyway).
function isCasXmlResponse(value: unknown): value is CasXmlResponse {
  return typeof value === 'object' && value !== null;
}

@Injectable()
export class CasClient {
  private readonly parser = new XMLParser({
    ignoreAttributes: true,
    removeNSPrefix: true,
  });

  constructor(
    @InjectPinoLogger(CasClient.name)
    private readonly logger: PinoLogger,
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  async validateTicket(ticket: string, serviceUrl: string): Promise<CasUserInfo> {
    const casServer = this.config.get<string>('CAS_SERVER_URL');
    if (!casServer) {
      this.logger.error('Missing required env var: CAS_SERVER_URL');
      throw new InternalServerErrorException('Missing CAS configuration (CAS_SERVER_URL)');
    }

    const url = `${casServer}/serviceValidate?ticket=${encodeURIComponent(
      ticket,
    )}&service=${encodeURIComponent(serviceUrl)}`;

    let xml: string;
    try {
      const response = await firstValueFrom(this.http.get<string>(url, { responseType: 'text' }));
      xml = response.data;
    } catch (err) {
      this.logger.error('CAS serviceValidate failed', err);
      throw new InternalServerErrorException('CAS ticket validation failed');
    }

    let parsed: CasXmlResponse;
    try {
      const raw: unknown = this.parser.parse(xml);
      parsed = isCasXmlResponse(raw) ? raw : {};
    } catch (err) {
      this.logger.error('CAS XML parse failed', err);
      throw new InternalServerErrorException('Invalid CAS response (unparseable XML)');
    }

    const response = parsed?.serviceResponse;
    const failure = response?.authenticationFailure;
    if (failure) {
      this.logger.warn(`CAS authentication failure: ${JSON.stringify(failure)}`);
      throw new UnauthorizedException('Invalid CAS ticket');
    }

    const success = response?.authenticationSuccess;
    if (!success) {
      throw new UnauthorizedException('Unexpected CAS response');
    }

    const user = success.user;
    const attributes = success.attributes ?? {};
    const uid = attributes.uid ?? user ?? '';
    const email = attributes.mail ?? '';
    const firstName = attributes.givenName ?? '';
    const lastName = attributes.sn ?? '';

    if (!email || !uid) {
      throw new UnauthorizedException('Missing CAS attributes (uid/mail required)');
    }

    return { uid, email, firstName, lastName };
  }
}

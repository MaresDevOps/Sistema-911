import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type ReverseAddress = {
  municipio: string;
  colonia: string;
  calle: string;
  numero: string;
  codigo_postal: string;
  referencia: string;
};

@Injectable()
export class GeocodingService {
  private readonly cache = new Map<
    string,
    { expiresAt: number; address: ReverseAddress }
  >();
  private lastRequestAt = 0;
  private queue = Promise.resolve();

  constructor(private readonly config: ConfigService) {}

  async reverse(lat: unknown, lon: unknown): Promise<ReverseAddress> {
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      throw new BadRequestException('Coordenadas inválidas');
    }

    const key = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.address;

    const address = await this.enqueueLookup(latitude, longitude);
    this.cache.set(key, { address, expiresAt: Date.now() + 15 * 60 * 1000 });
    return address;
  }

  private enqueueLookup(
    latitude: number,
    longitude: number,
  ): Promise<ReverseAddress> {
    const task = this.queue.then(async () => {
      const elapsed = Date.now() - this.lastRequestAt;
      if (elapsed < 1000)
        await new Promise((resolve) => setTimeout(resolve, 1000 - elapsed));
      this.lastRequestAt = Date.now();
      return this.lookup(latitude, longitude);
    });
    this.queue = task.then(
      () => undefined,
      () => undefined,
    );
    return task;
  }

  private async lookup(
    latitude: number,
    longitude: number,
  ): Promise<ReverseAddress> {
    const baseUrl = this.config.get<string>(
      'NOMINATIM_BASE_URL',
      'https://nominatim.openstreetmap.org',
    );
    const url = new URL('/reverse', baseUrl);
    url.search = new URLSearchParams({
      format: 'jsonv2',
      lat: String(latitude),
      lon: String(longitude),
      addressdetails: '1',
      zoom: '18',
      'accept-language': 'es-MX,es',
    }).toString();

    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          'User-Agent': this.config.get<string>(
            'NOMINATIM_USER_AGENT',
            'Sistema911-CAD/1.0 (reverse-geocoding)',
          ),
        },
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new BadGatewayException(
        'No se pudo consultar la dirección de las coordenadas',
      );
    }
    if (!response.ok)
      throw new BadGatewayException(
        'El servicio de dirección no está disponible',
      );

    const payload: any = await response.json();
    const source = payload?.address || {};
    return {
      municipio: this.first(
        source.city_district,
        source.municipality,
        source.city,
        source.town,
        source.village,
        source.county,
        source.state_district,
      ),
      colonia: this.first(
        source.neighbourhood,
        source.suburb,
        source.quarter,
        source.city_block,
        source.residential,
      ),
      calle: this.first(
        source.road,
        source.pedestrian,
        source.footway,
        source.path,
      ),
      numero: this.first(source.house_number),
      codigo_postal: this.first(source.postcode),
      referencia:
        typeof payload?.display_name === 'string'
          ? payload.display_name.slice(0, 255)
          : '',
    };
  }

  private first(...values: unknown[]): string {
    return (
      values
        .find((value) => typeof value === 'string' && value.trim())
        ?.toString()
        .trim() || ''
    );
  }
}

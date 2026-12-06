import type { SuspensionConnectionOptionDto } from '../../domain/dto/suspension-process.dto';

export interface RawSuspensionConnectionLookupItem {
  connectionId: string;
  clientId: string;
  clientName?: string | null;
  connectionCadastralKey?: string | null;
  connectionMeterNumber?: string | null;
  connectionMeterNumberCurrent?: string | null;
  connectionSector?: string | number | null;
  connectionAccount?: string | number | null;
  connectionAddress?: string | null;
  connectionRateName?: string | null;
  connectionStatus?: string | null;
}

export function isHttpNotFoundError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const errObj = error as {
    response?: { status?: number };
    status?: number;
    statusCode?: number;
  };
  return (
    errObj.response?.status === 404 ||
    errObj.status === 404 ||
    errObj.statusCode === 404
  );
}

export function mapRawSuspensionConnectionOption(
  item: RawSuspensionConnectionLookupItem,
): SuspensionConnectionOptionDto {
  return {
    connectionId: item.connectionId,
    clientId: item.clientId,
    clientName: item.clientName ?? null,
    cadastralKey: item.connectionCadastralKey || item.connectionId,
    meterNumber:
      item.connectionMeterNumberCurrent ?? item.connectionMeterNumber ?? null,
    sector:
      item.connectionSector !== undefined && item.connectionSector !== null
        ? String(item.connectionSector)
        : null,
    account:
      item.connectionAccount !== undefined && item.connectionAccount !== null
        ? String(item.connectionAccount)
        : null,
    address: item.connectionAddress ?? null,
    rateName: item.connectionRateName ?? null,
    status: item.connectionStatus ?? null,
  };
}

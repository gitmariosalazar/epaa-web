import type { PendingReading } from './PendingReading';

/**
 * Domain models for grouped client bills and invoice history.
 *
 * Clean Architecture: Domain layer — zero React, UI, or HTTP dependencies.
 */

export interface ClientPendingBillGroup {
  cadastralKey: string;
  address: string;
  rate: string;
  clientName: string;
  clientId: string;
  bills: PendingReading[];
  totalGeneral: number;
  totalEpaa: number;
  totalTrash: number;
  totalImprovements: number;
  totalToPay: number;
}

export interface ClientHistoryInvoiceGroup {
  cadastralKey: string;
  address: string;
  rate: string;
  clientName: string;
  clientId: string;
  invoices: PendingReading[];
  totalGeneral: number;
  totalEpaa: number;
  totalTrash: number;
  totalImprovements: number;
  totalPaid: number;
}

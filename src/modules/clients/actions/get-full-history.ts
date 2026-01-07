'use server'

import { getClientPayments } from "@/modules/payments/queries/get-client-payments"
import { getClientSessions } from "@/modules/sessions/queries/get-client-sessions"

/**
 * Fetches the FULL list of payments for a client.
 * Intended for client-side expansion of the history list.
 * 
 * NO CACHE: This data is highly dynamic and requested infrequently.
 */
export async function getFullClientPaymentsAction(clientId: string) {
  // TODO: Add auth/permission check here if not globally handled
  return await getClientPayments(clientId) // No limit
}

/**
 * Fetches the FULL list of sessions for a client.
 * Intended for client-side expansion of the history list.
 * 
 * NO CACHE: This data is highly dynamic and requested infrequently.
 */
export async function getFullClientSessionsAction(clientId: string) {
  // TODO: Add auth/permission check here if not globally handled
  return await getClientSessions(clientId) // No limit
}

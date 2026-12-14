import { getContainer } from "../ioc/IOCSetup";
import { ZendeskJwtResponse } from "../http/protocol";

/**
 * Mint a Zendesk JWT for the current user via the player-rest-service endpoint.
 *
 * The JWT is short-lived (~10 minutes) and signed by the backend with the
 * operator-specific Zendesk shared secret. On non-2xx responses this rejects
 * with the underlying Axios error so callers can decide how to degrade — the
 * Zendesk widget catches and falls back to guest/anonymous mode.
 *
 * @throws when the request fails (network, 4xx, 5xx) or the response is missing a token.
 */
export async function fetchZendeskJwt(): Promise<string> {
  const httpService = getContainer().getHttpService();
  const response = await httpService.post<ZendeskJwtResponse, undefined>("/user/zendesk/jwt", undefined);
  if (!response?.token) {
    throw new Error("Zendesk JWT response missing token");
  }
  return response.token;
}

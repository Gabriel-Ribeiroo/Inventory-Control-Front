/**
 * Base URL of the InventoryControl API (the "https" profile in the back-end's launchSettings.json).
 * Uses HTTPS directly: the HTTP port answers with a 307 redirect (UseHttpsRedirection),
 * and the browser fails CORS on a redirect to another origin.
 */
export const API_URL = 'https://localhost:7071'

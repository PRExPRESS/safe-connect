import { contactsStorage } from '@/utils/contactsStorage';
import * as SMS from 'expo-sms';

/**
 * Geographic coordinates used for building SOS messages.
 * @property latitude - Latitude component in decimal degrees.
 * @property longitude - Longitude component in decimal degrees.
 */
export type Coordinates = { latitude: number; longitude: number };

/**
 * Builds a shareable Google Maps link from coordinates.
 * @param latitude - Latitude in decimal degrees.
 * @param longitude - Longitude in decimal degrees.
 * @returns URL to open the location in Google Maps.
 */
function buildGoogleMapsLink({ latitude, longitude }: Coordinates): string {
  return `https://maps.google.com/?q=${latitude},${longitude}`;
}

/**
 * Constructs the SOS message body with an optional custom prefix and Google Maps link.
 * @param coords - Location coordinates to embed in the message.
 * @param customPrefix - Optional custom prefix; defaults to a standard SOS text.
 * @returns A multi-line message including the prefix and location link.
 */
export function buildSosMessage(coords: Coordinates, customPrefix?: string): string {
  const prefix = customPrefix?.trim() || 'SOS! I need help. Please check my location:';
  const link = buildGoogleMapsLink(coords);
  return `${prefix}\n${link}`;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, '').replace(/[^+\d]/g, '');
}

/**
 * Prepares and opens the SMS composer with recipients and the SOS message.
 * - Uses Expo SMS; requires user interaction to send.
 * @param coords - Location coordinates for the Google Maps link.
 * @param customPrefix - Optional message prefix.
 * @returns Result indicating whether sending occurred and any error.
 */
export async function sendSosToContacts(coords: Coordinates, customPrefix?: string): Promise<{ sent: boolean; recipients: string[]; error?: string }>{
  const isAvailable = await SMS.isAvailableAsync();
  if (!isAvailable) {
    return { sent: false, recipients: [], error: 'SMS is not available on this device.' };
  }

  // Get contact phone numbers
  const contacts = contactsStorage.getContacts();
  const recipients = contacts.map(c => normalizePhone(c.phone)).filter(Boolean);
  if (recipients.length === 0) {
    return { sent: false, recipients: [], error: 'No contacts with valid phone numbers found.' };
  }

  const message = buildSosMessage(coords, customPrefix);

  try {
    const { result } = await SMS.sendSMSAsync(recipients, message);
    return { sent: result === 'sent', recipients };
  } catch (e: any) {
    return { sent: false, recipients, error: e?.message || 'Failed to send SOS messages.' };
  }
}

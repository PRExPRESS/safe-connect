/**
 * SMS Service for SafeConnect Emergency Messages
 * 
 * This service uses react-native-sms which opens the native SMS composer
 * with pre-filled recipients and message. This provides better user privacy
 * and follows platform guidelines compared to silent background SMS sending.
 * 
 * The user can review the message before sending and gets immediate feedback
 * about the send status.
 */

import { contactsStorage } from '@/utils/contactsStorage';
import { PermissionsAndroid, Platform } from 'react-native';
import SendSMS from 'react-native-sms';
import { buildSosMessage } from './sosService';
/**
 * Geographic coordinates used for building SOS messages.
 * @property latitude - Latitude component in decimal degrees.
 * @property longitude - Longitude component in decimal degrees.
 */
export type Coordinates = { latitude: number; longitude: number };

export async function canAutoSendSms(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // For Android, check READ_SMS permission (required for callback status)
    const has = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);
    if (has) return true;
    const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_SMS, {
      title: 'Read SMS Permission',
      message: 'SafeConnect needs permission to monitor SMS status for emergency messages.',
      buttonPositive: 'Allow',
    });
    return status === PermissionsAndroid.RESULTS.GRANTED;
  }
  // iOS doesn't require special permissions for SMS composer
  return true;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, '').replace(/[^+\d]/g, '');
}

export async function sendSosSms(coords: Coordinates, prefix?: string): Promise<{ completed: boolean; cancelled: boolean; error: boolean }> {
  const granted = await canAutoSendSms();
  if (!granted) {
    throw new Error('SMS permission not granted');
  }

  const contacts = contactsStorage.getContacts();
  const recipients = contacts.map(c => normalizePhone(c.phone)).filter(Boolean);
  if (recipients.length === 0) {
    throw new Error('No contacts with valid phone numbers found');
  }

  const message = buildSosMessage(coords, prefix);

  return new Promise((resolve, reject) => {
    try {
      SendSMS.send({
        body: message,
        recipients: recipients,
        successTypes: ['sent', 'queued'],
        allowAndroidSendWithoutReadPermission: true
      }, (completed: boolean, cancelled: boolean, error: boolean) => {
        resolve({ completed, cancelled, error });
      });
    } catch (e: any) {
      reject(new Error(`Failed to send SOS SMS: ${e?.message || 'Unknown error'}`));
    }
  });
}

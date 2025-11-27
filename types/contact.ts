/**
 * Type definitions for contacts
 */

export interface Contact {
  id: string;
  name: string;
  phone: string;
  relation?: string;
}

export type ContactRelation = 'Family' | 'Friend' | 'Colleague' | 'Other';

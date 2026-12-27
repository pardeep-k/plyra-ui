import { InjectionToken } from '@angular/core';

/** Every built-in string. Provide `KL_MESSAGES` with your own object to translate them. */
export const KL_DEFAULT_MESSAGES = {
  close: 'Close',
  dismiss: 'Dismiss',
  cancel: 'Cancel',
  confirm: 'Confirm',
  clear: 'Clear',
  remove: 'Remove',
  loading: 'Loading',
  noResults: 'No matches',
  required: 'required',
  optional: 'optional',
  previous: 'Previous',
  next: 'Next',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  openCalendar: 'Choose a date',
  showOptions: 'Show options',
  moreActions: 'More actions',
  selectAll: 'Select all rows',
  selectRow: 'Select row',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
};
export type KlMessages = typeof KL_DEFAULT_MESSAGES;
export const KL_MESSAGES = new InjectionToken<KlMessages>('KL_MESSAGES', {
  providedIn: 'root',
  factory: () => KL_DEFAULT_MESSAGES,
});

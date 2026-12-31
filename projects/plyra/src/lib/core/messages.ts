import { InjectionToken } from '@angular/core';

/** Every built-in string. Provide `PL_MESSAGES` with your own object to translate them. */
export const PL_DEFAULT_MESSAGES = {
  close: 'Close',
  dismiss: 'Dismiss',
  cancel: 'Cancel',
  confirm: 'Confirm',
  clear: 'Clear',
  remove: 'Remove',
  loading: 'Loading',
  done: 'Done',
  failed: 'Failed',
  actionFailed: 'That did not work. Try again.',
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
export type PlMessages = typeof PL_DEFAULT_MESSAGES;
export const PL_MESSAGES = new InjectionToken<PlMessages>('PL_MESSAGES', {
  providedIn: 'root',
  factory: () => PL_DEFAULT_MESSAGES,
});

/**
 * Utility functions for date handling
 */

/**
 * Get today's date in YYYY-MM-DD format
 */
export const getTodayString = (): string => {
  const today = new Date();
  return today.toISOString().split('T')[0];
};

/**
 * Get a date 365 days from today in YYYY-MM-DD format
 */
export const get365DaysFromTodayString = (): string => {
  const today = new Date();
  const futureDate = new Date(today);
  futureDate.setDate(today.getDate() + 1);
  return futureDate.toISOString().split('T')[0];
};

/**
 * Get default date range (today to 365 days from today)
 */
export const getDefaultDateRange = (): { startDate: string; endDate: string } => {
  return {
    startDate: getTodayString(),
    endDate: get365DaysFromTodayString()
  };
};

/**
 * Format a date object to YYYY-MM-DD string
 */
export const formatDateToString = (date: Date): string => {
  return date.toISOString().split('T')[0];
};

/**
 * Parse a date string to Date object
 */
export const parseStringToDate = (dateString: string): Date => {
  return new Date(dateString);
};

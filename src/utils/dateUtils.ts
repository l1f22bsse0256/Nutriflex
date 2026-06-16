/** Local calendar date as YYYY-MM-DD (UTC slice — matches backend daily-state keys). */
export function todayDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/** Monday = 0 … Sunday = 6 (matches WeekDayPicker). */
export function todayDietDayIndex(date = new Date()) {
  const dow = date.getDay();
  return dow === 0 ? 6 : dow - 1;
}

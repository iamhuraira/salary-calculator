/** Standard hours used to derive the hourly base rate from base salary. */
export const STANDARD_BASE_HOURS = 160;

/** Each public or emergency holiday reduces base hours by this amount. */
export const HOURS_PER_HOLIDAY = 8;

/** Upwork platform fee deducted from gross earnings. */
export const UPWORK_FEE_RATE = 0.1;

export interface SalaryInputs {
  totalWorkedHours: number;
  baseSalary: number;
  publicHolidays: number;
  emergencyHolidays: number;
  publicHolidayWorkedHours: number;
  upworkEarningsUsd: number;
  exchangeRate: number;
}

export interface SalaryBreakdown {
  totalWorkedHours: number;
  baseHours: number;
  effectiveBaseHours: number;
  holidayHoursOff: number;
  publicHolidays: number;
  emergencyHolidays: number;
  publicHolidayWorkedHours: number;
  baseSalary: number;
  hourlyBaseRate: number;
  overtimeRatePerHour: number;
  publicHolidayHoursOff: number;
  emergencyHolidayHoursOff: number;
  publicHolidayRatePerHour: number;
  publicHolidayPay: number;
  overtimeHours: number;
  overtimePay: number;
  totalSalary: number;
  totalInDollars: number;
  upworkEarningsUsd: number;
  upworkFeeUsd: number;
  upworkNetUsd: number;
  grandTotalUsd: number;
  grandTotalLocal: number;
  formulas: {
    hourlyBaseRate: string;
    effectiveBaseHours: string;
    publicHolidayPay: string;
    overtimeHours: string;
    overtimePay: string;
    totalSalary: string;
    totalInDollars: string;
    upworkFee: string;
    upworkNet: string;
    grandTotalUsd: string;
    grandTotalLocal: string;
  };
}

/** Clamp invalid or negative numeric input to a safe non-negative value. */
export function sanitizeInput(value: number, fallback = 0): number {
  if (!Number.isFinite(value) || value < 0) {
    return fallback;
  }
  return value;
}

/**
 * Pure salary calculation from validated inputs.
 * - Hourly base rate = base salary ÷ 160
 * - Effective base hours = base hours − (public holidays × 8) − (emergency holidays × 8)
 * - Public holiday work is paid at 2× the hourly base rate
 * - Overtime (regular hours above effective base) is paid at 1.5× the hourly base rate
 */
export function calculateSalary(inputs: SalaryInputs): SalaryBreakdown {
  const totalWorkedHours = sanitizeInput(inputs.totalWorkedHours);
  const baseSalary = sanitizeInput(inputs.baseSalary, 160000);
  const baseHours = STANDARD_BASE_HOURS;
  const publicHolidays = sanitizeInput(inputs.publicHolidays);
  const emergencyHolidays = sanitizeInput(inputs.emergencyHolidays);
  const publicHolidayWorkedHours = sanitizeInput(inputs.publicHolidayWorkedHours);
  const upworkEarningsUsd = sanitizeInput(inputs.upworkEarningsUsd);
  const exchangeRate = sanitizeInput(inputs.exchangeRate, 278.7);

  const hourlyBaseRate = baseSalary / STANDARD_BASE_HOURS;
  const overtimeRatePerHour = hourlyBaseRate * 1.5;

  const publicHolidayHoursOff = publicHolidays * HOURS_PER_HOLIDAY;
  const emergencyHolidayHoursOff = emergencyHolidays * HOURS_PER_HOLIDAY;
  const holidayHoursOff = publicHolidayHoursOff + emergencyHolidayHoursOff;
  const effectiveBaseHours = Math.max(0, baseHours - holidayHoursOff);
  const publicHolidayRatePerHour = hourlyBaseRate * 2;
  const publicHolidayPay = publicHolidayWorkedHours * publicHolidayRatePerHour;

  const regularHours = Math.max(0, totalWorkedHours - publicHolidayWorkedHours);
  const overtimeHours = Math.max(0, regularHours - effectiveBaseHours);
  const overtimePay = overtimeHours * overtimeRatePerHour;

  const totalSalary = baseSalary + publicHolidayPay + overtimePay;
  const totalInDollars = exchangeRate > 0 ? totalSalary / exchangeRate : 0;

  const upworkFeeUsd = upworkEarningsUsd * UPWORK_FEE_RATE;
  const upworkNetUsd = upworkEarningsUsd - upworkFeeUsd;
  const grandTotalUsd = totalInDollars + upworkNetUsd;
  const grandTotalLocal = totalSalary + upworkNetUsd * exchangeRate;

  const holidayBreakdown = [
    publicHolidays > 0 ? `${formatNumber(publicHolidays)} public × ${HOURS_PER_HOLIDAY}` : null,
    emergencyHolidays > 0
      ? `${formatNumber(emergencyHolidays)} emergency × ${HOURS_PER_HOLIDAY}`
      : null,
  ]
    .filter(Boolean)
    .join(" + ");

  const effectiveBaseFormula =
    holidayHoursOff > 0
      ? `${formatNumber(baseHours)} − (${holidayBreakdown}) = ${formatNumber(effectiveBaseHours)} hrs`
      : `${formatNumber(baseHours)} hrs (no holidays)`;

  return {
    totalWorkedHours,
    baseHours,
    effectiveBaseHours,
    holidayHoursOff,
    publicHolidays,
    emergencyHolidays,
    publicHolidayWorkedHours,
    baseSalary,
    hourlyBaseRate,
    overtimeRatePerHour,
    publicHolidayHoursOff,
    emergencyHolidayHoursOff,
    publicHolidayRatePerHour,
    publicHolidayPay,
    overtimeHours,
    overtimePay,
    totalSalary,
    totalInDollars,
    upworkEarningsUsd,
    upworkFeeUsd,
    upworkNetUsd,
    grandTotalUsd,
    grandTotalLocal,
    formulas: {
      hourlyBaseRate: `${formatNumber(baseSalary)} ÷ ${STANDARD_BASE_HOURS} = ${formatNumber(hourlyBaseRate, 2)} /hr`,
      effectiveBaseHours: effectiveBaseFormula,
      publicHolidayPay: `${formatNumber(publicHolidayWorkedHours)} hrs × 2 × ${formatNumber(hourlyBaseRate, 2)} = ${formatNumber(publicHolidayPay)}`,
      overtimeHours: `${formatNumber(regularHours)} − ${formatNumber(effectiveBaseHours)} = ${formatNumber(overtimeHours)} hrs`,
      overtimePay: `${formatNumber(overtimeHours)} hrs × ${formatNumber(overtimeRatePerHour, 2)} = ${formatNumber(overtimePay)}`,
      totalSalary: `${formatNumber(baseSalary)} + ${formatNumber(publicHolidayPay)} + ${formatNumber(overtimePay)} = ${formatNumber(totalSalary)}`,
      totalInDollars: `${formatNumber(totalSalary)} ÷ ${formatNumber(exchangeRate, 1)} = $${formatNumber(totalInDollars, 2)}`,
      upworkFee: `$${formatNumber(upworkEarningsUsd, 2)} × ${UPWORK_FEE_RATE * 100}% = $${formatNumber(upworkFeeUsd, 2)}`,
      upworkNet: `$${formatNumber(upworkEarningsUsd, 2)} − $${formatNumber(upworkFeeUsd, 2)} = $${formatNumber(upworkNetUsd, 2)}`,
      grandTotalUsd: `$${formatNumber(totalInDollars, 2)} + $${formatNumber(upworkNetUsd, 2)} = $${formatNumber(grandTotalUsd, 2)}`,
      grandTotalLocal: `${formatNumber(totalSalary)} + ($${formatNumber(upworkNetUsd, 2)} × ${formatNumber(exchangeRate, 1)}) = ${formatNumber(grandTotalLocal)}`,
    },
  };
}

/** Format a number with thousands separators. */
export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Compact display for large amounts (e.g. 218500 → "218.5K"). */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return formatNumber(value, value % 1 !== 0 ? 2 : 0);
}

/** Format holiday days, keeping decimals when needed (e.g. 1.5). */
export function formatDays(days: number): string {
  return Number.isInteger(days) ? String(days) : days.toFixed(1);
}

/** Summary-style amount (e.g. 213500 → "213.5K", 160000 → "160K"). */
export function formatSummaryK(value: number): string {
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}K` : `${parseFloat(k.toFixed(1))}K`;
  }
  return formatNumber(value);
}

/** Short rate for summary (e.g. 2000 → "2k"). */
export function formatRateShort(value: number): string {
  if (value >= 1000 && value % 1000 === 0) {
    return `${value / 1000}k`;
  }
  return formatNumber(value);
}

/** Generate a plain-text salary summary for sharing. */
export function generateSalarySummary(b: SalaryBreakdown): string {
  const lines: string[] = [];

  lines.push(`Total Worked Hour ${formatNumber(b.totalWorkedHours)}hr`);
  lines.push("");

  if (b.emergencyHolidays > 0) {
    lines.push(
      `Emergency Leave ${formatDays(b.emergencyHolidays)}days = ${formatNumber(b.emergencyHolidayHoursOff)}hr`,
    );
  }
  if (b.publicHolidays > 0) {
    lines.push(
      `Public Holiday = ${formatDays(b.publicHolidays)}days = ${formatNumber(b.publicHolidayHoursOff)}hr`,
    );
  }
  if (b.emergencyHolidays > 0 || b.publicHolidays > 0) {
    lines.push("");
  }

  const baseSalaryLine =
    b.holidayHoursOff > 0
      ? `Base Salary : ${b.baseHours}hr - ${formatNumber(b.holidayHoursOff)}hr = ${formatNumber(b.effectiveBaseHours)}hr = ${formatSummaryK(b.baseSalary)}`
      : `Base Salary : ${b.baseHours}hr = ${formatSummaryK(b.baseSalary)}`;
  lines.push(baseSalaryLine);
  lines.push("");

  if (b.publicHolidayWorkedHours > 0) {
    lines.push(
      `Public Holiday Overtime = ${formatNumber(b.publicHolidayWorkedHours)}hr = ${formatNumber(b.publicHolidayWorkedHours)}*${formatRateShort(b.publicHolidayRatePerHour)} = ${formatSummaryK(b.publicHolidayPay)}`,
    );
    lines.push("");
  }

  if (b.overtimeHours > 0) {
    const phDeduction =
      b.publicHolidayWorkedHours > 0
        ? ` - ${formatNumber(b.publicHolidayWorkedHours)}hr`
        : "";
    lines.push(
      `Total Overtime = ${formatNumber(b.totalWorkedHours)}hr - ${formatNumber(b.effectiveBaseHours)}${phDeduction} = ${formatNumber(b.overtimeHours)}hr`,
    );
    lines.push(
      `overtime working hour = ${formatNumber(b.overtimeHours)}hr = ${formatNumber(b.overtimeHours)}*${formatNumber(b.overtimeRatePerHour)} = ${formatSummaryK(b.overtimePay)}`,
    );
    lines.push("");
  }

  lines.push(`Total Salary = ${formatSummaryK(b.totalSalary)}`);
  lines.push(`In Dollars = ${Math.round(b.totalInDollars)}$`);
  lines.push("");

  if (b.upworkEarningsUsd > 0) {
    lines.push(
      `Upwork Earning: ${Math.round(b.upworkEarningsUsd)}$ - ${Math.round(b.upworkFeeUsd)}$ Upwork Fee = ${Math.round(b.upworkNetUsd)}$`,
    );
    lines.push("");
  }

  lines.push(`Total Dollars = ${Math.round(b.grandTotalUsd)}$`);

  return lines.join("\n");
}

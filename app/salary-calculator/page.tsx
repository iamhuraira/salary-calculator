"use client";

import { useMemo, useState } from "react";
import {
  calculateSalary,
  formatCompact,
  formatNumber,
  generateSalarySummary,
  HOURS_PER_HOLIDAY,
  sanitizeInput,
  STANDARD_BASE_HOURS,
  type SalaryInputs,
} from "@/lib/salary-calculator";

const DEFAULTS: SalaryInputs = {
  totalWorkedHours: 160,
  baseSalary: 160000,
  publicHolidays: 0,
  emergencyHolidays: 0,
  publicHolidayWorkedHours: 0,
  upworkEarningsUsd: 0,
  exchangeRate: 278.7,
};

interface SectionProps {
  number: number;
  title: string;
  columns?: 2 | 3;
  children: React.ReactNode;
}

function Section({ number, title, columns = 2, children }: SectionProps) {
  const gridCols =
    columns === 3
      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
      : "grid-cols-1 sm:grid-cols-2";

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white">
          {number}
        </span>
        <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      </div>
      <div className={`grid gap-4 ${gridCols}`}>{children}</div>
    </div>
  );
}

interface InputFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  step?: string;
}

function InputField({ id, label, value, onChange, unit, step = "1" }: InputFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          min="0"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-4 pr-16 text-slate-900 shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
        />
        {unit && (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

function parseInput(raw: string, fallback: number): number {
  if (raw.trim() === "") return fallback;
  const parsed = Number(raw);
  return sanitizeInput(parsed, fallback);
}

function SummaryPanel({ text }: { text: string }) {
  return (
    <div className="text-sm leading-relaxed">
      {text.split("\n").map((line, i) => {
        if (line === "") return <div key={i} className="h-3" />;
        const isHighlight =
          line.startsWith("Total Salary") ||
          line.startsWith("Total Dollars") ||
          line.startsWith("In Dollars");
        const isSection =
          line.startsWith("Base Salary") ||
          line.startsWith("Public Holiday Overtime") ||
          line.startsWith("Total Overtime") ||
          line.startsWith("overtime working") ||
          line.startsWith("Upwork Earning");
        return (
          <p
            key={i}
            className={
              isHighlight
                ? "font-bold text-teal-800"
                : isSection
                  ? "font-medium text-slate-800"
                  : "text-slate-600"
            }
          >
            {line}
          </p>
        );
      })}
    </div>
  );
}

export default function SalaryCalculatorPage() {
  const [totalWorkedHours, setTotalWorkedHours] = useState(String(DEFAULTS.totalWorkedHours));
  const [baseSalary, setBaseSalary] = useState(String(DEFAULTS.baseSalary));
  const [publicHolidays, setPublicHolidays] = useState(String(DEFAULTS.publicHolidays));
  const [emergencyHolidays, setEmergencyHolidays] = useState(
    String(DEFAULTS.emergencyHolidays),
  );
  const [publicHolidayWorkedHours, setPublicHolidayWorkedHours] = useState(
    String(DEFAULTS.publicHolidayWorkedHours),
  );
  const [upworkEarningsUsd, setUpworkEarningsUsd] = useState(
    String(DEFAULTS.upworkEarningsUsd),
  );
  const [exchangeRate, setExchangeRate] = useState(String(DEFAULTS.exchangeRate));

  const [copied, setCopied] = useState(false);

  const breakdown = useMemo(() => {
    const inputs: SalaryInputs = {
      totalWorkedHours: parseInput(totalWorkedHours, DEFAULTS.totalWorkedHours),
      baseSalary: parseInput(baseSalary, DEFAULTS.baseSalary),
      publicHolidays: parseInput(publicHolidays, DEFAULTS.publicHolidays),
      emergencyHolidays: parseInput(emergencyHolidays, DEFAULTS.emergencyHolidays),
      publicHolidayWorkedHours: parseInput(
        publicHolidayWorkedHours,
        DEFAULTS.publicHolidayWorkedHours,
      ),
      upworkEarningsUsd: parseInput(upworkEarningsUsd, DEFAULTS.upworkEarningsUsd),
      exchangeRate: parseInput(exchangeRate, DEFAULTS.exchangeRate),
    };
    return calculateSalary(inputs);
  }, [
    totalWorkedHours,
    baseSalary,
    publicHolidays,
    emergencyHolidays,
    publicHolidayWorkedHours,
    upworkEarningsUsd,
    exchangeRate,
  ]);

  const summaryText = useMemo(() => generateSalarySummary(breakdown), [breakdown]);

  function handleReset() {
    setTotalWorkedHours(String(DEFAULTS.totalWorkedHours));
    setBaseSalary(String(DEFAULTS.baseSalary));
    setPublicHolidays(String(DEFAULTS.publicHolidays));
    setEmergencyHolidays(String(DEFAULTS.emergencyHolidays));
    setPublicHolidayWorkedHours(String(DEFAULTS.publicHolidayWorkedHours));
    setUpworkEarningsUsd(String(DEFAULTS.upworkEarningsUsd));
    setExchangeRate(String(DEFAULTS.exchangeRate));
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[90%]">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Monthly Salary Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Calculate salary, overtime, holidays &amp; Upwork earnings
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <Section number={1} title="Working Details">
            <InputField
              id="totalWorkedHours"
              label="Total Worked Hours"
              value={totalWorkedHours}
              onChange={setTotalWorkedHours}
              unit="hr"
            />
            <InputField
              id="baseSalary"
              label={`Base Salary (for ${STANDARD_BASE_HOURS} hrs)`}
              value={baseSalary}
              onChange={setBaseSalary}
              unit="PKR"
            />
          </Section>

          <Section number={2} title="Leave & Holidays" columns={3}>
            <InputField
              id="publicHolidays"
              label="Public Holidays"
              value={publicHolidays}
              onChange={setPublicHolidays}
              unit="days"
              step="0.5"
            />
            <InputField
              id="emergencyHolidays"
              label="Emergency Holidays"
              value={emergencyHolidays}
              onChange={setEmergencyHolidays}
              unit="days"
              step="0.5"
            />
            <InputField
              id="publicHolidayWorkedHours"
              label="Public Holiday Worked Hours"
              value={publicHolidayWorkedHours}
              onChange={setPublicHolidayWorkedHours}
              unit="hr"
            />
            <p className="col-span-full text-xs text-slate-400">
              Each holiday day = {HOURS_PER_HOLIDAY} hrs off base · PH work paid at 2× rate
            </p>
          </Section>

          <Section number={3} title="Extra Earning & Exchange">
            <InputField
              id="upworkEarningsUsd"
              label="Upwork Earnings (Gross)"
              value={upworkEarningsUsd}
              onChange={setUpworkEarningsUsd}
              unit="USD"
              step="0.01"
            />
            <InputField
              id="exchangeRate"
              label="Dollar Rate (Local per 1 USD)"
              value={exchangeRate}
              onChange={setExchangeRate}
              unit="PKR"
              step="0.1"
            />
          </Section>

          {/* Output */}
          <div className="rounded-xl border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-emerald-50 p-5 sm:p-6">
            <p className="mb-1 text-sm font-medium text-teal-800">Total Salary</p>
            <p className="text-3xl font-bold tabular-nums text-teal-900 sm:text-4xl">
              {formatNumber(breakdown.totalSalary)}{" "}
              <span className="text-lg font-semibold text-teal-700">
                ({formatCompact(breakdown.totalSalary)})
              </span>
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-teal-700">
              <span>
                In Dollars:{" "}
                <strong className="tabular-nums">
                  ${formatNumber(breakdown.totalInDollars, 0)}
                </strong>
              </span>
              {breakdown.upworkEarningsUsd > 0 && (
                <span>
                  Grand Total:{" "}
                  <strong className="tabular-nums">
                    ${formatNumber(breakdown.grandTotalUsd, 0)}
                  </strong>
                </span>
              )}
            </div>
          </div>

            <button
              type="button"
              onClick={handleReset}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-2"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Reset
            </button>
          </div>

          {/* Summary — right panel */}
          <div className="lg:sticky lg:top-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Salary Summary</h2>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 sm:p-5">
                <SummaryPanel text={summaryText} />
              </div>

              <p className="mt-3 text-center text-xs text-slate-400">
                Updates automatically as you change inputs
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

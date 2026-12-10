"use client";

import { useId, useState } from "react";
import { WEEKDAYS, addDays, daysUntil, dueLabel, formatDueDate, seoulDate, weekdayOf } from "@/lib/due-date";

const QUICK_PICKS: { label: string; days: number }[] = [
  { label: "오늘", days: 0 },
  { label: "내일", days: 1 },
  { label: "3일 뒤", days: 3 },
  { label: "1주 뒤", days: 7 },
  { label: "2주 뒤", days: 14 },
];

type DueDatePickerProps = {
  /** 폼에 보낼 이름. 값은 YYYY-MM-DD, 없으면 빈 문자열 */
  name: string;
  defaultValue: string | null;
};

/** 마감일 고르기: 빠른 선택 버튼과 달력. 날짜는 한국 날짜 기준이다. */
export function DueDatePicker({ name, defaultValue }: DueDatePickerProps) {
  const labelId = useId();
  const [today] = useState(() => seoulDate(new Date()));
  const [value, setValue] = useState<string | null>(defaultValue);
  const [open, setOpen] = useState(false);
  // 달력에 보이는 달의 1일
  const [month, setMonth] = useState(() => `${(defaultValue ?? today).slice(0, 7)}-01`);

  const pick = (date: string | null) => {
    setValue(date);
    if (date) setMonth(`${date.slice(0, 7)}-01`);
    setOpen(false);
  };

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2 text-sm">
      <span id={labelId} className="font-medium text-zinc-700">
        마감일 <span className="font-normal text-zinc-400">(선택)</span>
      </span>
      <input type="hidden" name={name} value={value ?? ""} />

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PICKS.map(({ label, days }) => {
          const date = addDays(today, days);
          const selected = value === date;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={selected}
              onClick={() => pick(date)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                selected
                  ? "border-brand bg-brand text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:border-brand hover:text-brand-ink"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-left hover:border-brand"
        >
          <span className={`truncate ${value ? "text-zinc-900" : "text-zinc-400"}`}>
            {value ? formatDueDate(value) : "달력에서 고르기"}
          </span>
          {value && (
            <span className="shrink-0 text-xs font-semibold text-brand-ink">{dueLabel(daysUntil(today, value))}</span>
          )}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => pick(null)}
            className="shrink-0 rounded-lg px-3 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100"
          >
            마감일 없음
          </button>
        )}
      </div>

      {open && <Calendar month={month} today={today} value={value} onMonth={setMonth} onPick={pick} />}
    </div>
  );
}

type CalendarProps = {
  month: string;
  today: string;
  value: string | null;
  onMonth: (month: string) => void;
  onPick: (date: string) => void;
};

function Calendar({ month, today, value, onMonth, onPick }: CalendarProps) {
  const [year, monthNumber] = month.split("-").map(Number);
  const nextMonth = addDays(month, 31).slice(0, 7) + "-01";
  const prevMonth = addDays(month, -1).slice(0, 7) + "-01";
  const daysInMonth = daysUntil(month, nextMonth);
  const leadingBlanks = weekdayOf(month);
  const days = Array.from({ length: daysInMonth }, (_, i) => addDays(month, i));

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          aria-label="이전 달"
          onClick={() => onMonth(prevMonth)}
          className="rounded-lg px-2 py-1 text-zinc-500 hover:bg-zinc-100"
        >
          ‹
        </button>
        <span className="font-semibold text-zinc-900">
          {year}년 {monthNumber}월
        </span>
        <button
          type="button"
          aria-label="다음 달"
          onClick={() => onMonth(nextMonth)}
          className="rounded-lg px-2 py-1 text-zinc-500 hover:bg-zinc-100"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {WEEKDAYS.map((day, i) => (
          <span key={day} className={`py-1 font-medium ${i === 0 ? "text-brand-ink" : i === 6 ? "text-brand" : "text-zinc-400"}`}>
            {day}
          </span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((date) => {
          const selected = date === value;
          const isToday = date === today;
          const past = date < today;
          const weekday = weekdayOf(date);
          return (
            <button
              key={date}
              type="button"
              aria-label={formatDueDate(date)}
              aria-pressed={selected}
              onClick={() => onPick(date)}
              className={`aspect-square rounded-lg text-sm transition ${
                selected
                  ? "bg-brand font-semibold text-white"
                  : `hover:bg-brand-soft ${isToday ? "font-bold ring-1 ring-brand" : ""} ${
                      past ? "text-zinc-300" : weekday === 0 ? "text-brand-ink" : weekday === 6 ? "text-brand" : "text-zinc-800"
                    }`
              }`}
            >
              {Number(date.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

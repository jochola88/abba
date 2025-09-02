import React, { useState, useEffect } from 'react';

const DateSelector = ({ onChange }) => {
  const currentYear = new Date().getFullYear();

  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const MONTH_MAPPING = {1:'January', 2:'February', 3:'March', 4:'April',
    5:'May',6:'June', 7:'July', 8:'August', 9:'September', 10:'October',
    11:'November', 12:'December'
  }

  const daysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  };

  useEffect(() => {
    if (day && month && year) {
      onChange?.({ day, month, year });
    }
  }, [day, month, year, onChange]);

  const renderDays = () => {
    const totalDays = month && year ? daysInMonth(month, year) : 31;
    return Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => (
      <option key={d} value={d}>
        {d}
      </option>
    ));
  };

  const renderMonths = () =>
    Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
      <option key={m} value={m}>
        {MONTH_MAPPING[m]}
      </option>
    ));

  const renderYears = () =>
    Array.from({ length: 100 }, (_, i) => currentYear - i).map((y) => (
      <option key={y} value={y}>
        {y}
      </option>
    ));

  return (
    <div>
      <select className="custom-select" value={day} onChange={(e) => setDay(e.target.value)}>
        <option value="">Day</option>
        {renderDays()}
      </select>

      <select className="custom-select" value={month} onChange={(e) => setMonth(e.target.value)}>
        <option value="">Month</option>
        {renderMonths()}
      </select>

      <select className="custom-select" value={year} onChange={(e) => setYear(e.target.value)}>
        <option value="">Year</option>
        {renderYears()}
      </select>
    </div>
  );
};

export default DateSelector;
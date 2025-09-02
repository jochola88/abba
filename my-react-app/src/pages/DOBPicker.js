import React, { useState } from "react";
import Select from "react-select";

export default function DOBPicker() {
  const [dob, setDob] = useState({ day: null, month: null, year: null });

  // Days: 1 - 31
  const days = Array.from({ length: 31 }, (_, i) => ({
    value: i + 1,
    label: i + 1
  }));

  // Months: Jan - Dec
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ].map((month, i) => ({ value: i + 1, label: month }));

  // Years: from current year - 100 to current year
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => ({
    value: currentYear - i,
    label: currentYear - i
  }));

  // Handler for setting state
  const handleChange = (field, selectedOption) => {
    setDob((prev) => ({ ...prev, [field]: selectedOption }));
  };

  return (
    <div style={{ display: "flex", gap: "8px", maxWidth: "500px" }}>
      <Select
        options={days}
        value={dob.day}
        onChange={(option) => handleChange("day", option)}
        placeholder="Day"
      />
      <Select
        options={months}
        value={dob.month}
        onChange={(option) => handleChange("month", option)}
        placeholder="Month"
      />
      <Select
        options={years}
        value={dob.year}
        onChange={(option) => handleChange("year", option)}
        placeholder="Year"
      />
    </div>
  );
}
import ResponsiveCombobox from "@repo/smoothui/components/responsive-combobox";

const timeZones = [
  { label: "Amsterdam", value: "Europe/Amsterdam" },
  { label: "Buenos Aires", value: "America/Argentina/Buenos_Aires" },
  { label: "Lisbon", value: "Europe/Lisbon" },
  { label: "London", value: "Europe/London" },
  { label: "Madrid", value: "Europe/Madrid" },
  { label: "New York", value: "America/New_York" },
  { label: "Singapore", value: "Asia/Singapore" },
  { label: "Tokyo", value: "Asia/Tokyo" },
];

export default function ResponsiveComboboxDemo() {
  return (
    <ResponsiveCombobox
      className="w-full max-w-72"
      defaultValue="Europe/Madrid"
      label="Time zone"
      options={timeZones}
      placeholder="Search time zones…"
    />
  );
}

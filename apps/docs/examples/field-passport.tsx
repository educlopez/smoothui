import FieldPassport, {
  type PassportStamp,
  type PassportTicket,
} from "@repo/smoothui/components/field-passport";

const ticket: PassportTicket = {
  airline: "Smooth Air",
  boardTime: "07:15",
  departureTime: "07:42",
  flight: "SM 204",
  from: "LIS",
  gate: "B40",
  passenger: "A. Rivera",
  seat: "3B",
  to: "CPH",
};

const stamps: PassportStamp[] = [
  {
    details: "Lisbon · Departure cleared",
    label: "Lisbon departure",
    mark: "LIS",
  },
  {
    details: "North Atlantic · Transit verified",
    label: "North Atlantic transit",
    mark: "NAT",
  },
  { details: "Schengen · Entry granted", label: "Schengen entry", mark: "EU" },
  {
    details: "Visitor permit · Valid for seven days",
    label: "Seven day permit",
    mark: "07 DAYS",
  },
  {
    details: "Copenhagen · Arrival recorded",
    label: "Copenhagen arrival",
    mark: "CPH",
  },
];

export default function FieldPassportDemo() {
  return <FieldPassport stamps={stamps} ticket={ticket} />;
}

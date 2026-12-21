import UndoRow from "@repo/smoothui/components/undo-row";
import {
  FileImage,
  FileSpreadsheet,
  FileText,
  PanelsTopLeft,
} from "lucide-react";

const files = [
  {
    description: "2.4 MB · Updated today",
    icon: <FileText className="text-brand-ink" />,
    id: "pitch",
    label: "Studio brief.pdf",
  },
  {
    description: "Updated yesterday",
    icon: <PanelsTopLeft className="text-blue-ink" />,
    id: "site",
    label: "Catalogue v3.fig",
  },
  {
    description: "4.1 MB · Updated today",
    icon: <FileImage className="text-amber-ink" />,
    id: "proof",
    label: "Contact sheet.png",
  },
  {
    description: "86 KB · Friday",
    icon: <FileSpreadsheet className="text-green-ink" />,
    id: "budget",
    label: "Print budget.xlsx",
  },
];

export default function UndoRowDemo() {
  return <UndoRow files={files} />;
}

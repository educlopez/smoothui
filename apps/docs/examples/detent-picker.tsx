import DetentPicker from "@repo/smoothui/components/detent-picker";
import { Aperture, Atom, Hexagon, Orbit, Sparkles } from "lucide-react";

const models = [
  { icon: <Atom className="text-info" />, id: "ion", label: "Ion" },
  { icon: <Orbit className="text-brand" />, id: "orbit", label: "Orbit" },
  { icon: <Aperture className="text-warning" />, id: "sol", label: "Solstice" },
  { icon: <Hexagon className="text-success" />, id: "vector", label: "Vector" },
  { icon: <Sparkles className="text-info" />, id: "nova", label: "Nova" },
];
export default function DetentPickerDemo() {
  return (
    <div className="grid min-h-[min(22rem,100dvh)] w-full place-items-center">
      <DetentPicker defaultValue={2} options={models} />
    </div>
  );
}

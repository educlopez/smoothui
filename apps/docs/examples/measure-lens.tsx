import MeasureLens from "@repo/smoothui/components/measure-lens";
import { Box, Film, Globe, Layers3 } from "lucide-react";

const integrations = [
  {
    hint: "Design system",
    icon: Layers3,
    id: "layers",
    name: "Layers",
    state: "Connected",
  },
  {
    hint: "Asset delivery",
    icon: Globe,
    id: "atlas",
    name: "Atlas",
    state: "Connected",
  },
  {
    hint: "Motion library",
    icon: Film,
    id: "frame",
    name: "Frame",
    state: "Draft",
  },
  {
    hint: "Project storage",
    icon: Box,
    id: "vault",
    name: "Vault",
    state: "Ready",
  },
];
export default function MeasureLensDemo() {
  return (
    <MeasureLens>
      <span
        className="dark block rounded-xl border border-foreground/10 bg-smooth-100 p-3 text-left text-foreground"
        data-measure-lens="panel"
      >
        <span className="mb-3 flex items-start justify-between gap-5">
          <span className="block" data-measure-lens="heading">
            <span className="block font-semibold text-sm">Connections</span>
            <span className="block text-muted-foreground text-xs">
              Tools linked to this workspace
            </span>
          </span>
          <span
            className="rounded-full bg-muted px-2 py-1 text-[0.6rem] text-muted-foreground"
            data-measure-lens="badge"
          >
            4 services
          </span>
        </span>
        <span className="grid gap-1">
          {integrations.map(({ id, icon: Icon, name, hint, state }) => (
            <span
              className="flex items-center gap-2 rounded-md bg-muted/50 px-2 py-1.5"
              data-measure-lens={`row-${id}`}
              key={id}
            >
              <span
                className="grid size-7 place-items-center rounded-md bg-primary"
                data-measure-lens={`icon-${id}`}
              >
                <Icon aria-hidden="true" className="size-3.5 text-info" />
              </span>
              <span
                className="min-w-0 flex-1 truncate"
                data-measure-lens={`name-${id}`}
              >
                <span className="block font-medium text-xs">{name}</span>
                <span className="block text-[0.64rem] text-muted-foreground">
                  {hint}
                </span>
              </span>
              <span
                className="rounded-md bg-muted px-1.5 py-1 text-[0.59rem]"
                data-measure-lens={`state-${id}`}
              >
                {state}
              </span>
            </span>
          ))}
        </span>
      </span>
    </MeasureLens>
  );
}

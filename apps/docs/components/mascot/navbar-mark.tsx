import { Icon } from "../icon";
export function NavbarMark({ compact }: { compact: boolean }) {
  return (
    <span
      data-navbar-mark=""
      className={
        compact
          ? "grid size-8 shrink-0 place-items-center"
          : "grid size-11 shrink-0 place-items-center"
      }
    >
      <Icon className={compact ? "size-6" : "size-8"} />
    </span>
  );
}

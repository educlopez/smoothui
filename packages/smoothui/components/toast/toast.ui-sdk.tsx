"use client";

import { cn } from "@repo/smoothui-utils";
import type {
  ToastOptions as SdkToastOptions,
  ToastType,
} from "@ui-sdk/core/toast";
import {
  createToaster,
  ToastAction as ToastActionPrimitive,
  ToastClose as ToastClosePrimitive,
  ToastDescription as ToastDescriptionPrimitive,
  Toast as ToastPrimitive,
  ToastRegion,
  ToastTitle as ToastTitlePrimitive,
} from "@ui-sdk/react/toast";
import {
  CircleCheck,
  CircleX,
  Info,
  LoaderCircle,
  type LucideIcon,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useSyncExternalStore,
} from "react";

export type ToastKind =
  | "default"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "loading";

export interface ToastOptions {
  /** Extra props for the action button, e.g. `{ children: "Undo", onClick }` */
  actionProps?: ComponentProps<"button">;
  /** Secondary text under the title */
  description?: ReactNode;
  /** Auto-dismiss delay in ms. `0` keeps the toast until closed. Default 5000. */
  timeout?: number;
  /** Primary text */
  title?: ReactNode;
  /** Visual / semantic kind */
  type?: ToastKind | (string & {});
}

export interface ToasterProps {
  /** App content. Toasts render in a fixed viewport alongside it. */
  children?: ReactNode;
  /** Optional CSS class for the viewport */
  className?: string;
  /** Max visible toasts before older ones are limited (default 3) */
  limit?: number;
  /** Provide your own manager instead of the shared `toastManager` */
  toastManager?: ToastManager;
}

export type ToastManager = ReturnType<typeof createToaster<ReactNode>>;
export type ToastProviderProps = ToasterProps;
export interface ToastViewportProps {
  className?: string;
  maxVisible?: number;
}
export type ToastRootProps = ComponentProps<typeof ToastPrimitive>;
export type ToastContentProps = ComponentProps<"div">;
export type ToastTitleProps = ComponentProps<typeof ToastTitlePrimitive>;
export type ToastDescriptionProps = ComponentProps<
  typeof ToastDescriptionPrimitive
>;
export type ToastCloseProps = ComponentProps<typeof ToastClosePrimitive>;
export type ToastActionProps = ComponentProps<typeof ToastActionPrimitive>;

export const toastManager: ToastManager = createToaster<ReactNode>();
const ToasterContext = createContext(toastManager);
const EMPTY_TOASTS = [] as const;
const getServerToasts = () => EMPTY_TOASTS;
const KNOWN_TYPES = new Set<string>([
  "default",
  "error",
  "info",
  "loading",
  "success",
  "warning",
]);

function options(input: ToastOptions): SdkToastOptions<ReactNode> {
  const { actionProps, description, timeout, title, type } = input;
  const result: SdkToastOptions<ReactNode> = {};
  if ("actionProps" in input) {
    result.action = actionProps?.children
      ? { label: actionProps.children }
      : undefined;
    result.data = actionProps;
  }
  if ("description" in input) {
    result.description = description;
  }
  if ("timeout" in input) {
    result.duration = timeout === 0 ? Number.POSITIVE_INFINITY : timeout;
  }
  if ("title" in input) {
    result.title = title;
  }
  if (type && KNOWN_TYPES.has(type)) {
    result.type = type as ToastType;
  }
  return result;
}

function add(input: string | ToastOptions, extra?: ToastOptions) {
  return toastManager(
    options(typeof input === "string" ? { ...extra, title: input } : input),
  );
}

export const toast = Object.assign(add, {
  close: toastManager.dismiss,
  error: (title: string, extra?: ToastOptions) =>
    add({ ...extra, title, type: "error" }),
  info: (title: string, extra?: ToastOptions) =>
    add({ ...extra, title, type: "info" }),
  promise: toastManager.promise,
  success: (title: string, extra?: ToastOptions) =>
    add({ ...extra, title, type: "success" }),
  update: (id: string, input: ToastOptions) =>
    toastManager.update(id, options(input)),
  warning: (title: string, extra?: ToastOptions) =>
    add({ ...extra, title, type: "warning" }),
});

export function useToastManager() {
  const manager = useContext(ToasterContext);
  const toasts = useSyncExternalStore(
    manager.subscribe,
    manager.toasts,
    getServerToasts,
  );
  return {
    add: (input: string | ToastOptions, extra?: ToastOptions) =>
      manager(
        options(typeof input === "string" ? { ...extra, title: input } : input),
      ),
    close: manager.dismiss,
    promise: manager.promise,
    toasts,
    update: (id: string, input: ToastOptions) =>
      manager.update(id, options(input)),
  };
}

const KIND_ICON: Record<string, { className: string; icon: LucideIcon }> = {
  error: { className: "text-destructive-ink", icon: CircleX },
  info: { className: "text-blue-ink", icon: Info },
  loading: {
    className: "animate-spin text-muted-foreground motion-reduce:animate-none",
    icon: LoaderCircle,
  },
  success: { className: "text-green-ink", icon: CircleCheck },
  warning: { className: "text-amber-ink", icon: TriangleAlert },
};

export interface ToastIconProps {
  className?: string;
  /** Toast kind; `default` and unknown kinds render nothing. */
  type?: string;
}

export const ToastIcon = ({ className, type }: ToastIconProps) => {
  const entry =
    type && Object.hasOwn(KIND_ICON, type) ? KIND_ICON[type] : undefined;
  if (!entry) {
    return null;
  }
  const Icon = entry.icon;
  return (
    <Icon
      aria-hidden="true"
      className={cn("mt-0.5 size-4 shrink-0", entry.className, className)}
      data-slot="toast-icon"
    />
  );
};

export function ToastRoot({ className, ...props }: ToastRootProps) {
  return (
    <ToastPrimitive
      className={cn(
        "overlay-surface pointer-events-auto w-full rounded-(--sui-panel-radius) border border-border bg-popover text-popover-foreground outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity",
        className,
      )}
      {...props}
    />
  );
}
export function ToastContent({ className, ...props }: ToastContentProps) {
  return (
    <div className={cn("flex items-start gap-3 p-3", className)} {...props} />
  );
}
export function ToastTitle({ className, ...props }: ToastTitleProps) {
  return (
    <ToastTitlePrimitive
      className={cn("font-medium text-sm", className)}
      {...props}
    />
  );
}
export function ToastDescription({
  className,
  ...props
}: ToastDescriptionProps) {
  return (
    <ToastDescriptionPrimitive
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}
export function ToastAction({ className, ...props }: ToastActionProps) {
  return (
    <ToastActionPrimitive
      className={cn(
        "focus-ring mt-2 rounded-md bg-muted px-2 py-1 text-sm outline-none",
        className,
      )}
      {...props}
    />
  );
}
export function ToastClose({ className, children, ...props }: ToastCloseProps) {
  return (
    <ToastClosePrimitive
      aria-label="Dismiss notification"
      className={cn(
        "focus-ring grid size-8 shrink-0 place-items-center rounded-md outline-none hover:bg-muted",
        className,
      )}
      {...props}
    >
      {children ?? <X aria-hidden="true" className="size-4" />}
    </ToastClosePrimitive>
  );
}

export function ToastViewport({ className, maxVisible }: ToastViewportProps) {
  const manager = useContext(ToasterContext);
  return (
    <ToastRegion
      className={cn(
        "pointer-events-none z-50 w-88 max-w-[calc(100vw-2rem)]",
        className,
      )}
      maxVisible={maxVisible}
      toaster={manager}
    >
      {(item) => {
        const action = item.data as ToastOptions["actionProps"];
        return (
          <ToastRoot>
            <ToastContent>
              <ToastIcon type={item.type} />
              <div className="min-w-0 flex-1">
                <ToastTitle />
                <ToastDescription />
                {action?.children ? (
                  <ToastAction render={<button {...action} />} />
                ) : (
                  <ToastAction />
                )}
              </div>
              <ToastClose />
            </ToastContent>
          </ToastRoot>
        );
      }}
    </ToastRegion>
  );
}
export const ToastList = ToastViewport;

export function ToastProvider({
  children,
  toastManager: manager = toastManager,
}: ToastProviderProps) {
  return (
    <ToasterContext.Provider value={manager}>
      {children}
    </ToasterContext.Provider>
  );
}

export default function Toaster({
  children,
  className,
  limit = 3,
  toastManager: manager = toastManager,
}: ToasterProps) {
  return (
    <ToastProvider toastManager={manager}>
      {children}
      <ToastViewport className={className} maxVisible={limit} />
    </ToastProvider>
  );
}

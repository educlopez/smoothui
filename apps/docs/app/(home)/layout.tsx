import { BlurMagic } from "@docs/components/blurmagic/blurmagic";
import { FloatNav } from "@docs/components/float-nav";
import Navbar from "@docs/components/landing/navbar/navbar";
export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <div className="home-page-shell relative isolate bg-[var(--home-page-surface,var(--color-background))] transition [--landing-content-limit:85rem] [--landing-gutter:1.25rem] [--landing-measure:min(var(--landing-content-limit),calc(100%_-_var(--landing-gutter)_-_var(--landing-gutter)))] lg:[--landing-gutter:2.5rem]">
      <main className="relative min-h-screen w-full overflow-y-auto">
        <BlurMagic
          background="var(--home-page-surface, var(--color-background))"
          blur="4px"
          className="left-1/2! z-20 h-[120px]! w-full! max-w-[inherit]! -translate-x-1/2!"
          side="top"
          stop="50%"
        />
        <Navbar className="w-(--landing-measure)! max-w-none!" />
        <section className="flex flex-col overflow-hidden">{children}</section>
        <BlurMagic
          background="var(--home-page-surface, var(--color-background))"
          className="left-1/2! z-20 h-[120px]! w-full! max-w-[inherit]! -translate-x-1/2!"
          side="bottom"
        />
        <FloatNav />
      </main>
    </div>
  );
}

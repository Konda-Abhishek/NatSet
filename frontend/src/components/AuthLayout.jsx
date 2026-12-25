import { Brand } from "./AppShell";
import { RisingText } from "./motion";
import { gradientColor } from "./pixels";
import { Button } from "./ui";

const STACKS = [4, 7, 5, 9, 6];

// The frame shared by the login and signup pages.
export default function AuthLayout({ title, onSubmit, submitLabel, busy, footer, children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex border-b"><Brand /></header>
      <main className="grid flex-1 md:grid-cols-2">
        <div className="flex items-center px-5 py-12 sm:px-10 md:border-r">
          <form onSubmit={onSubmit} className="mx-auto w-full max-w-sm animate-page">
            <h1 className="page-title"><RisingText text={title} /></h1>
            <div className="mt-9 space-y-5">{children}</div>
            <Button type="submit" arrow disabled={busy} className="mt-8 w-full">
              {submitLabel}
            </Button>
            <p className="mt-6 text-dim">{footer}</p>
          </form>
        </div>
        <div aria-hidden="true" className="hidden grid-cols-5 divide-x md:grid">
          {STACKS.map((height, column) => (
            <div key={column} className="flex flex-col-reverse">
              {Array.from({ length: height }, (_, i) => (
                <span
                  key={i}
                  className={`h-[8vh] animate-drop ${(i + column) % 2 ? "brightness-90" : ""}`}
                  style={{
                    animationDelay: `${column * 90 + i * 60}ms`,
                    backgroundColor: gradientColor(
                      (column + 1 - i / height) / STACKS.length,
                    ),
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

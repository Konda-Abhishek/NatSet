// A project page section with its title on the left.
export default function SideSection({ title, hint, children }) {
  return (
    <section className="grid border-b md:grid-cols-[16rem_1fr]">
      <div className="px-5 pt-8 sm:px-10 md:border-r md:pb-8">
        <h2 className="text-2xl font-medium tracking-tight">{title}</h2>
        {hint && <p className="mt-2 text-sm text-dim [overflow-wrap:anywhere]">{hint}</p>}
      </div>
      <div className="min-w-0 px-5 py-8 sm:px-10">{children}</div>
    </section>
  );
}

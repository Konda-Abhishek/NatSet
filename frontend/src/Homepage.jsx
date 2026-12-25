import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Brand } from "./components/AppShell";
import DeskScene from "./components/DeskScene";
import { CountUp, Marquee, Reveal, RisingText, Typewriter } from "./components/motion";
import { useInView } from "./components/motionHooks";
import { LAPTOP, WORDMARK, gradientColor } from "./components/pixels";
import { Button, Pixels, ProgressBlocks, StatusBadge } from "./components/ui";
import { formatMoney, sumPrices } from "./format";

const LEARN_MORE_URL =
  import.meta.env.VITE_LEARN_MORE_URL ||
  "https://github.com/Konda-Abhishek/NatSet";

const BLOCK_VALUE = 10;
const EXAMPLE_GOAL = "Launch a website for my bakery";
const EXAMPLE_TASKS = [
  { id: 1, title: "Design the pages", price: 120, color: "bg-lilac", status: "approved" },
  { id: 2, title: "Write the menu", price: 80, color: "bg-orchid", status: "approved" },
  { id: 3, title: "Build the site", price: 150, color: "bg-violet", status: "submitted" },
  { id: 4, title: "Add order form", price: 90, color: "bg-grape", status: "in_progress" },
  { id: 5, title: "Put it online", price: 60, color: "bg-plum", status: "not_started" },
];
const EXAMPLE_BUDGET = sumPrices(EXAMPLE_TASKS);

const ROWS = 9;
const COLUMNS = EXAMPLE_BUDGET / BLOCK_VALUE;

// Scattered but always the same, so the picture never changes between visits.
const scatter = (x, y) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

// Solid at the bottom, breaking up into loose blocks towards the top.
const BLOCK_COLUMNS = Array.from({ length: COLUMNS }, (_, x) =>
  Array.from({ length: ROWS }, (_, y) => y).filter(
    (y) => y >= 5 || scatter(x, y) < (y + 0.6) / 6,
  ),
);

// One budget, split into tasks: each is as wide as its share of the money.
function BudgetBlocks() {
  return (
    <figure className="animate-page border-t">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 pt-6 sm:px-10">
        <span className="text-dim">
          Example: <span className="text-paper">{EXAMPLE_GOAL}</span>
        </span>
        <span className="font-medium tabular-nums">{formatMoney(EXAMPLE_BUDGET)} budget</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${COLUMNS} ${ROWS}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="mt-4 block w-full"
      >
        {BLOCK_COLUMNS.map((rows, x) => (
          <g key={x} className="animate-rise" style={{ animationDelay: `${x * 14}ms` }}>
            {rows.map((y) => (
              <rect
                key={y}
                x={x}
                y={y}
                width="1.02"
                height="1.02"
                className={y < 4 ? "animate-flicker" : undefined}
                style={y < 4 ? { animationDelay: `${1.5 + scatter(y, x) * 6}s` } : undefined}
                fill={gradientColor(
                  Math.min(1, Math.max(0, x / COLUMNS + (scatter(y, x) - 0.5) * 0.14)),
                )}
              />
            ))}
          </g>
        ))}
      </svg>
      <ul className="flex divide-x">
        {EXAMPLE_TASKS.map((task) => (
          <li
            key={task.id}
            className="min-w-0 px-1.5 py-4 sm:px-4"
            style={{ width: `${(task.price / EXAMPLE_BUDGET) * 100}%` }}
          >
            <p className="font-medium tabular-nums max-sm:text-center max-sm:text-sm"><CountUp value={task.price} format={formatMoney} /></p>
            <p className="mt-0.5 text-sm text-dim max-sm:sr-only">{task.title}</p>
          </li>
        ))}
      </ul>
    </figure>
  );
}

// What the headline types out; the first is what screen readers hear.
const WORK = ["freelancing", "web design", "app building", "copywriting"];
const POSTS = [
  "Websites", "Logos", "Product photos", "Mobile apps", "Blog posts", "Podcast editing",
  "Translations", "Illustrations", "Online shops", "Video captions", "Data clean-up", "Pitch decks",
];

function Card({ children }) {
  return (
    <div className="w-full max-w-sm rounded-md bg-ink p-5 text-sm shadow-2xl shadow-black/30">
      {children}
    </div>
  );
}

const APPROVE_AFTER_MS = 2400;

// Plays the approval: the task arrives as submitted, then turns approved.
function ApproveCard() {
  const [status, setStatus] = useState("submitted");
  useEffect(() => {
    const timer = setTimeout(() => setStatus("approved"), APPROVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <p className="text-base font-medium">Build the site</p>
        <span key={status} className="animate-pop"><StatusBadge status={status} /></span>
      </div>
      <p className="mt-2 text-dim">All five pages are built and work on phones.</p>
      <div className="mt-5 flex gap-2">
        <span className="rounded-md bg-paper px-3.5 py-2 font-medium text-ink">Approve</span>
        <span className="rounded-md border px-3.5 py-2 font-medium">Send back</span>
      </div>
    </Card>
  );
}

// The example starts playing only once it can be seen.
function StepVisual({ color, children }) {
  const [ref, inView] = useInView(0.4);
  return (
    <div
      ref={ref}
      className={`flex min-h-80 items-center justify-center bg-size-[48px_48px] p-6 ${color} bg-[conic-gradient(rgb(255_255_255/0.13)_25%,transparent_0_50%,rgb(255_255_255/0.13)_0_75%,transparent_0)]`}
    >
      {inView && children}
    </div>
  );
}

function Wordmark() {
  const [ref, inView] = useInView(0.5);
  return (
    <div ref={ref} className="aspect-[35/5] w-3/5 max-w-2xl">
      {inView && <Pixels art={WORDMARK} falling className="w-full overflow-visible text-paper" />}
    </div>
  );
}

const STEPS = [
  {
    id: "describe",
    name: "Describe",
    title: "Say what you want and what you can spend",
    text: "Write the goal in your own words and set a budget. You don't need a brief or a list of requirements.",
    color: "bg-lilac",
    visual: (
      <Card>
        <p className="text-dim">Your goal</p>
        <p className="mt-1.5 rounded-md border px-3 py-2.5"><Typewriter words={[EXAMPLE_GOAL]} delay={400} /></p>
        <p className="mt-4 text-dim">Budget</p>
        <p className="mt-1.5 rounded-md border px-3 py-2.5 tabular-nums"><CountUp value={EXAMPLE_BUDGET} format={formatMoney} /></p>
      </Card>
    ),
  },
  {
    id: "plan",
    name: "Plan",
    title: "Get a plan with a price on every task",
    text: "NatSet splits the goal into tasks that add up to your budget. Change any title, price or detail before you post it.",
    color: "bg-orchid",
    visual: (
      <Card>
        <ul className="divide-y">
          {EXAMPLE_TASKS.map((task, i) => (
            <li key={task.id} className="flex animate-page items-center gap-3 py-2.5 first:pt-0 last:pb-0" style={{ animationDelay: `${300 + i * 160}ms` }}>
              <span className={`size-2.5 ${task.color}`} />
              <span className="flex-1">{task.title}</span>
              <span className="tabular-nums">{formatMoney(task.price)}</span>
            </li>
          ))}
        </ul>
      </Card>
    ),
  },
  {
    id: "work",
    name: "Work",
    title: "A freelancer takes the project",
    text: "Freelancers see the scope and the price before they commit. Once one takes it, you talk and follow the work in the same place.",
    color: "bg-violet",
    visual: (
      <Card>
        <p className="w-fit animate-pop rounded-md bg-panel [animation-delay:400ms] px-3.5 py-2.5">The menu is ready for you to check.</p>
        <p className="mt-3 ml-auto w-fit animate-pop rounded-md bg-paper [animation-delay:1400ms] px-3.5 py-2.5 text-ink">Great, looking now.</p>
        <ProgressBlocks tasks={EXAMPLE_TASKS} className="mt-6 h-4 gap-1" />
      </Card>
    ),
  },
  {
    id: "approve",
    name: "Approve",
    title: "Approve each task as it's delivered",
    text: "Approve the work and its payment is recorded. If something is off, send it back with a note and the freelancer picks it up again.",
    color: "bg-grape",
    visual: <ApproveCard />,
  },
];

function HowItWorks() {
  const [active, setActive] = useState(STEPS[0].id);
  const listRef = useRef(null);

  useEffect(() => {
    // The step crossing the middle of the screen is the current one.
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting);
        if (current) setActive(current.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    [...listRef.current.children].forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="how" className="scroll-mt-14 border-t lg:grid lg:grid-cols-[14rem_1fr]">
      <nav aria-label="How it works" className="hidden border-r p-6 lg:block">
        <ol className="sticky top-24 divide-y rounded-md border">
          {STEPS.map((step) => (
            <li key={step.id}>
              <a
                href={`#${step.id}`}
                className={`flex items-center gap-3 px-4 py-3 font-medium transition-colors duration-300 hover:text-paper ${active === step.id ? "text-paper" : "text-dim"}`}
              >
                <span className={`size-2.5 transition-transform duration-300 ${step.color} ${active === step.id ? "scale-100" : "scale-0"}`} />
                {step.name}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div ref={listRef} className="divide-y">
        {STEPS.map((step) => (
          <article key={step.id} id={step.id} className="scroll-mt-14 px-5 py-12 sm:px-10 sm:py-16">
            <Reveal className="grid items-center gap-10 md:grid-cols-2">
              <div>
                <h2 className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl"><RisingText text={step.title} /></h2>
                <p className="mt-4 max-w-md text-lg text-dim">{step.text}</p>
              </div>
              <StepVisual color={step.color}>{step.visual}</StepVisual>
            </Reveal>
          </article>
        ))}
      </div>
    </section>
  );
}

function Side({ title, text, children, ...button }) {
  return (
    <div className="flex flex-col items-start px-5 py-14 sm:px-10 sm:py-20">
      <h2 className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl"><RisingText text={title} /></h2>
      <p className="mt-4 mb-8 max-w-md text-lg text-dim">{text}</p>
      <Button arrow className="mt-auto" {...button}>{children}</Button>
    </div>
  );
}

const NAV_CELL = "flex h-14 items-center px-4 text-[15px] font-medium transition-colors hover:bg-panel sm:px-5";

export default function MyPage() {
  const role = localStorage.getItem("token") && localStorage.getItem("role");

  return (
    <div>
      <header className="sticky top-0 z-20 flex border-b bg-ink">
        <Brand />
        <a href="#how" className={`${NAV_CELL} hidden border-r sm:flex`}>How it works</a>
        <a href={LEARN_MORE_URL} target="_blank" rel="noreferrer" className={`${NAV_CELL} hidden border-r sm:flex`}>
          Source code
        </a>
        <nav aria-label="Account" className="ml-auto flex divide-x border-l">
          {role ? (
            <Link to={`/${role}/home`} className={NAV_CELL}>Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className={NAV_CELL}>Log in</Link>
              <Link to="/signup" className={NAV_CELL}>Sign up</Link>
            </>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl min-[72rem]:border-x">
        <section className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
          <div className="grid flex-1 items-center gap-x-6 px-5 sm:px-10 min-[72rem]:grid-cols-[1fr_28rem]">
            <div className="py-14">
              <h1 className="text-5xl leading-[1.06] font-medium tracking-[-0.04em] sm:text-7xl">
                <RisingText text="Redefining trust" />{" "}
                <br />
                <RisingText text="in" delay={140} />{" "}
                <span className="whitespace-nowrap">
                  <Typewriter words={WORK} delay={700} />
                </span>
              </h1>
              <p className="mt-6 max-w-xl animate-page text-lg text-dim [animation-delay:350ms] sm:text-xl">
                Turn a goal and a budget into clear, priced tasks. A freelancer takes
                the project, and you approve the work one task at a time.
              </p>
              <div className="mt-9 flex animate-page flex-wrap gap-3 [animation-delay:500ms]">
                <Button to={role ? `/${role}/home` : "/signup"} arrow>
                  {role ? "Open dashboard" : "Get started"}
                </Button>
                <Button href="#how" target={undefined} rel={undefined} variant="secondary">
                  See how it works
                </Button>
              </div>
            </div>
            <div className="hidden self-end min-[72rem]:block">
              <DeskScene tasks={EXAMPLE_TASKS} />
            </div>
          </div>
          <BudgetBlocks />
        </section>

        <div className="border-t py-4 text-lg text-dim">
          <Marquee
            items={POSTS.map((post, i) => (
              <>
                <span className="px-6">{post}</span>
                <span className={`size-2.5 ${EXAMPLE_TASKS[i % EXAMPLE_TASKS.length].color}`} />
              </>
            ))}
          />
        </div>

        <HowItWorks />

        <Reveal>
          <section className="grid divide-y border-t md:grid-cols-2 md:divide-x md:divide-y-0">
            <Side
              title="Have something to get done?"
              text="Post a project with a plan and a price. You only approve work you're happy with."
              to="/signup?role=client"
            >
              Sign up as a client
            </Side>
            <Side
              title="Looking for work?"
              text="Search open projects by value and due date, and know what each task is worth before you start."
              to="/signup?role=freelancer"
            >
              Sign up as a freelancer
            </Side>
          </section>
        </Reveal>
      </main>

      <footer className="overflow-hidden border-t">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-6 px-5 pt-20 sm:px-10">
          <Wordmark />
          <Pixels art={LAPTOP} className="w-1/5 max-w-40" />
        </div>
        {["bg-lilac", "bg-orchid", "bg-violet", "bg-grape", "bg-plum"].map((color) => (
          <div key={color} className={`h-7 sm:h-10 ${color}`} />
        ))}
      </footer>
    </div>
  );
}

const crypto = require("crypto");
const User = require("./Models/User");
const Task = require("./Models/Tasks");
const Payout = require("./Models/Payout");
const Message = require("./Models/Message");

const { reviewDays } = require("./config");

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days) => new Date(Date.now() - days * DAY_MS);
const dayFromNow = (days) => daysAgo(-days).toISOString().slice(0, 10);

const approved = (task, daysSince, text) => ({ ...task, status: "approved", daysSince, submission: { text } });

// `taken`, `daysSince`, `days` and the numbers in `messages` are how many days ago
// something happened.
const PROJECTS = [
  {
    title: "Coffee cart logo",
    prompt: "Design a simple logo for my coffee cart that also works on paper cups.",
    posted: 100,
    taken: 98,
    clientReview: { rating: 5, text: "Clear ideas, fast, and the logo looks great on the cups.", days: 63 },
    freelancerReview: { rating: 5, text: "Maya knew what she wanted and replied the same day.", days: 62 },
    tasks: [
      approved({ title: "Sketch three ideas", summary: "Three rough directions to choose from.", deliverable: "One page with three sketches", price: 4000 }, 92, "Three sketches: a cup, a wheel and a plain wordmark."),
      approved({ title: "Finish the chosen logo", summary: "Clean artwork of the chosen sketch.", deliverable: "SVG and PNG files", price: 7000 }, 64, "Final wheel logo in colour and in black."),
    ],
    messages: [["client", "The wheel one is perfect.", 92], ["freelancer", "Great, I'll finish that one.", 91]],
  },
  {
    title: "Menu photos",
    prompt: "Photograph and edit 12 dishes for our online menu.",
    posted: 45,
    taken: 44,
    // Maya hasn't reviewed yet, so Arjun's stays hidden until she does.
    freelancerReview: { rating: 4, text: "Friendly and quick to pay. The dish list changed once.", days: 5 },
    tasks: [
      approved({ title: "Take the photos", summary: "Twelve dishes in daylight on a plain background.", deliverable: "12 original photos", price: 9000 }, 36, "All 12 dishes, two angles each."),
      approved({ title: "Edit and resize", summary: "Matching colours, sized for the web.", deliverable: "12 edited JPG files", price: 5000 }, 6, "12 edited photos, 1600 pixels wide."),
    ],
    messages: [],
  },
  {
    title: "Bakery website",
    prompt: "Launch a website for my bakery with a menu and an order form.",
    posted: 12,
    taken: 10,
    dueDate: 9,
    tasks: [
      approved({ title: "Design the pages", summary: "Layouts for the home, menu and contact pages.", scope: "Phone and desktop layouts for three pages.", deliverable: "Design file with three pages", price: 12000 }, 5, "Home, menu and contact pages, for phone and desktop."),
      {
        title: "Write the menu",
        summary: "Names, descriptions and prices for 20 items.",
        scope: "Short descriptions for 20 items, with prices and allergens.",
        inputs: "The current printed menu",
        deliverable: "A document with all 20 items",
        price: 8000,
        status: "submitted",
        held: true,
        daysSince: 1,
        submission: {
          text: "Descriptions and prices for all the breads and cakes, 14 items so far.",
          check: {
            verdict: "missing",
            covered: "Descriptions and prices for 14 breads and cakes.",
            missing: "The task asks for 20 items and for allergens, which the note doesn't mention.",
            note: "Thanks, this reads well. Could you add the remaining 6 items and the allergens?",
          },
        },
      },
      { title: "Build the site", summary: "Turn the designs into a working website.", scope: "Three pages that work on phones and computers.", inputs: "Approved designs and menu text", deliverable: "A link to the working site", price: 15000, held: true, status: "in_progress", daysSince: 2 },
      { title: "Add the order form", summary: "Let customers order for pickup.", scope: "A form that emails each order to the bakery.", deliverable: "A working form on the site", price: 9000 },
    ],
    messages: [
      ["freelancer", "The designs are ready for you to look at.", 5.4],
      ["client", "Lovely, approved. Please start on the menu text next.", 5],
      ["freelancer", "Menu text is in. I've started building the site too.", 1],
    ],
  },
  {
    title: "Weekly newsletter",
    prompt: "Set up a weekly newsletter for regular customers.",
    posted: 3,
    dueDate: 21,
    tasks: [
      { title: "Design the template", summary: "A reusable layout with our colours.", deliverable: "An email template", price: 6000, held: true },
      { title: "Write the first four issues", summary: "Short, friendly and about what's fresh.", deliverable: "Four ready-to-send emails", price: 8000 },
    ],
  },
  {
    title: "Stock sheet",
    prompt: "Build a spreadsheet that tells me when flour and butter run low.",
    posted: 1,
    dueDate: 14,
    tasks: [
      { title: "Build the sheet", summary: "Track stock and highlight what's low.", deliverable: "A shared spreadsheet", price: 5000 },
      { title: "Write a one-page guide", summary: "So staff can use it without help.", deliverable: "A one-page PDF", price: 1500 },
    ],
  },
];

const isDone = ({ tasks }) => tasks.every((task) => task.status === "approved");
const written = ({ text, days }) => ({ text, at: daysAgo(days) });

// The steps that would have led to a sample project's current state.
const historyOf = ({ posted, taken, tasks }) => {
  const steps = tasks
    .filter((task) => task.held || task.status)
    .map((task) => ({
      event: "funded",
      task: task.title,
      amount: task.price,
      at: daysAgo(taken ? taken - 0.1 : posted - 0.1),
    }));
  if (!taken) return steps;
  steps.push({ event: "claimed", at: daysAgo(taken) });
  for (const { title, price, status, daysSince } of tasks) {
    if (!status) continue;
    const add = (event, days, extra) => steps.push({ event, task: title, at: daysAgo(days), ...extra });
    if (status === "in_progress") add("in_progress", daysSince);
    else add("in_progress", daysSince + 2);
    if (status === "submitted") add("submitted", daysSince);
    if (status === "approved") {
      add("submitted", daysSince + 0.5);
      add("approved", daysSince, { amount: price });
    }
  }
  steps.sort((a, b) => a.at - b.at);
  if (isDone({ tasks })) {
    steps.push({ event: "completed", at: steps.at(-1).at });
  }
  return steps;
};

// Makes a client and a freelancer with sample projects, sealed off from the
// real site by the `demo` id. The database deletes it all after a day.
const createDemo = async () => {
  const demo = crypto.randomUUID();
  const expiresAt = daysAgo(-1);
  const person = (name, role) => ({
    name,
    role,
    email: `${role}-${demo}@demo.invalid`,
    // Not a real hash, so nobody can log in to it with a password.
    password: "none",
    demo,
    expiresAt,
  });
  const [client, freelancer] = await User.insertMany([
    person("Maya", "client"),
    person("Arjun", "freelancer"),
  ]);

  const projects = await Task.insertMany(
    PROJECTS.map((project) => ({
      demo,
      expiresAt,
      title: project.title,
      prompt: project.prompt,
      createdAt: daysAgo(project.posted).toISOString(),
      dueDate: project.dueDate ? dayFromNow(project.dueDate) : "",
      rating: project.clientReview?.rating,
      clientReview: project.clientReview && written(project.clientReview),
      freelancerReview: project.freelancerReview && {
        rating: project.freelancerReview.rating,
        ...written(project.freelancerReview),
      },
      reviewsCloseAt: isDone(project)
        ? daysAgo(Math.min(...project.tasks.map((task) => task.daysSince)) - 14)
        : undefined,
      clientId: client.id,
      freelancerId: project.taken && freelancer.id,
      projectStatus: !project.taken ? "open" : isDone(project) ? "completed" : "assigned",
      history: historyOf(project),
      tasks: project.tasks.map(({ daysSince, held, submission, ...task }, i) => ({
        ...task,
        id: i + 1,
        submission: submission && {
          ...submission,
          submittedAt: daysAgo(daysSince).toISOString(),
          ...(held && { reviewBy: daysAgo(daysSince - reviewDays).toISOString() }),
        },
      })),
    })),
  );

  await Payout.insertMany(
    projects.flatMap((project, p) =>
      PROJECTS[p].tasks.flatMap(({ status, held, price, daysSince }, i) =>
        status === "approved" || held
          ? {
              projectId: project.id,
              taskId: i + 1,
              freelancerId: freelancer.id,
              amount: price,
              status: held ? "held" : "paid",
              paidAt: held ? undefined : daysAgo(daysSince),
              expiresAt,
            }
          : [],
      ),
    ),
  );

  await Message.insertMany(
    projects.flatMap((project, p) =>
      (PROJECTS[p].messages || []).map(([role, text, days]) => ({
        projectId: project.id,
        freelancerId: freelancer.id,
        senderId: role === "client" ? client.id : freelancer.id,
        text,
        createdAt: daysAgo(days),
        expiresAt,
      })),
    ),
  );
  return { client, freelancer };
};

module.exports = { createDemo };

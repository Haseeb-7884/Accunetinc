// IT tips and guides for the Insights section. Add a new object to publish a new article.

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "tip"; text: string };

export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  category: "Troubleshooting" | "Security" | "Google Workspace" | "Microsoft 365" | "Cloud";
  date: string; // ISO date
  readMins: number;
  body: Block[];
};

export const ARTICLES: Article[] = [
  {
    slug: "speed-up-a-slow-computer",
    title: "7 quick fixes for a slow computer",
    excerpt: "Before you replace your PC, try these safe fixes that solve most slowdowns in under 30 minutes.",
    category: "Troubleshooting",
    date: "2026-12-08",
    readMins: 4,
    body: [
      { type: "p", text: "A computer that used to feel fast rarely slows down because the hardware has worn out. Most of the time it is software piling up in the background. Work through these steps in order and test after each one." },
      { type: "h2", text: "1. Restart properly" },
      { type: "p", text: "Shutting the lid or using sleep does not clear memory. Do a full restart, especially if the computer has not been restarted in days. It also finishes pending updates." },
      { type: "h2", text: "2. Check what is using resources" },
      { type: "p", text: "On Windows press Ctrl + Shift + Esc to open Task Manager; on a Mac open Activity Monitor. Sort by CPU and Memory. A single app at the top of the list is usually the culprit." },
      { type: "h2", text: "3. Trim startup apps" },
      { type: "p", text: "Many programs quietly launch at startup. In Task Manager's Startup tab (or System Settings > General > Login Items on a Mac), disable anything you do not need straight away." },
      { type: "h2", text: "4. Free up disk space" },
      { type: "p", text: "Computers slow down noticeably when the main drive is more than about 90% full. Empty the recycle bin, clear your Downloads folder and run Disk Cleanup or Storage Management." },
      { type: "h2", text: "5. Install updates" },
      { type: "p", text: "Operating system and driver updates often include performance and security fixes. Run Windows Update or Software Update and restart when asked." },
      { type: "h2", text: "6. Scan for malware" },
      { type: "p", text: "Unexpected pop-ups, a browser homepage that changed by itself or a fan that runs constantly can all point to malware. Run a full scan with your security software." },
      { type: "h2", text: "7. Tame your browser" },
      { type: "p", text: "Dozens of open tabs and old extensions use a surprising amount of memory. Close tabs you do not need and remove extensions you do not recognise." },
      { type: "tip", text: "Still slow after all seven steps? Book a remote session and one of our technicians can look at it with you, usually without you leaving your desk." },
    ],
  },
  {
    slug: "spot-a-phishing-email",
    title: "How to spot a phishing email in 30 seconds",
    excerpt: "Phishing is still the most common way businesses get hacked. These five checks catch nearly every fake.",
    category: "Security",
    date: "2026-12-03",
    readMins: 3,
    body: [
      { type: "p", text: "Phishing emails pretend to come from someone you trust, such as your bank, a supplier or even your own boss, to trick you into clicking a link or sharing a password. Use these checks before you click anything." },
      { type: "h2", text: "The five-point check" },
      {
        type: "list",
        items: [
          "Look at the real sender address, not just the display name. A message from \"Microsoft\" sent from a random domain is fake.",
          "Hover over links before clicking. If the address shown does not match the company, do not click.",
          "Be suspicious of urgency: \"your account will be closed today\" is a classic pressure tactic.",
          "Never enter a password on a page you reached from an email. Go to the website directly instead.",
          "Unexpected attachments, invoices or shared files deserve a quick call to the sender to confirm.",
        ],
      },
      { type: "h2", text: "What to do if you clicked" },
      { type: "p", text: "Do not panic and do not hide it. Change the password of the affected account straight away, turn on two-step verification and let your IT support know so they can check for anything suspicious." },
      { type: "tip", text: "Accunet can set up email filtering, two-step verification and short staff training to cut phishing risk across your whole team." },
    ],
  },
  {
    slug: "move-business-email-to-google-workspace",
    title: "Moving your business email to Google Workspace: a checklist",
    excerpt: "Planning a switch from another email provider? Follow this checklist for a smooth move with no lost mail.",
    category: "Google Workspace",
    date: "2026-11-26",
    readMins: 5,
    body: [
      { type: "p", text: "Google Workspace gives your team professional Gmail on your own domain, plus Drive, Docs, Meet and Calendar. A well-planned migration takes days, not weeks, and your team keeps every old message." },
      { type: "h2", text: "Before the move" },
      {
        type: "list",
        items: [
          "List every mailbox, shared inbox and email alias you use today.",
          "Confirm who manages your domain's DNS settings, because you will need to update them.",
          "Choose the right Workspace plan for storage and features.",
          "Tell your team the migration date and what will change for them.",
        ],
      },
      { type: "h2", text: "During the move" },
      {
        type: "list",
        items: [
          "Verify your domain in the Google Admin console.",
          "Create user accounts and groups to match your old setup.",
          "Copy existing email, contacts and calendars with Google's migration tools.",
          "Switch your MX records so new mail arrives in Gmail.",
        ],
      },
      { type: "h2", text: "After the move" },
      { type: "p", text: "Run a final sync to catch any mail that arrived during the switch, set up SPF, DKIM and DMARC records so your messages do not land in spam, and help everyone set up Gmail on their phones." },
      { type: "tip", text: "We handle Google Workspace migrations end to end, including DNS, data transfer and user support afterwards." },
    ],
  },
  {
    slug: "google-workspace-or-microsoft-365",
    title: "Google Workspace or Microsoft 365: which fits your business?",
    excerpt: "Both give you professional email, files and meetings. The right choice depends on how your team already works.",
    category: "Microsoft 365",
    date: "2026-11-18",
    readMins: 4,
    body: [
      { type: "p", text: "Google Workspace and Microsoft 365 both give a business professional email on its own domain, shared calendars, cloud file storage, video meetings and strong security. Neither is simply better. The best choice is the one that fits how your team works today." },
      { type: "h2", text: "Google Workspace tends to suit teams that" },
      {
        type: "list",
        items: [
          "Work mostly in the web browser, on any computer.",
          "Edit documents together in real time, often at the same moment.",
          "Want a simple admin console and fewer settings to manage.",
          "Already use Gmail or Google Drive personally.",
        ],
      },
      { type: "h2", text: "Microsoft 365 tends to suit teams that" },
      {
        type: "list",
        items: [
          "Rely on desktop Word, Excel and Outlook, including complex spreadsheets and macros.",
          "Use Windows computers that they want to manage centrally.",
          "Exchange many Office files with clients and suppliers.",
          "Already chat and meet in Microsoft Teams.",
        ],
      },
      { type: "h2", text: "Questions to ask before you choose" },
      {
        type: "list",
        items: [
          "Which apps does your team open first thing every morning?",
          "Do any of your business tools only work with one of the two?",
          "How much email and how many files would need to move?",
          "Who will manage users, passwords and devices day to day?",
        ],
      },
      { type: "p", text: "Switching later is possible, but it takes planning, so it is worth choosing carefully. Licences are billed per user, per month by Google or Microsoft, and both offer several plan levels." },
      { type: "tip", text: "Not sure which one fits? Our Google Workspace & Microsoft 365 page has a short onboarding form and an assistant that answers common questions, and we'll recommend the right platform for your team." },
    ],
  },
];

export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);

export const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

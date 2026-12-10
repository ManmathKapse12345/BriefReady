import { DECISION_IDS, type DecisionId } from "@/core/decisions";

/**
 * Hand-made labelled requests. SIMULATED data: written by the AI that also wrote the rules,
 * so even the held-out set is not independent. Real, human-labelled requests are planned for Round 3.
 *
 * gold is nine letters in this order: deliverable, pages, features, content, look, deadline, done, approver, limits
 * C = a careful reviewer would call it Confirmed (concrete, in the client's words)
 * U = Unclear (said, but vague, hedged or incomplete)   M = Missing (not in the request)
 */
export type Label = "C" | "U" | "M";
export type GoldItem = { id: string; set: "dev" | "held-out" | "fresh"; text: string; gold: string };

export const LABEL_STATUS = { C: "confirmed", U: "unclear", M: "missing" } as const;

export const goldFor = (g: string): Record<DecisionId, Label> => {
  const out = {} as Record<DecisionId, Label>;
  DECISION_IDS.forEach((id, i) => (out[id] = g[i] as Label));
  return out;
};

export const DEV: GoldItem[] = [
  {
    id: "d01-bakery",
    set: "dev",
    gold: "CUCUUUMUU",
    text: `Hi, we run a small bakery in Pune and want a nice modern website. Maybe 5 pages, something like our Instagram. Customers should be able to order cakes online and pay by UPI. We will send the photos later. We need it soon, before the festival season if possible. Budget is flexible. My wife will look at the design. It must work on phones.`,
  },
  {
    id: "d02-gym",
    set: "dev",
    gold: "CMCCUCMCU",
    text: `We have 3 gyms and need an app for members. Members book classes and see their plan. Should look professional, maybe like Cult.fit. Launch by 20 March 2027. Budget around 4 lakh. Our manager Priya signs off on everything. We have the logo and class photos and will share them next week.`,
  },
  {
    id: "d03-one-line",
    set: "dev",
    gold: "UMMMUUMMM",
    text: `Need something cool for my startup, a platform or app, whatever works, ASAP. Nothing fancy.`,
  },
  {
    id: "d04-concrete",
    set: "dev",
    gold: "CCMMMCMCC",
    text: `I need a website with 4 pages. Deadline is 12 February 2027. Budget is ₹80,000. Priya approves the final design.`,
  },
  {
    id: "d05-restaurant",
    set: "dev",
    gold: "CMCMUUMMM",
    text: `Bhai we want to make an app for our restaurant, orders should come directly, no Zomato commission. Something simple. Launch before Holi.`,
  },
  {
    id: "d06-bullets",
    set: "dev",
    gold: "MCCCMCMMC",
    text: `- 6 pages: home, about, services, gallery, blog, contact
- contact form with email notification
- WordPress only
- Go live 1 April 2027
- Budget max ₹60,000
- Photos from us by 15 March`,
  },
  {
    id: "d07-email",
    set: "dev",
    gold: "CMMMUCMMM",
    text: `Hello team,
Please build a portfolio site for my photography. Reach me on 9876543210. Needs to look premium and minimal. Deadline: 5th May.
Regards, Arjun`,
  },
  {
    id: "d08-store",
    set: "dev",
    gold: "CMCMMCMCM",
    text: `We need an online store with 10 products to start. Customers pay by card. Delivery tracking would be nice. Launch 1 June 2027. Our CEO Meera decides.`,
  },
  {
    id: "d09-hedges",
    set: "dev",
    gold: "UUMMMUMMM",
    text: `I think we might need an app, or maybe a website, not sure yet. Could be around 10 screens. Probably by next month.`,
  },
  {
    id: "d10-dashboard",
    set: "dev",
    gold: "CMCMMMCCC",
    text: `Need an internal dashboard for our sales team. It must integrate with our existing database. Done means managers can see weekly numbers without asking us. Our CTO Rahul signs off.`,
  },
  {
    id: "d11-tiny",
    set: "dev",
    gold: "CCMMUMMMM",
    text: `Website for my dad's shop, 5 pages, simple.`,
  },
  {
    id: "d12-android",
    set: "dev",
    gold: "CMMMMUMMC",
    text: `Looking for a mobile app. Around two hundred users at first. Budget: 1.5 lakh maximum. Android only. Need it by end of March.`,
  },
  {
    id: "d13-hinglish",
    set: "dev",
    gold: "CUMCUUMMC",
    text: `Bhai mujhe apni dukaan ke liye ek website chahiye, kuch simple sa. 4-5 pages. Jaldi chahiye, next month tak. Budget 50k tak hai. Photos main bhej dunga.`,
  },
  {
    id: "d14-logo",
    set: "dev",
    gold: "CMMMUCMCC",
    text: `Hi, we are launching a cold-pressed juice brand called Pulp in Mumbai. Need a logo and basic brand colours. Something fresh and young, not too corporate. Final files in PNG and SVG. Please share 3 options by Friday 20 Dec. Our founder Meera will pick the final one.`,
  },
  {
    id: "d15-app",
    set: "dev",
    gold: "CMCMUUMMC",
    text: `We want a mobile app for our yoga studio where members can book classes and see the timetable. iOS and Android both. Launch should be before the January batch starts, around 6 Jan. Budget is up to 80k. Make it easy to use.`,
  },
  {
    id: "d16-video",
    set: "dev",
    gold: "CMMUUCMMM",
    text: `Can you edit our wedding video? About 40 mins raw footage. Want a 5 minute highlight reel with music. Need it in 10 days. Cinematic look please.`,
  },
  {
    id: "d17-shop",
    set: "dev",
    gold: "CMCCMCMCC",
    text: `I need an online store to sell handmade candles. Around 25 products, payment with Razorpay, shipping in India only. I will give product photos and descriptions next week. Needs to be live by 15 Jan. My brother Arjun approves everything.`,
  },
  {
    id: "d18-vague2",
    set: "dev",
    gold: "CMMMUUMMM",
    text: `Need a good website for my consulting firm, professional and clean. Will discuss details later. ASAP.`,
  },
  {
    id: "d19-dash",
    set: "dev",
    gold: "CMCUMUCCM",
    text: `Build a dashboard that shows our weekly sales from the Excel sheet. Charts by region and by product. Should refresh automatically. Our ops head Kavita needs to sign off before we use it. Deadline end of the month.`,
  },
  {
    id: "d20-bot",
    set: "dev",
    gold: "CMCMMCMMC",
    text: `We need a WhatsApp chatbot for appointments at our dental clinic. Patients should be able to book, cancel and get reminders the day before. We have about 300 patients. Budget 40,000 rupees. Should be done in 3 weeks.`,
  },
  {
    id: "d21-ppt",
    set: "dev",
    gold: "CCMCUCMMM",
    text: `Please make a 12 slide pitch deck for investors. Modern, minimal. I will send the content tomorrow. Need by Monday 14 Dec 5 pm.`,
  },
  {
    id: "d22-hing",
    set: "dev",
    gold: "CUCCUUMMU",
    text: `Bhai ek website chahiye mere restaurant ke liye, menu aur gallery dikhana hai. Jaldi chahiye, shayad 3-4 pages. Photos main bhej dunga. Kuch achha sa bana do, budget kam hai.`,
  },
  {
    id: "d23-landing",
    set: "dev",
    gold: "CCCCCCMCC",
    text: `Landing page for our SaaS launch. One page. Hero, features, pricing table with 3 plans, and a signup form that saves emails to Mailchimp. Brand colours are navy #16213a and orange. Copy is ready in the attached doc. Live by 18 Dec. Anita (CMO) approves. Must load under 2 seconds.`,
  },
  {
    id: "d24-short",
    set: "dev",
    gold: "CMMMUMMMM",
    text: `Make me a modern app.`,
  },
  {
    id: "d25-long",
    set: "dev",
    gold: "CMUMUUMCU",
    text: `Hello team, following our call yesterday. To recap, the school wants a portal where parents can see attendance and fee dues. Teachers mark attendance daily. The principal, Mr Rao, has to approve the design before development. We have about 600 students. Hosting should be cheap. We would like to finish before the new academic year in April. Not sure about SMS alerts yet, maybe later. UI should be simple for older parents.`,
  },
];

/** Written after the dev set and first run once with frozen rules. The rules were widened afterwards (on dev misses, and one held-out regression), so this set is no longer a clean test. */
export const HELD_OUT: GoldItem[] = [
  {
    id: "h01-ngo",
    set: "held-out",
    gold: "CMCCMCMCC",
    text: `Hi! Our NGO wants a donation website. Donors should be able to give by UPI and get a receipt by email. We have the logo and will send stories and photos. Need it live by 14 February 2027. Our trustee Mr. Rao approves everything. Budget is ₹1,00,000.`,
  },
  {
    id: "h02-clinic",
    set: "held-out",
    gold: "UMCMUUMMM",
    text: `Need something modern for our clinic. Maybe an app, maybe a site. Patients should book appointments. Soon.`,
  },
  {
    id: "h03-brochure",
    set: "held-out",
    gold: "CCMMCCMMU",
    text: `We want to redo our logo and brochure. 3 brochure pages, A4. Logo in blue and white like our current one. Print-ready files by 3rd March 2027. Don't know the budget yet.`,
  },
  {
    id: "h04-bot",
    set: "held-out",
    gold: "CMCMMMMCC",
    text: `Build me a Telegram bot that sends daily cricket scores. Just text, no pictures. Free hosting only. I'll review it myself and tell you if it's okay.`,
  },
  {
    id: "h05-webinar",
    set: "held-out",
    gold: "CCCCMCMMM",
    text: `Quick landing page for our webinar on 20 January 2027. Sign-up form with name and email. Copy will come from marketing next week. Needs to be done in 3 days.`,
  },
  {
    id: "h06-school",
    set: "held-out",
    gold: "CMCMMUMCU",
    text: `We are a school and need a fee payment portal. Parents pay online, we get reports. It should be very secure. Principal Mrs. Das will give final approval. Budget ₹2,50,000. Go live before the new session starts.`,
  },
  {
    id: "h07-hello",
    set: "held-out",
    gold: "MMMMMMMMM",
    text: `Hi, I need help with my project. Will explain on call.`,
  },
  {
    id: "h08-sarees",
    set: "held-out",
    gold: "CMCCUCMCC",
    text: `Our store sells handloom sarees. We want an e-commerce site where women can browse sarees by colour and fabric, add to cart and pay. We have 200 products with photos ready. Shipping across India. We want it by 1 May 2027 and our budget is up to ₹1.2 lakh. My sister Kavya will approve the designs. It should feel premium.`,
  },
];

/**
 * Written AFTER the last rules change, labelled BEFORE the first run, run once. Never tuned on.
 * Same author as the rules (the AI), so SIMULATED. It is the only set here that the rules have not seen.
 */
export const FRESH: GoldItem[] = [
  { id: "f01-dental", set: "fresh", gold: "CCCMMCMCC", text: `We're a dental clinic in Mysuru. Need a website, 5 pages (home, treatments, doctors, gallery, contact). Patients should be able to book appointments online. Our doctor Dr. Shetty will approve. Want it ready by 15 March 2027. Budget is 60k.` },
  { id: "f02-delivery", set: "fresh", gold: "CMCMUUMCC", text: `Need a mobile app for my delivery startup. Riders see orders and update status. Looks should be clean and friendly. Android first. I will decide on the final build. We have no budget yet but need something in 2 months.` },
  { id: "f03-pitch", set: "fresh", gold: "CCMCCCMCM", text: `Please make a 10 slide pitch deck for investors. Use our brand colours (navy and orange). I will send the numbers on Monday. Needs to be ready by Friday 18 December. Rohit from our side will sign it off.` },
  { id: "f04-farm", set: "fresh", gold: "UMUMMMMMU", text: `Something like Airbnb but for farm stays. Will figure out details later. Budget decent.` },
  { id: "f05-library", set: "fresh", gold: "UMCMMCMCC", text: `We want to digitise our school's library. Students scan their ID card to borrow books, librarian sees overdue list. Must work offline on the old Windows PCs. Go-live at start of July 2027. Principal signs off. Budget ₹3 lakh.` },
  { id: "f06-homepage", set: "fresh", gold: "CCCCCUMCM", text: `Redesign our existing website's homepage only. Keep our current logo and the green colour scheme. Add a testimonials section and a WhatsApp chat button. Content stays the same. We want it live before Diwali 2027. Ankit will approve.` },
  { id: "f07-reels", set: "fresh", gold: "CMMCUCMMM", text: `hey can u make me instagram reel editing for my cafe, 3 reels, trendy look, music from my side. need by 5 jan.` },
  { id: "f08-inventory", set: "fresh", gold: "CMCMMUUCC", text: `Inventory management web app for our warehouse. Staff scan barcodes with phone, stock updates live, low stock alert on email. Must integrate with Tally. Budget max 5 lakh. Delivery in 6 weeks, we'll test for a week and if there are no major bugs we'll accept. Warehouse head Suresh approves.` },
  { id: "f09-logo", set: "fresh", gold: "CMMMMMMMM", text: `Need a quote for a logo. Thanks` },
  { id: "f10-architects", set: "fresh", gold: "CCMCCCMCU", text: `We need a portfolio site for our architecture firm: 8 pages max, black and white minimal, project photos will be provided by our team, deadline 30 April 2027, partners Mehta and Iyer approve together, it should load fast.` },
];

/** Text with no request in it. The brief must stay empty. */
export const NOISE: string[] = [
  "asdf qwer zxcv uiop hjkl",
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.",
  "😀😀😀 ??? !!! ...",
  "The quick brown fox jumps over the lazy dog. Thanks, regards.",
  "1 2 3 4 5 6 7 8 9 10",
];

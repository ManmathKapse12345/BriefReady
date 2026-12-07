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
export type GoldItem = { id: string; set: "dev" | "held-out"; text: string; gold: string };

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
];

/** Written after the dev set and run once after the rules were frozen. Not used to tune anything. */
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

/** Text with no request in it. The brief must stay empty. */
export const NOISE: string[] = [
  "asdf qwer zxcv uiop hjkl",
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.",
  "😀😀😀 ??? !!! ...",
  "The quick brown fox jumps over the lazy dog. Thanks, regards.",
  "1 2 3 4 5 6 7 8 9 10",
];

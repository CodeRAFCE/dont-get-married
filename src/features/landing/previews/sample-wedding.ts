/**
 * Illustrative data for the landing-page product previews.
 * Sample names, dates and amounts only; nothing here is real user data.
 */
import {
  CalendarDays,
  ClipboardList,
  Globe,
  Images,
  LayoutDashboard,
  type LucideIcon,
  Users,
  Wallet,
} from "lucide-react";

export const sampleCouple = {
  names: "Ananya & Kabir",
  partners: ["Ananya", "Kabir"],
  initials: "AS",
} as const;

export const sampleWedding = {
  date: "14 February 2027",
  shortDate: "14 Feb 2027",
  weekdayDate: "Sunday, 14 February 2027",
  city: "Udaipur",
} as const;

export type SampleTask = { label: string; done: boolean };

export type SampleEvent = {
  day: string;
  name: string;
  time: string;
  place: string;
  progress: string;
  tasks?: readonly SampleTask[];
};

const haldi: SampleEvent = {
  day: "12 FEB",
  name: "Haldi",
  time: "10:00 am",
  place: "Courtyard",
  progress: "10 of 10 tasks",
};

const mehendi: SampleEvent = {
  day: "12 FEB",
  name: "Mehendi",
  time: "4:00 pm",
  place: "Garden terrace",
  progress: "8 of 10 tasks",
  tasks: [
    { label: "Book mehendi artists", done: true },
    { label: "Bangles for the bridesmaids", done: false },
    { label: "Floor seating & cushions", done: false },
  ],
};

const sangeet: SampleEvent = {
  day: "13 FEB",
  name: "Sangeet",
  time: "7:30 pm",
  place: "Durbar hall",
  progress: "6 of 10 tasks",
};

const weddingCeremony: SampleEvent = {
  day: "14 FEB",
  name: "Wedding Ceremony",
  time: "6:00 pm",
  place: "Lakeside lawn",
  progress: "9 of 14 tasks",
};

const reception: SampleEvent = {
  day: "15 FEB",
  name: "Reception",
  time: "7:00 pm",
  place: "Grand ballroom",
  progress: "3 of 4 tasks",
};

/** All ceremonies in date order. */
export const sampleEvents = [
  haldi,
  mehendi,
  sangeet,
  weddingCeremony,
  reception,
] as const;

export type SampleRsvp = "attending" | "pending";

/** The ceremonies on the Mehta family's personal invitation. */
export const sampleInvitation = {
  family: "Mehta family",
  events: [
    { event: mehendi, rsvp: "attending" },
    { event: sangeet, rsvp: "attending" },
    { event: weddingCeremony, rsvp: "pending" },
  ],
} as const satisfies {
  family: string;
  events: readonly { event: SampleEvent; rsvp: SampleRsvp }[];
};

export const dashboardLinks: readonly { label: string; icon: LucideIcon }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Events", icon: CalendarDays },
  { label: "Tasks", icon: ClipboardList },
  { label: "Expenses & Budget", icon: Wallet },
  { label: "Guests", icon: Users },
  { label: "Wedding Website", icon: Globe },
  { label: "Photo Gallery", icon: Images },
];

export const dashboardMetrics: readonly {
  label: string;
  value: string;
  /** Smaller text after the value, such as "of 48". */
  total?: string;
  note: string;
}[] = [
  { label: "Active events", value: "5", note: "Next: Haldi" },
  { label: "Tasks completed", value: "36", total: "of 48", note: "12 to go" },
  { label: "Total expenses", value: "₹18.4L", note: "of ₹32L budget" },
  { label: "Guest records", value: "186", note: "172 invites shared" },
];

export const attentionTasks = [
  { label: "Confirm pandit for the pheras", event: "Wedding Ceremony" },
  { label: "Confirm sound and lighting", event: "Sangeet" },
] as const;

export const sampleGuests = [
  {
    family: "Mehta family",
    size: "4 guests",
    invitedTo: "Mehendi, Sangeet, Wedding",
    rsvp: "2 of 3 events",
  },
  {
    family: "Iyer family",
    size: "2 guests",
    invitedTo: "Wedding, Reception",
    rsvp: "Awaiting reply",
  },
  {
    family: "Dr Farah Khan",
    size: "1 guest",
    invitedTo: "Sangeet, Reception",
    rsvp: "2 of 2 events",
  },
  {
    family: "Bose family",
    size: "5 guests",
    invitedTo: "All 5 events",
    rsvp: "Awaiting reply",
  },
  {
    family: "Gill family",
    size: "3 guests",
    invitedTo: "Haldi, Wedding",
    rsvp: "2 of 2 events",
  },
] as const;

export const ceremonyAlbums = [
  "Haldi",
  "Mehendi",
  "Sangeet",
  "Wedding",
  "Reception",
] as const;

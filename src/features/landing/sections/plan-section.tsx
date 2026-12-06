import { CalendarDays, CircleCheck, Wallet } from "lucide-react";
import { type StoryFeature, StorySection } from "../components/story-section";
import { sectionIds } from "../journey";
import { PlanningPreview } from "../previews/planning-preview";

const features: StoryFeature[] = [
  { icon: CalendarDays, label: "A shared schedule for the whole family" },
  { icon: CircleCheck, label: "A checklist for each event" },
  { icon: Wallet, label: "Expenses and vendors, with an optional budget" },
];

export function PlanSection() {
  return (
    <StorySection
      id={sectionIds.plan}
      className="bg-section-warm"
      eyebrow="Plan"
      title={
        <>
          Plan together, <em>ceremony by ceremony.</em>
        </>
      }
      intro="Bring the family into one wedding workspace. Add checklists to each ceremony and keep vendor details and expenses together."
      features={features}
      preview={<PlanningPreview />}
    />
  );
}

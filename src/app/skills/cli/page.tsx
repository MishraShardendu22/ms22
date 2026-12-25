import { redirect } from "next/navigation";

// The skills-sync tool lives in a private repository, so its guide is gone.
export default function SkillsCliPage() {
  redirect("/skills");
}

import {
  Award,
  Bot,
  BrainCircuit,
  Briefcase,
  ClipboardCheck,
  Clock,
  Dumbbell,
  FileText,
  FlaskConical,
  FolderGit2,
  GraduationCap,
  Heart,
  Home,
  Link as LinkIcon,
  Mail,
  Shield,
} from "lucide-react";
import { SUBDOMAINS } from "./domains";

export interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Secondary items (socials, contact, blog) sit below the divider in the dock. */
  secondary?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { name: "Home", href: "/", icon: Home },
  { name: "Education", href: "/#education", icon: GraduationCap },
  { name: "Timeline", href: "/#timeline", icon: Clock },
  { name: "Projects", href: "/projects", icon: FolderGit2 },
  { name: "Experience", href: "/experiences", icon: Briefcase },
  { name: "Volunteer", href: "/volunteer", icon: Heart },
  { name: "Certifications", href: "/certificates", icon: Award },
  { name: "Lab", href: "/lab", icon: FlaskConical },
  { name: "Agent Skills", href: "/skills", icon: Bot },
  { name: "Gym Progress", href: "/gym", icon: Dumbbell },
  { name: "Claude Usage", href: "/claude", icon: BrainCircuit },
  { name: "My Socials", href: "/links", icon: LinkIcon, secondary: true },
  { name: "Contact", href: "/#contact", icon: Mail, secondary: true },
  {
    name: "Blog",
    href: `${SUBDOMAINS.blogs.replace(/\/$/, "")}/read`,
    icon: FileText,
    secondary: true,
  },
  { name: "Privacy", href: "/privacy", icon: Shield, secondary: true },
  // The owner's private page. It asks for the admin login.
  { name: "Review", href: "/review", icon: ClipboardCheck, secondary: true },
];

import {
  GitHubIcon,
  InstagramIcon,
  LinkedInIcon,
  ResumeIcon,
  TwitterXIcon,
  YouTubeIcon,
} from "@/component/Icons";
import { PROFILES } from "../profiles";
import type { Introduction } from "./types";

export const SocialLinks = {
  GitHub: {
    url: PROFILES.github,
    icon: GitHubIcon,
  },
  LinkedIn: {
    url: PROFILES.linkedin,
    icon: LinkedInIcon,
  },
  YouTube: {
    url: PROFILES.youtube,
    icon: YouTubeIcon,
  },
  Instagram: {
    url: PROFILES.instagram,
    icon: InstagramIcon,
  },
  Twitter: {
    url: PROFILES.x,
    icon: TwitterXIcon,
  },
  resume: {
    url: "https://drive.google.com/drive/folders/1s48wtD34inP2tK5FxQjaj2OtBpFAi7l8?usp=sharing",
    icon: ResumeIcon,
  },
};

export const myIntro: Introduction = {
  name: "Shardendu Sankritya Mishra",
  role: "Engineer and Science Enthusiast",
  about:
    "I am a Software Engineer, I work with Linux, Git, Web Technologies, Cloud Platforms and AI/ML. I absolutely love Engineering solutions for problems.",
};

export const Language = ["English", "Hindi", "French"];

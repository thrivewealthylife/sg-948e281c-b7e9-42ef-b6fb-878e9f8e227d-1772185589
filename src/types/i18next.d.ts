import "i18next";
import common from "@/locales/en/common.json";
import auth from "@/locales/en/auth.json";
import exercises from "@/locales/en/exercises.json";
import home from "@/locales/en/home.json";
import pillars from "@/locales/en/pillars.json";
import journeys from "@/locales/en/journeys.json";
import profile from "@/locales/en/profile.json";
import milestones from "@/locales/en/milestones.json";
import nav from "@/locales/en/nav.json";
import settings from "@/locales/en/settings.json";
import aiCoach from "@/locales/en/aiCoach.json";
import user from "@/locales/en/user.json";
import time from "@/locales/en/time.json";
import footer from "@/locales/en/footer.json";
import misc from "@/locales/en/misc.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      common: typeof common;
      auth: typeof auth;
      exercises: typeof exercises;
      home: typeof home;
      pillars: typeof pillars;
      journeys: typeof journeys;
      profile: typeof profile;
      milestones: typeof milestones;
      nav: typeof nav;
      settings: typeof settings;
      aiCoach: typeof aiCoach;
      user: typeof user;
      time: typeof time;
      footer: typeof footer;
      misc: typeof misc;
    };
  }
}
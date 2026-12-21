export type Locale = "en" | "id" | "ja";

export type ProjectCategoryId = "all" | "fullstack" | "mobile-api" | "applied-ml";
export type FieldNoteCategoryId = "all" | "japanese" | "anime" | "audio";

export type ExternalLink = {
  label: string;
  href: string;
};

export type LanguageSkill = {
  code: string;
  name: string;
  level: string;
  isLearning?: boolean;
};

export type ProjectItem = {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  categoryId: Exclude<ProjectCategoryId, "all">;
  categoryLabel: string;
  summary: string;
  architectureNote: string;
  stack: string[];
  links: ExternalLink[];
};

export type ExperienceItem = {
  id: string;
  stationCode: string;
  period: string;
  role: string;
  organization: string;
  tag: string;
  summary: string;
  highlights: string[];
};

export type FieldNoteItem = {
  id: string;
  code: string;
  categoryId: Exclude<FieldNoteCategoryId, "all">;
  categoryLabel: string;
  title: string;
  subtitle: string;
  body: string;
  tags: string[];
};

export type RotationTrack = {
  title: string;
  artist: string;
  format: string;
  tag: string;
};

export type MottoContent = {
  eyebrow: string;
  jpQuote: string;
  romaji: string;
  translation: string;
  note: string;
};

export type AudioProfile = {
  id: "night-coding" | "vocal-ost" | "reference";
  label: string;
  signature: string;
  focus: string;
  notes: string;
  tracks: RotationTrack[];
};

export type PortalTone = "mygo" | "aobuta" | "rose" | "enoden";

export type PortalStat = {
  label: string;
  value: string;
  sub: string;
};

export type PortalDirectoryItem = {
  code: string;
  label: string;
  sub: string;
  href: string;
  external?: boolean;
};

export type PortalDirectoryGroup = {
  id: string;
  code: string;
  title: string;
  tone: PortalTone;
  items: PortalDirectoryItem[];
};

export type PortalUpdateItem = {
  date: string;
  tag: string;
  tone: PortalTone;
  text: string;
};

export type PortalCollabCard = {
  code: string;
  title: string;
  inspiration: string;
  tone: PortalTone;
  summary: string;
  ctaLabel: string;
  href: string;
  external?: boolean;
};

export type PortalData = {
  welcomeEyebrow: string;
  welcomeTitle: string;
  welcomeBody: string;
  collabBadge: string;
  enterPortfolioCta: string;
  openJpStudyCta: string;
  stats: PortalStat[];
  directoryBoxCode: string;
  directoryBoxTitle: string;
  directoryGroups: PortalDirectoryGroup[];
  collabBoxCode: string;
  collabBoxTitle: string;
  collabCards: PortalCollabCard[];
  updatesBoxCode: string;
  updatesBoxTitle: string;
  updates: PortalUpdateItem[];
  statusBoxCode: string;
  statusBoxTitle: string;
  statusItems: Array<{ label: string; value: string }>;
  linksBoxCode: string;
  linksBoxTitle: string;
};

export type PortfolioContent = {
  ui: {
    nav: {
      portal: string;
      home: string;
      work: string;
      journey: string;
      notes: string;
      contact: string;
      sayHello: string;
    };
    hero: {
      statusLine: string;
      wordmarkDefinitionTerm: string;
      wordmarkDefinitionBody: string;
      ctaWork: string;
      ctaNotes: string;
      ctaGithub: string;
      copyEmail: string;
      copiedEmail: string;
      metrics: {
        academicLabel: string;
        academicValue: string;
        academicSub: string;
        focusLabel: string;
        focusValue: string;
        focusSub: string;
        languageLabel: string;
        languageValue: string;
        languageSub: string;
      };
      dossierTitle: string;
      roleLabel: string;
      baseLabel: string;
      educationLabel: string;
      languagesLabel: string;
      stackLabel: string;
      gpaPrefix: string;
      rotationTitle: string;
      rotationCta: string;
    };
    projects: {
      index: string;
      eyebrow: string;
      title: string;
      subtitle: string;
      filterAria: string;
      categories: Record<ProjectCategoryId, string>;
      openNotes: string;
      closeNotes: string;
      privateBuild: string;
    };
    experience: {
      index: string;
      eyebrow: string;
      title: string;
      subtitle: string;
      routeNoteTitle: string;
      routeNoteBody: string;
    };
    notes: {
      index: string;
      eyebrow: string;
      title: string;
      subtitle: string;
      filterAria: string;
      categories: Record<FieldNoteCategoryId, string>;
      audioDeckTitle: string;
      audioDeckSubtitle: string;
      audioSelectAria: string;
      signatureLabel: string;
      focusLabel: string;
      notesLabel: string;
      curveLabel: string;
      rotationTracksLabel: string;
    };
    contact: {
      index: string;
      eyebrow: string;
      title: string;
      subtitle: string;
      directEmailLabel: string;
      sendEmail: string;
      copyEmail: string;
      copiedEmail: string;
      backToTop: string;
      colophonLeft: string;
      colophonRight: string;
    };
  };
  profile: {
    name: string;
    shortName: string;
    jpName: string;
    handle: string;
    role: string;
    location: string;
    coordinates: string;
    email: string;
    githubUrl: string;
    university: string;
    gpa: string;
    headline: string;
    bio: string;
    languages: LanguageSkill[];
    coreStack: string[];
  };
  motto: MottoContent;
  featuredRotation: RotationTrack[];
  projects: ProjectItem[];
  experiences: ExperienceItem[];
  fieldNotes: FieldNoteItem[];
  audioProfiles: AudioProfile[];
  portal: PortalData;
};

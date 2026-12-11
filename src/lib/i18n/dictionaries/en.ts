import type { Dictionary } from "../types";

export const enDictionary: Dictionary = {
  meta: {
    siteTitle: "BEYOND THE CODE — Arif Erdem Taşgın",
    siteDescription:
      "Interactive AI-powered portfolio of Arif Erdem Taşgın, Computer Engineering student at Marmara University. Software Engineering, AI/ML projects, and source-grounded Ask Arif AI.",
    pageTitles: {
      about: "About — Arif Erdem Taşgın",
      projects: "Projects — Arif Erdem Taşgın",
      assistant: "Ask Arif AI — BEYOND THE CODE",
      recruiter: "Recruiter View — Arif Erdem Taşgın",
      resume: "Resume — Arif Erdem Taşgın",
      contact: "Contact — Arif Erdem Taşgın",
      privacy: "Privacy & AI Transparency — BEYOND THE CODE",
    },
  },
  nav: {
    skipToContent: "Skip to main content",
    brandLabel: "Arif Erdem Taşgın",
    projects: "Projects",
    about: "About",
    assistant: "Ask Arif AI",
    recruiter: "Recruiter View",
    contact: "Contact",
    resume: "Resume",
    menuOpen: "Open navigation menu",
    menuClose: "Close navigation menu",
    languageLabel: "Language switcher",
  },
  home: {
    hero: {
      headline: "BEYOND THE CODE.",
      roleLine: "Arif Erdem Taşgın — Computer Engineering Student",
      availabilityBadge: "Open to Internship Opportunities",
      supportingStatement:
        "Merakla öğreniyor, mühendislikle geliştiriyor ve teknolojiyle geleceği şekillendirmeyi hedefliyorum.",
      ctaProjects: "View Projects",
      ctaResume: "View Resume",
      ctaAssistant: "Ask Arif AI",
      phaseLabel: "Phase Construct — Dynamical System Trajectory",
    },
    engineer: {
      title: "The Engineer",
      lead: "Second-year Computer Engineering student at Marmara University building foundations in systems programming, algorithms, and machine learning.",
      narrative: [
        "Since beginning Computer Engineering in 2025, my focus has been connecting low-level fundamentals in C and object-oriented architecture in Java with applied data science and machine learning workflows in Python.",
        "Rather than treating coursework and side projects as isolated exercises, I document problem constraints, data structures, and trade-offs across public repositories—and built this portfolio as a working full-stack and RAG system to demonstrate that engineering process directly.",
      ],
      timelineTitle: "Academic Path",
      timelineItems: [
        {
          period: "2025 – Present",
          heading: "B.Sc. in Computer Engineering — Marmara University",
          detail:
            "Second-year undergraduate focusing on Algorithms, Data Structures, OOP, Numerical Methods, and Software Engineering.",
        },
        {
          period: "2025 – 2026",
          heading: "Systems, OOP & Applied Machine Learning Repositories",
          detail:
            "Built C data structures and console engine projects, collaborated on the 3-person JavaFX GhostHunter game, and trained scikit-learn regression/classification pipelines.",
        },
        {
          period: "Current Goal",
          heading: "Software Engineering & AI/ML Internship",
          detail:
            "Seeking an internship opportunity to contribute to production software, learn from experienced engineering teams, and grow in AI/ML systems.",
        },
      ],
      interestsTitle: "Focus Areas",
      linkToAbout: "Read full background",
    },
    dna: {
      title: "Technical DNA",
      lead: "Every skill listed here is tied directly to verified public code or formal academic foundations—no arbitrary percentage bars.",
      tierLabels: {
        "verified-project": "Used in verified projects",
        "academic-foundation": "Academic foundation",
        exploring: "Currently building",
      },
      evidenceHeading: "Verified project evidence",
      artifactsHeading: "Inspected files & repositories",
      noLinkedProjects: "Demonstrated directly inside this portfolio architecture.",
    },
    projects: {
      title: "Selected Projects",
      lead: "Projects ranked by algorithmic depth, architectural clarity, and verification status. Team projects separate individual contributions from group work.",
      teamBadge: "Team Project (3 developers)",
      soloBadge: "Solo Project",
      viewCaseStudy: "Inspect case study",
      viewAllProjects: "Explore all verified projects",
    },
    assistantSection: {
      headline: "Don't just read my portfolio. Ask it.",
      lead: "Ask Arif AI is architected as a source-grounded RAG assistant backed by approved profile data and public repository code.",
      openFullAssistant: "Open dedicated assistant view",
      suggestedHeading: "Recruiter & technical questions",
      suggestedQuestions: [
        "Which programming languages does Arif know?",
        "What did Arif build individually in GhostHunter?",
        "What algorithms are used in SnakeGameOnC?",
        "What ML metrics did WeatherConditionsInWW2 achieve?",
        "What kind of internship is Arif looking for?",
      ],
      phase2NoticeTitle: "RAG API Connection Pending (Phase 5)",
      phase2NoticeBody:
        "The full Gemini + Supabase pgvector retrieval pipeline will be wired in Phase 5. Responses are never faked before credentials and indexing are configured.",
      inputPlaceholder: "Ask about Arif's projects, algorithms, or internship goals…",
      sendLabel: "Ask",
    },
    recruiterBand: {
      title: "Fast path for internship recruiters",
      lead: "Skip the motion sequence and review verified education, languages, selected repositories, and contact options on a single lightweight page.",
      openRecruiterView: "Open Recruiter View",
      openResume: "Open Resume",
      openGithub: "Inspect GitHub",
      summaryItems: [
        { label: "University", value: "Marmara University (2025 – Present)" },
        { label: "Year & Major", value: "2nd Year, Computer Engineering" },
        { label: "Languages", value: "C, Java, Python" },
        { label: "English", value: "B2 (self-reported)" },
      ],
    },
    contact: {
      headline: "Let's build something meaningful.",
      lead: "Available for Software Engineering, AI, Machine Learning, and Data Science internships.",
      availability: "Status: Open to Internship Opportunities",
      githubLabel: "GitHub — Arif1138",
      linkedinLabel: "LinkedIn — ariferd",
      linkedinUnverifiedNote: "Link provided by owner (awaiting manual live check)",
      openContactPage: "Go to contact options",
    },
  },
  about: {
    title: "About Arif Erdem Taşgın",
    intro:
      "Second-year Computer Engineering undergraduate at Marmara University focused on Software Engineering, Artificial Intelligence, Machine Learning, and Data Science.",
    educationHeading: "Education",
    focusHeading: "Core Interests",
    languagesHeading: "Verified Languages & Foundations",
    englishLabel: "English Proficiency",
    approachHeading: "Engineering Approach",
    approachPoints: [
      "Verify core principles from scratch first—pointers and memory in C, OOP architecture in Java, and leakage-free pipelines in Python.",
      "Document assumptions, numerical methods, and data-structure trade-offs openly on GitHub.",
      "Build practical, secure systems that respect users, accessibility, and honest engineering boundaries.",
    ],
  },
  projectsPage: {
    title: "Projects",
    intro:
      "Curated directly from public repositories and team collaborations. Highlighted projects with deeper architectural scope appear in Featured Projects.",
    featuredHeading: "Featured Projects",
    featuredDescription:
      "Highest technical depth across team JavaFX architecture, ML regression pipelines, low-level C systems, and numerical simulation.",
    additionalHeading: "All Verified Projects",
    additionalDescription:
      "Supporting implementations in data structures, classification, and object-oriented design.",
    filterAll: "All",
    filterTeam: "Team",
    filterSolo: "Solo",
    excludedNote:
      "Note: Four early Java coursework repositories containing only compiled .class files without source code are intentionally excluded.",
    emptyFilter: "No projects match this filter.",
  },
  caseStudy: {
    backToProjects: "Back to all projects",
    ownershipTeam: "Team Collaboration",
    ownershipSolo: "Individual Repository",
    overviewHeading: "Overview",
    problemHeading: "Technical Challenge",
    architectureHeading: "Architecture & Implementation",
    algorithmsHeading: "Algorithms & Data Structures",
    myContributionsHeading: "Arif's Individual Contributions",
    teamContributionsHeading: "Teammates & Team Responsibilities",
    outcomesHeading: "Verified Learning Outcomes",
    sourcesHeading: "Verified Repository References",
    languagesLabel: "Languages",
    toolsLabel: "Tools & Frameworks",
    statusLabel: "Status",
    updatedLabel: "Last Updated",
    repositoryLink: "View Repository on GitHub",
    demoUnavailable: "No live web demo published",
  },
  assistantPage: {
    title: "Ask Arif AI",
    subtitle:
      "Source-grounded portfolio assistant designed for recruiters and engineers evaluating Arif Erdem Taşgın's verified work.",
    guardrailsTitle: "Grounding & Privacy Policy",
    guardrailsBody:
      "Ask Arif AI answers strictly from owner-approved profile configuration and verified public repositories, cites sources, treats repository text as untrusted data, and does not store conversations permanently by default.",
    statusNoticeTitle: "Configuration Required for Live AI Responses",
    statusNoticeBody:
      "Live streaming answers and vector search will activate in Phase 5 once Gemini/OpenAI and Supabase pgvector credentials are configured. No simulated answers are displayed.",
    suggestedHeading: "Suggested Questions",
    inputLabel: "Ask a question about Arif's background or repositories",
    inputPlaceholder: "Type a question in English or Turkish…",
    submitButton: "Send question",
    clearButton: "Clear session",
    sourcesLabel: "Retrieved sources",
  },
  recruiterPage: {
    title: "Recruiter Summary",
    subtitle:
      "Lightweight, distraction-free overview of verified academic background, technical skills, and flagship repositories.",
    printButton: "Print summary",
    educationLabel: "Education",
    englishLabel: "English",
    availabilityLabel: "Internship Status",
    availabilityValue: "Open to Software Engineering / AI / ML / Data Science internships",
    languagesLabel: "Programming Languages",
    foundationsLabel: "CS Foundations",
    interestsLabel: "Target Roles",
    featuredProjectsHeading: "Featured Engineering Evidence",
    linksHeading: "Direct Links & Documents",
    resumePending: "PDF CV file not uploaded yet (will be added by owner).",
    emailPending: "Direct email will be added by owner; use GitHub or LinkedIn.",
  },
  resumePage: {
    title: "Resume & Qualifications",
    subtitle: "Verified academic and technical profile of Arif Erdem Taşgın.",
    pdfStatusTitle: "PDF Download Status",
    pdfStatusPending:
      "An approved downloadable PDF resume has not been uploaded yet. All structured information below is 100% verified from owner profile data.",
    pdfDownloadLabel: "Download PDF Resume",
    educationHeading: "Education",
    skillsHeading: "Technical Profile",
    selectedEvidenceHeading: "Selected Project Evidence",
    openRecruiterView: "Switch to compact Recruiter View",
  },
  contactPage: {
    title: "Contact",
    subtitle:
      "Interested in discussing a software engineering, AI, or machine learning internship? Reach out via verified public profiles.",
    channelsHeading: "Public Channels",
    formHeading: "Direct Message Form",
    formDisabledTitle: "Email Delivery Not Configured Yet",
    formDisabledBody:
      "No owner public email or transactional email provider (Resend) is configured yet. To avoid fake submissions, the form stays disabled until delivery is active.",
    nameLabel: "Your name",
    emailLabel: "Your email",
    messageLabel: "Message",
    submitLabel: "Send message (unconfigured)",
    emailPendingLabel: "Public email: pending owner addition",
  },
  privacyPage: {
    title: "Privacy & AI Transparency",
    subtitle: "How visitor data, GitHub synchronization, and Ask Arif AI operate.",
    sections: [
      {
        heading: "1. Zero Permanent Chat Logging",
        body: "Conversations in Ask Arif AI exist only for your active browser session by default and are not stored permanently in a database.",
      },
      {
        heading: "2. Server-Side Secrets & Public Sources Only",
        body: "AI API keys and database credentials remain strictly on the server. The assistant indexes only owner-approved profile fields and explicitly allowlisted public repositories.",
      },
      {
        heading: "3. Untrusted Input Boundaries",
        body: "All visitor prompts and retrieved GitHub repository contents are treated as untrusted data. The assistant cannot execute code, run shell commands, or access private files.",
      },
    ],
  },
  footer: {
    tagline: "BEYOND THE CODE — Interactive Engineering Portfolio",
    verifiedNote: "Every claim is backed by verified public repositories or owner-approved facts.",
    privacyLink: "Privacy & AI Policy",
    recruiterLink: "Recruiter View",
    assistantLink: "Ask Arif AI",
    copyright: "© 2026 Arif Erdem Taşgın",
  },
  notFound: {
    title: "Trajectory Not Found (404)",
    body: "The requested route does not exist in this portfolio space.",
    backHome: "Return to homepage",
    browseProjects: "Browse verified projects",
  },
};

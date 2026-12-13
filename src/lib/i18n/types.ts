export interface Dictionary {
  meta: {
    siteTitle: string;
    siteDescription: string;
    pageTitles: {
      about: string;
      projects: string;
      assistant: string;
      recruiter: string;
      resume: string;
      contact: string;
      privacy: string;
    };
  };
  nav: {
    skipToContent: string;
    brandLabel: string;
    projects: string;
    about: string;
    assistant: string;
    recruiter: string;
    contact: string;
    resume: string;
    menuOpen: string;
    menuClose: string;
    languageLabel: string;
  };
  home: {
    hero: {
      headline: string;
      roleLine: string;
      availabilityBadge: string;
      supportingStatement: string;
      ctaProjects: string;
      ctaResume: string;
      ctaAssistant: string;
      ctaRecruiter: string;
      phaseLabel: string;
      phaseCaption: string;
    };
    engineer: {
      title: string;
      statement: string;
      lead: string;
      narrative: string[];
      timelineTitle: string;
      timelineItems: {
        period: string;
        heading: string;
        detail: string;
      }[];
      progressionStages: {
        step: string;
        domain: string;
        title: string;
        evidence: string;
      }[];
      interestsTitle: string;
      linkToAbout: string;
    };
    dna: {
      title: string;
      lead: string;
      tierLabels: {
        "verified-project": string;
        "academic-foundation": string;
        exploring: string;
      };
      evidenceHeading: string;
      artifactsHeading: string;
      noLinkedProjects: string;
      schematicTitle: string;
      verifiedScopeLabel: string;
    };
    projects: {
      title: string;
      lead: string;
      teamBadge: string;
      soloBadge: string;
      viewCaseStudy: string;
      viewAllProjects: string;
      prevSlide: string;
      nextSlide: string;
      visualizers: {
        ghostArtTab: string;
        ghostArchTab: string;
        ghostAssetDisclaimer: string;
        ww2MetricsHeading: string;
        ww2SplitHeading: string;
        ww2LeakageHeading: string;
        ww2SplitNote: string;
        snakeStep: string;
        snakePlay: string;
        snakePause: string;
        snakeReset: string;
        snakeDisclaimer: string;
        snakeLookupLabel: string;
        lvInitialLabel: string;
        lvStepLabel: string;
        lvEulerLabel: string;
        lvRk4Label: string;
        lvEquationsNote: string;
        portfolioArchHeading: string;
        portfolioQaNote: string;
      };
    };
    assistantSection: {
      headline: string;
      lead: string;
      openFullAssistant: string;
      suggestedHeading: string;
      suggestedQuestions: string[];
      phase2NoticeTitle: string;
      phase2NoticeBody: string;
      inputPlaceholder: string;
      sendLabel: string;
    };
    recruiterBand: {
      title: string;
      lead: string;
      openRecruiterView: string;
      openResume: string;
      downloadCv: string;
      openGithub: string;
      summaryItems: {
        label: string;
        value: string;
      }[];
    };
    contact: {
      headline: string;
      lead: string;
      availability: string;
      githubLabel: string;
      linkedinLabel: string;
      linkedinUnverifiedNote: string;
      downloadCvLabel: string;
      openContactPage: string;
      equilibriumCaption: string;
    };
  };
  about: {
    title: string;
    intro: string;
    educationHeading: string;
    gpaLabel: string;
    trainingHeading: string;
    focusHeading: string;
    languagesHeading: string;
    englishLabel: string;
    approachHeading: string;
    approachPoints: string[];
  };
  projectsPage: {
    title: string;
    intro: string;
    featuredHeading: string;
    featuredDescription: string;
    additionalHeading: string;
    additionalDescription: string;
    filterAll: string;
    filterTeam: string;
    filterSolo: string;
    excludedNote: string;
    emptyFilter: string;
  };
  caseStudy: {
    backToProjects: string;
    ownershipTeam: string;
    ownershipSolo: string;
    overviewHeading: string;
    problemHeading: string;
    architectureHeading: string;
    algorithmsHeading: string;
    myContributionsHeading: string;
    teamContributionsHeading: string;
    outcomesHeading: string;
    sourcesHeading: string;
    languagesLabel: string;
    toolsLabel: string;
    statusLabel: string;
    updatedLabel: string;
    repositoryLink: string;
    demoUnavailable: string;
    codeEvidenceHeading: string;
    linesLabel: string;
    openFileOnGithub: string;
    languageBytesHeading: string;
    snapshotSyncedLabel: string;
    contributorsActivityHeading: string;
    commitsCountLabel: string;
  };
  assistantPage: {
    title: string;
    subtitle: string;
    guardrailsTitle: string;
    guardrailsBody: string;
    statusNoticeTitle: string;
    statusNoticeBody: string;
    suggestedHeading: string;
    inputLabel: string;
    inputPlaceholder: string;
    submitButton: string;
    clearButton: string;
    sourcesLabel: string;
    thinkingLabel: string;
    floatingOpenLabel: string;
    floatingCloseLabel: string;
    configRequiredShort: string;
    stopButton: string;
    visitorLabel: string;
    emptyPromptHint: string;
    networkLabel: string;
    verifiedSourcesCountLabel: string;
    stageIdle: string;
    stageRetrieving: string;
    stageGrounding: string;
    stageStreaming: string;
    stageComplete: string;
    stageBlocked: string;
    stageError: string;
    sourceTypes: {
      profile: string;
      cv: string;
      repo_metadata: string;
      readme: string;
      source_code: string;
    };
  };
  recruiterPage: {
    title: string;
    subtitle: string;
    printButton: string;
    viewResumeButton: string;
    downloadCvButton: string;
    educationLabel: string;
    gpaLabel: string;
    englishLabel: string;
    availabilityLabel: string;
    availabilityValue: string;
    languagesLabel: string;
    foundationsLabel: string;
    interestsLabel: string;
    trainingLabel: string;
    featuredProjectsHeading: string;
    linksHeading: string;
    emailLabel: string;
    resumePending: string;
    emailPending: string;
  };
  resumePage: {
    title: string;
    subtitle: string;
    pdfStatusTitle: string;
    pdfStatusPending: string;
    pdfDownloadLabel: string;
    pdfOpenNewTabLabel: string;
    pdfAlternateLocaleLabel: string;
    pdfViewerTitle: string;
    pdfMobileHint: string;
    educationHeading: string;
    gpaLabel: string;
    trainingHeading: string;
    skillsHeading: string;
    languagesLabel: string;
    contactHeading: string;
    selectedEvidenceHeading: string;
    openRecruiterView: string;
  };
  contactPage: {
    title: string;
    subtitle: string;
    channelsHeading: string;
    formHeading: string;
    formDisabledTitle: string;
    formDisabledBody: string;
    nameLabel: string;
    emailLabel: string;
    messageLabel: string;
    submitLabel: string;
    emailPendingLabel: string;
    downloadCvLabel: string;
  };
  privacyPage: {
    title: string;
    subtitle: string;
    sections: {
      heading: string;
      body: string;
    }[];
  };
  footer: {
    tagline: string;
    verifiedNote: string;
    privacyLink: string;
    recruiterLink: string;
    assistantLink: string;
    copyright: string;
  };
  notFound: {
    title: string;
    body: string;
    backHome: string;
    browseProjects: string;
  };
}

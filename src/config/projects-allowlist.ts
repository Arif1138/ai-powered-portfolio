export type ProjectOwnership = "solo" | "team";
export type ProjectTier = "featured" | "additional";

export interface ContributorRole {
  name: string;
  github?: string;
  role: {
    en: string;
    tr: string;
  };
  highlights: {
    en: string[];
    tr: string[];
  };
}

export interface ProjectEvidenceMedia {
  kind: "image" | "abstract-diagram";
  src?: string;
  alt: {
    en: string;
    tr: string;
  };
  caption: {
    en: string;
    tr: string;
  };
}

export interface ProjectConfig {
  slug: string;
  owner: string;
  repo: string;
  defaultBranch: string;
  repoUrl: string;
  liveDemoUrl?: string | null;
  ownership: ProjectOwnership;
  tier: ProjectTier;
  teamSize: number;
  title: {
    en: string;
    tr: string;
  };
  subtitle: {
    en: string;
    tr: string;
  };
  summary: {
    en: string;
    tr: string;
  };
  problemStatement: {
    en: string;
    tr: string;
  };
  architectureSummary: {
    en: string;
    tr: string;
  };
  verifiedLanguages: string[];
  verifiedTools: string[];
  algorithmsAndStructures: string[];
  individualContributions: {
    en: string[];
    tr: string[];
  };
  teamContributions?: ContributorRole[];
  learningOutcomes: {
    en: string[];
    tr: string[];
  };
  evidenceMedia: ProjectEvidenceMedia;
  sourceReferences: {
    label: string;
    url: string;
  }[];
  status: {
    en: string;
    tr: string;
  };
  lastUpdated: string;
  autoDiscovered?: boolean;
}

export interface ExternalRepoOverride {
  owner: string;
  repo: string;
  slug?: string;
  ownership?: ProjectOwnership;
  teamSize?: number;
  note?: {
    en: string;
    tr: string;
  };
}

export interface ProjectDiscoveryConfig {
  githubOwner: string;
  /**
   * Matches bare repository name (e.g. "Smart-Shopping-System") or "owner/repo"
   * case-insensitively to exclude a public repo from auto-discovery and public UI.
   */
  manualExcludeRepos: readonly string[];
  /**
   * Collaborative or external repositories hosted under other GitHub accounts
   * to include automatically in All Projects & RAG even if not under githubOwner.
   * Note: yakup-efe-akca/ghost-hunter-game is already curated in PROJECTS_ALLOWLIST.
   */
  manualIncludeRepos: readonly ExternalRepoOverride[];
}

/**
 * Explicitly excluded repositories (currently contain compiled .class artifacts
 * without .java source code; excluded per owner direction).
 */
export const EXCLUDED_REPOS = [
  "Conway-s-Game-of-Life",
  "Course-Registration-System",
  "Java-Rent-A-Car-Simulation",
  "Smart-Shopping-System",
] as const;

export const PROJECT_DISCOVERY_CONFIG: ProjectDiscoveryConfig = {
  githubOwner: "Arif1138",
  manualExcludeRepos: [...EXCLUDED_REPOS],
  manualIncludeRepos: [
    // Add future external collaborative repositories here, for example:
    // { owner: "teammate-login", repo: "shared-repo", ownership: "team", teamSize: 3 }
  ],
};

export const PROJECTS_ALLOWLIST: ProjectConfig[] = [
  {
    slug: "ghost-hunter",
    owner: "yakup-efe-akca",
    repo: "ghost-hunter-game",
    defaultBranch: "main",
    repoUrl: "https://github.com/yakup-efe-akca/ghost-hunter-game",
    liveDemoUrl: null,
    ownership: "team",
    tier: "featured",
    teamSize: 3,
    title: {
      en: "GhostHunter (GhostHunterINC)",
      tr: "GhostHunter (GhostHunterINC)",
    },
    subtitle: {
      en: "3-Developer JavaFX 2D Arcade Game — Core Engine, Polymorphic Tokens & Coordinate Geometry",
      tr: "3 Kişilik Ekip JavaFX 2D Arcade Oyunu — Çekirdek Motor, Çok Biçimli Jetonlar ve Koordinat Geometrisi",
    },
    summary: {
      en: "A 2D grid-based JavaFX arcade game built by a three-person team where the player hunts invisible paranormal entities using an aimable vacuum scanner before level timers expire.",
      tr: "Üç kişilik ekip tarafından Java ve JavaFX ile geliştirilen, oyuncunun yönlendirilebilir vakum tarayıcısıyla görünmez varlıkları süre dolmadan yakaladığı 2 boyutlu arcade oyunu.",
    },
    problemStatement: {
      en: "Real-time JavaFX scenes with nested Group transforms introduce coordinate mismatches in default Shape.intersect checks, while managing timed entity visibility, delta-time vacuum scaling, and extensible buff pickups without fragile conditional branches.",
      tr: "İç içe JavaFX Group dönüşümlerinde varsayılan Shape.intersect kontrollerinin koordinat uyuşmazlığı üretmesi; ayrıca süreli görünürlük, delta-zamanlı vakum küçültme ve yeni güçlendiricilerin karmaşık koşul blokları olmadan yönetilmesi gerekiyordu.",
    },
    architectureSummary: {
      en: "Object-oriented JavaFX architecture centered on GameLoop (AnimationTimer), Hunter player state, abstract BaseToken polymorphism (HealthToken, RangeToken, EyeToken), paranormal entity subclasses (Ghost, Ripper, Wisp), and dedicated HUD/end-game UI layers.",
      tr: "GameLoop (AnimationTimer), Hunter oyuncu durumu, soyut BaseToken çok biçimliliği (HealthToken, RangeToken, EyeToken), varlık alt sınıfları (Ghost, Ripper, Wisp) ve ayrı HUD/panel katmanlarından oluşan nesne yönelimli JavaFX mimarisi.",
    },
    verifiedLanguages: ["Java"],
    verifiedTools: ["JavaFX", "AnimationTimer", "Git / GitHub"],
    algorithmsAndStructures: [
      "Delta-Time Game Loop (AnimationTimer)",
      "Polymorphic Token Dispatch (applyBenefit)",
      "Scene-Space Bounding Box Collision (localToScene / getBoundsInParent)",
      "Trigonometric Mouse Aiming (Math.atan2)",
      "Reverse-Order Safe List Iteration",
    ],
    individualContributions: {
      en: [
        "Engineered time-based delta calculations (second) in the AnimationTimer game loop and safe reverse-order iteration (size() - 1 to 0) for concurrent entity/token removal.",
        "Designed the polymorphic token system (BaseToken -> HealthToken, RangeToken, EyeToken) using applyBenefit(Hunter) to eliminate switch branching.",
        "Resolved JavaFX nested Group coordinate mismatches by replacing flawed Shape.intersect calls with localToScene and getBoundsInParent() bounding-box checks.",
        "Implemented the vacuum capture mechanic: Math.atan2 360° mouse tracking for the scanner cone, delta-time progressive entity shrinking, and scene/memory cleanup below < 0.1 scale.",
        "Built developer debugging tools: God Mode restoration, dashed physical hitbox visualization, and a conflict-free visibility state expression (isEyeActive() || isBeingVacuumed || cheatActive).",
      ],
      tr: [
        "AnimationTimer oyun döngüsünde kare hızından bağımsız delta-zaman (second) hesaplamasını ve eşzamanlı liste değişikliklerinde güvenli ters indeksli (size() - 1 -> 0) döngü yapısını geliştirdi.",
        "switch dallanmalarını ortadan kaldıran applyBenefit(Hunter) arayüzüyle çok biçimli jeton sistemini (BaseToken -> HealthToken, RangeToken, EyeToken) tasarladı.",
        "İç içe JavaFX Group koordinat hatasını Shape.intersect yerine localToScene ve getBoundsInParent() sınır kutusu hesaplamalarıyla çözdü.",
        "Vakum yakalama mekaniğini uyguladı: Math.atan2 ile 360° fare takipli tarayıcı açısı, delta-zamanlı kademeli küçültme ve < 0.1 ölçek altında sahne/bellek temizliği.",
        "Geliştirici hata ayıklama araçlarını (God Mode, kesikli hitbox sınırı çizimi ve titreşimsiz birleşik görünürlük durumu) oluşturdu.",
      ],
    },
    teamContributions: [
      {
        name: "Yakup Efe Akça",
        github: "yakup-efe-akca",
        role: {
          en: "Repository Owner, Core Scaffolding, Level State & Spawning",
          tr: "Depo Sahibi, Çekirdek İskelet, Seviye Durumu ve Doğma Sistemi",
        },
        highlights: {
          en: [
            "Built the initial GameLoop scaffolding, level progression, timers, and win/lose conditions.",
            "Implemented enemy/token spawning, Hunter movement/energy boundaries, and file-backed Config (HashMap).",
          ],
          tr: [
            "Başlangıç GameLoop iskeletini, seviye ilerleyişini, zamanlayıcıları ve kazanma/kaybetme koşullarını oluşturdu.",
            "Düşman/jeton doğma mantığını, Hunter hareket/sınır mekaniklerini ve HashMap tabanlı Config yükleyicisini yazdı.",
          ],
        },
      },
      {
        name: "Yavuz Selim Durdubaş",
        github: "yavuzselimdurdubas",
        role: {
          en: "UI Architecture, HUD & Visual Assets",
          tr: "Arayüz Mimarisi, HUD ve Görsel Varlıklar",
        },
        highlights: {
          en: [
            "Developed dynamic Health and Vacuum HUD bars (BarsAndTimes).",
            "Built end-game panels (EndGamePanels), custom buttons (MenuButton, LoseButton, SelectLevelButton), and level background integrations.",
          ],
          tr: [
            "Dinamik Sağlık ve Vakum HUD göstergelerini (BarsAndTimes) geliştirdi.",
            "Bölüm sonu panellerini (EndGamePanels), özel buton bileşenlerini ve seviye arka plan entegrasyonlarını oluşturdu.",
          ],
        },
      },
    ],
    learningOutcomes: {
      en: [
        "Separating entity behavior through polymorphism keeps real-time game loops extensible.",
        "Scene-graph coordinate transformations (localToScene) must be explicit when debugging nested UI/game containers.",
        "Coordinating a 3-developer codebase through shared GitHub branches and clear module boundaries.",
      ],
      tr: [
        "Varlık davranışlarını çok biçimlilikle ayırmanın gerçek zamanlı oyun döngülerini genişletilebilir kılması.",
        "İç içe sahne grafiklerinde localToScene koordinat dönüşümlerinin açıkça yönetilmesi gerekliliği.",
        "3 kişilik geliştirici ekibinde modül sınırları ve ortak GitHub deposu üzerinden iş birliği deneyimi.",
      ],
    },
    evidenceMedia: {
      kind: "image",
      src: "https://raw.githubusercontent.com/yakup-efe-akca/ghost-hunter-game/main/src/MainMenuImage.jpeg",
      alt: {
        en: "Official GhostHunter Main Menu artwork from yakup-efe-akca/ghost-hunter-game repository",
        tr: "yakup-efe-akca/ghost-hunter-game deposundaki resmi GhostHunter ana menü görseli",
      },
      caption: {
        en: "Verified repository artwork (src/MainMenuImage.jpeg, Level1.jpeg, ghost_hunter_icon.png) authored by teammate Yakup Efe Akça. Repository has no separate OSS LICENSE file; displayed with explicit teammate attribution as 3-developer joint-project documentation.",
        tr: "Ekip arkadaşı Yakup Efe Akça tarafından eklenen doğrulanmış depo görselleri (src/MainMenuImage.jpeg, Level1.jpeg, ghost_hunter_icon.png). Depoda ayrı bir OSS lisans dosyası yoktur; 3 kişilik ortak proje belgelendirmesi olarak açık ekip atfıyla sergilenmektedir.",
      },
    },
    sourceReferences: [
      {
        label: "yakup-efe-akca/ghost-hunter-game",
        url: "https://github.com/yakup-efe-akca/ghost-hunter-game",
      },
      {
        label: "GameLoop.java",
        url: "https://github.com/yakup-efe-akca/ghost-hunter-game/blob/main/src/GameLoop.java",
      },
      {
        label: "BaseToken.java",
        url: "https://github.com/yakup-efe-akca/ghost-hunter-game/blob/main/src/BaseToken.java",
      },
      {
        label: "README (Team Roles)",
        url: "https://github.com/yakup-efe-akca/ghost-hunter-game/blob/main/README.md",
      },
    ],
    status: {
      en: "Completed Team Project (Verified Repo)",
      tr: "Tamamlanmış Ekip Projesi (Doğrulanmış Depo)",
    },
    lastUpdated: "2026-11-01",
  },
  {
    slug: "weather-conditions-ww2",
    owner: "Arif1138",
    repo: "WeatherConditionsInWW2",
    defaultBranch: "main",
    repoUrl: "https://github.com/Arif1138/WeatherConditionsInWW2",
    liveDemoUrl: null,
    ownership: "solo",
    tier: "featured",
    teamSize: 1,
    title: {
      en: "WW2 Weather Maximum Temperature Prediction",
      tr: "2. Dünya Savaşı Hava Durumu Maksimum Sıcaklık Tahmini",
    },
    subtitle: {
      en: "End-to-End Scikit-Learn Regression Pipeline with Leakage Prevention",
      tr: "Veri Sızıntısı Önlemeli Uçtan Uca Scikit-Learn Regresyon Boru Hattı",
    },
    summary: {
      en: "An end-to-end machine learning workflow joining historical WWII weather records with station coordinates, preventing target leakage, and upgrading from Linear Regression (R² ~0.44) to a Random Forest Regressor (R² ~0.95).",
      tr: "Tarihsel hava durumu kayıtlarını istasyon konum verileriyle birleştiren, hedef sızıntısını önleyen ve Linear Regression'dan (R² ~0.44) Random Forest Regressor'a (R² ~0.95) yükseltilen uçtan uca makine öğrenmesi boru hattı.",
    },
    problemStatement: {
      en: "Raw historical meteorological datasets contain non-numeric trace markers ('T'), sparse columns, and target-derived columns (MeanTemp, MIN, MAX) that cause severe data leakage if left uncleaned.",
      tr: "Ham tarihsel meteoroloji veri setlerinde sayısal olmayan iz değerleri ('T'), yüksek oranda eksik sütunlar ve doğrudan hedef değişkenden türetilmiş (MeanTemp, MIN, MAX) sızıntı yaratan alanlar bulunuyordu.",
    },
    architectureSummary: {
      en: "Relational station-ID inner join -> trace marker normalization & missingness thresholding -> explicit leakage column pruning -> train/test split with leakage-safe StandardScaler -> LinearRegression baseline vs. RandomForestRegressor -> joblib export.",
      tr: "İstasyon ID üzerinden ilişkisel iç birleştirme -> iz değeri temizliği ve eksik veri eşikleme -> sızıntı sütunlarının çıkarılması -> train/test ayrımına uygun StandardScaler -> LinearRegression temel model vs. RandomForestRegressor -> joblib model dışa aktarımı.",
    },
    verifiedLanguages: ["Python", "Jupyter Notebook"],
    verifiedTools: ["scikit-learn", "pandas", "StandardScaler", "joblib"],
    algorithmsAndStructures: [
      "Random Forest Regressor (R² ≈ 0.95)",
      "Linear Regression Baseline (R² ≈ 0.44)",
      "Data Leakage Prevention & Split-Safe Scaling",
      "Relational Inner Join & Missingness Thresholding",
    ],
    individualContributions: {
      en: [
        "Joined Summary of Weather.csv and Weather Station Locations.csv on station identifiers.",
        "Normalized trace precipitation strings ('T' -> 0) and dynamically dropped columns exceeding missing-value thresholds.",
        "Eliminated target-correlated leakage features (MeanTemp, MIN, MAX) and enforced fit_transform strictly on training splits.",
        "Evaluated model progression from LinearRegression (R² ~0.44) to RandomForestRegressor (R² ~0.95) and exported artifacts via joblib.",
      ],
      tr: [
        "Summary of Weather.csv ve Weather Station Locations.csv tablolarını istasyon kimliği üzerinden birleştirdi.",
        "Metin tabanlı iz yağış değerlerini ('T' -> 0) sayısallaştırdı ve aşırı eksik sütunları dinamik eşikle eledi.",
        "Hedefle doğrudan ilişkili veri sızıntısı sütunlarını (MeanTemp, MIN, MAX) çıkardı ve StandardScaler.fit_transform işlemini yalnızca eğitim kümesinde uyguladı.",
        "LinearRegression (R² ~0.44) temel modelinden RandomForestRegressor (R² ~0.95) modeline geçişi doğrulayıp joblib ile dışa aktardı.",
      ],
    },
    learningOutcomes: {
      en: [
        "Preventing data leakage before scaling and feature selection is critical for trustworthy validation scores.",
        "Ensemble tree models capture non-linear geographical/meteorological interactions far better than linear baselines.",
      ],
      tr: [
        "Ölçekleme ve öznitelik seçimi öncesinde veri sızıntısını önlemenin güvenilir doğrulama skorları için kritik önemi.",
        "Topluluk (ensemble) ağaç modellerinin doğrusal olmayan coğrafi/iklimsel ilişkileri doğrusal modellere kıyasla çok daha iyi yakalaması.",
      ],
    },
    evidenceMedia: {
      kind: "abstract-diagram",
      alt: {
        en: "Abstract technical pipeline diagram illustrating station join, leakage filtering, scaling, and R² 0.44 to 0.95 model progression",
        tr: "İstasyon birleştirme, veri sızıntısı filtreleme, ölçekleme ve R² 0.44 -> 0.95 model geçişini gösteren soyut boru hattı diyagramı",
      },
      caption: {
        en: "Abstract architectural diagram derived from verified notebook stages (no external screenshot stored in repository).",
        tr: "Doğrulanmış notebook aşamalarından türetilmiş soyut mimari diyagram (depoda harici ekran görüntüsü bulunmamaktadır).",
      },
    },
    sourceReferences: [
      {
        label: "Arif1138/WeatherConditionsInWW2",
        url: "https://github.com/Arif1138/WeatherConditionsInWW2",
      },
      {
        label: "WeatherConditionsInWorldWarTwo.ipynb",
        url: "https://github.com/Arif1138/WeatherConditionsInWW2/blob/main/WeatherConditionsInWorldWarTwo.ipynb",
      },
    ],
    status: {
      en: "Completed Solo ML Pipeline",
      tr: "Tamamlanmış Bireysel ML Boru Hattı",
    },
    lastUpdated: "2026-10-31",
  },
  {
    slug: "snake-game-c",
    owner: "Arif1138",
    repo: "SnakeGameOnC",
    defaultBranch: "main",
    repoUrl: "https://github.com/Arif1138/SnakeGameOnC",
    liveDemoUrl: null,
    ownership: "solo",
    tier: "featured",
    teamSize: 1,
    title: {
      en: "CLI Snake Game in Pure C",
      tr: "Saf C ile Terminal Yılan Oyunu",
    },
    subtitle: {
      en: "Circular Queue Body Representation & O(1) Occupancy Grid",
      tr: "Dairesel Kuyruk Gövde Modeli ve O(1) Doluluk Matrisi",
    },
    summary: {
      en: "A real-time Windows terminal Snake game written in pure C, modeling the snake as a FIFO Circular Queue paired with a 2D boolean Occupancy Grid for constant-time O(1) collision detection.",
      tr: "Saf C ile geliştirilmiş gerçek zamanlı Windows terminal Yılan oyunu; yılan gövdesini FIFO Dairesel Kuyruk ile modeller ve sabit zamanlı O(1) çarpışma kontrolü için 2B doluluk matrisi kullanır.",
    },
    problemStatement: {
      en: "Naive linked-list or array scans incur O(N) collision checks per tick and console clears (system('cls')) cause visible terminal flickering.",
      tr: "Klasik dizi taramaları her karede O(N) çarpışma maliyeti üretirken, system('cls') tabanlı ekran temizleme terminalde belirgin titreşime yol açar.",
    },
    architectureSummary: {
      en: "Fixed-capacity Circular Queue for head enqueue / tail dequeue, mirrored occupied[BOARD_SIZE][BOARD_SIZE] matrix with departing-tail edge-case handling, asynchronous GetAsyncKeyState input, and SetConsoleCursorPosition in-place rendering.",
      tr: "Baş ekleme ve kuyruk çıkarma için sabit kapasiteli Dairesel Kuyruk, ayrılan kuyruk sınır durumunu gözeten occupied[BOARD_SIZE][BOARD_SIZE] matrisi, GetAsyncKeyState asenkron girişi ve SetConsoleCursorPosition yerinde ekran güncellemesi.",
    },
    verifiedLanguages: ["C"],
    verifiedTools: ["Windows Console API", "C Standard Library"],
    algorithmsAndStructures: [
      "Circular Queue (FIFO)",
      "2D Occupancy Matrix — O(1) Collision Lookup",
      "Departing-Tail Tick Edge Case Resolution",
      "In-Place Console Buffer Cursor Overwrite",
    ],
    individualContributions: {
      en: [
        "Represented snake segments using a Circular Queue so movement enqueues the new head and dequeues the tail only when food is not eaten.",
        "Maintained a synchronized 2D occupancy grid reducing self-collision checks from O(N) to O(1).",
        "Solved the classic same-tick departing-tail collision edge case.",
        "Eliminated terminal flicker using SetConsoleCursorPosition and input buffer lag using GetAsyncKeyState.",
      ],
      tr: [
        "Yılan gövdesini Dairesel Kuyruk ile modelleyerek yalnızca yem yenmediğinde kuyruk hücresini çıkaran sabit maliyetli hareket akışı kurdu.",
        "Senkronize 2B doluluk matrisiyle kendi kendine çarpışma kontrolünü O(N)'den O(1)'e indirdi.",
        "Başın aynı karede ayrılan kuyruk hücresine girmesi sınır durumunu hatasız çözdü.",
        "SetConsoleCursorPosition ile ekran titremesini, GetAsyncKeyState ile giriş gecikmesini ortadan kaldırdı.",
      ],
    },
    learningOutcomes: {
      en: [
        "Pairing two complementary data structures (queue + spatial grid) simplifies both movement semantics and algorithmic complexity.",
        "Low-level OS console APIs provide deterministic rendering when standard buffered I/O is insufficient.",
      ],
      tr: [
        "İki tamamlayıcı veri yapısını (kuyruk + uzamsal matris) eşleştirmenin hem hareket mantığını hem karmaşıklığı sadeleştirmesi.",
        "Standart tamponlu G/Ç yetersiz kaldığında işletim sistemi konsol API'lerinin deterministik çizim sağlaması.",
      ],
    },
    evidenceMedia: {
      kind: "abstract-diagram",
      alt: {
        en: "Abstract systems diagram showing Circular Queue head/tail pointers synchronized with a 2D O(1) occupancy matrix",
        tr: "Dairesel Kuyruk baş/kuyruk işaretçileri ile 2B O(1) doluluk matrisinin senkronizasyonunu gösteren soyut sistem diyagramı",
      },
      caption: {
        en: "Abstract data-structure diagram derived from c_snake_game.c and README specifications.",
        tr: "c_snake_game.c ve README teknik tanımlarından türetilmiş soyut veri yapısı diyagramı.",
      },
    },
    sourceReferences: [
      {
        label: "Arif1138/SnakeGameOnC",
        url: "https://github.com/Arif1138/SnakeGameOnC",
      },
      {
        label: "c_snake_game.c",
        url: "https://github.com/Arif1138/SnakeGameOnC/blob/main/c_snake_game.c",
      },
    ],
    status: {
      en: "Completed Solo Systems Project",
      tr: "Tamamlanmış Bireysel Sistem Projesi",
    },
    lastUpdated: "2026-10-14",
  },
  {
    slug: "lotka-volterra-ode",
    owner: "Arif1138",
    repo: "Differential_Equations_Homework_1",
    defaultBranch: "master",
    repoUrl: "https://github.com/Arif1138/Differential_Equations_Homework_1",
    liveDemoUrl: null,
    ownership: "solo",
    tier: "featured",
    teamSize: 1,
    title: {
      en: "Lotka-Volterra Numerical Simulation (Euler & RK4)",
      tr: "Lotka-Volterra Sayısal Simülasyonu (Euler ve RK4)",
    },
    subtitle: {
      en: "Phase Portrait Analysis of Coupled Non-Linear Differential Equations",
      tr: "Bağlı Doğrusal Olmayan Diferansiyel Denklemlerin Faz Portresi Analizi",
    },
    summary: {
      en: "Numerical integration and phase-portrait comparison of the classical predator-prey Lotka-Volterra dynamical system implemented in Python using first-order Euler and 4th-order Runge-Kutta (RK4) solvers.",
      tr: "Klasik av-avcı Lotka-Volterra dinamik sisteminin Python ile birinci derece Euler ve 4. derece Runge-Kutta (RK4) yöntemleriyle sayısal çözümü ve faz portresi karşılaştırması.",
    },
    problemStatement: {
      en: "First-order Euler integration drifts outward from closed periodic orbits over time in conservative predator-prey dynamics, requiring higher-order Runge-Kutta integration for orbital stability.",
      tr: "Birinci derece Euler integrasyonu kapalı periyodik yörüngelerde zamanla enerji/genlik sapması üretir; yörünge kararlılığı için yüksek dereceli Runge-Kutta yöntemine ihtiyaç duyulur.",
    },
    architectureSummary: {
      en: "Modular Python simulation separating the RK4 numerical integrator (RK4.py) from the experiment driver and phase portrait plotter (main.py), exporting comparative trajectory and phase plots (Plots.pdf).",
      tr: "RK4 sayısal çözücüsünü (RK4.py) deney sürücüsü ve faz portresi çiziminden (main.py) ayıran modüler Python simülasyonu ve karşılaştırmalı grafik çıktıları (Plots.pdf).",
    },
    verifiedLanguages: ["Python"],
    verifiedTools: ["matplotlib", "Numerical Methods"],
    algorithmsAndStructures: [
      "4th-Order Runge-Kutta (RK4)",
      "First-Order Forward Euler Method",
      "Phase Portrait Trajectory Analysis",
    ],
    individualContributions: {
      en: [
        "Implemented the coupled predator-prey ODE right-hand side and custom 4th-Order Runge-Kutta stepper (RK4.py).",
        "Compared Euler vs. RK4 numerical drift and phase portrait closed-loop accuracy via matplotlib (main.py, Plots.pdf).",
      ],
      tr: [
        "Bağlı av-avcı ODE sistemini ve özel 4. Derece Runge-Kutta çözücüsünü (RK4.py) kodladı.",
        "Euler ile RK4 arasındaki sayısal sapmayı ve faz portresi kapalı yörünge doğruluğunu matplotlib ile görselleştirdi (main.py, Plots.pdf).",
      ],
    },
    learningOutcomes: {
      en: [
        "Understanding truncation error behavior across numerical integration orders in dynamical systems.",
        "Inspiring the PHASE PORTRAIT visual identity of this portfolio through mathematical trajectory aesthetics.",
      ],
      tr: [
        "Dinamik sistemlerde farklı integrasyon derecelerindeki kesme hatası davranışının kavranması.",
        "Matematiksel yörünge estetiğiyle bu portföyün PHASE PORTRAIT görsel kimliğine doğrudan ilham vermesi.",
      ],
    },
    evidenceMedia: {
      kind: "abstract-diagram",
      alt: {
        en: "Phase portrait schematic comparing Euler spiral drift against closed RK4 periodic trajectory",
        tr: "Euler sarmal sapması ile kapalı RK4 periyodik yörüngesini karşılaştıran faz portresi şeması",
      },
      caption: {
        en: "Abstract phase-space visualization referencing RK4.py and Plots.pdf (PDF plot outputs live in the repository).",
        tr: "RK4.py ve Plots.pdf çıktılarına dayalı soyut faz uzayı görselleştirmesi.",
      },
    },
    sourceReferences: [
      {
        label: "Arif1138/Differential_Equations_Homework_1",
        url: "https://github.com/Arif1138/Differential_Equations_Homework_1",
      },
      {
        label: "RK4.py",
        url: "https://github.com/Arif1138/Differential_Equations_Homework_1/blob/master/RK4.py",
      },
      {
        label: "Plots.pdf",
        url: "https://github.com/Arif1138/Differential_Equations_Homework_1/blob/master/Plots.pdf",
      },
    ],
    status: {
      en: "Completed Solo Scientific Computing Project",
      tr: "Tamamlanmış Bireysel Bilimsel Hesaplama Projesi",
    },
    lastUpdated: "2026-10-14",
  },
  {
    slug: "ai-powered-portfolio",
    owner: "Arif1138",
    repo: "ai-powered-portfolio",
    defaultBranch: "main",
    repoUrl: "https://github.com/Arif1138/ai-powered-portfolio",
    liveDemoUrl: "https://ai-powered-portfolio-xi.vercel.app",
    ownership: "solo",
    tier: "featured",
    teamSize: 1,
    title: {
      en: "BEYOND THE CODE — AI-Powered Portfolio",
      tr: "BEYOND THE CODE — Yapay Zekâ Destekli Portföy",
    },
    subtitle: {
      en: "Next.js App Router, GSAP PHASE PORTRAIT Motion, Hybrid pgvector RAG & Atomic Quotas",
      tr: "Next.js App Router, GSAP PHASE PORTRAIT Hareketi, Hibrit pgvector RAG ve Atomik Kota",
    },
    summary: {
      en: "Full-stack interactive portfolio and source-grounded Ask Arif AI built collaboratively with AI coding agents under owner direction, verification, and Supabase/Gemini integration.",
      tr: "Sahip yönlendirmesi, canlı doğrulama ve Supabase/Gemini entegrasyonu altında AI ajan desteğiyle inşa edilen full-stack portföy ve kaynak temelli Ask Arif AI sistemi.",
    },
    problemStatement: {
      en: "Generic static portfolios fail to prove engineering depth to technical recruiters, while ungrounded chatbots hallucinate experience and leak API budgets on serverless platforms.",
      tr: "Sıradan portföy siteleri işe alım uzmanlarına gerçek mühendislik kanıtı sunamazken, kaynaksız sohbet botları yanlış bilgi üretebilir ve serverless ortamlarda API kotasını aşabilir.",
    },
    architectureSummary: {
      en: "Next.js 15 App Router + TypeScript strict mode, GSAP ScrollTrigger PHASE PORTRAIT engine, hybrid pgvector cosine + PostgreSQL FTS Reciprocal Rank Fusion retrieval, Gemini streaming, fail-closed atomic PostgreSQL rate-limiting, GitHub sync snapshots, and Vitest/Playwright automation.",
      tr: "Next.js 15 App Router + strict TypeScript, GSAP ScrollTrigger PHASE PORTRAIT hareket motoru, pgvector kosinüs + PostgreSQL FTS RRF hibrit geri getirme, Gemini canlı akışı, fail-closed atomik PostgreSQL kota kontrolü, GitHub senkronizasyonu ve Vitest/Playwright test paketi.",
    },
    verifiedLanguages: ["TypeScript", "SQL", "CSS"],
    verifiedTools: [
      "Next.js 15",
      "GSAP ScrollTrigger",
      "Gemini API",
      "Supabase pgvector",
      "Vitest & Playwright",
      "Vercel",
    ],
    algorithmsAndStructures: [
      "Reciprocal Rank Fusion (Semantic + FTS Hybrid RAG)",
      "Deterministic Row-Locked Atomic Rate Limiting",
      "SHA-256 Incremental Document Hashing",
      "Prompt-Injection Guard & Fail-Closed Production Quota",
    ],
    individualContributions: {
      en: [
        "Owned system direction, visual standards (PHASE PORTRAIT 2.0), project allowlist governance, verified external GitHub collaborations (GhostHunter), and strict anti-fabrication rules.",
        "Provisioned and verified Supabase PostgreSQL pgvector schema, least-privilege RLS/GRANT SQL migrations (001 & 002), API keys, and publishable-key denial (5/5 HTTP 401 code 42501).",
        "Audited and live-tested EN/TR Ask Arif AI RAG replies, LinkedIn/profile accuracy, and Vercel production deployment without exposing credentials.",
        "AI-assisted implementation transparency: Next.js routes, GSAP timelines, Canvas field, RAG ingestion/eval scripts, and automated tests were authored collaboratively with AI coding agents under Arif's direction, review, and verification.",
      ],
      tr: [
        "Sistem yönünü, görsel standartları (PHASE PORTRAIT 2.0), proje izin listesi yönetişimini, harici GitHub iş birliklerini (GhostHunter) ve uydurma karşıtı doğruluk kurallarını belirledi.",
        "Supabase PostgreSQL pgvector şemasını, en az ayrıcalıklı RLS/GRANT SQL migration'larını (001 ve 002), API anahtarlarını ve publishable key erişim reddini (5/5 HTTP 401 kod 42501) kurup doğruladı.",
        "TR/EN Ask Arif AI RAG yanıtlarını, profil doğruluğunu ve Vercel canlı dağıtımını anahtar sızdırmadan denetledi ve test etti.",
        "AI destekli geliştirme şeffaflığı: Next.js rotaları, GSAP zaman çizelgeleri, Canvas alanı, RAG indeksleme/değerlendirme betikleri ve otomatik testler; Arif'in yönlendirmesi, incelemesi ve canlı doğrulaması altında AI kodlama ajanlarıyla ortaklaşa geliştirilmiştir.",
      ],
    },
    learningOutcomes: {
      en: [
        "Designing serverless AI endpoints with fail-closed PostgreSQL atomic locking instead of fragile in-memory rate limiters.",
        "Enforcing prompt-injection boundaries, least-privilege database roles, and strict citation traceability.",
      ],
      tr: [
        "Serverless AI uç noktalarında kırılgan bellek içi sayaçlar yerine fail-closed atomik PostgreSQL kilitleme tasarımı.",
        "Prompt-injection sınırları, en az ayrıcalıklı veritabanı rolleri ve izlenebilir kaynak atfı disiplini.",
      ],
    },
    evidenceMedia: {
      kind: "abstract-diagram",
      alt: {
        en: "System architecture diagram connecting Next.js UI, GSAP ScrollTrigger, atomic PostgreSQL quota RPC, pgvector hybrid RAG, and Gemini streaming",
        tr: "Next.js arayüzü, GSAP ScrollTrigger, atomik PostgreSQL kota RPC, pgvector hibrit RAG ve Gemini akışını gösteren sistem mimarisi diyagramı",
      },
      caption: {
        en: "Measured architecture & QA metrics: 19 unit tests, 14 E2E tests, 28/28 RAG recall, and 5/5 publishable-key 42501 blocks.",
        tr: "Ölçülen mimari ve kalite güvence metrikleri: 19 birim testi, 14 E2E testi, 28/28 RAG eşleşmesi ve 5/5 publishable-key 42501 engeli.",
      },
    },
    sourceReferences: [
      {
        label: "Arif1138/ai-powered-portfolio",
        url: "https://github.com/Arif1138/ai-powered-portfolio",
      },
      {
        label: "docs/ARCHITECTURE.md",
        url: "https://github.com/Arif1138/ai-powered-portfolio/blob/main/docs/ARCHITECTURE.md",
      },
      {
        label: "src/lib/rag/retrieval.ts",
        url: "https://github.com/Arif1138/ai-powered-portfolio/blob/main/src/lib/rag/retrieval.ts",
      },
    ],
    status: {
      en: "Active Production Deployment (PHASE PORTRAIT 2.0)",
      tr: "Aktif Üretim Yayını (PHASE PORTRAIT 2.0)",
    },
    lastUpdated: "2026-12-12",
  },
  {
    slug: "binary-search-tree-c",
    owner: "Arif1138",
    repo: "Binary-Search-Tree-C",
    defaultBranch: "main",
    repoUrl: "https://github.com/Arif1138/Binary-Search-Tree-C",
    liveDemoUrl: null,
    ownership: "solo",
    tier: "additional",
    teamSize: 1,
    title: {
      en: "Binary Search Tree in C",
      tr: "C ile İkili Arama Ağacı (BST)",
    },
    subtitle: {
      en: "Zero-Dependency Recursive BST with Pointer Manipulation & Full Node Deletion",
      tr: "Bağımlılıksız Özyinelemeli BST, İşaretçi Yönetimi ve Tam Düğüm Silme",
    },
    summary: {
      en: "A concise, zero-dependency Binary Search Tree implementation in C featuring recursive insertion, min/max lookup, 0/1/2-child node deletion via inorder successor, and sorted inorder traversal.",
      tr: "Özyinelemeli ekleme, min/maks arama, inorder ardıl ile 0/1/2 çocuklu düğüm silme ve sıralı inorder dolaşma özelliklerine sahip bağımlılıksız C İkili Arama Ağacı uygulaması.",
    },
    problemStatement: {
      en: "Maintaining BST invariant ordering during deletion of nodes with two subtrees while safely allocating and freeing heap nodes without memory leaks.",
      tr: "İki alt ağaca sahip düğümler silinirken BST sıralama değişmezini korumak ve bellek sızıntısı olmadan dinamik düğüm bellek yönetimi sağlamak.",
    },
    architectureSummary: {
      en: "Single-file C implementation (BinarySearchTree.c) centered on heap-allocated tree node structs and recursive pointer-returning tree operations.",
      tr: "Heap üzerinde ayrılan ağaç düğümü yapıları ve özyinelemeli işaretçi döndüren ağaç işlemleri etrafında şekillenen tek dosyalı C yapısı (BinarySearchTree.c).",
    },
    verifiedLanguages: ["C"],
    verifiedTools: ["GCC / C Standard Library"],
    algorithmsAndStructures: [
      "Binary Search Tree (BST)",
      "0 / 1 / 2-Child Recursive Deletion",
      "Inorder Traversal & Min/Max Search",
    ],
    individualContributions: {
      en: [
        "Implemented recursive insertion, min/max search, inorder traversal, and 3-case node deletion.",
      ],
      tr: [
        "Özyinelemeli ekleme, min/maks bulma, inorder dolaşma ve 3 durumlu düğüm silme algoritmalarını geliştirdi.",
      ],
    },
    learningOutcomes: {
      en: [
        "Mastered recursive pointer updates and heap memory deallocation in tree data structures.",
      ],
      tr: [
        "Ağaç veri yapılarında özyinelemeli işaretçi güncelleme ve bellek serbest bırakma disiplini.",
      ],
    },
    evidenceMedia: {
      kind: "abstract-diagram",
      alt: {
        en: "Abstract Binary Search Tree diagram showing left/right ordering and inorder successor replacement",
        tr: "Sol/sağ sıralama ve inorder ardıl değişimini gösteren soyut İkili Arama Ağacı diyagramı",
      },
      caption: {
        en: "Abstract structural diagram derived from BinarySearchTree.c.",
        tr: "BinarySearchTree.c dosyasından türetilmiş soyut yapı diyagramı.",
      },
    },
    sourceReferences: [
      {
        label: "Arif1138/Binary-Search-Tree-C",
        url: "https://github.com/Arif1138/Binary-Search-Tree-C",
      },
      {
        label: "BinarySearchTree.c",
        url: "https://github.com/Arif1138/Binary-Search-Tree-C/blob/main/BinarySearchTree.c",
      },
    ],
    status: {
      en: "Completed Solo Data Structures Project",
      tr: "Tamamlanmış Bireysel Veri Yapıları Projesi",
    },
    lastUpdated: "2026-11-05",
  },
  {
    slug: "titanic-survival-model",
    owner: "Arif1138",
    repo: "Titanic_Model",
    defaultBranch: "master",
    repoUrl: "https://github.com/Arif1138/Titanic_Model",
    liveDemoUrl: null,
    ownership: "solo",
    tier: "additional",
    teamSize: 1,
    title: {
      en: "Titanic Survival Prediction Pipeline",
      tr: "Titanic Hayatta Kalma Tahmin Boru Hattı",
    },
    subtitle: {
      en: "Logistic Regression Classifier with Confusion Matrix Evaluation",
      tr: "Lojistik Regresyon Sınıflandırıcısı ve Hata Matrisi Değerlendirmesi",
    },
    summary: {
      en: "A Python classification pipeline using Kaggle's Titanic training dataset, preprocessing passenger features, training a Logistic Regression model, and visualizing evaluation via a confusion matrix.",
      tr: "Kaggle Titanic eğitim veri seti üzerinde yolcu özniteliklerini ön işleyen, Lojistik Regresyon modeli eğiten ve sonuçları hata matrisi (confusion matrix) ile görselleştiren Python sınıflandırma boru hattı.",
    },
    problemStatement: {
      en: "Transforming mixed tabular passenger records with missing values and categorical features into clean numerical vectors for binary survival classification.",
      tr: "Eksik değerler ve kategorik alanlar içeren karma yolcu kayıtlarını ikili hayatta kalma sınıflandırması için temiz sayısal vektörlere dönüştürmek.",
    },
    architectureSummary: {
      en: "Python script (project1.py) loading train.csv with pandas, engineering/cleaning features, fitting scikit-learn Logistic Regression, and outputting confusion_matrix.png.",
      tr: "train.csv dosyasını pandas ile yükleyen, öznitelik temizliği yapan, scikit-learn Lojistik Regresyon modelini eğiten ve confusion_matrix.png üreten Python betiği (project1.py).",
    },
    verifiedLanguages: ["Python"],
    verifiedTools: ["pandas", "scikit-learn", "seaborn", "matplotlib"],
    algorithmsAndStructures: [
      "Logistic Regression Binary Classifier",
      "Confusion Matrix Evaluation",
      "Tabular Feature Preprocessing",
    ],
    individualContributions: {
      en: [
        "Built the preprocessing, Logistic Regression training, and confusion matrix visualization script (project1.py).",
      ],
      tr: [
        "Ön işleme, Lojistik Regresyon eğitimi ve hata matrisi görselleştirme betiğini (project1.py) oluşturdu.",
      ],
    },
    learningOutcomes: {
      en: [
        "Practical supervised binary classification evaluation beyond raw accuracy using confusion matrices.",
      ],
      tr: [
        "Hata matrisi kullanarak salt doğruluk oranının ötesinde denetimli sınıflandırma değerlendirmesi.",
      ],
    },
    evidenceMedia: {
      kind: "image",
      src: "https://raw.githubusercontent.com/Arif1138/Titanic_Model/master/confusion_matrix.png",
      alt: {
        en: "Confusion matrix generated by project1.py in Arif1138/Titanic_Model",
        tr: "Arif1138/Titanic_Model deposundaki project1.py tarafından üretilen hata matrisi",
      },
      caption: {
        en: "Verified repository output (confusion_matrix.png) from project1.py.",
        tr: "project1.py tarafından üretilen doğrulanmış depo çıktısı (confusion_matrix.png).",
      },
    },
    sourceReferences: [
      {
        label: "Arif1138/Titanic_Model",
        url: "https://github.com/Arif1138/Titanic_Model",
      },
      {
        label: "project1.py",
        url: "https://github.com/Arif1138/Titanic_Model/blob/master/project1.py",
      },
    ],
    status: {
      en: "Completed Solo ML Exercise",
      tr: "Tamamlanmış Bireysel ML Çalışması",
    },
    lastUpdated: "2026-10-29",
  },
  {
    slug: "warrior-battle-arena-java",
    owner: "Arif1138",
    repo: "Warrior-Battle-Arena-CLI-Simulation-",
    defaultBranch: "main",
    repoUrl: "https://github.com/Arif1138/Warrior-Battle-Arena-CLI-Simulation-",
    liveDemoUrl: null,
    ownership: "solo",
    tier: "additional",
    teamSize: 1,
    title: {
      en: "Warrior Battle Arena CLI Simulation",
      tr: "Savaşçı Arenası CLI Simülasyonu",
    },
    subtitle: {
      en: "Object-Oriented Turn-Based Combat Engine in Java",
      tr: "Java ile Nesne Yönelimli Sıra Tabanlı Savaş Simülasyonu",
    },
    summary: {
      en: "A text-based Java battle arena simulation demonstrating core OOP encapsulation, custom warrior attributes, health state transitions, and turn-based combat logic.",
      tr: "Temel Java OOP kapsülleme, özel savaşçı nitelikleri, sağlık durumu geçişleri ve sıra tabanlı çarpışma mantığını gösteren metin tabanlı arena simülasyonu.",
    },
    problemStatement: {
      en: "Modeling interactive entity states, combat turn order, and input-driven arena flow cleanly with object-oriented classes.",
      tr: "Etkileşimli varlık durumlarını, sıra tabanlı saldırı akışını ve kullanıcı odaklı arena döngüsünü nesne yönelimli sınıflarla düzenli biçimde modellemek.",
    },
    architectureSummary: {
      en: "Java CLI simulation centered in GelismisArena.java encapsulating warrior stats, combat rounds, and console interaction.",
      tr: "Savaşçı istatistiklerini, çarpışma turlarını ve konsol etkileşimini kapsülleyen GelismisArena.java merkezli Java CLI simülasyonu.",
    },
    verifiedLanguages: ["Java"],
    verifiedTools: ["Java Standard Library", "CLI"],
    algorithmsAndStructures: [
      "OOP State Encapsulation",
      "Turn-Based Simulation Loop",
    ],
    individualContributions: {
      en: [
        "Designed and implemented GelismisArena.java with customizable warrior stats and combat flow.",
      ],
      tr: [
        "Özelleştirilebilir savaşçı nitelikleri ve çarpışma akışıyla GelismisArena.java uygulamasını geliştirdi.",
      ],
    },
    learningOutcomes: {
      en: [
        "Foundational Java OOP modeling that paved the way for larger JavaFX architectures like GhostHunter.",
      ],
      tr: [
        "GhostHunter gibi daha kapsamlı JavaFX mimarilerine zemin hazırlayan temel Java OOP modelleme deneyimi.",
      ],
    },
    evidenceMedia: {
      kind: "abstract-diagram",
      alt: {
        en: "Abstract turn-based state transition diagram for Warrior Battle Arena CLI simulation",
        tr: "Savaşçı Arenası CLI simülasyonu için soyut sıra tabanlı durum geçiş diyagramı",
      },
      caption: {
        en: "Abstract state diagram derived from GelismisArena.java.",
        tr: "GelismisArena.java yapısından türetilmiş soyut durum diyagramı.",
      },
    },
    sourceReferences: [
      {
        label: "Arif1138/Warrior-Battle-Arena-CLI-Simulation-",
        url: "https://github.com/Arif1138/Warrior-Battle-Arena-CLI-Simulation-",
      },
      {
        label: "GelismisArena.java",
        url: "https://github.com/Arif1138/Warrior-Battle-Arena-CLI-Simulation-/blob/main/GelismisArena.java",
      },
    ],
    status: {
      en: "Completed Early OOP Project",
      tr: "Tamamlanmış Erken Dönem OOP Projesi",
    },
    lastUpdated: "2025-12-15",
  },
];

export const FEATURED_PROJECTS = PROJECTS_ALLOWLIST.filter(
  (project) => project.tier === "featured"
);

export const ADDITIONAL_PROJECTS = PROJECTS_ALLOWLIST.filter(
  (project) => project.tier === "additional"
);

export function getProjectBySlug(slug: string): ProjectConfig | undefined {
  return PROJECTS_ALLOWLIST.find((project) => project.slug === slug);
}

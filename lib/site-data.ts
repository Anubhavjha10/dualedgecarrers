export interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string; description: string }[];
}

export const BRAND = {
  name: "DualEdge Careers",
  category: "Education Consultancy Services",
  tagline: "Zero Missed Opportunities.",
  supportingMessage: "Your Career. Your Edge. Our Guidance.",
  website: "www.dualedgecareers.com",
  websiteUrl: "https://www.dualedgecareers.com",
  helplines: [
    {
      label: "Primary Helpline",
      display: "82871 14669",
      tel: "tel:+918287114669",
      whatsapp: "https://wa.me/918287114669?text=Hello%20DualEdge%20Careers%2C%20I%20would%20like%20admission%20guidance.",
    },
    {
      label: "Alternate Helpline",
      display: "9891985714",
      tel: "tel:+919891985714",
      whatsapp: "https://wa.me/919891985714?text=Hello%20DualEdge%20Careers%2C%20I%20would%20like%20admission%20guidance.",
    },
  ],
  shortDescription:
    "Helping engineering and medical aspirants navigate entrance examinations, application deadlines, counseling procedures, college selection, and pre-college technical skill development.",
};

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Engineering", href: "/engineering-admissions" },
  { label: "Medical", href: "/medical-admissions" },
  { label: "Certifications", href: "/technical-certifications" },
  { label: "Admission Profiling", href: "/admission-profiling" },
  { label: "Contact", href: "/contact" },
];

export const CORE_SERVICES_LIST = [
  "Strategic Admissions",
  "Entrance Form Desk",
  "Engineering Admission Counseling",
  "Medical Admission Counseling",
  "Direct Admission Guidance",
  "Pre-College Technical Certifications",
  "AI & Coding Education",
];

export const BROCHURE_STATS = [
  {
    value: "38 Lakh+",
    label: "Aspirants Context",
    detail: "Brochure-cited engineering & medical aspirant pool navigating competitive exams each cycle",
    iconKey: "users" as const,
  },
  {
    value: "65%+",
    label: "Opportunity Gap",
    detail: "Brochure's stated estimate of opportunities missed due to form errors or missed deadlines",
    iconKey: "alert" as const,
  },
  {
    value: "3",
    label: "Core Service Verticals",
    detail: "Engineering Admissions, Medical Admissions & Pre-College Technical Certifications",
    iconKey: "layers" as const,
  },
  {
    value: "2",
    label: "Dedicated Helplines",
    detail: "Direct parent and student support via 82871 14669 and 9891985714",
    iconKey: "phone" as const,
  },
];

export const HOMEPAGE_SERVICE_CARDS = [
  {
    title: "Engineering Admissions",
    tag: "PCM Pathway",
    description:
      "End-to-end roadmap across JEE Main, JEE Advanced, BITSAT, VITEEE, MET, and state engineering CETs.",
    href: "/engineering-admissions",
    iconKey: "cpu" as const,
  },
  {
    title: "Medical Admissions",
    tag: "PCB Pathway",
    description:
      "Structured guidance for NTA NEET-UG, MBBS, BDS, AYUSH (BAMS, BHMS, BUMS, BSMS), and Allied Healthcare.",
    href: "/medical-admissions",
    iconKey: "stethoscope" as const,
  },
  {
    title: "Technical Certifications",
    tag: "Pre-College Edge",
    description:
      "Industry-oriented pre-college modules in Python for AI & Data Science, Java, MATLAB, Superlog, and GenAI.",
    href: "/technical-certifications",
    iconKey: "code" as const,
  },
  {
    title: "Admission Form Assistance",
    tag: "Entrance Form Desk",
    description:
      "Accurate application filing, document validation, photo specification checks, exam city selection, and deadline alerts.",
    href: "/engineering-admissions#form-desk",
    iconKey: "filecheck" as const,
  },
  {
    title: "Counseling Strategy",
    tag: "Choice Filling",
    description:
      "Data-informed preference ordering across JoSAA, CSAB, JAC Delhi, MCC, AYUSH AACCC, and state counseling portals.",
    href: "/engineering-admissions#counseling-strategy",
    iconKey: "compass" as const,
  },
  {
    title: "Direct Admission Guidance",
    tag: "Institutional Quota",
    description:
      "Transparent guidance for eligible aspirants exploring recognized private universities and institutional quota seats.",
    href: "/medical-admissions#direct-admission",
    iconKey: "building" as const,
  },
];

export const ENGINEERING_EXAMS_PATHWAY = [
  { name: "JEE Main", role: "National Gateway (NITs, IIITs, GFTIs)" },
  { name: "JEE Advanced", role: "IIT Admission Qualification" },
  { name: "BITSAT", role: "BITS Pilani, Goa & Hyderabad" },
  { name: "VITEEE", role: "VIT Campuses B.Tech Intake" },
  { name: "MET (Manipal)", role: "Manipal Academy of Higher Education" },
];

export const ENGINEERING_FORM_EXAMS = [
  { code: "JEE Main", note: "Session 1 & Session 2 registration, city intimation & admit card tracking" },
  { code: "JEE Advanced", note: "Eligibility verification, category certificate format & portal filing" },
  { code: "BITSAT", note: "Slot booking, session selection & score-based preference planning" },
  { code: "VITEEE", note: "Application submission, test slot booking & rank-tier campus mapping" },
  { code: "MET", note: "Manipal Entrance Test filing, document upload & phase scheduling" },
  { code: "COMEDK", note: "Karnataka private engineering colleges unified test registration" },
  { code: "MHT-CET", note: "Maharashtra State CET Cell form & CAP document readiness" },
  { code: "WBJEE", note: "West Bengal Joint Entrance application & domicile compliance" },
  { code: "SRMJEEE", note: "SRMIST multi-phase entrance registration & branch preference" },
  { code: "KIITEE", note: "KIIT University entrance filing & counseling slot tracking" },
];

export const ENGINEERING_PORTFOLIO_DISTRIBUTION = [
  { label: "Central Government Quota", percentage: 35, color: "#0D5EF4" },
  { label: "Premier Private Entrances", percentage: 25, color: "#0891B2" },
  { label: "State CETs", percentage: 25, color: "#1E3A8A" },
  { label: "Institutional / Direct Seats", percentage: 15, color: "#F59E0B" },
];

export const MEDICAL_PATHWAY = [
  { name: "NEET-UG", role: "Single National Medical Entrance" },
  { name: "MBBS", role: "Allopathic Medicine & Surgery" },
  { name: "BDS", role: "Dental Surgery Programs" },
  { name: "BAMS", role: "Ayurvedic Medicine & Surgery" },
  { name: "BHMS", role: "Homeopathic Medicine & Surgery" },
  { name: "BUMS / BSMS", role: "Unani & Siddha Medical Streams" },
];

export const MEDICAL_PROGRAMS = [
  { code: "MBBS", full: "Bachelor of Medicine and Bachelor of Surgery" },
  { code: "BDS", full: "Bachelor of Dental Surgery" },
  { code: "BAMS", full: "Bachelor of Ayurvedic Medicine and Surgery" },
  { code: "BHMS", full: "Bachelor of Homeopathic Medicine and Surgery" },
  { code: "BUMS", full: "Bachelor of Unani Medicine and Surgery" },
  { code: "BSMS", full: "Bachelor of Siddha Medicine and Surgery" },
  { code: "B.Sc Nursing", full: "Undergraduate Nursing & Clinical Care" },
  { code: "Allied Healthcare", full: "Paramedical, Physiotherapy & Diagnostic Sciences" },
];

export const MEDICAL_QUOTA_DISTRIBUTION = [
  { label: "All India Quota", percentage: 15, color: "#0D5EF4" },
  { label: "State Government Quota", percentage: 55, color: "#0891B2" },
  { label: "Deemed & Private Quotas", percentage: 30, color: "#1E3A8A" },
];

export interface CertificationCourse {
  id: string;
  title: string;
  category: string;
  level: string;
  trackLabel: string;
  summary: string;
  syllabus: string[];
  impact: string;
  image: string;
}

export const TECHNICAL_COURSES: CertificationCourse[] = [
  {
    id: "python-ai-ds",
    title: "Python for AI & Data Science",
    category: "AI & Data Foundations",
    level: "Pre-College & First-Year Ready",
    trackLabel: "Core Flagship Track",
    summary:
      "Master structured Python programming, data manipulation libraries, visual analytics, and introductory machine learning workflows before day one of engineering college.",
    syllabus: [
      "Python Syntax",
      "OOPs",
      "NumPy",
      "Pandas",
      "Data Visualization",
      "Introduction to Machine Learning",
    ],
    impact: "Build foundations for Computer Science, AI/ML and Data Engineering.",
    image: "/images/tech-coding.jpg",
  },
  {
    id: "core-advanced-java",
    title: "Core & Advanced Java",
    category: "Software Systems",
    level: "Structured Problem Solving",
    trackLabel: "Systems Track",
    summary:
      "Develop strong software engineering fundamentals through object-oriented design, Java collections, concurrent execution, and classical data structures.",
    syllabus: [
      "Object-Oriented Programming",
      "Collections Framework",
      "Multithreading",
      "Exception Handling",
      "Data Structures",
    ],
    impact: "Prepare for university CS coursework, competitive coding, and backend application architecture.",
    image: "/images/engineering-lab.jpg",
  },
  {
    id: "matlab-computation",
    title: "MATLAB Computation",
    category: "Scientific Computing",
    level: "Engineering Mathematics",
    trackLabel: "Simulation Track",
    summary:
      "Learn matrix-driven numerical computing and engineering simulation workflows essential across ECE, EEE, Mechanical, and Computational Engineering branches.",
    syllabus: [
      "Numerical Computing",
      "Matrix Algorithms",
      "Mathematical Modeling",
      "Engineering Simulations",
    ],
    impact: "Accelerate readiness for engineering labs, mathematical modeling, and signal/system coursework.",
    image: "/images/students-study.jpg",
  },
  {
    id: "superlog-hardware",
    title: "Superlog & Hardware Verification",
    category: "VLSI & Digital Design",
    level: "Electronics & Chip Design",
    trackLabel: "Hardware Track",
    summary:
      "Bridge digital logic theory with practical hardware description languages, testbench automation, and circuit simulation concepts.",
    syllabus: [
      "Digital Logic Modeling",
      "Circuit Simulation",
      "Testbench Creation",
      "Hardware Description Languages",
    ],
    impact: "Gain an early head start in Electronics, Embedded Systems, and VLSI verification concepts.",
    image: "/images/engineering-lab.jpg",
  },
  {
    id: "applied-genai",
    title: "Applied AI & Generative AI",
    category: "Modern AI Workflows",
    level: "Pre-College Innovation",
    trackLabel: "Profiling Specialization",
    summary:
      "Explore practical AI literacy, prompt engineering, foundation model workflows, and responsible AI problem-solving aligned with modern engineering curricula.",
    syllabus: [
      "Generative AI Fundamentals",
      "Prompt Design & Structured Reasoning",
      "LLM Application Workflows",
      "AI Ethics & Verification",
    ],
    impact: "Equip incoming engineering undergraduates with practical AI fluency alongside core coding skills.",
    image: "/images/tech-coding.jpg",
  },
];

export const TECHNICAL_SKILLS_INDEX = [
  { label: "Python & Applied AI", percentage: 40, color: "#0D5EF4" },
  { label: "Java Systems", percentage: 25, color: "#0891B2" },
  { label: "MATLAB", percentage: 20, color: "#1E3A8A" },
  { label: "Superlog / VLSI", percentage: 15, color: "#F59E0B" },
];

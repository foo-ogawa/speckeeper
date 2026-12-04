// Leaves of the sections of the documents that `embedoc build` places into docs/ (the ssot_output embed, ssot/generated/): they put the Instances into the order
// and the groups the documents show (filtering, sorting, grouping, numbering, the tree drawing). They do not produce text: the layout is the handlebars
// template of the Renderer Contract (ssot/renderers). `bc` reads the signatures only; the bodies are the TypeScript run path.
import { leaf } from "behavior-contracts";

export interface AcceptanceCriterion {
  id: string;
  description: string;
  verificationMethod?: string;
}

export interface RequirementExample {
  language?: string;
  code: string;
  description?: string;
}

export interface SeeAlso {
  label: string;
  href: string;
}

export interface RequirementRow {
  id: string;
  name: string;
  description: string;
  category?: string;
  parentId?: string;
  acceptanceCriteria: AcceptanceCriterion[];
  notes?: string;
  examples?: RequirementExample[];
  seeAlso?: SeeAlso[];
}

export interface UseCaseRow {
  id: string;
  name: string;
  description: string;
  phase?: string;
}

export interface UseCaseLine {
  id: string;
  name: string;
  description: string;
}

export interface PhaseGroup {
  position: Int;
  phase: string;
  useCases: UseCaseLine[];
}

export interface TermChildRow {
  term: string;
  englishTerm?: string;
  definition: string;
}

export interface TermRow {
  id: string;
  term: string;
  englishTerm?: string;
  definition: string;
  category: string;
  children?: TermChildRow[];
}

export interface TermChildLine {
  term: string;
  englishTerm: string;
  definition: string;
}

export interface TermLine {
  term: string;
  englishTerm: string;
  definition: string;
  children: TermChildLine[];
}

export interface ChapterCriterion {
  id: string;
  description: string;
  verificationMethod: string;
}

export interface ChapterExample {
  language: string;
  code: string;
  description: string;
}

/** One block of the functional requirements chapter: a requirement (a heading when it is a child) with what is printed under it. */
export interface ChapterBlock {
  heading: string;
  showDescription: boolean;
  description: string;
  criteria: ChapterCriterion[];
  notes: string;
  examples: ChapterExample[];
  seeAlso: SeeAlso[];
}

export interface ChapterSection {
  heading: string;
  blocks: ChapterBlock[];
}

export interface NfrItem {
  id: string;
  name: string;
  description: string;
  criteria: string[];
  /** The trimmed notes: no element when the requirement has none (an empty array), so the template prints nothing. */
  notes: string[];
}

export interface NfrSection {
  heading: string;
  items: NfrItem[];
}

export interface CiStepData {
  enabled: boolean;
  order?: Float;
  description?: string;
  subCommand?: string;
}

export interface CommandRow {
  name: string;
  description: string;
  ciStep?: CiStepData;
}

export interface CiLine {
  stepName: string;
  description: string;
}

export interface ArtifactRow {
  category: string;
  location: string;
  purpose: string;
  driftTarget: boolean;
}

export interface ArtifactLine {
  category: string;
  location: string;
  purpose: string;
  drift: string;
}

export interface DirectoryLeaf {
  id: string;
  path: string;
  description: string;
  artifactId?: string;
  filePattern?: string;
}

export interface DirectoryChild2 {
  id: string;
  path: string;
  description: string;
  artifactId?: string;
  filePattern?: string;
  children?: DirectoryLeaf[];
}

export interface DirectoryChild1 {
  id: string;
  path: string;
  description: string;
  artifactId?: string;
  filePattern?: string;
  children?: DirectoryChild2[];
}

export interface DirectoryRow {
  path: string;
  description: string;
  children: DirectoryChild1[];
}

/** One line of the tree: the indentation and the branch drawing, or a separator (an empty line) between the top-level entries. */
export interface TreeLine {
  separator: boolean;
  indent: string;
  branch: string;
  path: string;
  description: string;
}

export interface ActorRow {
  name: string;
  type: string;
  description?: string;
}

export interface ActorLine {
  name: string;
  description: string;
}

export interface ModelRow {
  id: string;
  name: string;
  idPrefix: string;
  level?: string;
  description: string;
  externalSsotType: string;
  hasLint: boolean;
  hasExporter: boolean;
  hasExternalChecker: boolean;
  hasCoverageChecker: boolean;
}

/** The values the operations of speckeeper.design and speckeeper.model-catalog return (the input of the Renderer Contracts). */
export interface PhaseWorkflow {
  phases: PhaseGroup[];
}

export interface Glossary {
  terms: TermLine[];
}

export interface SpecChapter {
  sections: ChapterSection[];
}

export interface NfrChapter {
  sections: NfrSection[];
}

export interface CiList {
  steps: CiLine[];
}

export interface ArtifactTable {
  rows: ArtifactLine[];
}

export interface DirectoryTree {
  lines: TreeLine[];
}

export interface ActorList {
  actors: ActorLine[];
}

export interface ModelTable {
  models: ModelRow[];
}

const CHAPTER_CATEGORIES = [
  { category: "common", section: "8.1", title: "Common Requirements (All Models)" },
  { category: "model", section: "8.2", title: "External SSOT Reference" },
  { category: "build", section: "8.3", title: "Generation (build)" },
  { category: "lint", section: "8.4", title: "Lint/Validation" },
  { category: "drift", section: "8.5", title: "Drift Check" },
  { category: "check", section: "8.6", title: "External SSOT Consistency Check" },
  { category: "impact", section: "8.7", title: "Change Impact Analysis" },
  { category: "export", section: "8.8", title: "Artifact Export" },
];

const NFR_CATEGORIES = [
  { id: "performance", name: "Execution Time" },
  { id: "portability", name: "Portability" },
  { id: "extensibility", name: "Modifiability (Extensibility)" },
  { id: "transparency", name: "Transparency" },
  { id: "compatibility", name: "Compatibility" },
  { id: "deployability", name: "Deployability" },
];

const PHASES = ["REQ", "HLD", "LLD", "IMPL", "OPS", "CI"];

const ARTIFACT_CATEGORY_LABELS: Record<string, string> = {
  ssot: "SSOT",
  "human-readable": "Human-readable artifacts",
  "machine-readable": "Machine-readable artifacts",
  implementation: "Implementation code",
};

const LEVEL_ORDER = ["L0", "L1", "L2", "L3"];

/** A Markdown table cell: the pipe and the line feed are escaped as embedoc's table helper does. */
const cell = (value: string): string => value.replace(/\|/g, "\\|").replace(/\n/g, "<br>");

const toBlock = (r: RequirementRow, heading: string, showDescription: boolean): ChapterBlock => ({
  heading,
  showDescription,
  description: r.description,
  criteria: r.acceptanceCriteria.map((a) => ({ id: a.id, description: a.description, verificationMethod: a.verificationMethod ?? "" })),
  notes: r.notes ?? "",
  examples: (r.examples ?? []).map((e) => ({ language: e.language ?? "", code: e.code, description: e.description ?? "" })),
  seeAlso: r.seeAlso ?? [],
});

export class SpeckeeperDocs {
  /** The use cases by phase, in the order of the phases, numbered from 1; a phase without a use case is left out. */
  @leaf static phaseGroups(useCases: UseCaseRow[]): PhaseGroup[] {
    const groups: PhaseGroup[] = [];
    for (const phase of PHASES) {
      const members = useCases.filter((u) => u.phase === phase);
      if (members.length === 0) continue;
      groups.push({ position: groups.length + 1, phase, useCases: members.map((u) => ({ id: u.id, name: u.name, description: u.description })) });
    }
    return groups;
  }

  /** The terms that are not acronyms, sorted by ID (the locale comparison of the ID), with their children. */
  @leaf static glossaryTerms(terms: TermRow[]): TermLine[] {
    return terms
      .filter((t) => t.category !== "acronym")
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((t) => ({
        term: t.term,
        englishTerm: t.englishTerm ?? "",
        definition: t.definition,
        children: (t.children ?? []).map((c) => ({ term: c.term, englishTerm: c.englishTerm ?? "", definition: c.definition })),
      }));
  }

  /** The functional requirements by category (the categories of the chapter, in order): the top-level requirements, each followed by its children. */
  @leaf static specChapter(requirements: RequirementRow[]): ChapterSection[] {
    const sections: ChapterSection[] = [];
    for (const { category, section, title } of CHAPTER_CATEGORIES) {
      const inCategory = requirements.filter((r) => r.category === category);
      if (inCategory.length === 0) continue;
      const blocks: ChapterBlock[] = [];
      for (const top of inCategory.filter((r) => !r.parentId)) {
        const children = inCategory.filter((r) => r.parentId === top.id);
        if (children.length === 0) {
          blocks.push(toBlock(top, "", true));
          continue;
        }
        blocks.push({ heading: "", showDescription: top.description !== "" && top.description !== top.name, description: top.description, criteria: [], notes: "", examples: [], seeAlso: [] });
        for (const child of children) blocks.push(toBlock(child, `${child.id}: ${child.name}`, true));
      }
      sections.push({ heading: `${section} ${title}`, blocks });
    }
    return sections;
  }

  /** The non-functional requirements by category (the categories in order, numbered from 1 among those that have a requirement). */
  @leaf static nfrChapter(requirements: RequirementRow[]): NfrSection[] {
    const sections: NfrSection[] = [];
    for (const { id, name } of NFR_CATEGORIES) {
      const members = requirements.filter((r) => r.category === id);
      if (members.length === 0) continue;
      sections.push({
        heading: `9.${sections.length + 1} ${name}`,
        items: members.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          criteria: r.acceptanceCriteria.map((a) => a.description),
          notes: r.notes === undefined || r.notes === "" ? [] : [r.notes.trim()],
        })),
      });
    }
    return sections;
  }

  /** The commands that are steps of the CI, in the order of the steps (a command without an order is last), with the name of the step. */
  @leaf static ciSteps(commands: CommandRow[]): CiLine[] {
    return commands
      .filter((c) => c.ciStep?.enabled === true)
      .sort((a, b) => (a.ciStep?.order ?? 99) - (b.ciStep?.order ?? 99))
      .map((c) => ({
        stepName: c.ciStep?.subCommand ? `${c.name} ${c.ciStep.subCommand}` : c.name,
        description: c.ciStep?.description || c.description,
      }));
  }

  /** The rows of the artifact table: the label of the category, and the cells escaped for a Markdown table. */
  @leaf static artifactLines(artifacts: ArtifactRow[]): ArtifactLine[] {
    return artifacts.map((a) => ({
      category: cell(ARTIFACT_CATEGORY_LABELS[a.category] ?? a.category),
      location: cell(a.location),
      purpose: cell(a.purpose),
      drift: a.driftTarget ? "Yes" : "-",
    }));
  }

  /** The tree of the directory entries as lines. With `drawRoots` the top-level entries are drawn with branches like their children; without it they are plain and separated by an empty line, and their children are drawn with branches. */
  @leaf static directoryTree(entries: DirectoryRow[], drawRoots: boolean): TreeLine[] {
    type Entry = { path: string; description: string; children?: Entry[] };
    const lines: TreeLine[] = [];
    const draw = (entry: Entry, indent: string, isLast: boolean, isRoot: boolean): void => {
      const branch = isRoot ? "" : isLast ? "└── " : "├── ";
      lines.push({ separator: false, indent, branch, path: entry.path, description: entry.description });
      const children = entry.children ?? [];
      if (children.length > 0) {
        const childIndent = isRoot ? "" : indent + (isLast ? "    " : "│   ");
        children.forEach((child, i) => draw(child, childIndent, i === children.length - 1, false));
      }
    };
    entries.forEach((entry, i) => {
      draw(entry, "", i === entries.length - 1, !drawRoots);
      if (!drawRoots && i < entries.length - 1) lines.push({ separator: true, indent: "", branch: "", path: "", description: "" });
    });
    return lines;
  }

  /** The entries whose path is a single segment (the roots of the tree of the directory entries document). */
  @leaf static topLevelDirectories(entries: DirectoryRow[]): DirectoryRow[] {
    return entries.filter((e) => !e.path.includes("/") || e.path.split("/").filter(Boolean).length === 1);
  }

  /** The human actors. */
  @leaf static humanActors(actors: ActorRow[]): ActorLine[] {
    return actors.filter((a) => a.type === "human").map((a) => ({ name: a.name, description: a.description || "(no description)" }));
  }

  /** The models in the order of the levels (L0 to L3, a model without a level last); the models of a level keep their order. */
  @leaf static modelsByLevel(models: ModelRow[]): ModelRow[] {
    const rank = (level: string | undefined): number => (level === undefined ? LEVEL_ORDER.length : LEVEL_ORDER.indexOf(level));
    return [...models].sort((a, b) => rank(a.level) - rank(b.level));
  }
}

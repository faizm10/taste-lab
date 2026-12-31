// What to tell each coding agent, in one project or in all of them.
export const line =
  "Before designing or changing any interface, read TASTE.md and use the variables in tokens.css.";
export type Agent = {
  name: string;
  /** The file it reads at the start of every session in a project. */
  file?: string;
  /** Where it looks for skills that apply to every project. */
  skills?: string;
  /** How to call the skill by name. */
  call?: string;
};
export const agents = {
  claude: {
    name: "Claude Code",
    file: "CLAUDE.md",
    skills: "~/.claude/skills",
    call: "/taste",
  },
  codex: {
    name: "Codex",
    file: "AGENTS.md",
    skills: "~/.agents/skills",
    call: "$taste",
  },
  cursor: {
    name: "Cursor",
    file: "AGENTS.md",
    skills: "~/.agents/skills",
    call: "/taste",
  },
  other: { name: "Another agent" },
} satisfies Record<string, Agent>;
export type AgentId = keyof typeof agents;

/** Unzips here and adds the line once. Running it again only updates the files. */
export const projectCommand = (zip: string, file: string) =>
  `unzip -o ~/Downloads/${zip} && (grep -qs TASTE.md ${file} || printf '\\n%s\\n' '${line}' >> ${file})`;
export const everywhereCommand = (zip: string, skills: string) =>
  `mkdir -p ${skills} && unzip -o ~/Downloads/${zip} -d ${skills}`;

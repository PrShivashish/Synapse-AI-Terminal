"""A deterministic web tutorial. Commands never touch the host or invoke an agent."""

FILES = {
    "notes.txt": "Release checklist: run tests, review changes, publish notes.",
    "tasks.txt": "Try listing files, then read notes.txt or search for tests.",
    "demo.py": "print('Hello, Synapse!')",
}
ALIASES = {
    "show me all text files": "ls .txt",
    "where am i": "pwd",
    "list files": "ls",
    "show files": "ls",
    "read my notes": "cat notes.txt",
}
HELP = ("Demo workspace /demo. Try ls, pwd, cat notes.txt, grep tests, "
        "explain ls or show me all text files. Full terminal features require local CLI mode.")


def run_preview(command):
    normalized = " ".join(command.strip().split())
    text = ALIASES.get(normalized.casefold(), normalized)
    verb, _, arg = text.partition(" ")
    verb = verb.lower()
    if verb == "help":
        return HELP
    if verb == "pwd":
        return "/demo"
    if verb == "ls" and arg in ("", ".txt", "*.txt"):
        return "\n".join(name for name in FILES if not arg or name.endswith(".txt"))
    if verb == "cat":
        return FILES.get(arg, "Error: No matching demo file. Run ls.")
    if verb == "grep" and arg:
        return "\n".join(f"{name}: {body}" for name, body in FILES.items()
                         if arg.casefold() in body.casefold()) or "No matches."
    if verb == "explain":
        return {"ls": "List the files in this workspace.", "pwd": "Show the working directory.",
                "grep": "Search the sample text.", "cat": "Display a file."}.get(arg, HELP)
    return "Error: This action is unavailable in the demo. " + HELP

import re, json
CAT = "/home/claude/catalogue.md"
def parse():
    txt = open(CAT, encoding="utf-8").read()
    blocks = {}
    parts = re.split(r"\n(?=### )", txt)
    for p in parts:
        m = re.match(r"### (SGDS_\w+)\n", p)
        if not m: continue
        name = m.group(1)
        rows = []
        for line in p.split("\n"):
            if line.startswith("|") and not line.startswith("| Input") and not line.startswith("|---") and not line.startswith("| Type") and not line.startswith("| Value") and not line.startswith("| Event"):
                c = [x.strip() for x in line.strip().strip("|").split("|")]
                if len(c) == 4 and c[0] and c[0] != "Input":
                    rows.append({"name": c[0], "type": c[1], "default": c[2].replace("`",""), "use": c[3].replace("`","")})
        ev = re.search(r"Events: (.*)", p)
        blocks[name] = {"inputs": rows, "events": ev.group(1).replace("`","") if ev else ""}
    return blocks
if __name__ == "__main__":
    b = parse()
    print(len(b), "blocks")
    for k, v in b.items(): print(k, len(v["inputs"]), "| events:", v["events"][:60])

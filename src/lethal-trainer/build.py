"""Rebuild lethal-trainer.html from template.html and the card data in data/."""
import json, pathlib
here = pathlib.Path(__file__).parent
t = (here / "template.html").read_text(encoding="utf-8")
U = json.loads((here / "data" / "units.json").read_text(encoding="utf-8"))
S = json.loads((here / "data" / "spells.json").read_text(encoding="utf-8"))
j = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
(here / "lethal-trainer.html").write_text(t.replace("__UNITS__", j(U)).replace("__SPELLS__", j(S)), encoding="utf-8")
print("Built lethal-trainer.html with", len(U), "units and", len(S), "spells")

import os
from pathlib import Path

class DictInsensitive(dict):
    def _k(self, key):
        return key.lower() if isinstance(key, str) else key

    def __getitem__(self, key):
        return super().__getitem__(self._k(key))

    def __setitem__(self, key, value):
        super().__setitem__(self._k(key), value)

    def __contains__(self, key):
        return super().__contains__(self._k(key))

    def get(self, key, default=None):
        return super().get(self._k(key), default)


glossary_path = Path(__file__).parent / "glossary.md"
glossary = DictInsensitive()
with open(glossary_path, "r") as f:
    glossary_text = f.readlines()
    for l in glossary_text:
        if l.strip() == "":
            continue
        name, meaning = l.split(":",1)
        glossary[name.strip()] = meaning.strip()


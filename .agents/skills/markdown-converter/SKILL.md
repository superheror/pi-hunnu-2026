---
name: markdown-converter
description: Convert a local DOCX, PPTX, PDF, or XLSX document into Markdown that Pi can read. Use when asked to read, summarize, or convert one of those document formats.
---

# Markdown converter

Run from the repository root. Use Python 3.10 or later. Install the converter dependencies into your Python environment.

```sh
python -m pip install -r .agents/skills/markdown-converter/requirements.txt
node .agents/skills/markdown-converter/scripts/convert.mjs "path/to/report.docx"
```

Set `PI_CONVERTER_PYTHON` to the full path of a virtual environment's Python to use it. Without the variable, the launcher uses `python` on Windows and `python3` elsewhere.

- DOCX uses Pandoc when available, preserving supported tables and inline image references. Install Pandoc and add it to PATH for higher fidelity. When Pandoc is missing, the launcher uses the installed MarkItDown fallback and reports that choice.
- PPTX and XLSX use MarkItDown for slide text, slide tables, and spreadsheet tables. PPTX image links follow their slide content. XLSX images are listed after the spreadsheet text.
- PDF uses MarkItDown for text and pypdf for embedded images and encryption detection. Review the reading order and table layout. OCR is required for text from scanned pages.

The default output is an adjacent same-name `.md` file. Use `--output "path/to/result.md"` to choose a different name in an existing directory. The tool refuses to overwrite an existing Markdown file or an existing asset directory when images are present. Input over 25 MiB and expanded Office input over 100 MiB must be split first. Encrypted documents require an unlocked copy.

On success, use Pi's `read` tool on the path in the JSON `output` field. Report any warnings and keep the sibling asset directory with the Markdown. On failure, show the error and the applicable recovery step.

"""Run with the converter's Python environment and Pandoc on PATH."""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import unquote

from openpyxl import Workbook
from PIL import Image
from pptx import Presentation
from pptx.util import Inches
from pypdf import PdfReader, PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject


CLI = Path(__file__).resolve().parents[1] / "scripts" / "convert.mjs"
NODE = shutil.which("node")


class ConverterTest(unittest.TestCase):
    def test_formats_and_boundaries(self):
        with tempfile.TemporaryDirectory(prefix="pi-s8-") as workspace:
            directory = Path(workspace)
            picture = directory / "picture.png"
            Image.new("RGB", (16, 16), "#3c78d8").save(picture)
            document = directory / "source.md"
            document.write_text("# Sample title\n\n| Name | Qty |\n| --- | --- |\n| Pencil | 2 |\n\n![Example](picture.png)\n", encoding="utf-8")
            docx = directory / "report.docx"
            subprocess.run(["pandoc", "-f", "gfm", document.name, "-o", docx.name], cwd=directory, check=True)

            presentation = Presentation()
            slide = presentation.slides.add_slide(presentation.slide_layouts[5])
            slide.shapes.title.text = "Slide title"
            slide.shapes.add_picture(str(picture), Inches(1), Inches(2))
            presentation.save(directory / "slides.pptx")

            workbook = Workbook()
            workbook.active.append(["Name", "Qty"])
            workbook.active.append(["Pencil", 2])
            workbook.save(directory / "data.xlsx")

            # Pillow creates a PDF containing a raster image on the first page.
            image_pdf = directory / "image.pdf"
            with Image.open(picture) as image:
                image.save(image_pdf)
            pdf = directory / "paper.pdf"
            writer = PdfWriter(clone_from=image_pdf)
            page = writer.add_blank_page(200, 120)
            page[NameObject("/Resources")] = DictionaryObject({
                NameObject("/Font"): DictionaryObject({
                    NameObject("/F1"): DictionaryObject({
                        NameObject("/Type"): NameObject("/Font"),
                        NameObject("/Subtype"): NameObject("/Type1"),
                        NameObject("/BaseFont"): NameObject("/Helvetica"),
                    }),
                }),
            })
            contents = DecodedStreamObject()
            contents.set_data(b"BT /F1 12 Tf 15 40 Td (PDF sample text) Tj ET")
            page.replace_contents(contents)
            with pdf.open("wb") as stream:
                writer.write(stream)
            self.assertIn("PDF sample text", PdfReader(pdf).pages[1].extract_text())
            encrypted = directory / "encrypted.pdf"
            writer.encrypt("fixture-password")
            with encrypted.open("wb") as stream:
                writer.write(stream)
            self.assertTrue(PdfReader(encrypted).is_encrypted)

            for name, expected in (
                ("report.docx", ("Sample title", "Pencil", "report-assets/")),
                ("slides.pptx", ("Slide title", "slides-assets/")),
                ("data.xlsx", ("Pencil", "|")),
                ("paper.pdf", ("PDF sample text", "paper-assets/")),
            ):
                with self.subTest(name=name):
                    result = self.convert(directory / name)
                    output = Path(result["output"])
                    markdown = output.read_text(encoding="utf-8")
                    for value in expected:
                        self.assertIn(value, markdown)
                    references = re.findall(r"!\[[^\]]*\]\(([^)]+)\)|<img +src=\"([^\"]+)\"", markdown)
                    for markdown_link, html_link in references:
                        reference = markdown_link or html_link
                        image = output.parent / unquote(reference.strip("<>"))
                        self.assertTrue(image.is_file(), reference)
                    print(f"{name}: {result['engine']}, images={result['images']}, warnings={result['warnings']}")
                    if name == "report.docx":
                        print(markdown)

            self.assertIn("already exists", self.convert(docx, ok=False)["error"])
            encryption_error = self.convert(encrypted, ok=False)["error"]
            self.assertIn("Encrypted PDF", encryption_error)
            print(encryption_error)
            oversized = directory / "oversized.pdf"
            with oversized.open("wb") as file:
                file.truncate(25 * 1024 * 1024 + 1)
            size_error = self.convert(oversized, ok=False)["error"]
            self.assertIn("exceeds 25 MiB", size_error)
            print(size_error)
            self.assertFalse(oversized.with_suffix(".md").exists())
            self.assertFalse(encrypted.with_suffix(".md").exists())

            fallback = directory / "fallback.md"
            env = {**os.environ, "PATH": str(Path(sys.executable).parent)}
            result = self.convert(docx, "--output", fallback, env=env)
            self.assertEqual(result["engine"], "markitdown")
            self.assertIn("Pandoc is unavailable", result["warnings"][0])
            self.assertIn("Pencil", fallback.read_text(encoding="utf-8"))
            print(result["warnings"][0])

    def convert(self, path, *args, ok=True, env=os.environ):
        environment = {**env, "PI_CONVERTER_PYTHON": sys.executable}
        result = subprocess.run(
            [NODE, CLI, path, *args], capture_output=True, text=True, encoding="utf-8", env=environment,
        )
        payload = json.loads(result.stdout)
        self.assertEqual(result.returncode, 0 if ok else 1, result.stdout)
        self.assertEqual(payload["ok"], ok)
        return payload


if __name__ == "__main__":
    unittest.main()

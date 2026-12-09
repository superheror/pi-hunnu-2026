"""Convert a local document and publish its Markdown and referenced images."""

import argparse
import base64
import json
import mimetypes
import re
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path
from urllib.parse import quote


MAX_INPUT = 25 * 1024 * 1024
MAX_EXPANDED = 100 * 1024 * 1024
OFFICE_MEDIA = {".docx": "word/media/", ".pptx": "ppt/media/", ".xlsx": "xl/media/"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".bmp", ".tif", ".tiff"}
INSTALL = "python -m pip install -r .agents/skills/markdown-converter/requirements.txt"


def inspect_office(source):
    try:
        with zipfile.ZipFile(source) as archive:
            entries = archive.infolist()
            if any(entry.flag_bits & 1 for entry in entries):
                raise ValueError("Encrypted Office files require an unlocked copy.")
            if sum(entry.file_size for entry in entries) > MAX_EXPANDED:
                raise ValueError("Office archive expands beyond 100 MiB. Split the document first.")
    except zipfile.BadZipFile as error:
        raise ValueError("Invalid or encrypted Office file. Supply an unlocked, valid document.") from error


def office_images(source, media):
    prefix = OFFICE_MEDIA[source.suffix.lower()]
    with zipfile.ZipFile(source) as archive:
        for index, member in enumerate(archive.infolist(), 1):
            extension = Path(member.filename).suffix.lower()
            if member.filename.startswith(prefix) and extension in IMAGE_EXTENSIONS:
                media.mkdir(exist_ok=True)
                with archive.open(member) as image, (media / f"image-{index}{extension}").open("wb") as output:
                    shutil.copyfileobj(image, output)


def slide_image_links(body, media, warnings):
    pattern = re.compile(r"!\[([^\]]*)\]\(data:([^;]+);base64,([A-Za-z0-9+/=]+)\)")
    image_number = 0

    def save_image(match):
        nonlocal image_number
        alt, mime, data = match.groups()
        extension = mimetypes.guess_extension(mime)
        if extension not in IMAGE_EXTENSIONS:
            warnings.append(f"Unsupported embedded slide image type: {mime}.")
            return alt
        image_number += 1
        media.mkdir(exist_ok=True)
        image = media / f"slide-image-{image_number}{extension}"
        image.write_bytes(base64.b64decode(data, validate=True))
        return f"![{alt}]({quote(media.name)}/{image.name})"

    return pattern.sub(save_image, body)


def pdf_images(source, media, warnings):
    try:
        from pypdf import PdfReader
    except ImportError as error:
        raise ValueError(f"PDF dependencies are missing. Run: {INSTALL}") from error

    with source.open("rb") as stream:
        document = PdfReader(stream)
        if document.is_encrypted:
            raise ValueError("Encrypted PDF. Supply an unlocked copy.")
        total_bytes = 0
        for index, page in enumerate(document.pages, 1):
            try:
                for image_index, image in enumerate(page.images, 1):
                    extension = Path(image.name).suffix.lower()
                    if extension not in IMAGE_EXTENSIONS:
                        continue
                    total_bytes += len(image.data)
                    if total_bytes > MAX_EXPANDED:
                        raise ValueError("PDF images exceed 100 MiB. Split the document first.")
                    media.mkdir(exist_ok=True)
                    (media / f"page-{index}-image-{image_index}{extension}").write_bytes(image.data)
            except (OSError, NotImplementedError) as error:
                warnings.append(f"Page {index} images were partially extracted: {type(error).__name__}.")


def convert_document(source, directory, media, warnings):
    extension = source.suffix.lower()
    if extension in OFFICE_MEDIA:
        inspect_office(source)
    if extension == ".docx" and (pandoc := shutil.which("pandoc")):
        result = subprocess.run(
            [pandoc, "--from=docx", "--to=gfm", "--wrap=none", f"--extract-media={media.name}", str(source)],
            cwd=directory, capture_output=True, encoding="utf-8", timeout=90,
        )
        if result.returncode:
            raise ValueError(f"Pandoc exited {result.returncode}: {result.stderr.strip()}")
        if result.stderr.strip():
            warnings.append(result.stderr.strip())
        return "pandoc", result.stdout

    try:
        from markitdown import MarkItDown
    except ImportError as error:
        raise ValueError(f"MarkItDown is missing. Run: {INSTALL}") from error

    if extension == ".docx":
        warnings.append("Pandoc is unavailable. MarkItDown converts the text and tables, with images listed separately.")
    if extension == ".pdf":
        pdf_images(source, media, warnings)
        warnings.append("PDF output follows the extracted text order. Review table layout. Scanned pages require OCR.")
    elif extension != ".pptx":
        office_images(source, media)
    converter = MarkItDown(enable_plugins=False)
    body = converter.convert_local(str(source), keep_data_uris=extension == ".pptx").text_content
    if extension == ".pptx":
        body = slide_image_links(body, media, warnings)
        body = re.sub(r"(?m)^!\[([^\]]*)\]\([^/)]+\.jpg\)$", r"\1", body)
        return "markitdown", body
    body = re.sub(r"!\[([^\]]*)\]\(<*data:[^\s)]*\)", r"\1", body)
    if extension == ".pdf" and not body.strip() and media.exists():
        warnings.append("No selectable PDF text was found. Only images were extracted. Run OCR to recover text.")
    if media.exists():
        warnings.append("Embedded images are listed separately. Their original positions may need review.")
        links = [f"![{image.stem}]({quote(media.name)}/{quote(image.name)})" for image in sorted(media.iterdir())]
        body = "\n\n".join([body.rstrip(), "## Embedded images", *links]) if body.strip() else "\n\n".join(links)
    return "markitdown", body


def publish(output, body, media):
    assets = output.parent / media.name
    try:
        with output.open("x", encoding="utf-8", newline="\n") as stream:
            try:
                if media.exists():
                    assets.mkdir()
                    try:
                        shutil.copytree(media, assets, dirs_exist_ok=True)
                        stream.write(body.rstrip() + "\n")
                    except BaseException:
                        shutil.rmtree(assets)
                        raise
                else:
                    stream.write(body.rstrip() + "\n")
            except BaseException:
                stream.close()
                output.unlink()
                raise
    except FileExistsError as error:
        raise ValueError(f"Output or assets already exist: {error.filename}") from error


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    source = args.input.absolute()
    output = args.output.absolute() if args.output else source.with_suffix(".md")
    if source.suffix.lower() not in {*OFFICE_MEDIA, ".pdf"}:
        raise ValueError("Supported formats: .docx, .pptx, .pdf, .xlsx.")
    if not source.is_file():
        raise ValueError(f"Input file does not exist: {source}")
    if source.stat().st_size > MAX_INPUT:
        raise ValueError("Input exceeds 25 MiB. Split the document first.")
    if output.suffix.lower() != ".md":
        raise ValueError("Output must use the .md extension.")
    if output.exists():
        raise ValueError(f"Output already exists: {output}")
    if not output.parent.is_dir():
        raise ValueError(f"Output directory does not exist: {output.parent}")

    warnings = []
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        directory = Path(temp)
        media = directory / f"{output.stem}-assets"
        engine, body = convert_document(source, directory, media, warnings)
        if not body.strip():
            raise ValueError("No readable text or usable images. For a scanned PDF, run OCR first.")
        if len(body.encode("utf-8")) > MAX_INPUT:
            raise ValueError("Markdown exceeds 25 MiB. Split the document first.")
        images = sum(1 for item in media.rglob("*") if item.is_file())
        publish(output, body, media)
    return {"ok": True, "engine": engine, "output": str(output), "images": images, "warnings": warnings}


if __name__ == "__main__":
    try:
        print(json.dumps(main()))
    except Exception as error:
        print(json.dumps({"ok": False, "error": str(error) or type(error).__name__}))
        raise SystemExit(1) from None

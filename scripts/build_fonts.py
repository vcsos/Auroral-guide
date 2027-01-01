"""Generate and audit local variable WOFF2 subsets from Aurora's published content."""
import argparse
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from hashlib import sha256
from html import unescape
from io import BytesIO
import json
import os
from pathlib import Path
import re
import subprocess
import sys

try:
    import brotli
    from fontTools import subset
    from fontTools.ttLib import TTFont
except ImportError:
    sys.exit("请先安装构建依赖：python -m pip install -r tools/requirements-fonts.txt")

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "public/assets/fonts"
SOURCES = ROOT / "tools/font-sources"
OUT = FONTS / "subsets"
CSS = ROOT / "src/styles/style.css"
HTML = ROOT / "src/layouts/BaseLayout.astro"
START = "/* BEGIN generated font faces */"
END = "/* END generated font faces */"
PRELOAD_START = "<!-- BEGIN generated font preloads -->"
PRELOAD_END = "<!-- END generated font preloads -->"
LIMIT = 288
# Only these known source symbols use platform rendering. New gaps fail the build.
PLATFORM = set("✅✗❌🔥🚫")
CONTROLS = set("\u200b\ufe0f")
FACES = {"sans": "Aurora Sans", "serif": "Aurora Serif", "symbols": "Aurora Symbols"}
PREFIX = {"sans": 100, "serif": 200, "symbols": 250}


def digest(data):
    return sha256(data).hexdigest()


def describe(chars):
    return " ".join(f"{c} (U+{ord(c):04X})" for c in sorted(chars)) or "无"


def characters(source):
    # Collect literals without evaluating templates or article code. Include escaped text too.
    decoded = re.sub(
        r'\\u([dD][89abAB][0-9a-fA-F]{2})\\u([dD][c-fC-F][0-9a-fA-F]{2})',
        lambda m: chr(0x10000 + ((int(m[1], 16) - 0xD800) << 10) + (int(m[2], 16) - 0xDC00)),
        source,
    )
    decoded = re.sub(r'\\u(?:\{([0-9a-fA-F]{1,6})\}|([0-9a-fA-F]{4}))',
                     lambda m: chr(int(m[1] or m[2], 16)), decoded)
    return {c for c in unescape(decoded) if ord(c) >= 32 and not 0xD800 <= ord(c) <= 0xDFFF}


# Scan authored content, including strings used only in interactive states.
SOURCE_GLOBS = (
    "content/**/*.md", "data/*.ts", "data/*.html", "pages/**/*.astro", "components/**/*.astro",
    "layouts/**/*.astro", "scripts/**/*.ts", "utils/**/*.ts", "plugins/*.mjs", "styles/*.css",
)
HOME_FILES = {
    "pages/index.astro", "layouts/BaseLayout.astro", "components/Header.astro",
    "components/Footer.astro", "data/footer-filing.html", "components/SearchBar.astro",
    "components/ProjectList.astro", "components/NoteRow.astro",
}


def inventory(style, layout):
    src = ROOT / "src"
    # Ask the same YAML parser and publication filter used by the website across all 9 collections.
    result = subprocess.run(
        [os.environ.get("NODE", "node"), "scripts/notes.mjs", "files-all"], cwd=ROOT,
        stdout=subprocess.PIPE, encoding="utf8",
    )
    if result.returncode:
        raise ValueError("无法读取已发布的内容清单")
    published = set(json.loads(result.stdout))
    inputs = {CSS: style, HTML: layout}
    sources = {}
    core = set()
    for pattern in SOURCE_GLOBS:
        for path in sorted(src.glob(pattern)):
            name = path.relative_to(src).as_posix()
            if path.suffix == ".md" and f"src/{name}" not in published:
                continue
            text = inputs[path] if path in inputs else path.read_text(encoding="utf8")
            if path.suffix == ".css":
                text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
            elif path.suffix == ".html":
                text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
            chars = characters(text)
            sources[f"src/{name}"] = chars
            # Critical text is a preload hint only. Coverage always uses the entire file.
            if name in HOME_FILES:
                core.update(chars)
            elif name == "data/site.ts":
                for block in re.findall(r"export const (?:SHELVES|PROJECTS)\b.*?\n\];", text, re.S):
                    for value in re.findall(r"\b(?:title|hint|type|stack|question):\s*'([^']*)'", block):
                        core.update(characters(value))
            elif path.suffix == ".md":
                fm_head = text.split("\n---", 1)[0]
                for value in re.findall(r"^(?:featured(?:Title|Intro)|title|type|stack|question): *(.*)$", fm_head, re.M):
                    if name.startswith("content/notes/") and not value:
                        continue
                    if name.startswith("content/projects/") or "featured" in fm_head:
                        core.update(characters(value))
    if not published.issubset(sources):
        raise ValueError("发布清单与内容源文件不一致")
    sources["ASCII"] = {chr(cp) for cp in range(32, 127)}
    usage = Counter(c for chars in sources.values() for c in chars)
    return core, sources, usage


def cmap(font):
    return {chr(cp) for cp, glyph in font.getBestCmap().items() if glyph != ".notdef"}


def ranges(chars):
    groups = []
    for n in sorted(map(ord, chars)):
        if groups and groups[-1][1] + 1 == n:
            groups[-1][1] = n
        else:
            groups.append([n, n])
    return ",".join(f"U+{lo:X}" + (f"-{hi:X}" if hi != lo else "") for lo, hi in groups)


def parse_ranges(spec):
    chars = set()
    if not spec:
        return chars
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            lo, hi = (int(x.removeprefix("U+"), 16) for x in part.split("-", 1))
            chars.update(chr(cp) for cp in range(lo, hi + 1))
        else:
            chars.add(chr(int(part.removeprefix("U+"), 16)))
    return chars


def source_font(filename):
    path = SOURCES / filename
    if not path.is_file():
        raise ValueError(f"缺少构建源字库：{path.relative_to(ROOT).as_posix()}")
    return path


def plan(core, sources, usage, previous=None, rebalance=False):
    wanted = set(usage) - PLATFORM - CONTROLS
    prev_map = {item["id"]: item for item in (previous or {}).get("files", []) if item.get("chars")}
    support = set()
    pieces = []
    for kind in ("sans", "serif"):
        left = wanted.copy()
        for region in ("latin", "chinese-simplified", "extra"):
            path = source_font(f"noto-{kind}-sc-{region}-wght-normal.woff2")
            with TTFont(path, lazy=True) as font:
                avail = cmap(font)
            found = left & avail
            left -= found
            if region != "chinese-simplified":
                if not rebalance and f"{kind}-{region}" in prev_map:
                    locked = parse_ranges(prev_map[f"{kind}-{region}"]["chars"]) & avail
                    found = found | locked
                if found:
                    pieces.append((kind, region, path, found))
                continue

            # Simplified Chinese sharding: lock existing shards by default so browser caches stay warm.
            prev_texts = sorted(
                (item["id"], parse_ranges(item["chars"]) & avail)
                for item in prev_map.values()
                if re.fullmatch(rf"{kind}-text-\d+", item["id"])
            )
            can_lock = not rebalance and f"{kind}-home" in prev_map and bool(prev_texts)
            if not can_lock:
                home_chars = found & core
                if home_chars:
                    pieces.append((kind, "home", path, home_chars))
                # Characters occurring in many files are shared across the most routes.
                ordered = sorted(found - home_chars, key=lambda ch: (-usage[ch], ord(ch)))
                for i in range(0, len(ordered), LIMIT):
                    pieces.append((kind, f"text-{i // LIMIT + 1:02}", path, set(ordered[i:i + LIMIT])))
            else:
                # Do not promote existing text glyphs into the preload until --rebalance.
                home_chars = parse_ranges(prev_map[f"{kind}-home"]["chars"]) & avail
                buckets = [[sid, chars - home_chars] for sid, chars in prev_texts if chars - home_chars]
                assigned = set(home_chars)
                for _, bchars in buckets:
                    assigned.update(bchars)
                added = sorted(found - assigned, key=lambda ch: (-usage[ch], ord(ch)))
                if added:
                    # Fill trailing shard up to LIMIT before creating a new shard.
                    if buckets and len(buckets[-1][1]) < LIMIT:
                        room = LIMIT - len(buckets[-1][1])
                        buckets[-1][1].update(added[:room])
                        added = added[room:]
                    next_num = max(int(sid.rsplit("-", 1)[1]) for sid, _ in buckets) + 1 if buckets else 1
                    for i in range(0, len(added), LIMIT):
                        buckets.append([f"{kind}-text-{next_num:02}", set(added[i:i + LIMIT])])
                        next_num += 1
                if home_chars:
                    pieces.append((kind, "home", path, home_chars))
                for sid, bchars in buckets:
                    part = sid.removeprefix(f"{kind}-")
                    pieces.append((kind, part, path, bchars))
        support.update(left)
    if support or (not rebalance and "symbols-fallback" in prev_map):
        path = source_font("SourceHanSansSC.woff2")
        with TTFont(path, lazy=True) as font:
            avail = cmap(font)
        missing = support - avail
        if missing:
            details = [f"{name}: {describe(missing & chars)}" for name, chars in sources.items() if missing & chars]
            raise ValueError("本地字库缺字，未更新分片：\n" + "\n".join(details))
        if not rebalance and "symbols-fallback" in prev_map:
            support = support | (parse_ranges(prev_map["symbols-fallback"]["chars"]) & avail)
        if support:
            pieces.append(("symbols", "fallback", path, support))
    return pieces


def encode(path, family, part, chars):
    with TTFont(path, recalcTimestamp=False) as font:
        settings = subset.Options()
        settings.name_IDs += [13, 14]
        settings.name_languages = ["*"]
        cutter = subset.Subsetter(options=settings)
        cutter.populate(unicodes=map(ord, chars))
        cutter.subset(font)
        # Preserve credits. Give the modified fonts independent family and PostScript names.
        suffix = part.replace("-", "").title()
        ps = family.replace(" ", "") + "-" + suffix
        names = {1: family, 3: ps, 4: family + " " + suffix, 6: ps, 16: family, 21: family, 25: ps}
        table = font["name"]
        for rec in table.names:
            if rec.nameID in names:
                rec.string = names[rec.nameID].encode(rec.getEncoding())
        table.setName("SIL Open Font License, Version 1.1", 13, 3, 1, 0x409)
        table.setName("https://openfontlicense.org", 14, 3, 1, 0x409)
        font.flavor = "woff2"
        buf = BytesIO()
        font.save(buf)
        return buf.getvalue()


def encode_job(args):
    key, path_str, family, part, chars = args
    return key, encode(Path(path_str), family, part, chars)


def check_font(content, chars, kind):
    with TTFont(BytesIO(content)) as font:
        # FontTools may retain additional mirrored glyphs (e.g. ‹ for ›).
        missing = chars - cmap(font)
        if font.flavor != "woff2" or missing:
            raise ValueError(f"{kind} 输出 cmap 不匹配：{describe(missing)}")
        if not any(axis.axisTag == "wght" and axis.minValue <= PREFIX[kind] and axis.maxValue >= 900
                   for axis in font["fvar"].axes):
            raise ValueError(f"{kind} 字重轴缺失")
        if font["name"].getDebugName(1) != FACES[kind]:
            raise ValueError(f"{kind} 子集字体名称不匹配")


def css_face(kind, filename, chars):
    return f"""@font-face {{
  font-family: "{FACES[kind]}";
  font-style: normal;
  font-weight: {PREFIX[kind]} 900;
  font-display: swap;
  src: url("/assets/fonts/subsets/{filename}") format("woff2");
  unicode-range: {ranges(chars)};
}}"""


def preload_block(preload_files):
    links = [
        '    <link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" '
        f"href={{withBase('/assets/fonts/subsets/{filename}')}} />"
        for filename in preload_files
    ]
    return "\n".join([f"    {PRELOAD_START}", *links, f"    {PRELOAD_END}"])


def run(check, rebalance=False):
    style = CSS.read_text(encoding="utf8")
    if style.count(START) != 1 or style.count(END) != 1 or style.index(START) > style.index(END):
        raise ValueError("style.css 字体生成区标记缺失、重复或顺序错误")
    before, after = style.split(START)[0], style.split(END)[1]

    html_raw = HTML.read_text(encoding="utf8")
    if (html_raw.count(PRELOAD_START) != 1 or html_raw.count(PRELOAD_END) != 1
            or html_raw.index(PRELOAD_START) > html_raw.index(PRELOAD_END)):
        raise ValueError("BaseLayout.astro 字体预加载生成区标记缺失、重复或顺序错误")
    html_before, html_after = html_raw.split(PRELOAD_START)[0].rstrip(" "), html_raw.split(PRELOAD_END)[1]

    core, sources, usage = inventory(before + after, html_before + html_after)
    index = OUT / "manifest.json"
    previous = json.loads(index.read_text(encoding="utf8")) if index.exists() else {}
    if previous and previous.get("schema") != 2:
        raise ValueError("不支持的字体清单版本，需要 schema 2")
    pieces = plan(core, sources, usage, previous=previous, rebalance=rebalance)
    cache = {p["id"]: p for p in previous.get("files", [])}
    records, rules, staged = [], [], {}
    hashes = {}
    prepared, pending = [], []
    for kind, part, path, chars in pieces:
        key = f"{kind}-{part}"
        if path not in hashes:
            hashes[path] = digest(path.read_bytes())
        urange = ranges(chars)
        signature = digest((hashes[path] + urange + FACES[kind] + part + ":1").encode())
        old = cache.get(key, {})
        content = None
        if old.get("input") == signature:
            prev = OUT / f"{key}.{old['sha256'][:12]}.woff2"
            if prev.is_file() and digest(prev.read_bytes()) == old["sha256"]:
                content = prev.read_bytes()
        if content is None:
            if check:
                raise ValueError(f"{key} 未生成、已损坏或字表过期，请运行 npm run fonts")
            pending.append((key, str(path), FACES[kind], part, chars))
        prepared.append((key, kind, part, path, chars, urange, signature, content))
    encoded = {}
    if len(pending) > 1:
        workers = min(len(pending), os.cpu_count() or 1, 6)
        print(f"并行生成 {len(pending)} 个字体分片（{workers} 进程）…", flush=True)
        with ProcessPoolExecutor(max_workers=workers) as pool:
            for key, data in pool.map(encode_job, pending):
                print(f"已生成 {key} ({len(data) / 1024:.1f} KB)", flush=True)
                encoded[key] = data
    elif len(pending) == 1:
        key, path_str, family, part, chars = pending[0]
        print(f"生成 {key} ({len(chars)} 字符)", flush=True)
        encoded[key] = encode(Path(path_str), family, part, chars)
    preload_map = {}
    for key, kind, part, path, chars, urange, signature, content in prepared:
        if content is None:
            content = encoded[key]
        check_font(content, chars, kind)
        checksum = digest(content)
        filename = f"{key}.{checksum[:12]}.woff2"
        staged[filename] = content
        if key in ("sans-latin", "sans-home"):
            preload_map[key] = filename
        records.append(dict(id=key, file=filename, source=path.name, input=signature,
                            sha256=checksum, glyphs=len(chars), bytes=len(content), chars=urange))
        rules.append(css_face(kind, filename, chars))
    for name in ("MiSans-Regular.otf", "jetbrains-mono.woff2", "Noto-Sans-SC-LICENSE.txt",
                 "Noto-Serif-SC-LICENSE.txt", "SourceHanSansSC-LICENSE.txt"):
        if not (FONTS / name).is_file():
            raise ValueError(f"缺少字体或许可：{name}")
    css = before + START + "\n" + "\n".join(rules) + "\n" + END + after
    if not {"sans-latin", "sans-home"} <= preload_map.keys():
        raise ValueError("缺少首页预加载分片 sans-latin 或 sans-home")
    preload_list = [preload_map["sans-latin"], preload_map["sans-home"]]
    html = html_before + preload_block(preload_list) + html_after
    manifest = dict(
        schema=2,
        mode="locked-incremental",
        files=records,
        characters=len(usage),
        platform=describe(PLATFORM & usage.keys()),
        controls=describe(CONTROLS & usage.keys()),
    )
    if check:
        if css != style or html != html_raw or manifest != previous:
            raise ValueError("字库清单、CSS 范围或首页预加载清单不一致，请运行 npm run fonts")
    else:
        # Nothing in the published site changes until every font has passed validation.
        OUT.mkdir(parents=True, exist_ok=True)
        for name, data in staged.items():
            target = OUT / name
            if not target.exists() or target.read_bytes() != data:
                target.write_bytes(data)
        if css != style:
            CSS.write_text(css, encoding="utf8", newline="\n")
        if html != html_raw:
            HTML.write_text(html, encoding="utf8", newline="\n")
        if manifest != previous:
            index.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf8", newline="\n")
        for item in cache.values():
            name = item.get("file", "")
            if name not in staged and re.fullmatch(r"(sans|serif|symbols)-[a-z0-9-]+\.[0-9a-f]{12}\.woff2", name):
                stale = OUT / name
                if stale.is_file() and digest(stale.read_bytes()) == item["sha256"]:
                    stale.unlink()
    print(f"已核验 {len(records)} 个 WOFF2、{len(usage)} 个字符，未处理缺字 0。")
    print("系统符号回退：", manifest["platform"])
    print("格式控制符：", manifest["controls"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="核对站点字符、WOFF2、CSS 与预加载清单，不写文件")
    parser.add_argument("--rebalance", action="store_true", help="忽略已有分片锁定，按当前全站字频重新均匀分片")
    args = parser.parse_args()
    if args.check and args.rebalance:
        sys.exit("--check 与 --rebalance 不能同时使用")
    try:
        run(args.check, rebalance=args.rebalance)
    except (ValueError, OSError, KeyError) as exc:
        sys.exit(str(exc))

"""Confere o conteúdo e os executáveis do IPA efetivamente produzido."""
import hashlib
import plistlib
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile

archive = Path(sys.argv[1]).resolve()
root = Path(__file__).resolve().parents[1]
prefix = "Payload/App.app/"
with ZipFile(archive) as ipa:
    names = ipa.namelist()
    assert ipa.testzip() is None, "IPA corrompido"
    assert all(name.startswith("Payload/") for name in names)
    assert not any("_CodeSignature" in Path(name).parts or name.endswith(".mobileprovision") for name in names)
    info = plistlib.loads(ipa.read(prefix + "Info.plist"))
    assert info["CFBundleIdentifier"] == "br.cadi.cma1"
    assert info["CFBundleSupportedPlatforms"] == ["iPhoneOS"]
    for path in (root / "dist").rglob("*"):
        if path.is_file():
            resource = prefix + "public/" + path.relative_to(root / "dist").as_posix()
            assert ipa.read(resource) == path.read_bytes(), resource
    executable = prefix + info["CFBundleExecutable"]
    assert executable in names
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["unzip", "-qq", str(archive), "-d", tmp], check=True)
        subprocess.run(["lipo", str(Path(tmp) / executable), "-verify_arch", "arm64"], check=True)
        for file in (Path(tmp) / prefix).rglob("*"):
            if file.is_file() and "Mach-O" in subprocess.check_output(["file", "-b", str(file)], text=True):
                loads = subprocess.check_output(["otool", "-l", str(file)], text=True)
                assert "LC_CODE_SIGNATURE" not in loads, file.name
print(f"{archive.name}  SHA-256 {hashlib.sha256(archive.read_bytes()).hexdigest()}")

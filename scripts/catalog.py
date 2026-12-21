"""Write a Glasshouse catalog from the actual published IPK."""

import argparse
import hashlib
import json
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repository", help="GitHub repository in owner/name form")
    parser.add_argument("ipk", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    app = json.loads(Path("app/appinfo.json").read_text())
    tag = "v" + app["version"]
    expected_name = f'{app["id"]}_{app["version"]}_all.ipk'
    if args.ipk.name != expected_name:
        parser.error(f"expected package {expected_name}")
    package = args.ipk.read_bytes()
    if not package.startswith(b"!<arch>\n"):
        parser.error("IPK is not an ar archive")

    source = f"https://github.com/{args.repository}"
    icon = f"https://raw.githubusercontent.com/{args.repository}/{tag}/app/{app['icon']}"
    manifest = {
        "id": app["id"],
        "title": app["title"],
        "version": app["version"],
        "appDescription": app["appDescription"],
        "iconUri": icon,
        "sourceUrl": source,
        "ipkUrl": f"{source}/releases/download/{tag}/{args.ipk.name}",
        "ipkHash": {"sha256": hashlib.sha256(package).hexdigest()},
        "ipkSize": len(package),
    }
    catalog = {"packages": [{
        "id": app["id"],
        "title": app["title"],
        "shortDescription": app["appDescription"],
        "iconUri": icon,
        "manifest": manifest,
    }]}
    args.output.write_text(json.dumps(catalog, indent=2) + "\n")


if __name__ == "__main__":
    main()

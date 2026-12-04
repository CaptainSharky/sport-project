"""Render the Maven reports from the current build as GitHub-flavored Markdown."""

import os
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET


def test_counts(directory):
    suites = [ET.parse(path).getroot() for path in directory.glob("TEST-*.xml")]
    if not suites:
        return None

    total, failed, errors, skipped = (
        sum(int(suite.attrib[key]) for suite in suites)
        for key in ("tests", "failures", "errors", "skipped")
    )
    return total, total - failed - errors - skipped, failed, errors, skipped


def main():
    target = Path("target")
    version = ET.parse("pom.xml").getroot().findtext("{*}version")
    commit = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
    print(f"## Backend CI · smart-training-service {version}\n")
    print(f"Commit: `{commit}`\n")
    print("| Test suite | Total | Passed | Failed | Errors | Skipped |")
    print("| --- | ---: | ---: | ---: | ---: | ---: |")

    reported_counts = []
    for label, directory in (("Unit", "surefire-reports"), ("Integration", "failsafe-reports")):
        counts = test_counts(target / directory)
        columns = counts if counts is not None else ("—",) * 5
        print(f"| {label} |", " | ".join(map(str, columns)), "|")
        if counts is not None:
            reported_counts.append(counts)

    totals = [sum(column) for column in zip(*reported_counts)] if reported_counts else ["—"] * 5
    print("| Total reported |", " | ".join(map(str, totals)), "|")

    checkstyle = target / "checkstyle-result.xml"
    if checkstyle.is_file():
        violations = len(ET.parse(checkstyle).findall("./file/error"))
        status = "Passed" if violations == 0 else "Failed"
        print(f"\n**Checkstyle:** {status} ({violations} violations)")
    else:
        print("\n**Checkstyle:** report unavailable")

    print("\n| JaCoCo | Covered | Total | Coverage |")
    print("| --- | ---: | ---: | ---: |")
    jacoco = target / "site/jacoco/jacoco.xml"
    counters = {}
    if jacoco.is_file():
        counters = {node.attrib["type"]: node.attrib for node in ET.parse(jacoco).findall("./counter")}
    for label, key in (
        ("Instructions", "INSTRUCTION"), ("Lines", "LINE"), ("Branches", "BRANCH"),
        ("Methods", "METHOD"), ("Classes", "CLASS"),
    ):
        if key in counters:
            covered = int(counters[key]["covered"])
            total = covered + int(counters[key]["missed"])
            percent = f"{covered / total:.1%}" if total else "—"
            print(f"| {label} | {covered} | {total} | {percent} |")
        else:
            print(f"| {label} | — | — | — |")

    artifact_url = os.getenv("BUILD_ARTIFACT_URL")
    if artifact_url:
        artifact = os.environ["BUILD_ARTIFACT_NAME"]
        filename = Path(os.environ["BUILD_ARTIFACT_PATH"]).name
        size = int(os.environ["BUILD_ARTIFACT_BYTES"])
        print(f"\n**Build artifact:** [`{artifact}`]({artifact_url}) · `{filename}` · {size:,} bytes")
    else:
        print("\n**Build artifact:** no JAR uploaded")


if __name__ == "__main__":
    main()

import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import { afterEach, expect, it } from "vite-plus/test"

import { importChest } from "../scripts/sync-docs.ts"

const roots: string[] = []
afterEach(async () => {
    await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

it("isolates links and slugs by channel, preserving the stable homepage indexes", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "docs-chest-test-"))
    roots.push(root)
    await mkdir(path.join(root, "docs/chest"), { recursive: true })
    await writeFile(
        path.join(root, "docs/chest/Welcome.md"),
        "---\nslug: old-route\n---\n# Welcome\n[[Other Page]] [[Missing]] `[[Other Page]]`\n",
    )
    await writeFile(path.join(root, "docs/chest/Other Page.md"), "# Other\n[[Welcome]]")
    await importChest(root, "stable", "v1.0.0", root, "owner/repo")
    const stable = await readFile(path.join(root, "src/content/docs/chest/Welcome.md"), "utf8")
    const stableIndex = await readFile(path.join(root, "src/data/search.json"), "utf8")
    await importChest(root, "preview", "v2.0.0-rc.1", root, "owner/repo")
    const preview = await readFile(
        path.join(root, "src/content/docs/preview/chest/Welcome.md"),
        "utf8",
    )
    expect(stable).toContain("slug: docs/chest/welcome")
    expect(stableIndex).toContain('"route": "/docs/chest/welcome/"')
    expect(preview).toContain("slug: docs/preview/chest/welcome")
    expect(preview).not.toContain("old-route")
    expect(preview).toContain("[Other Page](../other%20page/)")
    expect(preview).toContain("https://github.com/owner/repo/blob/v2.0.0-rc.1/docs/chest/Missing")
    expect(preview).toContain("`[[Other Page]]`")
    expect(await readFile(path.join(root, "src/data/search.json"), "utf8")).toBe(stableIndex)
})

it("imports releases tagged before chests were named from docs/vault", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "docs-legacy-test-"))
    roots.push(root)
    await mkdir(path.join(root, "docs/vault"), { recursive: true })
    await writeFile(path.join(root, "docs/vault/Welcome.md"), "# Welcome\n[[Missing]]\n")
    await mkdir(path.join(root, "src/content/docs/vault"), { recursive: true })
    await writeFile(path.join(root, "src/content/docs/vault/Stale.md"), "# Stale\n")
    await importChest(root, "stable", "v1.0.0", root, "owner/repo")
    const stable = await readFile(path.join(root, "src/content/docs/chest/Welcome.md"), "utf8")
    expect(stable).toContain("slug: docs/chest/welcome")
    expect(stable).toContain("https://github.com/owner/repo/blob/v1.0.0/docs/vault/Missing")
    await expect(readFile(path.join(root, "src/content/docs/vault/Stale.md"))).rejects.toThrow()
})

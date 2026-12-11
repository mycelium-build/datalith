import { getCollection } from "astro:content"

/**
 * Static paths for the documentation URLs from before Datalith named chests:
 * `/docs/vault/{page}/` and `/docs/preview/vault/{page}/` keep working by redirecting to `chest`.
 */
export async function legacyDocsPaths(channelPrefix: "docs/" | "docs/preview/") {
    const prefix = `${channelPrefix}chest/`
    const base = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/`
    const entries = await getCollection("docs")
    return entries
        .filter((entry) => entry.id.startsWith(prefix))
        .map((entry) => ({
            params: { slug: entry.id.slice(prefix.length) },
            props: { target: `${base}${entry.id}/` },
        }))
}

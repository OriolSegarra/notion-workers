import { Worker } from "@notionhq/workers";
import { j } from "@notionhq/workers/schema-builder";

const worker = new Worker();
export default worker;

worker.tool("setCompanyLogo", {
	title: "Set Company Logo",
	description:
		"Fetch a company's logo from Logo.dev using the website domain and set it as the Notion page icon. Call this when a new company is added to the Companies database.",
	schema: j.object({
		pageId: j
			.string()
			.describe(
				"The Notion page to update. Accepts a UUID, a 32-char ID with no dashes, or a notion.so page URL.",
			),
		website: j
			.string()
			.describe("The company's website URL, taken from the Website property."),
	}),
	execute: async ({ pageId, website }, { notion }) => {
		const normalizedPageId = normalizePageId(pageId);
		if (!normalizedPageId) {
			return {
				ok: false,
				reason: `Could not parse a Notion page id from "${pageId}"`,
				domain: null,
				logoUrl: null,
			};
		}

		const domain = extractDomain(website);
		if (!domain) {
			return {
				ok: false,
				reason: `Could not parse a domain from "${website}"`,
				domain: null,
				logoUrl: null,
			};
		}

		const token = process.env.LOGO_DEV_TOKEN;
		if (!token) {
			throw new Error("LOGO_DEV_TOKEN secret is not set");
		}

		const logoUrl = `https://img.logo.dev/${domain}?token=${token}&size=256&format=png&retina=true`;

		await notion.pages.update({
			page_id: normalizedPageId,
			icon: { type: "external", external: { url: logoUrl } },
		});

		return { ok: true, reason: null, domain, logoUrl };
	},
});

function normalizePageId(input: string): string | null {
	// Pull the last run of 32 hex chars (optionally dashed) from the input —
	// works for bare ids, dashed UUIDs, and notion.so URLs like
	// https://www.notion.so/Title-35fb8452dfa180669bd0daf11b8cf0fe
	const match = input.match(/[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}/);
	if (!match) return null;
	const hex = match[0].replace(/-/g, "").toLowerCase();
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function extractDomain(input: string): string | null {
	try {
		const url = new URL(input.startsWith("http") ? input : `https://${input}`);
		return url.hostname.replace(/^www\./, "");
	} catch {
		return null;
	}
}

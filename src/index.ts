import { Worker } from "@notionhq/workers";
import { j } from "@notionhq/workers/schema-builder";

const worker = new Worker();
export default worker;

worker.tool("setCompanyLogo", {
	title: "Set Company Logo",
	description:
		"Fetch a company's logo from Logo.dev using the website domain and set it as the Notion page icon. Call this when a new company is added to the Companies database.",
	schema: j.object({
		pageId: j.string().describe("The Notion page ID of the company page to update."),
		website: j
			.string()
			.describe("The company's website URL, taken from the Website property."),
	}),
	execute: async ({ pageId, website }, { notion }) => {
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
			page_id: pageId,
			icon: { type: "external", external: { url: logoUrl } },
		});

		return { ok: true, reason: null, domain, logoUrl };
	},
});

function extractDomain(input: string): string | null {
	try {
		const url = new URL(input.startsWith("http") ? input : `https://${input}`);
		return url.hostname.replace(/^www\./, "");
	} catch {
		return null;
	}
}

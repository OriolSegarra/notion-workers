import { Worker } from "@notionhq/workers";

const worker = new Worker();
export default worker;

type UrlProperty = { type: "url"; url: string | null };
type Icon =
	| { type: "external"; external: { url: string } }
	| { type: "emoji"; emoji: string }
	| { type: "file"; file: { url: string } }
	| null;

type NotionAutomationPayload = {
	source?: { type?: string; automation_id?: string; attempt?: number };
	data?: {
		object?: string;
		id?: string;
		icon?: Icon;
		properties?: Record<string, unknown>;
	};
};

worker.webhook("onCompanyPropertiesUpdated", {
	title: "Set Company Logo on Property Update",
	description:
		"Receives Notion automation 'Send webhook' deliveries for the Companies database and sets the page icon to the Logo.dev logo for the Website domain.",
	execute: async (events, { notion }) => {
		for (const event of events) {
			const body = event.body as NotionAutomationPayload;
			const page = body.data;
			if (page?.object !== "page" || !page.id) continue;

			const websiteProperty = page.properties?.Website as
				| UrlProperty
				| undefined;
			const website =
				websiteProperty?.type === "url" ? websiteProperty.url : null;
			if (!website) continue;

			const domain = extractDomain(website);
			if (!domain) {
				console.log(`Could not parse a domain from "${website}"`);
				continue;
			}

			const token = process.env.LOGO_DEV_TOKEN;
			if (!token) throw new Error("LOGO_DEV_TOKEN secret is not set");

			const logoUrl = `https://img.logo.dev/${domain}?token=${token}&size=800&format=png&theme=auto&fallback=monogram`;

			// Preserve user-set custom icons: only update when no icon is set
			// or when the existing icon is already a logo.dev URL we own.
			const currentIcon = page.icon;
			const isOwnedIcon =
				currentIcon?.type === "external" &&
				currentIcon.external.url.startsWith("https://img.logo.dev/");
			if (currentIcon && !isOwnedIcon) continue;
			if (
				currentIcon?.type === "external" &&
				currentIcon.external.url === logoUrl
			) {
				continue;
			}

			await notion.pages.update({
				page_id: page.id,
				icon: { type: "external", external: { url: logoUrl } },
			});

			console.log(`Set icon for ${page.id} → ${domain}`);
		}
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

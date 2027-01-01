import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	channelHandle,
	FALLBACK_CHANNELS,
} from "../src/react-app/pages/landing/copy";

describe("tên kênh hiện trên trang chủ", () => {
	it("lấy đúng phần @tên từ đường dẫn", () => {
		expect(channelHandle(FALLBACK_CHANNELS.tiktok)).toBe("@tuan_ai_0820");
		expect(channelHandle(FALLBACK_CHANNELS.youtube)).toBe("@tuan-ai-0820");
		expect(channelHandle("https://www.tiktok.com/@a.b/?lang=vi")).toBe("@a.b");
	});

	it("đường dẫn không có @tên thì hiện tên miền, chữ lạ thì để nguyên", () => {
		expect(channelHandle("https://www.youtube.com/channel/UC123")).toBe(
			"youtube.com",
		);
		expect(channelHandle("không phải link")).toBe("không phải link");
	});
});

describe("tệp tĩnh trang chủ gọi tới", () => {
	const root = new URL("../", import.meta.url);

	// Gõ sai tên tệp phông thì không có lỗi nào hiện ra, chữ chỉ lặng lẽ đổi sang
	// phông máy, nên phải có test canh.
	it("mọi tệp phông trong landing.css đều có thật", () => {
		const css = readFileSync(
			new URL("src/react-app/pages/landing/landing.css", root),
			"utf8",
		);
		const fonts = [...css.matchAll(/url\("(\/fonts\/[^"]+)"\)/g)].map((m) => m[1]);
		expect(fonts.length).toBeGreaterThan(0);
		for (const path of fonts) {
			expect(existsSync(new URL(`public${path}`, root)), path).toBe(true);
		}
	});

	it("ảnh xem trước khi chia sẻ link có thật", () => {
		const html = readFileSync(new URL("index.html", root), "utf8");
		const image = /og:image" content="https:\/\/[^/]+(\/[^"]+)"/.exec(html)?.[1];
		expect(image).toBeDefined();
		expect(existsSync(new URL(`public${image}`, root))).toBe(true);
	});
});

"""验证左右手判断在其它顺序下同样成立：先右后左、同一只手连着搓。

用法（在 handwashing-voice 目录下）:
    ..\\.ttsenv\\Scripts\\python.exe test_order.py
"""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8801/index.html"
VIEWS = {"palm": "[data-view=palm]", "back": "[data-view=back]", "gaps": "[data-view=gaps]"}


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome", headless=True,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        errors = []
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(URL, wait_until="load")
        page.wait_for_function("() => window.spatialProbe")
        page.wait_for_timeout(600)

        def probe():
            return page.evaluate("() => window.spatialProbe.voice()")

        def points():
            b = page.locator("#world canvas").bounding_box()
            rows = page.evaluate("() => window.spatialProbe.inspect()")
            return {r["id"]: (b["x"] + r["point"]["x"] * b["width"], b["y"] + r["point"]["y"] * b["height"])
                    for r in rows if r.get("visible")}

        def rub(rid, view="palm"):
            page.click(VIEWS[view]); page.wait_for_timeout(400)
            x, y = points()[rid]
            page.mouse.move(x, y); page.mouse.down()
            for i in range(10):
                page.mouse.move(x + (16 if i % 2 == 0 else -16), y, steps=3)
            page.mouse.up(); page.wait_for_timeout(1200)
            return probe()["history"][-1]

        # 前置：开始 → 打湿 → 抹肥皂 → 选搓一搓
        page.click("#start"); page.wait_for_timeout(400)
        x, y = points()[next(k for k in points() if k.endswith("_palm"))]
        page.mouse.move(x, y); page.mouse.down(); page.wait_for_timeout(1100); page.mouse.up()
        page.wait_for_timeout(300)
        page.click("[data-tool=soap]"); page.wait_for_timeout(200)
        x, y = points()[next(k for k in points() if k.endswith("_palm"))]
        page.mouse.move(x, y); page.mouse.down(); page.wait_for_timeout(120); page.mouse.up()
        page.wait_for_timeout(300)
        page.click("[data-tool=rub]"); page.wait_for_timeout(300)

        checks = [
            ("right_palm", "palm", "rub_right_palm", "先搓右手心，应提示换左手"),
            ("left_palm", "palm", "face_palm_to_back", "两只手心都完成，应提示搓手背"),
            ("left_back", "back", "rub_left_back", "同一只手连着搓，仍应提示换右手"),
        ]
        ok = True
        for rid, view, want, why in checks:
            got = rub(rid, view)
            good = got == want
            ok &= good
            print(f"{'OK  ' if good else 'FAIL'} {rid:<11} 播报={got:<18} 期望={want:<18} {why}")

        print(f"\n反向 / 同手连搓: {'全部通过' if ok else '有失败'}")
        print(f"控制台错误: {errors or '无'}")
        browser.close()
        return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

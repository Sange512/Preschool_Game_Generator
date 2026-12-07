"""驱动真实鼠标走完洗手全流程，核对每一阶段都有对应语音。
用法: ..\\.ttsenv\\Scripts\\python.exe test_play.py
"""
import json, sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8801/index.html"
VIEWS = {"palm": "[data-view=palm]", "back": "[data-view=back]", "gaps": "[data-view=gaps]"}
log, errors, sounded = [], [], []


def note(msg):
    log.append(msg)
    print(msg)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome", headless=True,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"],
        )
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.on("console", lambda m: m.type == "error" and errors.append(m.text))
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda r: errors.append(f"REQUEST FAILED {r.url}"))
        page.goto(URL, wait_until="load")
        page.wait_for_function("() => window.spatialProbe")
        page.wait_for_timeout(600)

        def probe():
            return page.evaluate("() => window.spatialProbe.voice()")

        def snap():
            return page.evaluate("() => window.spatialProbe.snapshot()")

        def box():
            return page.locator("#world canvas").bounding_box()

        def points():
            b = box()
            rows = page.evaluate("() => window.spatialProbe.inspect()")
            return b, {r["id"]: (b["x"] + r["point"]["x"] * b["width"], b["y"] + r["point"]["y"] * b["height"])
                       for r in rows if r.get("visible")}

        def press(x, y, ms=120):
            page.mouse.move(x, y)
            page.mouse.down()
            page.wait_for_timeout(ms)
            page.mouse.up()
            page.wait_for_timeout(160)

        def rub(x, y, times=8, step=22):
            page.mouse.move(x, y)
            page.mouse.down()
            for i in range(times):
                page.mouse.move(x + (step if i % 2 == 0 else -step), y, steps=3)
            page.mouse.up()
            page.wait_for_timeout(160)

        # 1 开始：导入 + 第一步应排队播报
        page.click("#start")
        page.wait_for_timeout(500)
        v = probe()
        note(f"开始后语音 current={v['current']} queued={v['queued']}")
        assert v["current"] == "intro_welcome", v
        page.wait_for_timeout(5200)
        note(f"第一条播完后 current={probe()['current']}")

        # 2 打湿
        b, pts = points()
        target = next(k for k in pts if k.endswith("_palm"))
        page.mouse.move(*pts[target]); page.mouse.down()
        page.wait_for_timeout(1100); page.mouse.up(); page.wait_for_timeout(300)
        s = snap()
        note(f"打湿后 wet={s['wet']} 语音={probe()['current']}")
        assert s["wet"], "打湿失败"
        assert probe()["last"] == "wet_done", probe()

        # 3 抹肥皂
        page.click("[data-tool=soap]"); page.wait_for_timeout(300)
        note(f"选肥皂后语音={probe()['current']}")
        b, pts = points()
        press(*pts[next(k for k in pts if k.endswith("_palm"))])
        s = snap()
        note(f"抹皂后 soaped={s['soaped']} 语音last={probe()['last']}")
        assert s["soaped"] and probe()["last"] == "soap_done"

        # 4 六处搓洗：每搓干净一处，核对「哪只手哪个面干净啦 + 接下来去哪」的拼接
        expect = {
            "left_palm": ["rub_left_palm"],
            "right_palm": ["face_palm_to_back"],
            "left_back": ["rub_left_back"],
            "right_back": ["face_back_to_gaps"],
            "left_gaps": ["rub_left_gaps"],
            "right_gaps": ["rub_all"],
        }
        VIEW_CLIP = {"palm": "view_palm", "back": "view_back", "gaps": "view_gaps"}
        page.click("[data-tool=rub]"); page.wait_for_timeout(300)
        for view in ("palm", "back", "gaps"):
            page.click(VIEWS[view]); page.wait_for_timeout(600)
            heard = probe()["history"][-1]
            note(f"  切到{view} -> 播报={heard}")
            assert heard == VIEW_CLIP[view], (view, probe())  # 切视角必须有自己的提示音，不能被搓洗语音吃掉
            b, pts = points()
            for rid in [f"{s}_{view}" for s in ("left", "right") if f"{s}_{view}" in pts]:
                x, y = pts[rid]
                rub(x, y, times=10, step=16)
                page.wait_for_timeout(4200)  # 等「前半句 + 引导句」两段都播完
                h = probe()["history"]
                tail = h[-len(expect[rid]):]
                note(f"  搓 {rid} -> cleaned={snap()['regions'][rid]['cleaned']} 播报={tail}")
                assert snap()["regions"][rid]["cleaned"], rid
                assert tail == expect[rid], (rid, h)
        s = snap()
        cleaned = sum(1 for r in s["regions"].values() if r["cleaned"])
        note(f"搓洗完成 {cleaned}/6，语音last={probe()['last']}")
        assert cleaned == 6, s["regions"]
        assert probe()["last"] == "rub_all", probe()

        # 5 冲净
        page.click(VIEWS["palm"]); page.wait_for_timeout(500)
        page.click("[data-tool=water]"); page.wait_for_timeout(300)
        b, pts = points()
        page.mouse.move(*pts[next(k for k in pts if k.endswith("_palm"))]); page.mouse.down()
        page.wait_for_timeout(1500); page.mouse.up(); page.wait_for_timeout(300)
        note(f"冲净后 rinsed={snap()['rinsed']} 语音last={probe()['last']}")
        assert snap()["rinsed"] and probe()["last"] == "rinse_done"

        # 6 擦干两只手
        page.click("[data-tool=towel]"); page.wait_for_timeout(300)
        for view in ("palm",):
            page.click(VIEWS[view]); page.wait_for_timeout(400)
            b, pts = points()
            for rid in sorted(pts):
                if not rid.endswith("_palm"):
                    continue
                rub(*pts[rid], times=10, step=18)
        s = snap()
        note(f"擦干 dry={s['dry']} phase={s['phase']} 语音last={probe()['last']}")
        assert s["phase"] == "complete", s
        assert probe()["last"] == "complete"

        # 7 静音 / 重听
        page.click("#voice-replay"); page.wait_for_timeout(400)
        note(f"重听 -> current={probe()['current']}")
        page.click("#voice-toggle"); page.wait_for_timeout(200)
        muted = probe()
        note(f"静音 -> muted={muted['muted']} current={muted['current']} label={page.inner_text('#voice-toggle')}")
        page.click("#voice-replay"); page.wait_for_timeout(300)
        after = probe()
        note(f"静音下重听 -> muted={after['muted']} current={after['current']} label={page.inner_text('#voice-toggle')}")
        assert after["muted"] is False and "声音开" in page.inner_text("#voice-toggle")

        page.screenshot(path="shots/voice-complete.png", full_page=False)
        page.click("#restart"); page.wait_for_timeout(400)
        note(f"重开 -> phase={snap()['phase']} current={probe()['current']}")

        note(f"\n控制台错误: {errors if errors else '无'}")
        browser.close()
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())

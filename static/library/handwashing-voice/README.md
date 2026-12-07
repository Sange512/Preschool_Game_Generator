# 小手洗洗乐 · 配音版

原版是 `Preschool_Game_Generator/static/library/handwashing`（人工编写的三维洗手示范样例）。
本目录是**独立副本**，没有改动原版任何文件。玩法、判定、画面、模型全部保持原样，只增加了语音层。

## 加了什么

| 文件 | 说明 |
|---|---|
| `voice.js` | 新增。单通道播放器：一次只响一条，新的一条打断旧的；带防抖、静音、重听 |
| `audio/*.mp3` | 新增。35 条配音，共约 980KB |
| `script.json` | 新增。配音文稿（唯一文案来源） |
| `build_voice.py` | 新增。改完文稿重跑它，重新生成全部音频 |
| `audio-manifest.json` | 新增。每条音频的文本与时长，便于核对 |
| `配音文本.md` | 新增。上面这些内容的可读版表格，给老师看 |
| `index.html` | 改。右上角加「声音开/关」「再听一遍」两个按钮 |
| `wash-game.js` | 改。给 17 处 `hint()` 挂上音频 key；搓洗完成按左右手和剩余部位动态选句；开始时先播问候再播第一步 |
| `test_play.py` | 新增。用真实鼠标走完全流程并核对每阶段语音是否正确 |
| `test_order.py` | 新增。换一种搓洗顺序（先右后左、同一只手连搓），核对左右手判断是否仍然正确 |

## 搓完一处说什么（`rubFeedback`）

原版六次搓净都播同一句「这一处干净啦！翻个面看看」，孩子听不出自己刚洗完哪只手、
下一步该去哪。现在按「刚搓完的部位 + 还剩哪些部位」两点决定：

| 情况 | 判断条件 | 语音 | 屏幕文字 |
|---|---|---|---|
| 还有同面的另一只手 | 另一只手同一部位未搓 | 「左手的手心搓干净啦，接下来换右手。」 | 同上 |
| 这一面两只手都完成 | 两只手同部位都已搓、还有其他面 | 「两只手的手心都干净啦，接下来搓搓手背吧。」 | 同上 |
| 全部搓完 | 六处都完成 | 「手心、手背、手指缝都搓过啦，真棒！」 | 同上 |
| 同一只手连着搓 | 另一只手同部位未搓 | 「左手的手背搓干净啦，接下来换右手。」 | 同上 |

「下一个面」按手心 → 手背 → 指缝的顺序，跳过已经搓过的面。
句子是**一次合成的整句**，不是两段拼接，所以听不到接缝处的停顿。

切视角一律有自己的提示音（`view_palm` / `view_back` / `view_gaps`），
即使上一句搓洗提示还没说完也会打断它——切视角是孩子的主动操作，必须有即时反馈，
「点了没声音」比「引导句被截断」更让人困惑。这条已写进 `test_play.py` 的断言，防止再被优化掉。

## 语音规则（沿用项目文档里「语音反馈」的约定）

- **短导入、当前操作反馈、结束反馈** 三层齐全。
- **不叠音**：只有一个 `<audio>`，新语音直接打断上一条；同一条在 700ms 内不重复触发。
- **静音 / 重听**：右上角常驻，任何时候可关可重播。静音状态下点「再听一遍」会自动恢复声音，按钮文案同步。
- **不抢操作**：语音只在状态真的变化时响（打湿、抹皂、搓净一处、冲净、擦干、通关），
  以及切工具、切视角这类主动操作，不会因为鼠标划过就响。
- **切后台自动停**：标签页隐藏时立刻停掉，避免教室切窗口后声音还在响。

## 换成别的音色 / 语速

改 `script.json` 顶部的 `voice` 段，再运行 `build_voice.py` 即可：

```powershell
# 温柔女声（集体教学常用）
"name": "zh-CN-XiaoxiaoNeural"
# 更慢，适合 3-4 岁
"rate": "-15%"
# 男童声
"name": "zh-CN-YunxiaNeural"
```

```powershell
cd handwashing-voice
..\.ttsenv\Scripts\python.exe build_voice.py
```

音频是 Edge 在线语音合成（`edge-tts`），生成的 mp3 可离线播放，不依赖网络。

## 改文案

1. 编辑 `script.json` 里某条的 `text`
2. 运行 `build_voice.py`
3. 刷新页面

`key` 是游戏代码引用的名字，**不要改**；改 `text` 就行。

## 本地预览

```powershell
cd handwashing-voice
python -m http.server 8801 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8801/index.html
```

用 Chrome 的「无痕窗口」打开，避免缓存旧的 js。

## 自动试玩

```powershell
..\.ttsenv\Scripts\python.exe test_play.py
```

会用真实鼠标点开始、按住水流、六个部位各搓一遍、冲水、擦干两只手，
并逐条核对 `intro_welcome → step_wet → wet_done → step_soap → soap_done → rub_left_palm
→ face_palm_to_back → rub_left_back → face_back_to_gaps → rub_left_gaps → rub_all
→ step_rinse → rinse_done → step_dry → dry_one → complete` 是否按顺序触发，最后检查静音/重听/重开。

换顺序再验一遍：

```powershell
..\.ttsenv\Scripts\python.exe test_order.py
```

先搓右手心应播 `rub_right_palm`（提示换左手），两手心都完成应播 `face_palm_to_back`，
同一只手接着搓手背仍播 `rub_left_back`（提示换右手）。

## 接回原项目

原项目的 `/library/<slug>/` 只服务 `static/library/index.json` 里登记过的 slug，所以：

1. 把整个 `handwashing-voice` 复制到 `static/library/handwashing-voice`
2. 在 `static/library/index.json` 里加一条（`slug` 为 `handwashing-voice`，`entry` 为 `index.html`）
3. 重启 `start.ps1`

如果不想动原项目的清单，也可以把这个目录单独丢到任意静态服务器上给老师用。

## 已知边界

- 语音是**朗读提示**，不是语音交互；游戏不识别孩子说话。
- 没有做「音量」滑杆，只有开关；教室外放建议直接把系统音量调好。
- 文案按普通话录制，方言班需要另配。
- 屏幕文字与语音统一按「左右手 + 部位」描述（例如「左手的手心搓干净啦，接下来换右手。」），
  孩子听到的和看到的、以及现实里要做的是同一件事。

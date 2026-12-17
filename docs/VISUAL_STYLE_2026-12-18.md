# 小手洗洗乐：统一美术规范

## 确定方向

采用适度 Q 版、无深色外轮廓描边、明快色块、少量柔和体积阴影的卡通语言。二维开场与三维操作手部共用肤色和服装色；背景保留原有空间元素，升级为原创盥洗室插画。Q 版是本项目的设计选择，不宣称已证明所有幼儿都更喜欢。

## 研究与案例的边界

- [Hey Duggee 官方网站](https://www.heyduggee.com/)与[设计博物馆 Designing Duggee](https://designmuseum.org/exhibitions-and-displays/designing-duggee)用于参考学前动画中角色、场景和道具的整体协调。商业案例不等同于本项目用户偏好的实验证据；不复制其角色或素材。
- 国产案例可对照[央视网《小鸡彩虹》](https://tv.cctv.com/2019/02/22/VIDAIgfw09vpovxr3QxxNZg4190222.shtml)，其官方介绍将学前宝宝列为主要目标观众。案例用于比较角色、色彩、音乐与故事的配合，不作为幼儿偏好排行榜。
- [Carter 等，IDC 2016：Designing Animated Characters for Children of Different Ages](https://la.disneyresearch.com/wp-content/uploads/Designing-Animated-Characters-for-Children-of-Different-Ages-Paper.pdf)发现，面向低龄的既有角色常有较大的头和眼睛，但儿童选择及自建角色的结果并未验证相应的系统性年龄偏好。不能从行业常见样式推出“越大头大眼，幼儿越喜欢”。样本为4—10岁，也不能直接代表全部3—6岁幼儿。
- [Chen 等，2023：颜色梯度与儿童玩具偏好](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2023.1205213/full)提示明度与饱和度存在权衡，过淡并非普遍更有吸引力。实体玩具实验不能直接给出网页游戏的最佳配色。

## 统一规则

| 部分 | 规则 |
| --- | --- |
| 开场角色 | 适度放大头部、圆润面部、简化服装；去掉深色外轮廓；保留眼睛、眉毛和表情等内部特征 |
| 背景 | 保留瓷砖、镜子、用品架和毛巾，使用原创的无深色外描边、柔和体积感场景，中心留出操作空间 |
| 双手 | 使用与角色一致的暖桃色，保留手心、手背、指节与指甲；减弱灰暗灯光，少量阴影表达翻面体积 |
| 脏污 | 局部、柔边较窄的卡通色斑；不以整只手灰暗表示脏污；操作后按原表面进度消失 |
| 水龙头 | 蓝青色与奶白色柔和体积，固定主体、细软管及分件冲洗喷头，主体不随鼠标弯折 |
| 工具和步骤 | 步骤栏与工具共用同一套矢量图；水流蓝、肥皂珊瑚、毛巾黄，使用一致圆角 |
| 强调和反馈 | 黄色用于当前步骤，绿色用于遗漏提示；控制边框及聚焦状态继续保留，不属于人物外轮廓描边 |

## 共用色板

颜色定义在 `static/library/handwashing-voice/visual-style.js`，供二维角色及三维手部读取。

| 用途 | 色值 |
| --- | --- |
| 手心／角色肤色 | `#FFBF86` |
| 手背 | `#FFB477` |
| 掌纹／指节 | `#CC8051` |
| 衣服／主蓝色 | `#368FEE` |
| 裤子／强调黄 | `#FFCA4B` |
| 鞋子／珊瑚色 | `#F46D61` |
| 背景蓝／背景奶油 | `#CCEFF8`／`#FFF5DF` |

## 实现与检查

角色、背景和双手没有更换教学对象或洗手判定条件。手部使用原有网格、真实表面操作和五阶段守卫，只调整颜色、灯光混合及脏污显示。

`node scripts/test-wash-intro.cjs` 检查二维开场、语音、自动转场、跳过与重置、三种手部视图、局部清洁及手机布局，并捕获页面、资源和控制台错误。实际截图保存在 `test-results/intro-reach.png`、`test-results/intro-washing-closeup.png`、`test-results/style-hand-*.png`。这些检查不是幼儿偏好评价，后续教师和幼儿反馈仍应单独记录。

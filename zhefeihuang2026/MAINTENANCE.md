# 作品集更新约定

网页地址保持 `https://zhefeihuang.github.io/zhefeihuang2026/`。

用户在 2026-12-08 最新明确指定的永久 PDF 文件名是：**`ZhefeiHuang_Selectedworks.pdf`**（覆盖此前小写约定）。以后无论内容、页数或年份如何更新，正式文件名、下载属性和 PDF 标题都沿用这个名字；不要再加日期、版本号或改用其他大小写。缓存版本只放在 URL 的 `?v=` 参数中。

- `portfolio.config.json` 记录固定文件名。
- `../scripts/build-portfolio-reader.py` 读取正式 PDF 的哈希、实际体积和每一页的全部原生链接矩形，生成 `index.html` 与 `page-links.css`。个人网站、品牌网站和目录跳转都要保留，不能只处理某一页。
- 下载 PDF 必须小于 20,000,000 字节，生成器会检查。保留原生文字、矢量、彩色内容、版权和链接；图片从高清母版单次优化，不能反复压缩或把整页压成低分辨率图片。
- 网页逐页读取 `previews/`，不在首屏下载完整 PDF。预览分别为 960、1440、2300、4600 像素宽，**从未压缩的高清显示母版生成**，不要从外站压缩版或已经缩小图片的下载 PDF 重新生成。显示母版和下载 PDF 的内容、版面、页序、链接位置必须一致；下载版可以使用适当的图片编码优化。
- 下一次修改先更新并保存高清显示母版，再导出下载版与四档预览。当前显示母版路径与 SHA256 见本次发布的 `preview-render-report.json`（工作区 `/workspace/portfolio_work/v33/reader/`）。运行 `python scripts/build-portfolio-reader.py --display-master /绝对路径/display-master.pdf` 可从母版直接导出全部四档预览，并校验下载版和显示版的30页尺寸与全部原生链接相同。不要使用上一版显示母版或优化下载PDF放大。
- 运行 `python scripts/build-portfolio-reader.py` 后提交网页、脚本、PDF 和变化页预览；修改 `viewer.js` 后也必须重新运行，刷新脚本缓存版本。
- 旧公开路径 `zhefeihuang_selectedworks.pdf` 和 `ZhefeiHuang_SelectedWorks202611.pdf` 均保留同一份最新 PDF 的字节副本，仅用于兼容已经发出的直链。生成器会自动刷新两份别名。新网页所有下载和打开入口只用最新永久文件名。
- 发布前检查桌面及手机逐页加载、普通滚动返回、跳页、缩放、失败重试、下载文件名与文件哈希。逐个点击每一页的所有原生链接，并检查移动端触摸和目录跳转；链接不能因为使用图片预览而失效。确认 GitHub Pages 发布成功并核验远端文件后再报告发布完成。

原图和 PDF 保留高清。网页速度优先通过按需加载、可见页优先、分级预览和及时取消远处请求来改善，不通过压糊 PDF 来换取首屏速度。

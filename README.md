# Poker Tournament Timer

德州扑克锦标赛计时器，包含 PC 网页版和 Android TV 安装包。项目面向线下牌局、俱乐部赛和家庭局，核心目标是让盲注、休息、倒计时和现场大屏展示都能稳定运行。

## 功能

- 锦标赛倒计时，支持暂停、继续、跳级和重置
- 常规、慢赛、快赛、超快赛四套盲注结构
- 自动插入休息级别，支持配置休息间隔和休息时长
- 盲注结构可查看、编辑和持久化
- 最后 10 秒提示音和升级提示音
- 页面刷新后自动恢复当前比赛状态
- 独立 Android TV 版本，适配电视遥控器上下左右和 OK 键
- TV 端独立操作流：赛前配置、比赛主屏、盲注结构、比赛控制台

## 技术栈

- React 18
- TypeScript
- Vite
- Zustand
- Tailwind CSS
- Android WebView TV Shell

## 本地运行

安装依赖：

```bash
npm install
```

启动开发服务器：

```bash
npm run dev
```

浏览器打开：

```text
http://127.0.0.1:5173/
```

构建网页版本：

```bash
npm run build
```

## TV 模式预览

TV UI 使用独立入口参数：

```text
http://127.0.0.1:5173/?platform=tv
```

TV 模式不是 PC 页面的缩放版，它针对电视遥控器重新设计：

- 方向键移动选择状态
- OK / Enter 执行当前选中的按钮
- Back / Escape 返回上一级页面，比赛主屏中可作为暂停快捷键
- 赛前可以直接配置赛制、起始级别、级别时长、休息间隔和音效
- 比赛中可以暂停、继续、跳到下一级、加减当前剩余时间、查看并跳转盲注级别

## Android TV APK

Android TV 工程在：

```text
tv-android/
```

同步网页资源到 Android assets：

```bash
npm run tv:sync
```

使用 Android Studio 打开 `tv-android`，或者在命令行构建：

```bash
gradle :app:assembleDebug
```

生成的 debug APK：

```text
tv-android/app/build/outputs/apk/debug/app-debug.apk
```

当前项目也会把可安装包复制到：

```text
tv-android/apk/PokerTimerTV-debug.apk
```

安装到电视或电视盒子：

```bash
adb install -r tv-android/apk/PokerTimerTV-debug.apk
```

`tv-android/apk/`、Gradle 缓存、本地 Android SDK 和构建目录都不会提交到 Git。

## 项目结构

```text
src/
  components/          React 组件
  components/TvApp.tsx TV 端独立应用
  hooks/               计时、音效、遥控器焦点等 Hook
  lib/                 盲注生成和格式化逻辑
  store/               锦标赛状态管理
  types/               核心数据类型
tv-android/            Android TV WebView 安装包工程
```

## 参考项目

本项目在产品方向和基础概念上参考了：

- [guiferpa/pomer](https://github.com/guiferpa/pomer)
- [bobxu777/-poker-clock](https://github.com/bobxu777/-poker-clock)

当前实现已经改造成 React + TypeScript + Android TV WebView 的独立版本，TV 端操作和 UI 是为遥控器场景重新设计的。

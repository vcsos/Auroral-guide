---
title: "我的 IntelliJ IDEA 插件清单：主题、代码检查和开发工具"
rawTitle: "IntelliJ IDEA 实用插件大全：美化、优化、功能增强一网打尽"
shortTitle: "IDEA 插件清单"
dir: "tools"
date: "2026-06-18"
minutes: 5
intro: "全面盘点 IntelliJ IDEA 中提升开发效率的必备插件，涵盖主题美化、代码规范检查、快捷键辅助、控制台增强、依赖分析等十余款实用工具，附详细安装与使用指南。"
author: "Aurora"
license: true
tags:
  - "IntelliJ IDEA"
  - "Java"
  - "效率工具"
difficulty: "beginner"
---
## 一.IDEA 美观主题插件 {#themes}

我采用的是[Material Theme UI](https://plugins.jetbrains.com/plugin/8006-material-theme-ui)，当然还有其他的主题

### [1. One Dark theme](https://plugins.jetbrains.com/plugin/11938-one-dark-theme) {#one-dark}

### [2. Gradianto](https://plugins.jetbrains.com/plugin/12334-gradianto) {#gradianto}

### [3. Dark Purple Theme](https://plugins.jetbrains.com/plugin/12100-dark-purple-theme) {#dark-purple}

### [4. Hiberbee Theme](https://plugins.jetbrains.com/plugin/12118-hiberbee-theme) {#hiberbee}

### [5. Gray Theme](https://plugins.jetbrains.com/plugin/12103-gray-theme)【Markdown】 {#gray-theme}

## 二. IDEA 代码优化插件 {#code-quality}

### 2.1 Lombok {#lombok}

**优化代码**：可以帮助我们少写很多代码比如Getter/Setter、Constructor

### 2.2 Tabnine {#tabnine}

**代码智能提示**：除了代码智能补全之外，它还支持代码智能搜索【直接选中对应的类或者方法即可搜索相关的代码示例】

## 3 Alibaba Java Code Guidelines:阿里巴巴 Java 代码规范 {#alibaba-java}

Github地址: https://github.com/alibaba/p3c

可以选择语言版本

## 4 CheckStyle：Java 代码格式规范 {#checkstyle}

作用：帮助我们检查 Java代码的风格是否有问题，例如：某行代码的长度是否过长。

一般情况下，我们都会将CheckStyle集成到项目中，并设置相应的Git钩子。

安装完成后，可以在底部菜单栏找到CheckStyle

## 5 SonarLint {#sonarlint}

优化代码：SonarLint能发现代码的错误和漏洞，可以实时显示出代码的问题，并提供清晰的修复指导

## 三. IDEA 界面美化插件 {#interface}

### 3.1 Extra ToolWindow Colorful Icons {#extra-tool-window}

工作窗口图标，主要用于提升视觉体验的一款插件。

### 3.2 Grep Console {#grep-console}

控制台输出：自定义控制台输出颜色，过滤控制台输出

### 3.3 Rainbow Brackets {#rainbow-brackets}

让括号颜色更加鲜艳,代码层级更加清晰

## 四. IDEA 快捷键插件 {#shortcuts}

### 4.1 Key Promoter X {#key-promoter}

快捷键提示：在可以使用快捷键操作的地方提醒你使用快捷键。

### 4.2 Presentation Assistant {#presentation-assistant}

快捷键展示，使用的快捷键操作就会被可视化展现出来，适合录制视频或者给别人展示代码。

## 五. IDEA 功能插件 {#utilities}

### 5.1 Camel Case {#camel-case}

命名之间快速切换，可以配置转换格式：Preferences/Settings/Camel Case

使用方法：点击想要修改的变量或者方法名使用快捷键`shift + option + u(Mac系统)` / `shift + Alt + u (Windows系统)`实现在多种命名格式之间切换。

若忘记快捷键，可在IDEA的菜单栏的**Edit**部分找到。

### 5.2 Maven Helper {#maven-helper}

主要用来分析Maven项目的相关依赖，解决Maven依赖冲突问题。

### 5.3 Save Actions {#save-actions}

作用：优化文件保存

配置可如下：

![IDEA 保存操作设置中标出了自动保存、格式化和优化导入等选项。](</assets/articles/Tools/assets/IDEA配置.webp> "IDEA配置")

### 5.4 Translation {#translation}

翻译，支持多种翻译源；插件的Github地址：https://github.com/YiiGuxing/TranslationPlugin

使用方法：选择要翻译的单词或者句子，使用快捷键`command+ctrl+u(mac)` / `shift+ctrl+y(win/linux)`；鼠标右键操作也可。

快速打开翻译柜：使用快捷键`command + ctrl + i(mac)` /  `ctrl + shift + o(win/linux)`

### 5.5 CodeGlance {#codeglance}

代码微型地图，快速定位要去的位置（可在阅读源码的时候使用）

### 5.6 Statistic {#statistics}

项目代码统计，这个插件可以非常直观地看到项目中所有的文件信息，比如数量、大小，可以更加方便的了解项目

可以只在有代码统计需求的时候开启这个插件，其他时间禁用它，防止插件过多影响IDEA速度

### 5.7 Git Commit Template {#git-commit}

提交代码格式规范，插件提供一个commit信息模版的输入框

### 5.8 GsonFormatPlus / RoboPOJOGenerator {#gsonformat}

GsonFormatPlus作用：可以根据Gson库使用的要求，将JSONObject格式的String解析成实体类。

GsonFormatPlus使用方法：新建一个类，在类中使用快捷键`option + s(Mac)`  /  `alt + s(win)`调出操作窗口【必须在类中使用快捷键才有效】

RoboPOJOGenerator

`File-> new -> Generate POJO from JSON`然后将 JSON 格式的数据粘贴进去之后，配置相关属性之后选择“*Generate*”

### 5.9 jclasslib {#jclasslib}

作用：IDEA字节码查看功能

```latex
我们在平时学习的时候，经常需要查看某个 java 类的字节码文件。查看字节码文件更容易让我们搞懂 java 代码背后的原理比如搞懂 java 中的各种语法糖的本质。
```

使用 `jclasslib` 不光可以直观地查看某个类对应的字节码文件，还可以查看类的基本信息、常量池、接口、属性、函数等信息。

使用方法：插件安装完成之后，重启 IDEA。点击 `View -> Show Bytecode With jclasslib` 即可通过 `jclasslib` 查看某个类对应的字节码文件。

### 5.10 RESTful Web 服务辅助开发工具 {#restful-web-services}

由于**RestfulToolkit**作者更新停止,现在推荐国内的RestfulTool(功能较少,但是够用)

**推荐 ：RestfulTool**

### 5.11 SequenceDiagram {#sequence-diagram}

功能：一键生成时序图

使用方法：

（1）选中方法名（注意不要选类名），然后点击鼠标右键，选择 **Sequence Diagram** 选项

（2）配置生成的序列图的一些基本的参数比如调用深度之后，我们点击 ok 即可！

参考文献：

[1. IDEA 高效使用教程 | IDEA 高效使用指南](https://idea.javaguide.cn/tips/efficient-use-guide.html)

[2. IntelliJ IDEA 高效开发指南：从基础操作到高级技巧_idea的使用教程与配置-CSDN博客](https://blog.csdn.net/zqmgx13291/article/details/149714842)

[3. 最新版 IntelliJ IDEA 下载、安装、配置与使用教程（2026 最新版本，配多图，支持 Windows / macOS / Linux）-腾讯云开发者社区-腾讯云](https://cloud.tencent.com/developer/article/2657582)

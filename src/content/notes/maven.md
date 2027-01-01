---
title: "Maven 如何找到依赖，又怎样组织多个模块？"
rawTitle: "Maven 核心知识全面解析：从基础概念到多模块管理"
shortTitle: "Maven 依赖与模块"
dir: "tools"
date: "2026-06-17"
minutes: 15
intro: "深入介绍 Maven 的坐标体系、依赖管理、仓库机制、生命周期与插件、多模块管理等核心知识点，覆盖实战技巧与最佳实践。"
author: "Aurora"
license: true
tags:
  - "Maven"
  - "Java"
  - "构建工具"
difficulty: "beginner"
---
## 导读 {#intro}

在 Java 生态中，Maven 的名字早已超越了“构建工具”的范畴。它用一套**坐标体系**让每个构件都有了唯一身份，用一份 **POM 文件**将项目描述与构建规则统一起来，又通过**本地仓库、私服与中央仓库**的层级架构，打通了构件的存储与共享。更进一步，Maven 的**依赖管理**让繁琐的 Jar 包引入变成了几行配置，**生命周期与插件**的默契配合则让“一键构建”成为现实。当项目规模扩大，**多模块管理**又能清晰地切分职责、化解耦合。

本文将围绕这些核心机制展开，从坐标、仓库、依赖、生命周期，到插件与多模块管理，系统拆解 Maven 的知识全景。读完你会发现，那些曾经让你困惑的依赖报错、诡异的版本冲突，答案其实早就写在了这套设计里。

首先来看我们我们最常用到的POM文件，其中每一个Maven工程都有一个pom.xml文件，位于根目录中，pom.xml文件里面包含项目构建声明周期的详细信息。而且通过pom.xml文件，我们可以定义项目的坐标、项目依赖、项目信息、插件信息等配置。

## Maven 主要作用： {#purpose}

（1）**项目构建**：提供标准的、跨平台的自动化项目构建方式。

（2）**依赖管理**：管理Jar包资源，避免资源间的版本冲突问题。

（3）**统一开发结构**：提供标准的、统一的项目结构。

## Maven 坐标： {#coordinates}

坐标是一组用来唯一标识一个构件的字段，就像门牌号。核心坐标包括：

| 坐标 | 说明 | 示例 |
| --- | --- | --- |
| **groupId** | 项目所属组织或团队，通常用反转域名 | `org.springframework` |
| **artifactId** | 项目或模块的唯一名称 | `spring-core` |
| **version** | 版本号 | `6.1.6` |
| **packaging** | 打包方式（jar、war、pom 等），默认 `jar` | `jar` |
| **classifier** | 可选，用于区分相同 POM 但内容不同的附属构件，如源码包、javadoc 包 | `sources`、`javadoc` |

所以说只要你提供正确的坐标，就能从Maven仓库中找到对应的构建供我们使用。

其中我们能在https://mvnrepository.com/网站上找到需要的Jar包构件。

在实际开发中，我们并不需要死记硬背各种 Jar 包的坐标。通常的做法是：

1. 打开 <strong>[mvnrepository.com](https://mvnrepository.com/)</strong>，搜索我们需要的类库（比如 `spring-core`）
2. 找到合适的版本，点击进入详情页
3. 复制网站上提供的 `<dependency>` 标签
4. 粘贴到项目的 `pom.xml` 中

Maven 会根据这个坐标，自动去中央仓库（或我们配置的镜像）将对应的 Jar 包下载到本地仓库，完成依赖引入。

## Maven 仓库： {#repositories}

Maven仓库它是在磁盘上建立统一的存储空间,所有项目共享同一份缓存的构件,并自动从远程源下载所需依赖。

Maven仓库分类：本地仓库 + 远程仓库

二者分工协作，构成了完整的查找链路。

### 3.1 本地仓库 {#local-repository}

这是个人电脑本机的一个物理地址，默认位置是`~/.m2/respository`

**作用**：存储所有从远程下载的构件，作为缓存。当我们第二次构建同一个项目时，Maven会直接从这里读取，无需联网下载，极大提升了构建速度。

**生命周期**：存在于本地磁盘，除非手动删除，否则一直存在。

**mvn install命令：**当我们执行这个命令时，Maven会将当前项目打包并安装到本地仓库,这样本机的其他项目就能依赖这个jar包了。

### 3.2 远程仓库 {#remote-repositories}

远程仓库：任何不在本地的仓库，这个又可以细分为三类

- 中央仓库：Maven官方维护的、全球唯一的公共仓库，包含了绝大多数的开源Kava构件
- 私服：企业或者团队搭建的私有仓库服务器，用于代理中央仓库、缓存构件，并托管内部私有构件。
- 其他公共仓库：第三方提供的公共仓库，通常作为镜像或者补充

中央仓库、私服和本地仓库的协作关系可以用下图表示

![Maven 从本地仓库、团队私服、中央仓库和其他远程仓库解析依赖。](</assets/articles/Tools/assets/Maven中央仓库.webp> "Maven中央仓库")

Maven 依赖包寻找顺序：

1. 先去本地仓库找寻，有的话，直接使用。
2. 本地仓库没有找到的话，会去远程仓库找寻，下载包到本地仓库。
3. 远程仓库没有找到的话，会报错。

## 仓库的配置方式 {#repository-configuration}

### 4.1 在POM中配置远程仓库 {#pom-repositories}

这种方式是为当前项目添加额外的远程仓库，通常在访问私有依赖时使用。

```xml
<project>
    ...
    <repositories>
        <repository>
            <id>my-private-repo</id>
            <name>My Company's Private Repository</name>
            <url>https://repo.mycompany.com/maven2</url>
            <!-- 控制对发布版/快照版的策略 -->
            <releases>
                <enabled>true</enabled>
            </releases>
            <snapshots>
                <enabled>false</enabled>
            </snapshots>
        </repository>
    </repositories>
</project>
```

### 4.2 在settings.xml中配置全局仓库镜像 {#settings-repositories}

这种方式是本机为所有Maven项目配置全局生效的仓库镜像或认证信息。

配置文件位于`~/.m2/settings.xml`

```xml
<!-- 
    全局仓库镜像配置
    作用：将对中央仓库的请求重定向到阿里云镜像，解决国内下载依赖慢的问题
    配置文件位置：~/.m2/settings.xml
-->
<mirrors>
    <!-- 阿里云 Maven 公共仓库镜像 -->
    <mirror>
        <!-- 镜像唯一标识，可自定义 -->
        <id>aliyunmaven</id>
        
        <!-- 
            mirrorOf 指定要镜像的仓库 ID 
            central：表示只镜像 Maven 中央仓库
            也可以配置为 * = 所有仓库, external:* = 除本地仓库外的所有远程仓库
        -->
        <mirrorOf>central</mirrorOf>
        
        <!-- 镜像名称，可读性说明 -->
        <name>阿里云公共仓库</name>
        
        <!-- 镜像实际访问地址（推荐使用新版地址） -->
        <url>https://maven.aliyun.com/repository/public</url>
    </mirror>
</mirrors>
```

## Maven 依赖 {#dependencies}

### 5.1 依赖配置：告诉 Maven 你需要什么 {#declaration}

如果使用Maven构建产生的构件(例如Jar文件)被其他的项目引用,那么该构件就是其他项目的依赖。其中依赖管理决定了项目要使用哪些构件、在什么时候使用、以及如何优雅地解决版本冲突。

在`pom.xml`中，所有依赖统一写在`<dependencies>`块中

```xml
<dependencies>
    <!-- MySQL JDBC 驱动 -->
    <dependency>
        <groupId>mysql</groupId>                <!-- 组织ID -->
        <artifactId>mysql-connector-java</artifactId> <!-- 构件名 -->
        <version>8.0.33</version>               <!-- 版本号 -->
        <type>jar</type>                         <!-- 类型，默认jar -->
        <scope>runtime</scope>                   <!-- 编译不可见，测试与运行时可见 -->
        <optional>false</optional>               <!-- 不设为可选，正常传递 -->
        <exclusions>
            <exclusion>
                <groupId>com.google.protobuf</groupId>   <!-- 排除的传递依赖 -->
                <artifactId>protobuf-java</artifactId>
            </exclusion>
        </exclusions>
    </dependency>
</dependencies>
```

其中：

| 配置项 | 必需性 | 说明 |
| --- | --- | --- |
| **groupId** | ✅ 必须 | 组织或项目所属团体，如 `mysql` |
| **artifactId** | ✅ 必须 | 构件名称，如 `mysql-connector-java` |
| **version** | ✅ 必须 | 版本号，如 `8.0.33` |
| **type** | 可选 | 依赖的类型，对应目标项目的 `packaging`，默认 `jar` |
| **scope** | 可选 | 依赖范围，控制该依赖在编译、测试、运行时的可见性，默认 `compile` |
| **optional** | 可选 | 若为 `true`，则该依赖不会传递给下游项目 |
| **exclusions** | 可选 | 用于排除间接传递进来的依赖，每个 `<exclusion>` 只需声明 `groupId` 和 `artifactId` |

### 5.2 传递性依赖：隐形的依赖树 {#transitive-dependencies}

此外，Maven 还引入了一个更强大的特性：**传递性依赖**，这也是Maven 最令人惊艳的能力之一。当你声明 `spring-webmvc 6.1.6` 时，Maven 会递归分析它的 POM，发现 `spring-webmvc` 又依赖了 `spring-context`、`spring-core` 等库，然后将它们一并下载到你的项目中。这就是**传递性依赖**。

```latex
项目A → spring-webmvc → spring-context → spring-core
```

虽然我们只是显式声明了 `spring-webmvc`，但 `spring-context` 和 `spring-core` 会被自动拉取，形成一棵完整的依赖树。

### 5.3 依赖范围：控制依赖的作用域 {#scope}

传递性依赖虽然方便，但并不是所有依赖都该在所有阶段可见。<strong>依赖范围（scope）</strong> 就是用来精确定义一个依赖在**编译、测试、运行**三个 classpath 中的生效时机。其中classpath用于指定`.class`文件存放的位置，类加载器会从该路径中加载所需的`.class`文件到内存中

- **编译 classpath**：编译主代码有效
- **测试 classpath**：编译、运行测试代码有效
- **运行 classpath**：项目运行时有效

Maven 提供了六种 scope：

| scope | 编译 classpath | 测试 classpath | 运行 classpath | 典型示例 |
| --- | --- | --- | --- | --- |
| **compile** | ✅ | ✅ | ✅ | `spring-core` |
| **test** | ❌ | ✅ | ❌ | `junit` |
| **provided** | ✅ | ✅ | ❌ | `servlet-api` |
| **runtime** | ❌ | ✅ | ✅ | `mysql-connector-java` |
| **system** | ✅ | ✅ | ❌ | (不推荐，需指定本地路径) |
| **import** | (仅用于 `<dependencyManagement>` 中导入 BOM) |  |  |  |

- **compile**（默认）：最常用的范围，编译、测试、运行都可用，且具备传递性。
- **test**：只在测试阶段可用，典型的如 JUnit。这种依赖**不会传递**给引用它的项目。
- **provided**：编译和测试时需要，但运行时由容器或 JDK 提供（如 Servlet API），因此不会打包进最终的 war，也不会传递。
- **runtime**：编译时不需要，但测试和运行时必须存在，例如 JDBC 驱动。它也具有传递性。
- **system**：与 `provided` 类似，但必须通过 `<systemPath>` 指定本地 jar 路径，不依赖仓库，可移植性差，谨慎使用。

**传递性与 scope 的关系**：只有 `compile` 和 `runtime` 范围的依赖会传递给下游项目，`test`、`provided`、`system` 范围的依赖不会被传递。

### 5.4 依赖冲突的解决办法 {#conflicts}

传递性依赖带来了便利，也埋下了隐患：当不同版本的同一个构件被多条依赖路径引入时，Maven 该如何选择？这就是经典的**依赖冲突**。例如依赖冲突：

```xml
依赖链路一：A -> B -> C -> X(1.0)
依赖链路二：A -> D -> X(2.0)
```

Maven 采用两条仲裁原则来决定最终使用的版本：

1. **最短路径优先**
   - 若 A→B→C→`log4j-1.2`，而 A→D→`log4j-2.0`，则选择 D 路径上的 `log4j-2.0`，因为它的层级更浅（距离为1）。
2. **路径相同时，先声明者优先**
   - 如果两条路径深度一致，则取决于在 `pom.xml` 中哪个依赖被先声明，其路径上的版本胜出。

**更推荐的做法：显式锁定版本**
与其依赖隐式的仲裁规则，不如在你的 `pom.xml` 中直接声明一个指定版本的依赖。一旦你显式声明，Maven 就会忽略传递进来的其他版本，以你的声明为准。

**排除不需要的传递性依赖**
如果你确定某个间接依赖是多余的或会引起冲突，可以在声明一级依赖时使用 `<exclusions>` 剔除它：

```xml
<dependency>
    <groupId>org.springframework</groupId>      <!-- 组织ID -->
    <artifactId>spring-webmvc</artifactId>      <!-- 构件名 -->
    <version>6.1.6</version>                    <!-- 版本号 -->
    <exclusions>
        <exclusion>
            <groupId>commons-logging</groupId>   <!-- 排除Spring传递的commons-logging，避免日志冲突 -->
            <artifactId>commons-logging</artifactId>
        </exclusion>
    </exclusions>
</dependency>
```

排除时只需指明 `groupId` 和 `artifactId`，无需版本号。

## Maven 生命周期 {#lifecycle}

Maven 的设计者意识到，绝大多数项目的构建过程都遵循相似的流程：**清理 → 编译 → 测试 → 打包 → 部署**。于是，Maven 引入了**生命周期**的概念，把这条流程固化为一套所有项目通用的标准。

Maven 一共定义了 **3 套独立的生命周期**：

| 生命周期 | 用途 | 主要阶段 |
| --- | --- | --- |
| **default** | 构建项目的核心生命周期 | 编译、测试、打包、安装、部署等 |
| **clean** | 清理项目 | `clean` |
| **site** | 生成项目站点文档 | `site`、`site-deploy` |

每个生命周期都由一系列<strong>阶段（phase）</strong> 组成，后面的阶段依赖于前面的阶段。执行某个阶段时，Maven 会从该生命周期的第一个阶段开始，**顺序执行到指定的阶段为止**。

```shell
mvn compile   # 执行 validate ~ compile 的所有阶段
mvn test      # 执行 validate ~ test 的所有阶段
mvn package   # 执行 validate ~ package 的所有阶段
```

这种机制保证了每次构建的完整性和一致性，我们不需要手动一步步执行前置任务。

### 6.1 default 生命周期：从源代码到可交付构件 {#default-lifecycle}

`default` 生命周期是 Maven 的灵魂，它定义了从代码验证到最终部署的完整过程，包含 23 个阶段。

```shell
<phases>
  <!-- 验证项目是否正确，并且所有必要的信息可用于完成构建过程 -->
  <phase>validate</phase>
  <!-- 建立初始化状态，例如设置属性 -->
  <phase>initialize</phase>
  <!-- 生成要包含在编译阶段的源代码 -->
  <phase>generate-sources</phase>
  <!-- 处理源代码 -->
  <phase>process-sources</phase>
  <!-- 生成要包含在包中的资源 -->
  <phase>generate-resources</phase>
  <!-- 将资源复制并处理到目标目录中，为打包阶段做好准备。 -->
  <phase>process-resources</phase>
  <!-- 编译项目的源代码  -->
  <phase>compile</phase>
  <!-- 对编译生成的文件进行后处理，例如对 Java 类进行字节码增强/优化 -->
  <phase>process-classes</phase>
  <!-- 生成要包含在编译阶段的任何测试源代码 -->
  <phase>generate-test-sources</phase>
  <!-- 处理测试源代码 -->
  <phase>process-test-sources</phase>
  <!-- 生成要包含在编译阶段的测试源代码 -->
  <phase>generate-test-resources</phase>
  <!-- 处理从测试代码文件编译生成的文件 -->
  <phase>process-test-resources</phase>
  <!-- 编译测试源代码 -->
  <phase>test-compile</phase>
  <!-- 处理从测试代码文件编译生成的文件 -->
  <phase>process-test-classes</phase>
  <!-- 使用合适的单元测试框架（JUnit 就是其中之一）运行测试 -->
  <phase>test</phase>
  <!-- 在实际打包之前，执行任何的必要的操作为打包做准备 -->
  <phase>prepare-package</phase>
  <!-- 获取已编译的代码并将其打包成可分发的格式，例如 JAR、WAR 或 EAR 文件 -->
  <phase>package</phase>
  <!-- 在执行集成测试之前执行所需的操作。 例如，设置所需的环境 -->
  <phase>pre-integration-test</phase>
  <!-- 处理并在必要时部署软件包到集成测试可以运行的环境 -->
  <phase>integration-test</phase>
  <!-- 执行集成测试后执行所需的操作。 例如，清理环境  -->
  <phase>post-integration-test</phase>
  <!-- 运行任何检查以验证打的包是否有效并符合质量标准。 -->
  <phase>verify</phase>
  <!-- 	将包安装到本地仓库中，可以作为本地其他项目的依赖 -->
  <phase>install</phase>
  <!-- 将最终的项目包复制到远程仓库中与其他开发者和项目共享 -->
  <phase>deploy</phase>
</phases>
```

### 6.2 clean 生命周期：清扫战场 {#clean-lifecycle}

clean 生命周期的目的是清理项目(彻底删除上一次构建生成的文件，保证项目处于一个全新的状态)，共包含 3 个阶段：

| 阶段 | 作用 |
| --- | --- |
| **pre-clean** | 执行清理前需要完成的工作 |
| **clean** | 删除所有构建输出（默认删除 `target` 目录） |
| **post-clean** | 执行清理后需要完成的工作 |

常用命令：

```shell
mvn clean           # 执行 clean 生命周期（pre-clean + clean）
mvn clean compile   # 先清空，再编译
```

### 6.3 site 生命周期：生成项目站点 {#site-lifecycle}

`site` 生命周期用于**生成项目的文档和报告站点**。它根据 `pom.xml` 中的描述信息，自动生成一套 HTML 页面，方便团队查看项目信息、依赖列表、单元测试覆盖率等。

| 阶段 | 作用 |
| --- | --- |
| **pre-site** | 生成站点前的准备工作 |
| **site** | 生成项目站点文档 |
| **post-site** | 生成站点后的处理 |
| **site-deploy** | 将生成的站点部署到 Web 服务器 |

例如，执行 `mvn site` 后，你会在 `target/site` 目录下看到一套完整的网页。

## Maven 插件 {#plugins}

Maven 本质上是一个插件执行框架，所有的执行过程，都是由一个一个插件独立完成的。像咱们日常使用到的 install、clean、deploy 等命令，其实底层都是一个一个的 Maven 插件。

本地默认插件路径: `${user.home}/.m2/repository/org/apache/maven/plugins`

Maven 插件被分为下面两种类型：

- **Build plugins**：在构建时执行。
- **Reporting plugins**：在网站生成过程中执行

## Maven 多模块管理 {#modules}

当项目体量变大，如果所有代码都塞在一个模块里，就会暴露出一系列问题：代码耦合严重、公共工具类到处复制、各层边界模糊，新人上手困难。**多模块管理**正是为了解决这些痛点而生——它将一个大型项目拆分为多个职责单一的模块，每个模块对应一个独立的 Maven 子项目，拥有自己的 `pom.xml`。

好处是：

- **降低耦合**：模块间只能通过 jar 包依赖，边界清晰，从类级别的耦合上升到 jar 包级别。
- **复用性强**：公共逻辑抽成独立模块，其他模块只需引入依赖，避免代码重复。
- **自解释性**：通过模块名（如 `xxx-common`、`xxx-service`）一眼就能知道它负责什么。
- **职责划分**：开发者可以按模块认领任务，协作更高效。

### 8.1 多模块的骨架：父模块与子模块 {#parent-module}

多模块项目通常会有一个<strong>父模块（Parent）</strong>，它本身不包含业务代码，只有一个 `pom.xml`，用于统一管理：

- 所有子模块的公共配置（坐标、版本、属性）
- 依赖的版本（通过 `<dependencyManagement>`）
- 插件的版本和配置
- 要聚合的子模块列表（`<modules>`）

而<strong>子模块（Submodule）</strong> 则是真正干活的单元，可以是 `jar`、`war` 等任意 Maven 项目，它们通过 `<parent>` 继承父 POM 的统一配置。

```latex
my-project (父模块)
├── pom.xml               ← 父 POM，packaging 为 pom，定义 <modules>
├── my-project-common
│   └── pom.xml           ← 子模块，parent 指向父 POM
├── my-project-service
│   └── pom.xml
└── my-project-web
    └── pom.xml
```
